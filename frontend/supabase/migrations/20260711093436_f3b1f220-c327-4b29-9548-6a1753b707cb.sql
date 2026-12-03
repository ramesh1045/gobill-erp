
-- ===============================
-- Phase 1: Foundation schema
-- ===============================

-- app_role enum
CREATE TYPE public.app_role AS ENUM ('owner','admin','manager','staff','viewer');

-- companies
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  legal_name text,
  gstin text,
  email text,
  phone text,
  address text,
  city text,
  state text,
  country text DEFAULT 'India',
  pincode text,
  logo_url text,
  currency text NOT NULL DEFAULT 'INR',
  fiscal_year_start_month int NOT NULL DEFAULT 4,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companies TO authenticated;
GRANT ALL ON public.companies TO service_role;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

-- branches
CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  address text,
  city text,
  state text,
  pincode text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_branches_company ON public.branches(company_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

-- profiles (mirrors auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  current_company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  current_branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- memberships (user <-> company + branch + role)
CREATE TABLE public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  role public.app_role NOT NULL DEFAULT 'staff',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, company_id)
);
CREATE INDEX idx_memberships_user ON public.memberships(user_id);
CREATE INDEX idx_memberships_company ON public.memberships(company_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memberships TO authenticated;
GRANT ALL ON public.memberships TO service_role;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

-- user_roles (system-wide roles, separate from company memberships)
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ===============================
-- Security-definer helpers
-- ===============================

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Is user a member of a given company?
CREATE OR REPLACE FUNCTION public.is_member_of(_company_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND company_id = _company_id)
$$;

-- Role of current user in a company
CREATE OR REPLACE FUNCTION public.company_role(_company_id uuid)
RETURNS public.app_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.memberships WHERE user_id = auth.uid() AND company_id = _company_id LIMIT 1
$$;

-- Current company id from profile
CREATE OR REPLACE FUNCTION public.current_company_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT current_company_id FROM public.profiles WHERE id = auth.uid()
$$;

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_companies_updated BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_branches_updated  BEFORE UPDATE ON public.branches  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_profiles_updated  BEFORE UPDATE ON public.profiles  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===============================
-- RLS policies
-- ===============================

-- profiles: user manages own row
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- companies: members can see; owners/admins can update; any authenticated user can insert (bootstrap own company)
CREATE POLICY companies_select_member ON public.companies FOR SELECT TO authenticated
  USING (public.is_member_of(id));
CREATE POLICY companies_insert_self ON public.companies FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());
CREATE POLICY companies_update_admin ON public.companies FOR UPDATE TO authenticated
  USING (public.company_role(id) IN ('owner','admin'))
  WITH CHECK (public.company_role(id) IN ('owner','admin'));
CREATE POLICY companies_delete_owner ON public.companies FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

-- branches
CREATE POLICY branches_select_member ON public.branches FOR SELECT TO authenticated
  USING (public.is_member_of(company_id));
CREATE POLICY branches_write_admin ON public.branches FOR ALL TO authenticated
  USING (public.company_role(company_id) IN ('owner','admin','manager'))
  WITH CHECK (public.company_role(company_id) IN ('owner','admin','manager'));

-- memberships
CREATE POLICY memberships_select_self_or_admin ON public.memberships FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.company_role(company_id) IN ('owner','admin'));
CREATE POLICY memberships_insert_admin ON public.memberships FOR INSERT TO authenticated
  WITH CHECK (
    -- bootstrap: allow user to insert their own owner membership for a company they own
    (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
    OR public.company_role(company_id) IN ('owner','admin')
  );
CREATE POLICY memberships_update_admin ON public.memberships FOR UPDATE TO authenticated
  USING (public.company_role(company_id) IN ('owner','admin'))
  WITH CHECK (public.company_role(company_id) IN ('owner','admin'));
CREATE POLICY memberships_delete_admin ON public.memberships FOR DELETE TO authenticated
  USING (public.company_role(company_id) IN ('owner','admin') AND user_id <> auth.uid());

-- user_roles: read own
CREATE POLICY user_roles_select_own ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ===============================
-- New user bootstrap trigger
-- Creates profile + company + branch + owner membership
-- ===============================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_company_id uuid;
  v_branch_id uuid;
  v_company_name text;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
  v_company_name := COALESCE(NEW.raw_user_meta_data->>'company_name', v_full_name || '''s Company');

  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (NEW.id, v_full_name, NEW.email, NEW.raw_user_meta_data->>'avatar_url');

  INSERT INTO public.companies (name, legal_name, owner_id)
  VALUES (v_company_name, v_company_name, NEW.id)
  RETURNING id INTO v_company_id;

  INSERT INTO public.branches (company_id, name, code, is_primary)
  VALUES (v_company_id, 'Main Branch', 'MAIN', true)
  RETURNING id INTO v_branch_id;

  INSERT INTO public.memberships (user_id, company_id, branch_id, role)
  VALUES (NEW.id, v_company_id, v_branch_id, 'owner');

  UPDATE public.profiles
  SET current_company_id = v_company_id, current_branch_id = v_branch_id
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
