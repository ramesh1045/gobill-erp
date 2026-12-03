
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

CREATE TABLE public.warehouses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,name text NOT NULL,code text,address text,is_primary boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE (company_id, name));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.warehouses TO authenticated; GRANT ALL ON public.warehouses TO service_role;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "warehouses read" ON public.warehouses FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "warehouses insert" ON public.warehouses FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "warehouses update" ON public.warehouses FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "warehouses delete" ON public.warehouses FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.warehouses (company_id);
CREATE TRIGGER trg_warehouses_updated_at BEFORE UPDATE ON public.warehouses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.suppliers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,name text NOT NULL,email text,phone text,gstin text,address text,city text,state text,pincode text,opening_balance numeric(14,2) NOT NULL DEFAULT 0,is_active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.suppliers TO authenticated; GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "suppliers read" ON public.suppliers FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "suppliers insert" ON public.suppliers FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "suppliers update" ON public.suppliers FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "suppliers delete" ON public.suppliers FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.suppliers (company_id);
CREATE INDEX ON public.suppliers (company_id, name);
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,payment_date date NOT NULL DEFAULT CURRENT_DATE,direction text NOT NULL,method text NOT NULL DEFAULT 'cash',reference_no text,customer_id uuid,supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,sale_id uuid,purchase_id uuid,amount numeric(14,2) NOT NULL,notes text,created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated; GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payments read" ON public.payments FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "payments insert" ON public.payments FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "payments update" ON public.payments FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "payments delete" ON public.payments FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.payments (company_id, payment_date DESC);
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.expenses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,expense_date date NOT NULL DEFAULT CURRENT_DATE,category text,description text,amount numeric(14,2) NOT NULL,payment_method text NOT NULL DEFAULT 'cash',reference_no text,created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated; GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "expenses read" ON public.expenses FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "expenses insert" ON public.expenses FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "expenses update" ON public.expenses FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "expenses delete" ON public.expenses FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.expenses (company_id, expense_date DESC);
CREATE TRIGGER trg_expenses_updated_at BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,type text NOT NULL DEFAULT 'info',title text NOT NULL,message text,link text,is_read boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated; GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications read" ON public.notifications FOR SELECT TO authenticated USING (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid()));
CREATE POLICY "notifications insert" ON public.notifications FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "notifications update own" ON public.notifications FOR UPDATE TO authenticated USING (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid())) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "notifications delete own" ON public.notifications FOR DELETE TO authenticated USING (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid()));
CREATE INDEX ON public.notifications (company_id, user_id, created_at DESC);

CREATE TABLE public.audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,action text NOT NULL,entity_type text,entity_id uuid,ip_address inet,user_agent text,details jsonb,severity text NOT NULL DEFAULT 'info',created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.audit_logs TO authenticated; GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_logs read admins" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_member_of(company_id) AND public.company_role(company_id) IN ('owner','admin'));
CREATE POLICY "audit_logs insert self" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid()));
CREATE INDEX ON public.audit_logs (company_id, created_at DESC);