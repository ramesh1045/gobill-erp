-- Lock down the prototype policies.
--
-- Earlier migrations (e.g. 20260804054830) opened these tables to the
-- `anon` role with USING (true): anyone holding the public key could read,
-- change or delete every row. This migration removes those policies and
-- only lets signed-in members of a company touch that company's rows.
--
-- Effect on the current frontend: it still signs in with demo accounts
-- (not Supabase Auth), so these tables will read as empty until real
-- sign-in is wired up. That is intended: no data is better than open data.

DO $$
DECLARE
  t text;
  p record;
  parent record;
  child_tables jsonb := '{
    "invoice_items":  {"parent": "invoices",  "fk": "invoice_id"},
    "purchase_items": {"parent": "purchases", "fk": "purchase_id"},
    "sale_items":     {"parent": "sales",     "fk": "sale_id"}
  }';
  member_check text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'app_users','audit_logs','backup_restores','backup_schedules','backup_settings',
    'backup_verifications','backups','branches','company_settings','customers',
    'expenses','invoice_items','invoices','notifications','payments','products',
    'purchase_items','purchases','role_permissions','sale_items','sales','stock',
    'stock_movements','suppliers','warehouses'
  ]
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      CONTINUE;
    END IF;

    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = t AND column_name = 'company_id'
    ) THEN
      member_check := 'public.is_member_of(company_id)';
    ELSIF child_tables ? t THEN
      SELECT child_tables -> t ->> 'parent' AS parent_table, child_tables -> t ->> 'fk' AS fk INTO parent;
      member_check := format(
        'EXISTS (SELECT 1 FROM public.%I x WHERE x.id = %I AND public.is_member_of(x.company_id))',
        parent.parent_table, parent.fk
      );
    ELSE
      RAISE NOTICE 'Skipping %: no company_id column, table stays closed to clients', t;
      CONTINUE;
    END IF;

    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (%s)', t || '_member_select', t, member_check);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (%s)', t || '_member_insert', t, member_check);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (%s) WITH CHECK (%s)', t || '_member_update', t, member_check, member_check);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (%s)', t || '_member_delete', t, member_check);
  END LOOP;
END $$;
