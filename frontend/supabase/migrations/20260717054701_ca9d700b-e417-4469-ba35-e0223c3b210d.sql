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

CREATE UNIQUE INDEX customers_company_name_unique
  ON public.customers (company_id, lower(name))
  WHERE deleted_at IS NULL;

CREATE INDEX customers_company_idx ON public.customers (company_id) WHERE deleted_at IS NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO anon, authenticated;
GRANT ALL ON public.customers TO service_role;

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY customers_select_all ON public.customers FOR SELECT USING (true);
CREATE POLICY customers_insert_all ON public.customers FOR INSERT WITH CHECK (true);
CREATE POLICY customers_update_all ON public.customers FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY customers_delete_all ON public.customers FOR DELETE USING (true);

CREATE TRIGGER customers_set_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.company_settings_set_updated_at();