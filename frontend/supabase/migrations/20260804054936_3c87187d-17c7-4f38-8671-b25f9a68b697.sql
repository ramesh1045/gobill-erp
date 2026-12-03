ALTER TABLE public.branches
  ADD COLUMN IF NOT EXISTS mobile text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS gst_number text,
  ADD COLUMN IF NOT EXISTS warehouse text,
  ADD COLUMN IF NOT EXISTS branch_manager text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';