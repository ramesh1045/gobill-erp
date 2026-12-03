import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, ExportMenu, KpiCard, PageHeader } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowUpDown, Eye, RotateCcw, Search, ShieldAlert } from "lucide-react";
import { useModulePermission } from "@/hooks/use-module-permission";
import {
  AUDIT_ACTIONS,
  AUDIT_BRANCHES,
  AUDIT_MODULES,
  AUDIT_ROLES,
  AUDIT_STATUSES,
  auditStats,
  formatAuditTime,
  seedAuditLogs,
  valueToText,
  deviceHash,
  type AuditLog,
} from "@/lib/audit-data";

export const Route = createFileRoute("/app/audit")({
  head: () => ({
    meta: [{ title: "Audit Logs — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: AuditLogs,
});

const ALL = "all";
const PAGE_SIZE = 15;

function StatusPill({ status }: { status: string }) {
  const cls =
    status === "Success"
      ? "bg-success/15 text-success"
      : status === "Failed"
        ? "bg-destructive/15 text-destructive"
        : "bg-warning/15 text-warning";
  return <Badge className={`${cls} border-0 rounded-full`}>{status}</Badge>;
}

function AuditLogs() {
  const { role, can } = useModulePermission();
  const canView = can("Permissions", "can_view");
  const canExport = can("Permissions", "can_export");

  const [logs, setLogs] = useState<AuditLog[]>([]);
  useEffect(() => setLogs(seedAuditLogs()), []);

  const [q, setQ] = useState("");
  const [user, setUser] = useState(ALL);
  const [roleF, setRoleF] = useState(ALL);
  const [moduleF, setModuleF] = useState(ALL);
  const [actionF, setActionF] = useState(ALL);
  const [statusF, setStatusF] = useState(ALL);
  const [branchF, setBranchF] = useState(ALL);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<AuditLog | null>(null);

  const users = useMemo(() => Array.from(new Set(logs.map((l) => l.user_name))).sort(), [logs]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return logs
      .filter((l) => (user === ALL ? true : l.user_name === user))
      .filter((l) => (roleF === ALL ? true : l.role === roleF))
      .filter((l) => (moduleF === ALL ? true : l.module === moduleF))
      .filter((l) => (actionF === ALL ? true : l.action === actionF))
      .filter((l) => (statusF === ALL ? true : l.status === statusF))
      .filter((l) => (branchF === ALL ? true : l.branch === branchF))
      .filter((l) => (from ? l.created_at.slice(0, 10) >= from : true))
      .filter((l) => (to ? l.created_at.slice(0, 10) <= to : true))
      .filter((l) =>
        needle
          ? [
              l.log_id,
              l.user_name,
              l.user_email,
              l.action,
              l.module,
              l.record_id,
              l.ip_address,
              l.description,
            ]
              .join(" ")
              .toLowerCase()
              .includes(needle)
          : true,
      )
      .sort((a, b) => (a.created_at < b.created_at ? (asc ? -1 : 1) : asc ? 1 : -1));
  }, [logs, q, user, roleF, moduleF, actionF, statusF, branchF, from, to, asc]);

  useEffect(() => setPage(1), [q, user, roleF, moduleF, actionF, statusF, branchF, from, to]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const stats = useMemo(() => auditStats(logs), [logs]);

  const exportRows = () =>
    filtered.map((l) => ({
      "Log ID": l.log_id,
      User: l.user_name,
      Role: l.role,
      Action: l.action,
      Module: l.module,
      "Record ID": l.record_id ?? "—",
      Branch: l.branch,
      "IP Address": l.ip_address,
      "Date & Time": formatAuditTime(l.created_at),
      Status: l.status,
      Description: l.description,
      "Previous Value": valueToText(l.previous_value),
      "New Value": valueToText(l.new_value),
    }));

  const resetFilters = () => {
    setQ("");
    setUser(ALL);
    setRoleF(ALL);
    setModuleF(ALL);
    setActionF(ALL);
    setStatusF(ALL);
    setBranchF(ALL);
    setFrom("");
    setTo("");
  };

  if (!canView) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Audit Logs"
          subtitle="Administrative and system activity trail."
          actions={<span />}
        />
        <DataCard className="p-10 text-center">
          <ShieldAlert className="h-8 w-8 mx-auto text-muted-foreground" />
          <div className="mt-3 font-medium">You don’t have permission to view audit logs</div>
          <div className="mt-1 text-sm text-muted-foreground">
            Your role ({role}) needs Audit access in Permission Management.
          </div>
        </DataCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        subtitle="Immutable trail of administrative and system activity."
        actions={
          canExport ? (
            <ExportMenu name="audit-logs" rows={exportRows} />
          ) : (
            <span className="text-xs text-muted-foreground">Export restricted</span>
          )
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <KpiCard label="Total activities" value={String(stats.total)} i={0} />
        <KpiCard label="Today" value={String(stats.today)} i={1} />
        <KpiCard label="Login activities" value={String(stats.logins)} i={2} />
        <KpiCard label="Data changes" value={String(stats.dataChanges)} i={3} />
        <KpiCard label="Failed actions" value={String(stats.failed)} trend="down" i={4} />
        <KpiCard label="Security events" value={String(stats.security)} i={5} />
      </div>

      <DataCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search log ID, user, action, record, IP…"
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
            />
          </div>
          <Select value={user} onValueChange={setUser}>
            <SelectTrigger className="h-10 rounded-full w-[170px]">
              <SelectValue placeholder="User" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All users</SelectItem>
              {users.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={roleF} onValueChange={setRoleF}>
            <SelectTrigger className="h-10 rounded-full w-[150px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All roles</SelectItem>
              {AUDIT_ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={moduleF} onValueChange={setModuleF}>
            <SelectTrigger className="h-10 rounded-full w-[180px]">
              <SelectValue placeholder="Module" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All modules</SelectItem>
              {AUDIT_MODULES.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={actionF} onValueChange={setActionF}>
            <SelectTrigger className="h-10 rounded-full w-[180px]">
              <SelectValue placeholder="Action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All actions</SelectItem>
              {AUDIT_ACTIONS.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={statusF} onValueChange={setStatusF}>
            <SelectTrigger className="h-10 rounded-full w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {AUDIT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={branchF} onValueChange={setBranchF}>
            <SelectTrigger className="h-10 rounded-full w-[170px]">
              <SelectValue placeholder="Branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All branches</SelectItem>
              {AUDIT_BRANCHES.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">From</Label>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-10 rounded-full w-[160px]"
            />
            <Label className="text-xs text-muted-foreground">To</Label>
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-10 rounded-full w-[160px]"
            />
          </div>
          <Button
            variant="outline"
            className="rounded-full h-10 gap-1.5"
            onClick={() => setAsc((v) => !v)}
          >
            <ArrowUpDown className="h-4 w-4" />
            {asc ? "Oldest first" : "Newest first"}
          </Button>
          <Button variant="ghost" className="rounded-full h-10 gap-1.5" onClick={resetFilters}>
            <RotateCcw className="h-4 w-4" />
            Clear
          </Button>
        </div>
      </DataCard>

      <DataCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Log ID</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Record ID</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Device Hash</TableHead>
              <TableHead>Date &amp; Time</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {current.length === 0 && (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-10 text-sm text-muted-foreground">
                  No audit events match the current filters.
                </TableCell>
              </TableRow>
            )}
            {current.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-mono text-xs">{l.log_id}</TableCell>
                <TableCell>
                  <div className="font-medium text-sm">{l.user_name}</div>
                  <div className="text-xs text-muted-foreground">{l.user_email}</div>
                </TableCell>
                <TableCell className="text-sm">{l.role}</TableCell>
                <TableCell className="font-medium text-sm">{l.action}</TableCell>
                <TableCell className="text-sm">{l.module}</TableCell>
                <TableCell className="font-mono text-xs">{l.record_id ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{l.ip_address}</TableCell>
                <TableCell className="font-mono text-xs">{deviceHash(l)}</TableCell>
                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatAuditTime(l.created_at)}
                </TableCell>
                <TableCell>
                  <StatusPill status={l.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full gap-1.5"
                    onClick={() => setDetail(l)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-t">
          <div className="text-xs text-muted-foreground">
            Showing {current.length} of {filtered.length} events
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {page} of {pages}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </DataCard>

      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-w-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle>Audit event {detail?.log_id}</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-4 text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="User" value={`${detail.user_name} (${detail.user_email})`} />
                <Field label="Role" value={detail.role} />
                <Field label="Timestamp" value={formatAuditTime(detail.created_at)} />
                <Field label="Action" value={detail.action} />
                <Field label="Module" value={detail.module} />
                <Field label="Record ID" value={detail.record_id ?? "—"} />
                <Field label="Branch" value={detail.branch} />
                <Field label="IP Address" value={detail.ip_address} />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Status</div>
                <div className="mt-1">
                  <StatusPill status={detail.status} />
                </div>
              </div>
              <Field label="Description" value={detail.description} />
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-muted/50 p-3">
                  <div className="text-xs text-muted-foreground mb-1">Previous value</div>
                  <pre className="text-xs whitespace-pre-wrap break-words">
                    {detail.previous_value ? JSON.stringify(detail.previous_value, null, 2) : "—"}
                  </pre>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <div className="text-xs text-muted-foreground mb-1">New value</div>
                  <pre className="text-xs whitespace-pre-wrap break-words">
                    {detail.new_value ? JSON.stringify(detail.new_value, null, 2) : "—"}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium break-words">{value}</div>
    </div>
  );
}
