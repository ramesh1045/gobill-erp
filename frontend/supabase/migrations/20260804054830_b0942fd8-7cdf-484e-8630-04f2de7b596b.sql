DO $$
DECLARE t text; p record;
BEGIN
  FOREACH t IN ARRAY ARRAY['warehouses','suppliers','payments','expenses','notifications','audit_logs','purchases','purchase_items','stock_movements','customers','products','invoices','invoice_items','company_settings','sales','sale_items','stock']
  LOOP
    IF to_regclass('public.'||t) IS NOT NULL THEN
      FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=t LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
      END LOOP;
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO anon, authenticated', t);
      EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT USING (true)', t||'_select_all', t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT WITH CHECK (true)', t||'_insert_all', t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE USING (true) WITH CHECK (true)', t||'_update_all', t);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE USING (true)', t||'_delete_all', t);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS transport_charges numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS other_charges numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cash';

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

DROP TRIGGER IF EXISTS purchase_items_stock_adjust_trg ON public.purchase_items;
CREATE TRIGGER purchase_items_stock_adjust_trg AFTER INSERT OR DELETE ON public.purchase_items FOR EACH ROW EXECUTE FUNCTION public.purchase_items_stock_adjust();

CREATE TABLE IF NOT EXISTS public.app_users (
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
CREATE POLICY app_users_select_all ON public.app_users FOR SELECT USING (true);
CREATE POLICY app_users_insert_all ON public.app_users FOR INSERT WITH CHECK (true);
CREATE POLICY app_users_update_all ON public.app_users FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY app_users_delete_all ON public.app_users FOR DELETE USING (true);
CREATE TRIGGER app_users_set_updated_at BEFORE UPDATE ON public.app_users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.role_permissions (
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
CREATE UNIQUE INDEX IF NOT EXISTS role_permissions_unique
  ON public.role_permissions (company_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'::uuid), role, module);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.role_permissions TO anon, authenticated;
GRANT ALL ON public.role_permissions TO service_role;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY role_permissions_select_all ON public.role_permissions FOR SELECT USING (true);
CREATE POLICY role_permissions_insert_all ON public.role_permissions FOR INSERT WITH CHECK (true);
CREATE POLICY role_permissions_update_all ON public.role_permissions FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY role_permissions_delete_all ON public.role_permissions FOR DELETE USING (true);
CREATE TRIGGER role_permissions_set_updated_at BEFORE UPDATE ON public.role_permissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();