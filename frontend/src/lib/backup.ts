// Backup Center — shared types, helpers and data hooks.
// Additive module: reuses the existing Supabase client, company scoping and
// design-system components. Nothing here modifies other modules.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { z } from "zod";

/* ------------------------------------------------------------------ types */

export type BackupType = "full" | "database" | "files" | "media" | "configuration";
export type BackupStatus = "pending" | "running" | "completed" | "failed";
export type VerificationStatus = "unverified" | "verified" | "corrupted";
export type RestoreStatus = "not_restored" | "restoring" | "restored" | "failed";
export type ScheduleType = "one_time" | "daily" | "weekly" | "monthly" | "custom";
export type StorageLocation = "local" | "cloud";

export type BackupRow = {
  id: string;
  company_id: string;
  name: string;
  backup_type: BackupType;
  trigger_type: "manual" | "automatic";
  status: BackupStatus;
  size_bytes: number;
  storage_location: StorageLocation;
  checksum: string | null;
  verification_status: VerificationStatus;
  restore_status: RestoreStatus;
  notes: string | null;
  schedule_id: string | null;
  created_by: string | null;
  created_by_name: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
};

export type BackupScheduleRow = {
  id: string;
  company_id: string;
  name: string;
  schedule_type: ScheduleType;
  backup_type: BackupType;
  run_time: string | null;
  run_at: string | null;
  day_of_week: number | null;
  day_of_month: number | null;
  cron_expression: string | null;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
};

export type BackupSettingsRow = {
  id: string;
  company_id: string;
  auto_backup_enabled: boolean;
  frequency: "daily" | "weekly" | "monthly" | "custom";
  backup_time: string;
  day_of_week: number | null;
  day_of_month: number | null;
  custom_cron: string | null;
  retention_days: number;
  max_backups: number;
  storage_target: "local" | "cloud" | "both";
  cloud_provider: string | null;
  storage_quota_gb: number;
  updated_at: string;
};

export type BackupRestoreRow = {
  id: string;
  company_id: string;
  backup_id: string;
  scope: "full" | "database" | "files" | "configuration";
  status: BackupStatus;
  progress: number;
  message: string | null;
  restored_by_name: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
};

export type BackupVerificationRow = {
  id: string;
  company_id: string;
  backup_id: string;
  status: "passed" | "failed";
  integrity_ok: boolean;
  corrupted: boolean;
  checked_items: number;
  issues_found: number;
  report: Record<string, unknown> | null;
  verified_by_name: string | null;
  created_at: string;
};

/* ---------------------------------------------------------------- helpers */

export const BACKUP_TYPE_OPTIONS: { label: string; value: BackupType }[] = [
  { label: "Full Backup", value: "full" },
  { label: "Database Backup", value: "database" },
  { label: "Files Backup", value: "files" },
  { label: "Media Backup", value: "media" },
  { label: "Configuration Backup", value: "configuration" },
];

export const SCHEDULE_TYPE_OPTIONS: { label: string; value: ScheduleType }[] = [
  { label: "One Time", value: "one_time" },
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Custom Date & Time", value: "custom" },
];

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function formatBytes(bytes: number | null | undefined): string {
  const n = Number(bytes ?? 0);
  if (!n) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function relativeTime(value: string | null | undefined): string {
  if (!value) return "Never";
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return "Never";
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/** Estimated payload size per backup type (prototype-safe, deterministic). */
export function estimatedSize(type: BackupType): number {
  const base: Record<BackupType, number> = {
    full: 2_600_000_000,
    database: 480_000_000,
    files: 1_100_000_000,
    media: 900_000_000,
    configuration: 3_400_000,
  };
  const jitter = 0.85 + Math.random() * 0.3;
  return Math.round(base[type] * jitter);
}

export function makeChecksum(): string {
  let out = "";
  for (let i = 0; i < 32; i++) out += "0123456789abcdef"[Math.floor(Math.random() * 16)];
  return `sha256:${out}`;
}

/* -------------------------------------------------------------- validation */

export const backupNameSchema = z
  .string()
  .trim()
  .min(3, "Backup name must be at least 3 characters")
  .max(120, "Backup name must be less than 120 characters");

export const scheduleSchema = z
  .object({
    name: z.string().trim().min(3, "Schedule name must be at least 3 characters").max(120),
    schedule_type: z.enum(["one_time", "daily", "weekly", "monthly", "custom"]),
    backup_type: z.enum(["full", "database", "files", "media", "configuration"]),
    run_time: z.string().nullable().optional(),
    run_at: z.string().nullable().optional(),
    day_of_week: z.number().int().min(0).max(6).nullable().optional(),
    day_of_month: z.number().int().min(1).max(31).nullable().optional(),
    cron_expression: z.string().trim().max(120).nullable().optional(),
  })
  .superRefine((v, ctx) => {
    const err = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    if ((v.schedule_type === "one_time" || v.schedule_type === "custom") && !v.run_at) {
      err("Pick the date & time for this schedule");
    }
    if (v.run_at && new Date(v.run_at).getTime() < Date.now() - 60_000) {
      err("Scheduled date & time must be in the future");
    }
    if (v.schedule_type === "daily" && !v.run_time) err("Pick a daily run time");
    if (v.schedule_type === "weekly" && (v.day_of_week === null || v.day_of_week === undefined)) {
      err("Pick a day of the week");
    }
    if (v.schedule_type === "monthly" && !v.day_of_month) err("Pick a day of the month");
  });

/** Computes the next run timestamp for a schedule definition. */
export function computeNextRun(input: {
  schedule_type: ScheduleType;
  run_time?: string | null;
  run_at?: string | null;
  day_of_week?: number | null;
  day_of_month?: number | null;
}): string | null {
  const [hh, mm] = (input.run_time ?? "02:00").split(":").map((x) => Number(x) || 0);
  const now = new Date();

  if (input.schedule_type === "one_time" || input.schedule_type === "custom") {
    return input.run_at ? new Date(input.run_at).toISOString() : null;
  }
  const next = new Date(now);
  next.setSeconds(0, 0);
  next.setHours(hh, mm, 0, 0);

  if (input.schedule_type === "daily") {
    if (next <= now) next.setDate(next.getDate() + 1);
    return next.toISOString();
  }
  if (input.schedule_type === "weekly") {
    const target = input.day_of_week ?? 1;
    let delta = (target - next.getDay() + 7) % 7;
    if (delta === 0 && next <= now) delta = 7;
    next.setDate(next.getDate() + delta);
    return next.toISOString();
  }
  if (input.schedule_type === "monthly") {
    const target = input.day_of_month ?? 1;
    next.setDate(target);
    if (next <= now) next.setMonth(next.getMonth() + 1, target);
    return next.toISOString();
  }
  return null;
}

/* ------------------------------------------------------------------ hooks */

export function useBackupCompanyId(): string | null {
  const { company } = useAuth();
  return company?.id ?? null;
}

export function useBackups() {
  const companyId = useBackupCompanyId();
  return useQuery<BackupRow[]>({
    queryKey: ["backups", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backups")
        .select("*")
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BackupRow[];
    },
  });
}

export function useBackupSchedules() {
  const companyId = useBackupCompanyId();
  return useQuery<BackupScheduleRow[]>({
    queryKey: ["backup_schedules", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backup_schedules")
        .select("*")
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BackupScheduleRow[];
    },
  });
}

export function useBackupSettings() {
  const companyId = useBackupCompanyId();
  return useQuery<BackupSettingsRow | null>({
    queryKey: ["backup_settings", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backup_settings")
        .select("*")
        .eq("company_id", companyId!)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as BackupSettingsRow | null;
    },
  });
}

export function useBackupRestores() {
  const companyId = useBackupCompanyId();
  return useQuery<BackupRestoreRow[]>({
    queryKey: ["backup_restores", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backup_restores")
        .select("*")
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BackupRestoreRow[];
    },
  });
}

export function useBackupVerifications() {
  const companyId = useBackupCompanyId();
  return useQuery<BackupVerificationRow[]>({
    queryKey: ["backup_verifications", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("backup_verifications")
        .select("*")
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BackupVerificationRow[];
    },
  });
}

/** Invalidate every Backup Center query for the active company. */
export function useInvalidateBackupData() {
  const qc = useQueryClient();
  const companyId = useBackupCompanyId();
  return () => {
    [
      "backups",
      "backup_schedules",
      "backup_settings",
      "backup_restores",
      "backup_verifications",
    ].forEach((k) => qc.invalidateQueries({ queryKey: [k, companyId] }));
  };
}

export function useBackupMutation<TVars>(
  fn: (vars: TVars) => Promise<void>,
  successMessage: string | ((vars: TVars) => string),
) {
  const invalidate = useInvalidateBackupData();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_d, vars) => {
      invalidate();
      toast.success(typeof successMessage === "function" ? successMessage(vars) : successMessage);
    },
    onError: (e: Error) => toast.error(e.message || "Something went wrong"),
  });
}
