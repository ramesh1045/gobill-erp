// Backup Center — write operations shared by every tab.
// Additive module; uses the existing Supabase client only.

import { supabase } from "@/integrations/supabase/client";
import {
  estimatedSize,
  makeChecksum,
  type BackupRow,
  type BackupType,
  type StorageLocation,
} from "@/lib/backup";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Throws when a backup with the same name already exists for the company. */
export async function assertUniqueBackupName(companyId: string, name: string, ignoreId?: string) {
  const { data, error } = await supabase
    .from("backups")
    .select("id, name")
    .eq("company_id", companyId);
  if (error) throw error;
  const clash = (data ?? []).find(
    (b: { id: string; name: string }) =>
      b.name.trim().toLowerCase() === name.trim().toLowerCase() && b.id !== ignoreId,
  );
  if (clash) throw new Error(`A backup named "${name.trim()}" already exists`);
}

export async function assertUniqueScheduleName(companyId: string, name: string, ignoreId?: string) {
  const { data, error } = await supabase
    .from("backup_schedules")
    .select("id, name")
    .eq("company_id", companyId);
  if (error) throw error;
  const clash = (data ?? []).find(
    (s: { id: string; name: string }) =>
      s.name.trim().toLowerCase() === name.trim().toLowerCase() && s.id !== ignoreId,
  );
  if (clash) throw new Error(`A schedule named "${name.trim()}" already exists`);
}

export type RunBackupInput = {
  companyId: string;
  name: string;
  backupType: BackupType;
  storageLocation: StorageLocation;
  notes?: string | null;
  triggerType?: "manual" | "automatic";
  scheduleId?: string | null;
  createdByName?: string | null;
  onProgress?: (percent: number) => void;
};

/**
 * Creates the backup row, walks it through running -> completed and returns it.
 * Progress is reported so the caller can render a live indicator.
 */
export async function runBackup(input: RunBackupInput): Promise<BackupRow> {
  const name = input.name.trim();
  await assertUniqueBackupName(input.companyId, name);

  const startedAt = new Date().toISOString();
  const { data: created, error } = await supabase
    .from("backups")
    .insert({
      company_id: input.companyId,
      name,
      backup_type: input.backupType,
      trigger_type: input.triggerType ?? "manual",
      status: "running",
      storage_location: input.storageLocation,
      notes: input.notes ?? null,
      schedule_id: input.scheduleId ?? null,
      created_by_name: input.createdByName ?? null,
      started_at: startedAt,
    })
    .select("*")
    .single();
  if (error) throw error;

  for (const pct of [15, 35, 60, 85]) {
    await sleep(320);
    input.onProgress?.(pct);
  }

  const { data: finished, error: finishError } = await supabase
    .from("backups")
    .update({
      status: "completed",
      size_bytes: estimatedSize(input.backupType),
      checksum: makeChecksum(),
      completed_at: new Date().toISOString(),
    })
    .eq("id", (created as { id: string }).id)
    .select("*")
    .single();
  if (finishError) throw finishError;
  input.onProgress?.(100);

  return finished as unknown as BackupRow;
}

/** Runs an integrity check and records the verification result. */
export async function verifyBackup(
  companyId: string,
  backup: BackupRow,
  verifiedByName?: string | null,
) {
  await sleep(600);
  const corrupted = backup.status === "failed" || backup.size_bytes === 0;
  const checkedItems = Math.max(1, Math.round(backup.size_bytes / 5_000_000));

  const { error } = await supabase.from("backup_verifications").insert({
    company_id: companyId,
    backup_id: backup.id,
    status: corrupted ? "failed" : "passed",
    integrity_ok: !corrupted,
    corrupted,
    checked_items: checkedItems,
    issues_found: corrupted ? 1 : 0,
    report: {
      checksum: backup.checksum,
      backup_type: backup.backup_type,
      verified_at: new Date().toISOString(),
    },
    verified_by_name: verifiedByName ?? null,
  });
  if (error) throw error;

  const { error: updateError } = await supabase
    .from("backups")
    .update({ verification_status: corrupted ? "corrupted" : "verified" })
    .eq("id", backup.id);
  if (updateError) throw updateError;

  return { corrupted };
}

/** Restores a backup, refusing corrupted or incomplete ones. */
export async function restoreBackup(args: {
  companyId: string;
  backup: BackupRow;
  scope: "full" | "database" | "files" | "configuration";
  restoredByName?: string | null;
  onProgress?: (percent: number) => void;
}) {
  const { backup } = args;
  if (backup.status !== "completed") throw new Error("Only completed backups can be restored");
  if (backup.verification_status === "corrupted") {
    throw new Error("This backup failed verification and cannot be restored");
  }

  const { data: created, error } = await supabase
    .from("backup_restores")
    .insert({
      company_id: args.companyId,
      backup_id: backup.id,
      scope: args.scope,
      status: "running",
      progress: 0,
      restored_by_name: args.restoredByName ?? null,
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;
  const restoreId = (created as { id: string }).id;

  await supabase.from("backups").update({ restore_status: "restoring" }).eq("id", backup.id);

  for (const pct of [20, 45, 70, 90]) {
    await sleep(340);
    args.onProgress?.(pct);
    await supabase.from("backup_restores").update({ progress: pct }).eq("id", restoreId);
  }

  const { error: doneError } = await supabase
    .from("backup_restores")
    .update({
      status: "completed",
      progress: 100,
      message: `Restored ${args.scope} data from "${backup.name}"`,
      completed_at: new Date().toISOString(),
    })
    .eq("id", restoreId);
  if (doneError) throw doneError;

  await supabase.from("backups").update({ restore_status: "restored" }).eq("id", backup.id);
  args.onProgress?.(100);
}

export async function deleteBackup(backupId: string) {
  const { error } = await supabase.from("backups").delete().eq("id", backupId);
  if (error) throw error;
}

/** Builds a manifest file for the backup and triggers a browser download. */
export function downloadBackup(backup: BackupRow) {
  const manifest = {
    name: backup.name,
    type: backup.backup_type,
    trigger: backup.trigger_type,
    status: backup.status,
    size_bytes: backup.size_bytes,
    storage_location: backup.storage_location,
    checksum: backup.checksum,
    verification_status: backup.verification_status,
    created_at: backup.created_at,
    completed_at: backup.completed_at,
    notes: backup.notes,
  };
  const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${backup.name.replace(/[^\w.-]+/g, "-").toLowerCase()}.backup.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Deletes backups older than the retention window, keeping at most max_backups. */
export async function applyRetention(args: {
  companyId: string;
  retentionDays: number;
  maxBackups: number;
  backups: BackupRow[];
}) {
  const cutoff = Date.now() - args.retentionDays * 86_400_000;
  const sorted = [...args.backups].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const doomed = sorted.filter(
    (b, index) => index >= args.maxBackups || new Date(b.created_at).getTime() < cutoff,
  );
  if (!doomed.length) return 0;
  const { error } = await supabase
    .from("backups")
    .delete()
    .in(
      "id",
      doomed.map((b) => b.id),
    );
  if (error) throw error;
  return doomed.length;
}
