
-- PRODUCTS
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
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated, anon;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY products_select_all ON public.products FOR SELECT USING (true);
CREATE POLICY products_insert_all ON public.products FOR INSERT WITH CHECK (true);
CREATE POLICY products_update_all ON public.products FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY products_delete_all ON public.products FOR DELETE USING (true);

-- INVOICES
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
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO authenticated, anon;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY invoices_select_all ON public.invoices FOR SELECT USING (true);
CREATE POLICY invoices_insert_all ON public.invoices FOR INSERT WITH CHECK (true);
CREATE POLICY invoices_update_all ON public.invoices FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY invoices_delete_all ON public.invoices FOR DELETE USING (true);

-- INVOICE ITEMS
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
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items TO authenticated, anon;
GRANT ALL ON public.invoice_items TO service_role;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY invoice_items_select_all ON public.invoice_items FOR SELECT USING (true);
CREATE POLICY invoice_items_insert_all ON public.invoice_items FOR INSERT WITH CHECK (true);
CREATE POLICY invoice_items_update_all ON public.invoice_items FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY invoice_items_delete_all ON public.invoice_items FOR DELETE USING (true);

-- updated_at trigger fn (reuse existing pattern)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER invoices_set_updated_at BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- STOCK ADJUSTMENT: decrement on insert of an item on an active invoice, restore on delete
CREATE OR REPLACE FUNCTION public.invoice_items_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  inv_status text;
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
CREATE TRIGGER invoice_items_stock_adjust_trg
AFTER INSERT OR DELETE ON public.invoice_items
FOR EACH ROW EXECUTE FUNCTION public.invoice_items_stock_adjust();

-- When an invoice is cancelled, restore stock for its items
CREATE OR REPLACE FUNCTION public.invoices_status_stock_adjust()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status IN ('cancelled') AND OLD.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p
        SET stock_quantity = stock_quantity + i.quantity
        FROM public.invoice_items i
        WHERE i.invoice_id = NEW.id AND i.product_id = p.id;
    ELSIF OLD.status IN ('cancelled','draft') AND NEW.status NOT IN ('cancelled','draft') THEN
      UPDATE public.products p
        SET stock_quantity = stock_quantity - i.quantity
        FROM public.invoice_items i
        WHERE i.invoice_id = NEW.id AND i.product_id = p.id;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER invoices_status_stock_adjust_trg
AFTER UPDATE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.invoices_status_stock_adjust();

CREATE INDEX invoices_company_date_idx ON public.invoices(company_id, invoice_date DESC);
CREATE INDEX invoice_items_invoice_idx ON public.invoice_items(invoice_id);
CREATE INDEX products_company_idx ON public.products(company_id);
