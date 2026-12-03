// Backup Center — Dashboard tab (overview KPIs, storage usage, recent activity).

import { useMemo } from "react";
import { DataCard, KpiCard } from "@/components/app/parts";
import { Progress } from "@/components/ui/progress";
import { BackupStatusBadge, EmptyState, LoadingRows, TypeBadge, VerificationBadge } from "./shared";
import {
  formatBytes,
  formatDateTime,
  relativeTime,
  useBackupRestores,
  useBackupSchedules,
  useBackupSettings,
  useBackups,
} from "@/lib/backup";

export function BackupDashboardTab() {
  const { data: backups = [], isLoading } = useBackups();
  const { data: schedules = [] } = useBackupSchedules();
  const { data: settings } = useBackupSettings();
  const { data: restores = [] } = useBackupRestores();

  const stats = useMemo(() => {
    const completed = backups.filter((b) => b.status === "completed");
    const failed = backups.filter((b) => b.status === "failed");
    const totalSize = completed.reduce((sum, b) => sum + Number(b.size_bytes || 0), 0);
    const last = completed[0] ?? backups[0] ?? null;
    const quotaBytes = Number(settings?.storage_quota_gb ?? 100) * 1024 ** 3;
    const nextRun = schedules
      .filter((s) => s.is_active && s.next_run_at)
      .map((s) => s.next_run_at as string)
      .sort()[0];
    return {
      completed,
      failed,
      totalSize,
      last,
      quotaBytes,
      usedPercent: quotaBytes ? Math.min(100, Math.round((totalSize / quotaBytes) * 100)) : 0,
      nextRun,
      verified: backups.filter((b) => b.verification_status === "verified").length,
    };
  }, [backups, schedules, settings]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Last backup"
          value={relativeTime(stats.last?.completed_at ?? stats.last?.created_at)}
          i={0}
        />
        <KpiCard label="Total backups" value={String(backups.length)} i={1} />
        <KpiCard label="Storage used" value={formatBytes(stats.totalSize)} i={2} />
        <KpiCard label="Failed backups" value={String(stats.failed.length)} i={3} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="p-5 lg:col-span-2">
          <div className="font-semibold">Storage usage</div>
          <div className="mt-1 text-sm text-muted-foreground">
            {formatBytes(stats.totalSize)} of {settings?.storage_quota_gb ?? 100} GB quota
          </div>
          <div className="mt-4">
            <Progress value={stats.usedPercent} className="h-2" />
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>{stats.usedPercent}% used</span>
              <span>{stats.verified} verified backups</span>
            </div>
          </div>
          <div className="mt-5 grid sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Automatic backup</div>
              <div className="mt-0.5 font-medium">
                {settings?.auto_backup_enabled ? "Enabled" : "Disabled"}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Active schedules</div>
              <div className="mt-0.5 font-medium">
                {schedules.filter((s) => s.is_active).length}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Next scheduled run</div>
              <div className="mt-0.5 font-medium">{formatDateTime(stats.nextRun)}</div>
            </div>
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="font-semibold">Recent restores</div>
          {restores.length === 0 ? (
            <div className="mt-4 text-sm text-muted-foreground">No restore has been run yet.</div>
          ) : (
            <ul className="mt-3 space-y-3">
              {restores.slice(0, 4).map((r) => (
                <li key={r.id} className="flex items-center gap-2 text-sm">
                  <BackupStatusBadge status={r.status} />
                  <span className="flex-1 truncate capitalize">{r.scope}</span>
                  <span className="text-xs text-muted-foreground">
                    {relativeTime(r.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DataCard>
      </div>

      <DataCard>
        <div className="p-5 font-semibold">Recent backups</div>
        {isLoading ? (
          <LoadingRows label="Loading backups..." />
        ) : backups.length === 0 ? (
          <EmptyState
            title="No backups yet"
            hint="Create your first backup from the Manual Backup tab."
          />
        ) : (
          <ul className="divide-y">
            {backups.slice(0, 6).map((b) => (
              <li key={b.id} className="p-4 flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{b.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatDateTime(b.created_at)} ·{" "}
                    {b.trigger_type === "manual" ? "Manual" : "Automatic"}
                  </div>
                </div>
                <TypeBadge type={b.backup_type} />
                <VerificationBadge status={b.verification_status} />
                <BackupStatusBadge status={b.status} />
                <div className="text-xs text-muted-foreground w-20 text-right">
                  {formatBytes(b.size_bytes)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </DataCard>
    </div>
  );
}
