-- ===============================
-- Phase 1: Foundation schema
-- ===============================

CREATE TYPE public.app_role AS ENUM ('owner','admin','manager','staff','viewer');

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

CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  name text NOT NULL,
  code text,
  address text,
  city text,
  state text,
  pincode text,
  is_primary boolean NOT NULL DEFAULT false,
  mobile text,
  email text,
  gst_number text,
  warehouse text,
  branch_manager text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_branches_company ON public.branches(company_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO anon;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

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

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_member_of(_company_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND company_id = _company_id)
$$;

CREATE OR REPLACE FUNCTION public.company_role(_company_id uuid)
RETURNS public.app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.memberships WHERE user_id = auth.uid() AND company_id = _company_id LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.current_company_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT current_company_id FROM public.profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_companies_updated BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_branches_updated  BEFORE UPDATE ON public.branches  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_profiles_updated  BEFORE UPDATE ON public.profiles  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

CREATE POLICY companies_select_member ON public.companies FOR SELECT TO authenticated USING (public.is_member_of(id));
CREATE POLICY companies_insert_self ON public.companies FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY companies_update_admin ON public.companies FOR UPDATE TO authenticated USING (public.company_role(id) IN ('owner','admin')) WITH CHECK (public.company_role(id) IN ('owner','admin'));
CREATE POLICY companies_delete_owner ON public.companies FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE POLICY branches_prototype_select ON public.branches FOR SELECT USING (true);
CREATE POLICY branches_prototype_insert ON public.branches FOR INSERT WITH CHECK (true);
CREATE POLICY branches_prototype_update ON public.branches FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY branches_prototype_delete ON public.branches FOR DELETE USING (true);

CREATE POLICY memberships_select_self_or_admin ON public.memberships FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.company_role(company_id) IN ('owner','admin'));
CREATE POLICY memberships_insert_admin ON public.memberships FOR INSERT TO authenticated
  WITH CHECK (
    (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.companies c WHERE c.id = company_id AND c.owner_id = auth.uid()))
    OR public.company_role(company_id) IN ('owner','admin')
  );
CREATE POLICY memberships_update_admin ON public.memberships FOR UPDATE TO authenticated
  USING (public.company_role(company_id) IN ('owner','admin'))
  WITH CHECK (public.company_role(company_id) IN ('owner','admin'));
CREATE POLICY memberships_delete_admin ON public.memberships FOR DELETE TO authenticated
  USING (public.company_role(company_id) IN ('owner','admin') AND user_id <> auth.uid());

CREATE POLICY user_roles_select_own ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_full_name text; v_company_id uuid; v_branch_id uuid; v_company_name text;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
  v_company_name := COALESCE(NEW.raw_user_meta_data->>'company_name', v_full_name || '''s Company');
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (NEW.id, v_full_name, NEW.email, NEW.raw_user_meta_data->>'avatar_url');
  INSERT INTO public.companies (name, legal_name, owner_id) VALUES (v_company_name, v_company_name, NEW.id) RETURNING id INTO v_company_id;
  INSERT INTO public.branches (company_id, name, code, is_primary) VALUES (v_company_id, 'Main Branch', 'MAIN', true) RETURNING id INTO v_branch_id;
  INSERT INTO public.memberships (user_id, company_id, branch_id, role) VALUES (NEW.id, v_company_id, v_branch_id, 'owner');
  UPDATE public.profiles SET current_company_id = v_company_id, current_branch_id = v_branch_id WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- ===============================
-- Phase 2: Master data
-- ===============================

CREATE TABLE public.categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,name text NOT NULL,parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE (company_id, name));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated; GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories read" ON public.categories FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "categories insert" ON public.categories FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "categories update" ON public.categories FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "categories delete" ON public.categories FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.categories (company_id);
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.brands (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,name text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE (company_id, name));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.brands TO authenticated; GRANT ALL ON public.brands TO service_role;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "brands read" ON public.brands FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "brands insert" ON public.brands FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "brands update" ON public.brands FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "brands delete" ON public.brands FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.brands (company_id);
CREATE TRIGGER trg_brands_updated_at BEFORE UPDATE ON public.brands FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.units (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,name text NOT NULL,symbol text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE (company_id, name));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.units TO authenticated; GRANT ALL ON public.units TO service_role;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "units read" ON public.units FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "units insert" ON public.units FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "units update" ON public.units FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "units delete" ON public.units FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.units (company_id);
CREATE TRIGGER trg_units_updated_at BEFORE UPDATE ON public.units FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.warehouses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL,branch_id uuid,name text NOT NULL,code text,address text,is_primary boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE (company_id, name));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.warehouses TO anon, authenticated; GRANT ALL ON public.warehouses TO service_role;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "warehouses read" ON public.warehouses FOR SELECT USING (true);
CREATE POLICY "warehouses insert" ON public.warehouses FOR INSERT WITH CHECK (true);
CREATE POLICY "warehouses update" ON public.warehouses FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "warehouses delete" ON public.warehouses FOR DELETE USING (true);
CREATE INDEX ON public.warehouses (company_id);
CREATE TRIGGER trg_warehouses_updated_at BEFORE UPDATE ON public.warehouses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.suppliers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL,name text NOT NULL,email text,phone text,gstin text,address text,city text,state text,pincode text,opening_balance numeric(14,2) NOT NULL DEFAULT 0,is_active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.suppliers TO anon, authenticated; GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "suppliers read" ON public.suppliers FOR SELECT USING (true);
CREATE POLICY "suppliers insert" ON public.suppliers FOR INSERT WITH CHECK (true);
CREATE POLICY "suppliers update" ON public.suppliers FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "suppliers delete" ON public.suppliers FOR DELETE USING (true);
CREATE INDEX ON public.suppliers (company_id);
CREATE INDEX ON public.suppliers (company_id, name);
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL,payment_date date NOT NULL DEFAULT CURRENT_DATE,direction text NOT NULL,method text NOT NULL DEFAULT 'cash',reference_no text,customer_id uuid,supplier_id uuid,sale_id uuid,purchase_id uuid,amount numeric(14,2) NOT NULL,notes text,created_by uuid,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO anon, authenticated; GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payments read" ON public.payments FOR SELECT USING (true);
CREATE POLICY "payments insert" ON public.payments FOR INSERT WITH CHECK (true);
CREATE POLICY "payments update" ON public.payments FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "payments delete" ON public.payments FOR DELETE USING (true);
CREATE INDEX ON public.payments (company_id, payment_date DESC);
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.expenses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL,branch_id uuid,expense_date date NOT NULL DEFAULT CURRENT_DATE,category text,description text,amount numeric(14,2) NOT NULL,payment_method text NOT NULL DEFAULT 'cash',reference_no text,created_by uuid,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO anon, authenticated; GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "expenses read" ON public.expenses FOR SELECT USING (true);
CREATE POLICY "expenses insert" ON public.expenses FOR INSERT WITH CHECK (true);
CREATE POLICY "expenses update" ON public.expenses FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "expenses delete" ON public.expenses FOR DELETE USING (true);
CREATE INDEX ON public.expenses (company_id, expense_date DESC);
CREATE TRIGGER trg_expenses_updated_at BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL,user_id uuid,type text NOT NULL DEFAULT 'info',title text NOT NULL,message text,link text,is_read boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO anon, authenticated; GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications read" ON public.notifications FOR SELECT USING (true);
CREATE POLICY "notifications insert" ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "notifications update" ON public.notifications FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "notifications delete" ON public.notifications FOR DELETE USING (true);
CREATE INDEX ON public.notifications (company_id, user_id, created_at DESC);

CREATE TABLE public.audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL,user_id uuid,action text NOT NULL,entity_type text,entity_id uuid,ip_address inet,user_agent text,details jsonb,severity text NOT NULL DEFAULT 'info',created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.audit_logs TO anon, authenticated; GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_logs read" ON public.audit_logs FOR SELECT USING (true);
CREATE POLICY "audit_logs insert" ON public.audit_logs FOR INSERT WITH CHECK (true);
CREATE INDEX ON public.audit_logs (company_id, created_at DESC);

-- ===============================
-- Phase 3: Transactions
-- ===============================

CREATE TABLE public.purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  branch_id uuid,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  bill_no text NOT NULL,
  bill_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'draft',
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  created_by uuid,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  due_date date,
  transport_charges numeric(14,2) NOT NULL DEFAULT 0,
  other_charges numeric(14,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cash',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, bill_no)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchases TO anon, authenticated;
GRANT ALL ON public.purchases TO service_role;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "purchases read" ON public.purchases FOR SELECT USING (true);
CREATE POLICY "purchases insert" ON public.purchases FOR INSERT WITH CHECK (true);
CREATE POLICY "purchases update" ON public.purchases FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "purchases delete" ON public.purchases FOR DELETE USING (true);
CREATE INDEX ON public.purchases (company_id, bill_date DESC);
CREATE TRIGGER trg_purchases_updated_at BEFORE UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.purchase_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
  product_id uuid,
  description text,
  quantity numeric(14,3) NOT NULL DEFAULT 1,
  unit_price numeric(14,2) NOT NULL DEFAULT 0,
  discount numeric(14,2) NOT NULL DEFAULT 0,
  tax_rate numeric(5,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  line_total numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchase_items TO anon, authenticated;
GRANT ALL ON public.purchase_items TO service_role;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "purchase_items read" ON public.purchase_items FOR SELECT USING (true);
CREATE POLICY "purchase_items write" ON public.purchase_items FOR ALL USING (true) WITH CHECK (true);
CREATE INDEX ON public.purchase_items (purchase_id);

CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  product_id uuid NOT NULL,
  movement_type text NOT NULL,
  reference_type text,
  reference_id uuid,
  quantity numeric(14,3) NOT NULL,
  unit_cost numeric(14,2),
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_movements TO anon, authenticated;
GRANT ALL ON public.stock_movements TO service_role;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock_movements read" ON public.stock_movements FOR SELECT USING (true);
CREATE POLICY "stock_movements insert" ON public.stock_movements FOR INSERT WITH CHECK (true);

CREATE TABLE public.company_settings (
  company_id uuid PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  legal_name text DEFAULT '',
  logo_url text DEFAULT '',
  logo_path text DEFAULT '',
  gstin text DEFAULT '',
  pan text DEFAULT '',
  cin text DEFAULT '',
  email text DEFAULT '',
  phone text DEFAULT '',
  website text DEFAULT '',
  address text DEFAULT '',
  postal_code text DEFAULT '',
  country text DEFAULT 'IN',
  state text DEFAULT '',
  city text DEFAULT '',
  currency text DEFAULT 'INR',
  timezone text DEFAULT 'Asia/Kolkata',
  language text DEFAULT 'en',
  financial_year text DEFAULT 'Apr-Mar',
  invoice_prefix text DEFAULT 'INV',
  invoice_format text DEFAULT 'INV-{YYYY}-{0000}',
  gst_enabled boolean DEFAULT true,
  default_tax numeric DEFAULT 18,
  round_off boolean DEFAULT true,
  two_factor boolean DEFAULT false,
  session_timeout integer DEFAULT 30,
  email_notifications boolean DEFAULT true,
  browser_notifications boolean DEFAULT false,
  theme text DEFAULT 'system',
  accent_color text DEFAULT '#6366f1',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_settings TO anon, authenticated;
GRANT ALL ON public.company_settings TO service_role;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY cs_select_all ON public.company_settings FOR SELECT USING (true);
CREATE POLICY cs_insert_all ON public.company_settings FOR INSERT WITH CHECK (true);
CREATE POLICY cs_update_all ON public.company_settings FOR UPDATE USING (true) WITH CHECK (true);
CREATE TRIGGER company_settings_set_updated_at BEFORE UPDATE ON public.company_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.company_settings (company_id, name, legal_name, gstin, state, city, currency)
VALUES ('00000000-0000-0000-0000-000000000001','GoBill Demo Pvt Ltd','GoBill Demo Private Limited','27AAACG1234F1Z5','Maharashtra','Mumbai','INR');

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  created_by uuid,
  name text NOT NULL,
  company_name text,
  gstin text,
  pan text,
  phone text,
  email text,
  billing_address text,
  shipping_address text,
  city text,
  state text,
  country text DEFAULT 'IN',
  postal_code text,
  opening_balance numeric NOT NULL DEFAULT 0,
  credit_limit numeric NOT NULL DEFAULT 0,
  customer_type text NOT NULL DEFAULT 'retail',
  status text NOT NULL DEFAULT 'active',
  notes text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX customers_company_name_unique ON public.customers (company_id, lower(name)) WHERE deleted_at IS NULL;
CREATE INDEX customers_company_idx ON public.customers (company_id) WHERE deleted_at IS NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO anon, authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY customers_select_all ON public.customers FOR SELECT USING (true);
CREATE POLICY customers_insert_all ON public.customers FOR INSERT WITH CHECK (true);
CREATE POLICY customers_update_all ON public.customers FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY customers_delete_all ON public.customers FOR DELETE USING (true);
CREATE TRIGGER customers_set_updated_at BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  name text NOT NULL,
  sku text NOT NULL,
  hsn_code text,
  barcode text,
  gst_rate numeric NOT NULL DEFAULT 18,
  cost_price numeric NOT NULL DEFAULT 0,
  selling_price numeric NOT NULL DEFAULT 0,
  mrp numeric,
  stock_quantity numeric NOT NULL DEFAULT 0,
  reorder_level numeric NOT NULL DEFAULT 0,
  category_id uuid,
  brand_id uuid,
  unit_id uuid,
  description text,
  status text NOT NULL DEFAULT 'active',
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, sku)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY products_select_all ON public.products FOR SELECT USING (true);
CREATE POLICY products_insert_all ON public.products FOR INSERT WITH CHECK (true);
CREATE POLICY products_update_all ON public.products FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY products_delete_all ON public.products FOR DELETE USING (true);
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX products_company_idx ON public.products(company_id);

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  invoice_no text NOT NULL,
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'posted',
  subtotal numeric NOT NULL DEFAULT 0,
  tax_amount numeric NOT NULL DEFAULT 0,
  discount_amount numeric NOT NULL DEFAULT 0,
  total_amount numeric NOT NULL DEFAULT 0,
  paid_amount numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, invoice_no)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO anon, authenticated;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY invoices_select_all ON public.invoices FOR SELECT USING (true);
CREATE POLICY invoices_insert_all ON public.invoices FOR INSERT WITH CHECK (true);
CREATE POLICY invoices_update_all ON public.invoices FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY invoices_delete_all ON public.invoices FOR DELETE USING (true);
CREATE TRIGGER invoices_set_updated_at BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX invoices_company_date_idx ON public.invoices(company_id, invoice_date DESC);

CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  description text,
  quantity numeric NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  tax_rate numeric NOT NULL DEFAULT 0,
  tax_amount numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  line_total numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items TO anon, authenticated;
GRANT ALL ON public.invoice_items TO service_role;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY invoice_items_select_all ON public.invoice_items FOR SELECT USING (true);
CREATE POLICY invoice_items_insert_all ON public.invoice_items FOR INSERT WITH CHECK (true);
CREATE POLICY invoice_items_update_all ON public.invoice_items FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY invoice_items_delete_all ON public.invoice_items FOR DELETE USING (true);
CREATE INDEX invoice_items_invoice_idx ON public.invoice_items(invoice_id);

CREATE OR REPLACE FUNCTION public.invoice_items_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE inv_status text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.product_id IS NOT NULL THEN
      SELECT status INTO inv_status FROM public.invoices WHERE id = NEW.invoice_id;
      IF inv_status IS NULL OR inv_status NOT IN ('draft','cancelled') THEN
        UPDATE public.products SET stock_quantity = stock_quantity - NEW.quantity WHERE id = NEW.product_id;
      END IF;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.product_id IS NOT NULL THEN
      SELECT status INTO inv_status FROM public.invoices WHERE id = OLD.invoice_id;
      IF inv_status IS NULL OR inv_status NOT IN ('draft','cancelled') THEN
        UPDATE public.products SET stock_quantity = stock_quantity + OLD.quantity WHERE id = OLD.product_id;
      END IF;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;
CREATE TRIGGER invoice_items_stock_adjust_trg AFTER INSERT OR DELETE ON public.invoice_items FOR EACH ROW EXECUTE FUNCTION public.invoice_items_stock_adjust();

CREATE OR REPLACE FUNCTION public.purchase_items_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p_status text; p_company uuid; p_warehouse uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.product_id IS NOT NULL THEN
      SELECT status, company_id, warehouse_id INTO p_status, p_company, p_warehouse FROM public.purchases WHERE id = NEW.purchase_id;
      IF p_status IS NULL OR p_status NOT IN ('draft','cancelled') THEN
        UPDATE public.products SET stock_quantity = stock_quantity + NEW.quantity WHERE id = NEW.product_id;
        INSERT INTO public.stock_movements(company_id, warehouse_id, product_id, movement_type, reference_type, reference_id, quantity, unit_cost)
          VALUES (p_company, p_warehouse, NEW.product_id, 'purchase', 'purchase', NEW.purchase_id, NEW.quantity, NEW.unit_price);
      END IF;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.product_id IS NOT NULL THEN
      SELECT status INTO p_status FROM public.purchases WHERE id = OLD.purchase_id;
      IF p_status IS NULL OR p_status NOT IN ('draft','cancelled') THEN
        UPDATE public.products SET stock_quantity = stock_quantity - OLD.quantity WHERE id = OLD.product_id;
      END IF;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;
CREATE TRIGGER purchase_items_stock_adjust_trg AFTER INSERT OR DELETE ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION public.purchase_items_stock_adjust();

-- ===============================
-- Phase 4: App users and permissions
-- ===============================

CREATE TABLE public.app_users (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  branch_id uuid,
  employee_id text,
  user_name text NOT NULL,
  login_id text NOT NULL,
  password text NOT NULL,
  role text NOT NULL DEFAULT 'sales',
  department text,
  mobile text,
  email text,
  profile_photo text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, login_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_users TO anon, authenticated;
GRANT ALL ON public.app_users TO service_role;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app_users read" ON public.app_users FOR SELECT USING (true);
CREATE POLICY "app_users insert" ON public.app_users FOR INSERT WITH CHECK (true);
CREATE POLICY "app_users update" ON public.app_users FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "app_users delete" ON public.app_users FOR DELETE USING (true);
CREATE TRIGGER app_users_set_updated_at BEFORE UPDATE ON public.app_users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  branch_id uuid NULL,
  role text NOT NULL,
  module text NOT NULL,
  can_view boolean NOT NULL DEFAULT false,
  can_add boolean NOT NULL DEFAULT false,
  can_edit boolean NOT NULL DEFAULT false,
  can_delete boolean NOT NULL DEFAULT false,
  can_print boolean NOT NULL DEFAULT false,
  can_export boolean NOT NULL DEFAULT false,
  can_settings boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX role_permissions_unique
  ON public.role_permissions (company_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'::uuid), role, module);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.role_permissions TO anon, authenticated;
GRANT ALL ON public.role_permissions TO service_role;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prototype read role_permissions" ON public.role_permissions FOR SELECT USING (true);
CREATE POLICY "prototype insert role_permissions" ON public.role_permissions FOR INSERT WITH CHECK (true);
CREATE POLICY "prototype update role_permissions" ON public.role_permissions FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "prototype delete role_permissions" ON public.role_permissions FOR DELETE USING (true);
CREATE TRIGGER role_permissions_set_updated_at BEFORE UPDATE ON public.role_permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();