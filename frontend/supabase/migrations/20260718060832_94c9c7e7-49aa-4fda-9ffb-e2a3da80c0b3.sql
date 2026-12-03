
-- Drop older phase-2 versions that don't match the frontend
DROP TABLE IF EXISTS public.sale_items CASCADE;
DROP TABLE IF EXISTS public.sales CASCADE;
DROP TABLE IF EXISTS public.customers CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;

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

-- customers (new shape)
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

-- products (new shape)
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

-- Invoice item stock adjustment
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

CREATE OR REPLACE FUNCTION public.invoices_status_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status IN ('cancelled') AND OLD.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p SET stock_quantity = stock_quantity + i.quantity
        FROM public.invoice_items i WHERE i.invoice_id = NEW.id AND i.product_id = p.id;
    ELSIF OLD.status IN ('cancelled','draft') AND NEW.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p SET stock_quantity = stock_quantity - i.quantity
        FROM public.invoice_items i WHERE i.invoice_id = NEW.id AND i.product_id = p.id;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER invoices_status_stock_adjust_trg AFTER UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.invoices_status_stock_adjust();

-- Purchase extend fields
ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS transport_charges numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS other_charges numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cash';

-- Purchase items stock adjustment (purchases INCREASE stock)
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

CREATE OR REPLACE FUNCTION public.purchases_status_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status IN ('cancelled') AND OLD.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p SET stock_quantity = stock_quantity - i.quantity
        FROM public.purchase_items i WHERE i.purchase_id = NEW.id AND i.product_id = p.id;
    ELSIF OLD.status IN ('cancelled','draft') AND NEW.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p SET stock_quantity = stock_quantity + i.quantity
        FROM public.purchase_items i WHERE i.purchase_id = NEW.id AND i.product_id = p.id;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS purchases_status_stock_adjust_trg ON public.purchases;
CREATE TRIGGER purchases_status_stock_adjust_trg AFTER UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.purchases_status_stock_adjust();
