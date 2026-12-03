
CREATE TABLE IF NOT EXISTS public.app_users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  employee_id TEXT,
  user_name TEXT NOT NULL,
  login_id TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'sales',
  department TEXT,
  mobile TEXT,
  email TEXT,
  profile_photo TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, login_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_users TO anon;
GRANT ALL ON public.app_users TO service_role;

ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_users read" ON public.app_users FOR SELECT USING (true);
CREATE POLICY "app_users insert" ON public.app_users FOR INSERT WITH CHECK (true);
CREATE POLICY "app_users update" ON public.app_users FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "app_users delete" ON public.app_users FOR DELETE USING (true);

CREATE TRIGGER app_users_set_updated_at
BEFORE UPDATE ON public.app_users
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
