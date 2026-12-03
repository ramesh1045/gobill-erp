-- purchases table needed here (was skipped in earlier migration).
CREATE TABLE public.purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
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
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  due_date date,
  transport_charges numeric(14,2) NOT NULL DEFAULT 0,
  other_charges numeric(14,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cash',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, bill_no)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchases TO authenticated;
GRANT ALL ON public.purchases TO service_role;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "purchases read" ON public.purchases FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "purchases insert" ON public.purchases FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "purchases update" ON public.purchases FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "purchases delete" ON public.purchases FOR DELETE TO authenticated USING (public.is_member_of(company_id));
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
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchase_items TO authenticated;
GRANT ALL ON public.purchase_items TO service_role;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "purchase_items read" ON public.purchase_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.purchases p WHERE p.id = purchase_id AND public.is_member_of(p.company_id)));
CREATE POLICY "purchase_items write" ON public.purchase_items FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.purchases p WHERE p.id = purchase_id AND public.is_member_of(p.company_id))) WITH CHECK (EXISTS (SELECT 1 FROM public.purchases p WHERE p.id = purchase_id AND public.is_member_of(p.company_id)));
CREATE INDEX ON public.purchase_items (purchase_id);

-- Stock movements
CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  product_id uuid NOT NULL,
  movement_type text NOT NULL,
  reference_type text,
  reference_id uuid,
  quantity numeric(14,3) NOT NULL,
  unit_cost numeric(14,2),
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_movements TO authenticated;
GRANT ALL ON public.stock_movements TO service_role;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock_movements read" ON public.stock_movements FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "stock_movements insert" ON public.stock_movements FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));

-- company_settings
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

-- customers (frontend shape)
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

-- products (frontend shape)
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

-- invoices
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

-- invoice_items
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

-- Invoice item stock triggers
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