
-- =========================================
-- ERP Phase 2: Masters + Transactions schema
-- =========================================

-- Helper: updated_at trigger reuse (already exists as public.set_updated_at)

-- ---------- Masters ----------
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories company members read"   ON public.categories FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "categories company members write"  ON public.categories FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "categories company members update" ON public.categories FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "categories company members delete" ON public.categories FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.categories (company_id);
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.brands TO authenticated;
GRANT ALL ON public.brands TO service_role;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "brands read"   ON public.brands FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "brands insert" ON public.brands FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "brands update" ON public.brands FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "brands delete" ON public.brands FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.brands (company_id);
CREATE TRIGGER trg_brands_updated_at BEFORE UPDATE ON public.brands FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  symbol text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.units TO authenticated;
GRANT ALL ON public.units TO service_role;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "units read"   ON public.units FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "units insert" ON public.units FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "units update" ON public.units FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "units delete" ON public.units FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.units (company_id);
CREATE TRIGGER trg_units_updated_at BEFORE UPDATE ON public.units FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  name text NOT NULL,
  code text,
  address text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.warehouses TO authenticated;
GRANT ALL ON public.warehouses TO service_role;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "warehouses read"   ON public.warehouses FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "warehouses insert" ON public.warehouses FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "warehouses update" ON public.warehouses FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "warehouses delete" ON public.warehouses FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.warehouses (company_id);
CREATE TRIGGER trg_warehouses_updated_at BEFORE UPDATE ON public.warehouses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  gstin text,
  type text NOT NULL DEFAULT 'retail', -- retail | b2b | wholesale
  billing_address text,
  city text,
  state text,
  pincode text,
  credit_limit numeric(14,2) NOT NULL DEFAULT 0,
  opening_balance numeric(14,2) NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "customers read"   ON public.customers FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "customers insert" ON public.customers FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "customers update" ON public.customers FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "customers delete" ON public.customers FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.customers (company_id);
CREATE INDEX ON public.customers (company_id, name);
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  gstin text,
  address text,
  city text,
  state text,
  pincode text,
  opening_balance numeric(14,2) NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.suppliers TO authenticated;
GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "suppliers read"   ON public.suppliers FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "suppliers insert" ON public.suppliers FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "suppliers update" ON public.suppliers FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "suppliers delete" ON public.suppliers FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.suppliers (company_id);
CREATE INDEX ON public.suppliers (company_id, name);
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  brand_id uuid REFERENCES public.brands(id) ON DELETE SET NULL,
  unit_id uuid REFERENCES public.units(id) ON DELETE SET NULL,
  name text NOT NULL,
  sku text NOT NULL,
  barcode text,
  hsn_code text,
  gst_rate numeric(5,2) NOT NULL DEFAULT 0,
  cost_price numeric(14,2) NOT NULL DEFAULT 0,
  selling_price numeric(14,2) NOT NULL DEFAULT 0,
  mrp numeric(14,2),
  reorder_level numeric(14,3) NOT NULL DEFAULT 0,
  image_url text,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, sku)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products read"   ON public.products FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "products insert" ON public.products FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "products update" ON public.products FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "products delete" ON public.products FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.products (company_id);
CREATE INDEX ON public.products (company_id, name);
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Transactions ----------
CREATE TABLE public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  invoice_no text NOT NULL,
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'draft', -- draft | posted | paid | partial | cancelled
  subtotal numeric(14,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, invoice_no)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sales TO authenticated;
GRANT ALL ON public.sales TO service_role;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sales read"   ON public.sales FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "sales insert" ON public.sales FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "sales update" ON public.sales FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "sales delete" ON public.sales FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.sales (company_id, invoice_date DESC);
CREATE INDEX ON public.sales (company_id, customer_id);
CREATE TRIGGER trg_sales_updated_at BEFORE UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  description text,
  quantity numeric(14,3) NOT NULL DEFAULT 1,
  unit_price numeric(14,2) NOT NULL DEFAULT 0,
  discount numeric(14,2) NOT NULL DEFAULT 0,
  tax_rate numeric(5,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  line_total numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sale_items TO authenticated;
GRANT ALL ON public.sale_items TO service_role;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sale_items read" ON public.sale_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.sales s WHERE s.id = sale_id AND public.is_member_of(s.company_id)));
CREATE POLICY "sale_items write" ON public.sale_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.sales s WHERE s.id = sale_id AND public.is_member_of(s.company_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.sales s WHERE s.id = sale_id AND public.is_member_of(s.company_id)));
CREATE INDEX ON public.sale_items (sale_id);
CREATE INDEX ON public.sale_items (product_id);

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
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, bill_no)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.purchases TO authenticated;
GRANT ALL ON public.purchases TO service_role;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "purchases read"   ON public.purchases FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "purchases insert" ON public.purchases FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "purchases update" ON public.purchases FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "purchases delete" ON public.purchases FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.purchases (company_id, bill_date DESC);
CREATE INDEX ON public.purchases (company_id, supplier_id);
CREATE TRIGGER trg_purchases_updated_at BEFORE UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.purchase_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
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
CREATE POLICY "purchase_items read" ON public.purchase_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.purchases p WHERE p.id = purchase_id AND public.is_member_of(p.company_id)));
CREATE POLICY "purchase_items write" ON public.purchase_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.purchases p WHERE p.id = purchase_id AND public.is_member_of(p.company_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.purchases p WHERE p.id = purchase_id AND public.is_member_of(p.company_id)));
CREATE INDEX ON public.purchase_items (purchase_id);
CREATE INDEX ON public.purchase_items (product_id);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  direction text NOT NULL, -- 'in' (from customer) | 'out' (to supplier)
  method text NOT NULL DEFAULT 'cash', -- cash | bank | upi | card | cheque
  reference_no text,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  sale_id uuid REFERENCES public.sales(id) ON DELETE SET NULL,
  purchase_id uuid REFERENCES public.purchases(id) ON DELETE SET NULL,
  amount numeric(14,2) NOT NULL,
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payments read"   ON public.payments FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "payments insert" ON public.payments FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "payments update" ON public.payments FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "payments delete" ON public.payments FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.payments (company_id, payment_date DESC);
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  category text,
  description text,
  amount numeric(14,2) NOT NULL,
  payment_method text NOT NULL DEFAULT 'cash',
  reference_no text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;
GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "expenses read"   ON public.expenses FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "expenses insert" ON public.expenses FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "expenses update" ON public.expenses FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "expenses delete" ON public.expenses FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.expenses (company_id, expense_date DESC);
CREATE TRIGGER trg_expenses_updated_at BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Stock ----------
CREATE TABLE public.stock (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity numeric(14,3) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (warehouse_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock TO authenticated;
GRANT ALL ON public.stock TO service_role;
ALTER TABLE public.stock ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock read"   ON public.stock FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "stock insert" ON public.stock FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "stock update" ON public.stock FOR UPDATE TO authenticated USING (public.is_member_of(company_id)) WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "stock delete" ON public.stock FOR DELETE TO authenticated USING (public.is_member_of(company_id));
CREATE INDEX ON public.stock (company_id, product_id);
CREATE TRIGGER trg_stock_updated_at BEFORE UPDATE ON public.stock FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  movement_type text NOT NULL, -- purchase | sale | adjustment | transfer_in | transfer_out | return
  reference_type text,          -- sale | purchase | adjustment
  reference_id uuid,
  quantity numeric(14,3) NOT NULL, -- positive in, negative out
  unit_cost numeric(14,2),
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_movements TO authenticated;
GRANT ALL ON public.stock_movements TO service_role;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stock_movements read"   ON public.stock_movements FOR SELECT TO authenticated USING (public.is_member_of(company_id));
CREATE POLICY "stock_movements insert" ON public.stock_movements FOR INSERT TO authenticated WITH CHECK (public.is_member_of(company_id));
CREATE INDEX ON public.stock_movements (company_id, created_at DESC);
CREATE INDEX ON public.stock_movements (product_id);

-- ---------- Notifications ----------
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE, -- null = broadcast to whole company
  type text NOT NULL DEFAULT 'info', -- info | success | warning | error
  title text NOT NULL,
  message text,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications read" ON public.notifications FOR SELECT TO authenticated
  USING (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid()));
CREATE POLICY "notifications insert" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "notifications update own" ON public.notifications FOR UPDATE TO authenticated
  USING (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid()))
  WITH CHECK (public.is_member_of(company_id));
CREATE POLICY "notifications delete own" ON public.notifications FOR DELETE TO authenticated
  USING (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid()));
CREATE INDEX ON public.notifications (company_id, user_id, created_at DESC);

-- ---------- Audit Logs ----------
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,       -- login | logout | create | update | delete | approve | reject | print | export
  entity_type text,           -- customers | sales | ...
  entity_id uuid,
  ip_address inet,
  user_agent text,
  details jsonb,
  severity text NOT NULL DEFAULT 'info', -- info | warn | ok | error
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_logs read admins" ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_member_of(company_id) AND public.company_role(company_id) IN ('owner','admin'));
CREATE POLICY "audit_logs insert self" ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_member_of(company_id) AND (user_id IS NULL OR user_id = auth.uid()));
CREATE INDEX ON public.audit_logs (company_id, created_at DESC);

-- ---------- Storage bucket for company/product/document assets ----------
-- (Bucket creation happens via storage_create_bucket tool; policies below assume bucket 'erp-files')
