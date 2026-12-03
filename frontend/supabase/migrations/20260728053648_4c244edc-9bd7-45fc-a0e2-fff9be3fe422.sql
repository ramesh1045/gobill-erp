-- ===============================
-- Backup Center module (additive)
-- ===============================

CREATE TABLE public.backup_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL UNIQUE,
  auto_backup_enabled boolean NOT NULL DEFAULT false,
  frequency text NOT NULL DEFAULT 'daily',
  backup_time text NOT NULL DEFAULT '02:00',
  day_of_week int,
  day_of_month int,
  custom_cron text,
  retention_days int NOT NULL DEFAULT 30,
  max_backups int NOT NULL DEFAULT 50,
  storage_target text NOT NULL DEFAULT 'cloud',
  cloud_provider text,
  storage_quota_gb numeric NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_settings TO anon, authenticated;
GRANT ALL ON public.backup_settings TO service_role;
ALTER TABLE public.backup_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY backup_settings_select ON public.backup_settings FOR SELECT USING (true);
CREATE POLICY backup_settings_insert ON public.backup_settings FOR INSERT WITH CHECK (true);
CREATE POLICY backup_settings_update ON public.backup_settings FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY backup_settings_delete ON public.backup_settings FOR DELETE USING (true);
CREATE TRIGGER backup_settings_set_updated_at BEFORE UPDATE ON public.backup_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.backup_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  name text NOT NULL,
  schedule_type text NOT NULL DEFAULT 'daily',
  backup_type text NOT NULL DEFAULT 'full',
  run_time text,
  run_at timestamptz,
  day_of_week int,
  day_of_month int,
  cron_expression text,
  is_active boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  next_run_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX backup_schedules_company_name_unique ON public.backup_schedules (company_id, lower(name));
CREATE INDEX backup_schedules_company_idx ON public.backup_schedules (company_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_schedules TO anon, authenticated;
GRANT ALL ON public.backup_schedules TO service_role;
ALTER TABLE public.backup_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY backup_schedules_select ON public.backup_schedules FOR SELECT USING (true);
CREATE POLICY backup_schedules_insert ON public.backup_schedules FOR INSERT WITH CHECK (true);
CREATE POLICY backup_schedules_update ON public.backup_schedules FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY backup_schedules_delete ON public.backup_schedules FOR DELETE USING (true);
CREATE TRIGGER backup_schedules_set_updated_at BEFORE UPDATE ON public.backup_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  name text NOT NULL,
  backup_type text NOT NULL DEFAULT 'full',
  trigger_type text NOT NULL DEFAULT 'manual',
  status text NOT NULL DEFAULT 'pending',
  size_bytes bigint NOT NULL DEFAULT 0,
  storage_location text NOT NULL DEFAULT 'cloud',
  checksum text,
  verification_status text NOT NULL DEFAULT 'unverified',
  restore_status text NOT NULL DEFAULT 'not_restored',
  notes text,
  schedule_id uuid REFERENCES public.backup_schedules(id) ON DELETE SET NULL,
  created_by uuid,
  created_by_name text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX backups_company_name_unique ON public.backups (company_id, lower(name));
CREATE INDEX backups_company_created_idx ON public.backups (company_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backups TO anon, authenticated;
GRANT ALL ON public.backups TO service_role;
ALTER TABLE public.backups ENABLE ROW LEVEL SECURITY;
CREATE POLICY backups_select ON public.backups FOR SELECT USING (true);
CREATE POLICY backups_insert ON public.backups FOR INSERT WITH CHECK (true);
CREATE POLICY backups_update ON public.backups FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY backups_delete ON public.backups FOR DELETE USING (true);
CREATE TRIGGER backups_set_updated_at BEFORE UPDATE ON public.backups FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.backup_restores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  backup_id uuid NOT NULL REFERENCES public.backups(id) ON DELETE CASCADE,
  scope text NOT NULL DEFAULT 'full',
  status text NOT NULL DEFAULT 'pending',
  progress int NOT NULL DEFAULT 0,
  message text,
  restored_by uuid,
  restored_by_name text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX backup_restores_company_idx ON public.backup_restores (company_id, created_at DESC);
CREATE INDEX backup_restores_backup_idx ON public.backup_restores (backup_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_restores TO anon, authenticated;
GRANT ALL ON public.backup_restores TO service_role;
ALTER TABLE public.backup_restores ENABLE ROW LEVEL SECURITY;
CREATE POLICY backup_restores_select ON public.backup_restores FOR SELECT USING (true);
CREATE POLICY backup_restores_insert ON public.backup_restores FOR INSERT WITH CHECK (true);
CREATE POLICY backup_restores_update ON public.backup_restores FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY backup_restores_delete ON public.backup_restores FOR DELETE USING (true);
CREATE TRIGGER backup_restores_set_updated_at BEFORE UPDATE ON public.backup_restores FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.backup_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  backup_id uuid NOT NULL REFERENCES public.backups(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'passed',
  integrity_ok boolean NOT NULL DEFAULT true,
  corrupted boolean NOT NULL DEFAULT false,
  checked_items int NOT NULL DEFAULT 0,
  issues_found int NOT NULL DEFAULT 0,
  report jsonb,
  verified_by uuid,
  verified_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX backup_verifications_company_idx ON public.backup_verifications (company_id, created_at DESC);
CREATE INDEX backup_verifications_backup_idx ON public.backup_verifications (backup_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_verifications TO anon, authenticated;
GRANT ALL ON public.backup_verifications TO service_role;
ALTER TABLE public.backup_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY backup_verifications_select ON public.backup_verifications FOR SELECT USING (true);
CREATE POLICY backup_verifications_insert ON public.backup_verifications FOR INSERT WITH CHECK (true);
CREATE POLICY backup_verifications_update ON public.backup_verifications FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY backup_verifications_delete ON public.backup_verifications FOR DELETE USING (true);