import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, ExportMenu, KpiCard, PageHeader } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CalendarClock,
  Cloud,
  Download,
  HardDrive,
  History,
  LayoutDashboard,
  Play,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  BackupStatusBadge,
  EmptyState,
  TypeBadge,
  VerificationBadge,
} from "@/components/backup/shared";
import {
  BACKUP_TYPE_OPTIONS,
  formatBytes,
  formatDateTime,
  relativeTime,
  type BackupType,
} from "@/lib/backup";
import {
  estimatedSize,
  makeChecksum,
  newUid,
  nextBackupId,
  useBackupDemo,
  type DemoBackup,
  type DemoSchedule,
  type DemoState,
} from "@/lib/backup-demo";
import { useModulePermission } from "@/hooks/use-module-permission";

export const Route = createFileRoute("/app/backup")({
  head: () => ({
    meta: [{ title: "Backup Center — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: Backup,
});

const ALL = "all";

function Backup() {
  const { state, setState, reset } = useBackupDemo();
  const { role, can } = useModulePermission();
  const canRestore = can("Company Settings", "can_settings");
  const canManageSettings = can("Company Settings", "can_settings");

  const stats = useMemo(() => {
    const completed = state.backups.filter((b) => b.status === "completed");
    const totalSize = completed.reduce((s, b) => s + b.size_bytes, 0);
    const quota = state.settings.storage_quota_gb * 1024 ** 3;
    const last = completed[0] ?? state.backups[0] ?? null;
    const next = state.schedules
      .filter((s) => s.is_active)
      .map((s) => s.next_run_at)
      .sort()[0];
    return {
      totalSize,
      quota,
      used: quota ? Math.min(100, Math.round((totalSize / quota) * 100)) : 0,
      last,
      next,
      failed: state.backups.filter((b) => b.status === "failed").length,
      verified: state.backups.filter((b) => b.verification_status === "verified").length,
    };
  }, [state]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backup Center"
        subtitle="Manual and scheduled backups, restore, verification and storage usage."
        actions={
          <Button
            variant="outline"
            className="rounded-full h-10 gap-1.5"
            onClick={() => {
              reset();
              toast.success("Demo backup data reset");
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset demo data
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          label="Last backup"
          value={relativeTime(stats.last?.completed_at ?? stats.last?.created_at)}
          i={0}
        />
        <KpiCard
          label="Backup status"
          value={
            stats.last ? (stats.last.status === "completed" ? "Healthy" : stats.last.status) : "—"
          }
          i={1}
        />
        <KpiCard label="Backup size" value={formatBytes(stats.last?.size_bytes ?? 0)} i={2} />
        <KpiCard label="Storage used" value={formatBytes(stats.totalSize)} i={3} />
        <KpiCard label="Next scheduled" value={stats.next ? relativeTime(stats.next) : "—"} i={4} />
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="rounded-full h-11 p-1 bg-muted/60 flex-wrap">
          <TabsTrigger value="dashboard" className="rounded-full gap-1.5">
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="manual" className="rounded-full gap-1.5">
            <Play className="h-4 w-4" />
            Manual Backup
          </TabsTrigger>
          <TabsTrigger value="scheduler" className="rounded-full gap-1.5">
            <CalendarClock className="h-4 w-4" />
            Scheduler
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-full gap-1.5">
            <History className="h-4 w-4" />
            History &amp; Restore
          </TabsTrigger>
          <TabsTrigger value="settings" className="rounded-full gap-1.5">
            <Settings2 className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="mt-6">
          <DashboardTab state={state} stats={stats} />
        </TabsContent>
        <TabsContent value="manual" className="mt-6">
          <ManualTab state={state} setState={setState} />
        </TabsContent>
        <TabsContent value="scheduler" className="mt-6">
          <SchedulerTab state={state} setState={setState} canManage={canManageSettings} />
        </TabsContent>
        <TabsContent value="history" className="mt-6">
          <HistoryTab state={state} setState={setState} canRestore={canRestore} role={role} />
        </TabsContent>
        <TabsContent value="settings" className="mt-6">
          <SettingsTab
            state={state}
            setState={setState}
            canManage={canManageSettings}
            role={role}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

type Stats = {
  totalSize: number;
  quota: number;
  used: number;
  last: DemoBackup | null;
  next: string | undefined;
  failed: number;
  verified: number;
};

function DashboardTab({ state, stats }: { state: DemoState; stats: Stats }) {
  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="p-5 lg:col-span-2">
          <div className="font-semibold">Storage usage</div>
          <div className="mt-1 text-sm text-muted-foreground">
            {formatBytes(stats.totalSize)} of {state.settings.storage_quota_gb} GB quota
          </div>
          <div className="mt-4">
            <Progress value={stats.used} className="h-2" />
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>{stats.used}% used</span>
              <span>{stats.verified} verified backups</span>
            </div>
          </div>
          <div className="mt-5 grid sm:grid-cols-3 gap-4 text-sm">
            <Meta
              label="Automatic backup"
              value={state.settings.auto_backup_enabled ? "Enabled" : "Disabled"}
            />
            <Meta
              label="Active schedules"
              value={String(state.schedules.filter((s) => s.is_active).length)}
            />
            <Meta label="Next scheduled run" value={formatDateTime(stats.next)} />
            <Meta label="Retention" value={`${state.settings.retention_days} days`} />
            <Meta label="Failed backups" value={String(stats.failed)} />
            <Meta
              label="Storage target"
              value={
                state.settings.storage_target === "both"
                  ? "Local + Cloud"
                  : state.settings.storage_target
              }
            />
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="font-semibold">Recent restores</div>
          {state.restores.length === 0 ? (
            <div className="mt-4 text-sm text-muted-foreground">No restore has been run yet.</div>
          ) : (
            <ul className="mt-3 space-y-3">
              {state.restores.slice(0, 5).map((r) => (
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

      <div className="grid lg:grid-cols-3 gap-4">
        {[
          { i: Cloud, t: "Primary Cloud", r: "Mumbai (ap-south-1)", h: 96 },
          { i: Cloud, t: "Secondary Cloud", r: "Singapore (ap-southeast-1)", h: 92 },
          { i: HardDrive, t: "Local NAS", r: "HQ Datacenter", h: 88 },
        ].map((x) => (
          <DataCard key={x.t} className="p-5">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
              <x.i className="h-5 w-5" />
            </div>
            <div className="mt-3 font-semibold">{x.t}</div>
            <div className="text-sm text-muted-foreground">{x.r}</div>
            <div className="mt-4">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Health</span>
                <span>Operational</span>
              </div>
              <Progress value={x.h} className="h-2" />
            </div>
          </DataCard>
        ))}
      </div>

      <DataCard>
        <div className="p-5 font-semibold">Recent backups</div>
        {state.backups.length === 0 ? (
          <EmptyState
            title="No backups yet"
            hint="Create your first backup from the Manual Backup tab."
          />
        ) : (
          <ul className="divide-y">
            {state.backups.slice(0, 6).map((b) => (
              <li key={b.id} className="p-4 flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{b.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatDateTime(b.created_at)} ·{" "}
                    {b.trigger_type === "manual" ? "Manual" : "Automatic"} · {b.created_by}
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

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium capitalize">{value}</div>
    </div>
  );
}

function ManualTab({
  state,
  setState,
}: {
  state: DemoState;
  setState: React.Dispatch<React.SetStateAction<DemoState>>;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<BackupType>("full");
  const [location, setLocation] = useState<"local" | "cloud">("cloud");
  const [notes, setNotes] = useState("");
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);

  const run = () => {
    const trimmed = name.trim();
    if (trimmed.length < 3) return toast.error("Backup name must be at least 3 characters");
    if (state.backups.some((b) => b.name.toLowerCase() === trimmed.toLowerCase()))
      return toast.error(`A backup named "${trimmed}" already exists`);

    setRunning(true);
    setProgress(10);
    toast.info("Backup started — packaging and encrypting snapshot…");
    const steps = [30, 55, 80, 100];
    steps.forEach((p, i) =>
      setTimeout(
        () => {
          setProgress(p);
          if (p === 100) {
            const now = new Date().toISOString();
            setState((prev) => ({
              ...prev,
              backups: [
                {
                  id: newUid(),
                  backup_id: nextBackupId(prev.backups),
                  name: trimmed,
                  backup_type: type,
                  trigger_type: "manual",
                  status: "completed",
                  size_bytes: estimatedSize(type),
                  storage_location: location,
                  checksum: makeChecksum(),
                  verification_status: "unverified",
                  restore_status: "not_restored",
                  created_by: "Admin User",
                  notes: notes.trim() || null,
                  created_at: now,
                  completed_at: now,
                },
                ...prev.backups,
              ],
            }));
            setRunning(false);
            setName("");
            setNotes("");
            toast.success("Backup completed successfully");
          }
        },
        400 * (i + 1),
      ),
    );
  };

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <DataCard className="p-5 lg:col-span-2 space-y-4">
        <div className="font-semibold">Create a manual backup</div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label>Backup name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pre-upgrade snapshot"
              className="h-10 rounded-xl"
            />
          </div>
          <div>
            <Label>Backup type</Label>
            <Select value={type} onValueChange={(v) => setType(v as BackupType)}>
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BACKUP_TYPE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Storage location</Label>
            <Select value={location} onValueChange={(v) => setLocation(v as "local" | "cloud")}>
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cloud">Cloud storage</SelectItem>
                <SelectItem value="local">Local NAS</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Estimated size</Label>
            <div className="h-10 flex items-center text-sm text-muted-foreground">
              {formatBytes(estimatedSize(type))}
            </div>
          </div>
        </div>
        <div>
          <Label>Notes (optional)</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Why is this backup being taken?"
          />
        </div>
        {running && (
          <div>
            <Progress value={progress} className="h-2" />
            <div className="mt-1 text-xs text-muted-foreground">{progress}% complete</div>
          </div>
        )}
        <Button
          onClick={run}
          disabled={running}
          className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Play className="h-4 w-4" />
          {running ? "Backing up…" : "Start backup"}
        </Button>
      </DataCard>

      <DataCard className="p-5">
        <div className="font-semibold">What gets included</div>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          <li>• Database — transactions, masters, ledgers</li>
          <li>• Files — invoices, attachments, exports</li>
          <li>• Media — logos and product images</li>
          <li>• Configuration — settings, roles, templates</li>
        </ul>
        <div className="mt-4 text-xs text-muted-foreground">
          Backups are AES-256 encrypted. Cloud upload is simulated in this preview and will use the
          storage provider once the backend is connected.
        </div>
      </DataCard>
    </div>
  );
}

function SchedulerTab({
  state,
  setState,
  canManage,
}: {
  state: DemoState;
  setState: React.Dispatch<React.SetStateAction<DemoState>>;
  canManage: boolean;
}) {
  const [name, setName] = useState("");
  const [frequency, setFrequency] = useState<DemoSchedule["frequency"]>("daily");
  const [type, setType] = useState<BackupType>("full");
  const [time, setTime] = useState("02:00");

  const add = () => {
    if (!canManage) return toast.error("You don’t have permission to manage backup schedules");
    const trimmed = name.trim();
    if (trimmed.length < 3) return toast.error("Schedule name must be at least 3 characters");
    if (state.schedules.some((s) => s.name.toLowerCase() === trimmed.toLowerCase()))
      return toast.error("A schedule with this name already exists");
    const hours = frequency === "daily" ? 24 : frequency === "weekly" ? 24 * 7 : 24 * 30;
    setState((p) => ({
      ...p,
      schedules: [
        {
          id: newUid(),
          name: trimmed,
          frequency,
          backup_type: type,
          run_time: time,
          is_active: true,
          last_run_at: null,
          next_run_at: new Date(Date.now() + hours * 3_600_000).toISOString(),
        },
        ...p.schedules,
      ],
    }));
    setName("");
    toast.success("Schedule created");
  };

  const toggle = (id: string) =>
    setState((p) => ({
      ...p,
      schedules: p.schedules.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s)),
    }));
  const remove = (id: string) => {
    setState((p) => ({ ...p, schedules: p.schedules.filter((s) => s.id !== id) }));
    toast.success("Schedule removed");
  };

  return (
    <div className="space-y-4">
      <DataCard className="p-5 space-y-3">
        <div className="font-semibold">New schedule</div>
        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 rounded-xl"
              placeholder="Nightly database backup"
            />
          </div>
          <div>
            <Label>Frequency</Label>
            <Select
              value={frequency}
              onValueChange={(v) => setFrequency(v as DemoSchedule["frequency"])}
            >
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Backup type</Label>
            <Select value={type} onValueChange={(v) => setType(v as BackupType)}>
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BACKUP_TYPE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Run time</Label>
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="h-10 rounded-xl"
            />
          </div>
        </div>
        <Button
          onClick={add}
          className="rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          Add schedule
        </Button>
      </DataCard>

      <DataCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Schedule</TableHead>
              <TableHead>Frequency</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Run time</TableHead>
              <TableHead>Last run</TableHead>
              <TableHead>Next run</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.schedules.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-sm text-muted-foreground">
                  No schedules configured.
                </TableCell>
              </TableRow>
            )}
            {state.schedules.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell className="capitalize">{s.frequency}</TableCell>
                <TableCell>
                  <TypeBadge type={s.backup_type} />
                </TableCell>
                <TableCell>{s.run_time}</TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {s.last_run_at ? formatDateTime(s.last_run_at) : "—"}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(s.next_run_at)}
                </TableCell>
                <TableCell>
                  <Switch
                    checked={s.is_active}
                    onCheckedChange={() => toggle(s.id)}
                    disabled={!canManage}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive"
                    disabled={!canManage}
                    onClick={() => remove(s.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function HistoryTab({
  state,
  setState,
  canRestore,
  role,
}: {
  state: DemoState;
  setState: React.Dispatch<React.SetStateAction<DemoState>>;
  canRestore: boolean;
  role: string;
}) {
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState(ALL);
  const [typeF, setTypeF] = useState(ALL);

  const rows = state.backups
    .filter((b) => (statusF === ALL ? true : b.status === statusF))
    .filter((b) => (typeF === ALL ? true : b.backup_type === typeF))
    .filter((b) =>
      q ? (b.name + b.backup_id + b.created_by).toLowerCase().includes(q.toLowerCase()) : true,
    );

  const exportRows = () =>
    rows.map((b) => ({
      "Backup ID": b.backup_id,
      Name: b.name,
      "Backup Type": b.backup_type,
      "Created Date": formatDateTime(b.created_at),
      Size: formatBytes(b.size_bytes),
      Status: b.status,
      Verification: b.verification_status,
      "Created By": b.created_by,
    }));

  const verify = (b: DemoBackup) => {
    const corrupted = b.status === "failed" || b.size_bytes === 0;
    setState((p) => ({
      ...p,
      backups: p.backups.map((x) =>
        x.id === b.id ? { ...x, verification_status: corrupted ? "corrupted" : "verified" } : x,
      ),
    }));
    if (corrupted) toast.error("Verification failed — backup is corrupted");
    else toast.success("Integrity verified");
  };

  const restore = (b: DemoBackup) => {
    if (!canRestore) return toast.error(`Your role (${role}) cannot restore backups`);
    if (b.status !== "completed") return toast.error("Only completed backups can be restored");
    if (b.verification_status === "corrupted")
      return toast.error("Corrupted backups cannot be restored");
    setState((p) => ({
      ...p,
      backups: p.backups.map((x) => (x.id === b.id ? { ...x, restore_status: "restored" } : x)),
      restores: [
        {
          id: newUid(),
          backup_name: b.name,
          scope: "full",
          status: "completed",
          restored_by: "Admin User",
          created_at: new Date().toISOString(),
        },
        ...p.restores,
      ],
    }));
    toast.success(`Restored data from "${b.name}"`);
  };

  const download = (b: DemoBackup) => {
    const manifest = {
      backup_id: b.backup_id,
      name: b.name,
      type: b.backup_type,
      status: b.status,
      size_bytes: b.size_bytes,
      storage_location: b.storage_location,
      checksum: b.checksum,
      verification_status: b.verification_status,
      created_by: b.created_by,
      created_at: b.created_at,
      completed_at: b.completed_at,
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${b.name.replace(/[^\w.-]+/g, "-").toLowerCase()}.backup.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Backup manifest downloaded");
  };

  const remove = (b: DemoBackup) => {
    setState((p) => ({ ...p, backups: p.backups.filter((x) => x.id !== b.id) }));
    toast.success("Backup deleted");
  };

  return (
    <div className="space-y-4">
      <DataCard className="p-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search backups…"
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
          />
        </div>
        <Select value={statusF} onValueChange={setStatusF}>
          <SelectTrigger className="h-10 rounded-full w-[150px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="running">Running</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeF} onValueChange={setTypeF}>
          <SelectTrigger className="h-10 rounded-full w-[170px]">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {BACKUP_TYPE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <ExportMenu name="backup-history" rows={exportRows} />
      </DataCard>

      <DataCard className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Backup ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Created Date</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Verification</TableHead>
              <TableHead>Created By</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-sm text-muted-foreground">
                  No backups match the current filters.
                </TableCell>
              </TableRow>
            )}
            {rows.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-mono text-xs">{b.backup_id}</TableCell>
                <TableCell className="font-medium">{b.name}</TableCell>
                <TableCell>
                  <TypeBadge type={b.backup_type} />
                </TableCell>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDateTime(b.created_at)}
                </TableCell>
                <TableCell className="tabular-nums text-sm">{formatBytes(b.size_bytes)}</TableCell>
                <TableCell>
                  <BackupStatusBadge status={b.status} />
                </TableCell>
                <TableCell>
                  <VerificationBadge status={b.verification_status} />
                </TableCell>
                <TableCell className="text-sm">{b.created_by}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title="Verify"
                    onClick={() => verify(b)}
                  >
                    <ShieldCheck className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title="Download"
                    onClick={() => download(b)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title="Restore"
                    onClick={() => restore(b)}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive"
                    title="Delete"
                    onClick={() => remove(b)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function SettingsTab({
  state,
  setState,
  canManage,
  role,
}: {
  state: DemoState;
  setState: React.Dispatch<React.SetStateAction<DemoState>>;
  canManage: boolean;
  role: string;
}) {
  const s = state.settings;
  const patch = (next: Partial<DemoState["settings"]>) => {
    if (!canManage) return toast.error(`Your role (${role}) cannot change backup settings`);
    setState((p) => ({ ...p, settings: { ...p.settings, ...next } }));
  };

  return (
    <DataCard className="p-5 space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-semibold">Automatic backup</div>
          <div className="text-sm text-muted-foreground">
            Run scheduled backups without manual action.
          </div>
        </div>
        <Switch
          checked={s.auto_backup_enabled}
          disabled={!canManage}
          onCheckedChange={(v) => patch({ auto_backup_enabled: v })}
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label>Frequency</Label>
          <Select
            value={s.frequency}
            onValueChange={(v) => patch({ frequency: v as DemoState["settings"]["frequency"] })}
          >
            <SelectTrigger className="h-10 rounded-xl" disabled={!canManage}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Backup time</Label>
          <Input
            type="time"
            value={s.backup_time}
            disabled={!canManage}
            onChange={(e) => patch({ backup_time: e.target.value })}
            className="h-10 rounded-xl"
          />
        </div>
        <div>
          <Label>Retention (days)</Label>
          <Input
            type="number"
            min={1}
            value={s.retention_days}
            disabled={!canManage}
            onChange={(e) => patch({ retention_days: Number(e.target.value) || 1 })}
            className="h-10 rounded-xl"
          />
        </div>
        <div>
          <Label>Maximum backups kept</Label>
          <Input
            type="number"
            min={1}
            value={s.max_backups}
            disabled={!canManage}
            onChange={(e) => patch({ max_backups: Number(e.target.value) || 1 })}
            className="h-10 rounded-xl"
          />
        </div>
        <div>
          <Label>Storage target</Label>
          <Select
            value={s.storage_target}
            onValueChange={(v) =>
              patch({ storage_target: v as DemoState["settings"]["storage_target"] })
            }
          >
            <SelectTrigger className="h-10 rounded-xl" disabled={!canManage}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="local">Local NAS</SelectItem>
              <SelectItem value="cloud">Cloud storage</SelectItem>
              <SelectItem value="both">Local + Cloud</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Storage quota (GB)</Label>
          <Input
            type="number"
            min={1}
            value={s.storage_quota_gb}
            disabled={!canManage}
            onChange={(e) => patch({ storage_quota_gb: Number(e.target.value) || 1 })}
            className="h-10 rounded-xl"
          />
        </div>
      </div>

      <Button
        className="rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        disabled={!canManage}
        onClick={() => toast.success("Backup settings saved")}
      >
        Save settings
      </Button>
      {!canManage && (
        <div className="text-xs text-muted-foreground">
          Backup settings are restricted to admin roles in Permission Management.
        </div>
      )}
    </DataCard>
  );
}
