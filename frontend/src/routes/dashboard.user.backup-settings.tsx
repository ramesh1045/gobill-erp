import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarClock, Cloud, CloudOff, FolderCog, HardDrive, Timer } from "lucide-react";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Switch } from "@/components/ui/switch";
import { userBackup, userBackupSettings, type CloudBackupTarget } from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/backup-settings")({
  head: () => ({
    meta: [
      { title: "Backup Settings — GoBill ERP" },
      {
        name: "description",
        content:
          "Local path, cloud backup connections and auto backup schedule for your company data.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: BackupSettingsPage,
});

function CloudTargetCard({ target }: { target: CloudBackupTarget }) {
  const [connected, setConnected] = useState(target.connected);
  const Icon = connected ? Cloud : CloudOff;
  return (
    <div className="rounded-2xl border p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-muted flex items-center justify-center shrink-0">
            <Icon className={`h-4 w-4 ${connected ? "text-primary" : "text-muted-foreground"}`} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{target.name}</div>
            <div className="text-xs text-muted-foreground truncate">
              {connected ? (target.account ?? "Connected account") : "Not connected"}
            </div>
          </div>
        </div>
        <StatusBadge status={connected ? "Success" : "Pending"} />
      </div>
      <div className="text-xs text-muted-foreground">
        Last sync:{" "}
        <span className="font-medium text-foreground">
          {connected ? (target.lastSyncAt ?? "—") : "Never"}
        </span>
      </div>
      <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2">
        <span className="text-xs font-medium">{connected ? "Connected" : "Connect"}</span>
        <Switch
          checked={connected}
          onCheckedChange={(v) => {
            setConnected(v);
            toast.success(v ? `${target.name} connected` : `${target.name} disconnected`);
          }}
          aria-label={`Toggle ${target.name}`}
        />
      </div>
    </div>
  );
}

function BackupSettingsPage() {
  const s = userBackupSettings;
  const [localEnabled, setLocalEnabled] = useState(s.localBackupEnabled);
  const [autoEnabled, setAutoEnabled] = useState(s.autoBackup.enabled);
  const connectedCount = s.cloudTargets.filter((t) => t.connected).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backup Settings"
        subtitle="Backup configuration for your company data only."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="Backup Health"
          value={userBackup.status}
          delta="last 30 days"
          trend={userBackup.status === "Healthy" ? "up" : "down"}
        />
        <KpiCard
          i={1}
          label="Auto Backup"
          value={autoEnabled ? "Enabled" : "Disabled"}
          delta={s.autoBackup.frequency}
        />
        <KpiCard
          i={2}
          label="Cloud Connections"
          value={`${connectedCount} of ${s.cloudTargets.length}`}
          delta="Google Drive / OneDrive"
        />
        <KpiCard
          i={3}
          label="Next Backup"
          value={userBackup.nextBackupAt}
          delta={`Retention ${s.autoBackup.retention}`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DataCard className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <HardDrive className="h-4 w-4 text-primary" /> Local Backup Path
          </div>
          <div className="rounded-xl bg-muted/40 px-3 py-2.5 font-mono text-xs break-all">
            {s.localBackupPath}
          </div>
          <div className="flex items-center justify-between rounded-xl border px-3 py-2.5">
            <div>
              <div className="text-sm font-medium">Local backups</div>
              <div className="text-xs text-muted-foreground">
                Save a copy of each backup to this folder
              </div>
            </div>
            <Switch
              checked={localEnabled}
              onCheckedChange={(v) => {
                setLocalEnabled(v);
                toast.success(v ? "Local backups enabled" : "Local backups disabled");
              }}
              aria-label="Toggle local backups"
            />
          </div>
        </DataCard>

        <DataCard className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Timer className="h-4 w-4 text-primary" /> Auto Backup Schedule
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ["Frequency", s.autoBackup.frequency],
                ["Next run", autoEnabled ? s.autoBackup.nextRunAt : "—"],
                ["Retention", s.autoBackup.retention],
              ] as Array<[string, string]>
            ).map(([label, value]) => (
              <div key={label} className="rounded-xl bg-muted/40 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {label}
                </div>
                <div className="mt-0.5 text-sm font-medium">{value}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-xl border px-3 py-2.5">
            <div>
              <div className="text-sm font-medium">Automatic backups</div>
              <div className="text-xs text-muted-foreground">Run backups on the schedule above</div>
            </div>
            <Switch
              checked={autoEnabled}
              onCheckedChange={(v) => {
                setAutoEnabled(v);
                toast.success(v ? "Auto backup enabled" : "Auto backup disabled");
              }}
              aria-label="Toggle auto backup"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" /> Last backup: {userBackup.lastBackupAt} ·{" "}
            {userBackup.lastBackupSize}
          </div>
        </DataCard>
      </div>

      <DataCard className="p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <FolderCog className="h-4 w-4 text-primary" /> Cloud Backup
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {s.cloudTargets.map((t) => (
            <CloudTargetCard key={t.id} target={t} />
          ))}
        </div>
      </DataCard>
    </div>
  );
}
