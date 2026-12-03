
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

GRANT SELECT, INSERT, UPDATE, DELETE ON public.role_permissions TO authenticated, anon;
GRANT ALL ON public.role_permissions TO service_role;

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "prototype read role_permissions" ON public.role_permissions FOR SELECT USING (true);
CREATE POLICY "prototype insert role_permissions" ON public.role_permissions FOR INSERT WITH CHECK (true);
CREATE POLICY "prototype update role_permissions" ON public.role_permissions FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "prototype delete role_permissions" ON public.role_permissions FOR DELETE USING (true);

CREATE TRIGGER role_permissions_set_updated_at
  BEFORE UPDATE ON public.role_permissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
