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

GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_settings TO authenticated;
GRANT ALL ON public.company_settings TO service_role;

ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cs_select_all" ON public.company_settings FOR SELECT USING (true);
CREATE POLICY "cs_insert_all" ON public.company_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "cs_update_all" ON public.company_settings FOR UPDATE USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.company_settings_set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER company_settings_set_updated_at
BEFORE UPDATE ON public.company_settings
FOR EACH ROW EXECUTE FUNCTION public.company_settings_set_updated_at();

INSERT INTO public.company_settings (company_id, name, legal_name, gstin, state, city, currency)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'GoBill Demo Pvt Ltd',
  'GoBill Demo Private Limited',
  '27AAACG1234F1Z5',
  'Maharashtra',
  'Mumbai',
  'INR'
);

CREATE POLICY "logos_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'company-logos');
CREATE POLICY "logos_public_write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'company-logos');
CREATE POLICY "logos_public_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'company-logos') WITH CHECK (bucket_id = 'company-logos');
CREATE POLICY "logos_public_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'company-logos');

DROP TABLE IF EXISTS public.customers CASCADE;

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