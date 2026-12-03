import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BadgeIndianRupee,
  Copy,
  Eye,
  Handshake,
  LayoutDashboard,
  Pencil,
  Power,
  PowerOff,
  RefreshCw,
  Ticket,
  Users,
} from "lucide-react";
import { AdminPage, AdminTabs, Mono, Pill, SectionCard } from "@/components/admin/parts";
import {
  CommissionTable,
  DateRange,
  FilterSelect,
  type CommissionColumn,
} from "@/components/admin/commission-parts";
import { ExportMenu } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { inr, today, useCollection } from "@/lib/admin-store";
import {
  ACTIVE_LIKE,
  CODE_BRANCHES,
  CODE_COMPANIES,
  CODE_MONTHLY,
  CODE_STATUSES,
  DEALER_CODES,
  DEALER_OWNERS,
  REFERRAL_CODES,
  REFERRAL_OWNERS,
  generateCode,
  isValidCode,
  type CodeRecord,
  type CodeStatus,
  type CodeType,
} from "@/lib/code-data";

export const Route = createFileRoute("/app/admin/codes")({
  head: () => ({
    meta: [
      { title: "Dealer & Referral Codes — GoBill ERP" },
      {
        name: "description",
        content: "Generate, assign and track dealer and referral codes with commission linkage.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CodesPage,
});

const money = (n: number) => inr(n);

/* ------------------------------------------------------------------ helpers */

function useCodes() {
  const dealers = useCollection<CodeRecord>("dealer-codes", DEALER_CODES);
  const referrals = useCollection<CodeRecord>("referral-codes", REFERRAL_CODES);
  return { dealers, referrals };
}

const copyCode = async (code: string) => {
  try {
    await navigator.clipboard.writeText(code);
    toast.success(`${code} copied to clipboard`);
  } catch {
    toast.error("Could not copy the code");
  }
};

const entry = (action: string, detail: string) => ({ at: today(), action, detail, actor: "Admin" });

/* ---------------------------------------------------------------- dashboard */

function DashboardTab({ all }: { all: CodeRecord[] }) {
  const dealer = all.filter((c) => c.type === "Dealer");
  const referral = all.filter((c) => c.type === "Referral");
  const isActive = (c: CodeRecord) => ACTIVE_LIKE.includes(c.status);
  const now = today();

  const stats = [
    { label: "Total dealer codes", value: String(dealer.length) },
    { label: "Active dealer codes", value: String(dealer.filter(isActive).length) },
    { label: "Total referral codes", value: String(referral.length) },
    { label: "Active referral codes", value: String(referral.filter(isActive).length) },
    { label: "Generated today", value: String(all.filter((c) => c.generated === now).length) },
    { label: "Codes used", value: String(all.filter((c) => c.usage > 0).length) },
    { label: "Unused codes", value: String(all.filter((c) => c.usage === 0).length) },
    { label: "Commission linked", value: money(all.reduce((a, c) => a + c.commission, 0)) },
  ];

  const recent = [...all]
    .flatMap((c) => c.history.map((h) => ({ ...h, code: c.code })))
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 7);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-3xl border border-border/60 bg-card p-5 shadow-soft"
          >
            <div className="text-xs text-muted-foreground">{s.label}</div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <SectionCard
            title="Codes generated"
            description="Monthly dealer vs referral code generation."
            right={
              <ExportMenu
                name="Code Generation Trend"
                rows={() =>
                  CODE_MONTHLY.map((m) => ({
                    Month: m.month,
                    Dealer: m.dealer,
                    Referral: m.referral,
                  }))
                }
              />
            }
          >
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={CODE_MONTHLY}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="dealer" name="Dealer" stackId="a" fill="var(--primary)" />
                  <Bar
                    dataKey="referral"
                    name="Referral"
                    stackId="a"
                    fill="var(--success)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Status breakdown" description="Current distribution across every code.">
          <div className="space-y-3">
            {CODE_STATUSES.map((s) => {
              const count = all.filter((c) => c.status === s).length;
              const pct = all.length ? (count / all.length) * 100 : 0;
              return (
                <div key={s} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <Pill value={s} />
                    <span className="text-muted-foreground">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Recent code activity"
        description="Latest generation, assignment and status changes."
      >
        <div className="space-y-3">
          {recent.map((a, i) => (
            <div
              key={i}
              className="flex gap-3 text-sm border-b border-border/60 pb-3 last:border-0 last:pb-0"
            >
              <Activity className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <div className="font-medium">
                  {a.action} · <Mono>{a.code}</Mono>
                </div>
                <div className="text-muted-foreground text-xs">{a.detail}</div>
                <div className="text-muted-foreground text-[11px] mt-0.5">
                  {a.at} · {a.actor}
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* ------------------------------------------------------------ details sheet */

function DetailsSheet({ row, onClose }: { row: CodeRecord | null; onClose: () => void }) {
  return (
    <Sheet open={!!row} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        {row && (
          <>
            <SheetHeader>
              <SheetTitle className="font-mono">{row.code}</SheetTitle>
              <SheetDescription>
                {row.type} code details, usage and commission summary.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Owner" value={row.owner || "Unassigned"} />
                <Info label="Company" value={row.company} />
                <Info label="Created date" value={row.generated} />
                <Info label="Assigned date" value={row.assigned || "—"} />
                <Info label="Branch" value={row.branch} />
                <div>
                  <div className="text-xs text-muted-foreground">Status</div>
                  <div className="mt-1">
                    <Pill value={row.status} />
                  </div>
                </div>
                <Info label="Usage count" value={String(row.usage)} />
                <Info label="Related customers" value={String(row.customers)} />
              </div>

              <div className="rounded-2xl border border-border/70 p-4">
                <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <BadgeIndianRupee className="h-4 w-4 text-primary" /> Commission summary
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="Subscriptions / invoices" value={String(row.invoices)} />
                  <Info label="Commission generated" value={money(row.commission)} />
                  <Info label="Pending commission" value={money(row.pending)} />
                  <Info label="Paid commission" value={money(row.paid)} />
                </div>
                <p className="text-[11px] text-muted-foreground mt-3">
                  Figures mirror Admin › Commission Management. Calculations stay in that module.
                </p>
              </div>

              <div>
                <div className="text-sm font-semibold mb-3">Activity history</div>
                <div className="space-y-3">
                  {row.history.map((h, i) => (
                    <div
                      key={i}
                      className="flex gap-3 text-sm border-b border-border/60 pb-3 last:border-0 last:pb-0"
                    >
                      <Activity className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <div>
                        <div className="font-medium">{h.action}</div>
                        <div className="text-muted-foreground text-xs">{h.detail}</div>
                        <div className="text-muted-foreground text-[11px] mt-0.5">
                          {h.at} · {h.actor}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium">{value}</div>
    </div>
  );
}

/* ------------------------------------------------------------------- codes */

type Confirm = { title: string; description: string; action: () => void } | null;

function CodesTab({
  type,
  rows,
  setRows,
  allCodes,
}: {
  type: CodeType;
  rows: CodeRecord[];
  setRows: (r: CodeRecord[]) => void;
  allCodes: string[];
}) {
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [view, setView] = useState<CodeRecord | null>(null);
  const [draft, setDraft] = useState<CodeRecord | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const owners = type === "Dealer" ? DEALER_OWNERS : REFERRAL_OWNERS;

  const filtered = rows.filter(
    (r) =>
      (status === "all" || r.status === status) &&
      (!from || r.generated >= from) &&
      (!to || r.generated <= to),
  );

  const patch = (
    id: string,
    changes: Partial<CodeRecord>,
    log?: { action: string; detail: string },
  ) =>
    setRows(
      rows.map((r) =>
        r.id === id
          ? {
              ...r,
              ...changes,
              history: log ? [entry(log.action, log.detail), ...r.history] : r.history,
            }
          : r,
      ),
    );

  const startCreate = () => {
    const code = generateCode(type, allCodes);
    setDraft({
      id: "",
      code,
      type,
      owner: "",
      company: type === "Dealer" ? CODE_COMPANIES[0] : "—",
      generated: today(),
      assigned: "",
      status: "Generated",
      usage: 0,
      customers: 0,
      invoices: 0,
      commission: 0,
      pending: 0,
      paid: 0,
      branch: CODE_BRANCHES[0],
      history: [entry("Code generated", `${code} created from the admin console`)],
    });
  };

  const regenerateDraft = () => {
    if (!draft) return;
    const code = generateCode(type, allCodes);
    setDraft({ ...draft, code });
    toast.success(`New code generated: ${code}`);
  };

  const save = () => {
    if (!draft) return;
    if (!isValidCode(type, draft.code)) {
      toast.error(`Invalid format. Expected ${type === "Dealer" ? "DLR" : "REF"}-2026-XXXX`);
      return;
    }
    const duplicate =
      allCodes.some((c) => c === draft.code) &&
      !rows.some((r) => r.id === draft.id && r.code === draft.code);
    if (duplicate) {
      toast.error("This code already exists. Regenerate a new one.");
      return;
    }
    if (draft.owner && draft.status === "Inactive") {
      toast.error("Inactive codes cannot be assigned. Activate the code first.");
      return;
    }

    const isNew = !draft.id;
    const assignedNow = draft.owner && !draft.assigned ? today() : draft.assigned;
    const row: CodeRecord = {
      ...draft,
      id: draft.id || `${type === "Dealer" ? "DC" : "RC"}-${Date.now().toString().slice(-6)}`,
      assigned: assignedNow,
      status: draft.owner && draft.status === "Generated" ? "Assigned" : draft.status,
      history: isNew
        ? draft.history
        : [entry("Code updated", `${draft.code} details edited`), ...draft.history],
    };
    setRows(isNew ? [row, ...rows] : rows.map((r) => (r.id === row.id ? row : r)));
    setDraft(null);
    toast.success(isNew ? `${type} code ${row.code} generated` : `${row.code} updated`);
  };

  const askDeactivate = (row: CodeRecord) =>
    setConfirm({
      title: `Deactivate ${row.code}?`,
      description: "The code will stop working for new assignments until it is activated again.",
      action: () => {
        patch(
          row.id,
          { status: "Inactive" },
          { action: "Code deactivated", detail: `${row.code} marked inactive` },
        );
        toast.success(`${row.code} deactivated`);
      },
    });

  const askRegenerate = (row: CodeRecord) =>
    setConfirm({
      title: `Regenerate ${row.code}?`,
      description:
        "A brand new unique code replaces the current one. Existing links using the old code will stop resolving.",
      action: () => {
        const next = generateCode(type, allCodes);
        patch(
          row.id,
          { code: next, status: "Generated", usage: 0 },
          { action: "Code regenerated", detail: `${row.code} replaced by ${next}` },
        );
        toast.success(`Regenerated as ${next}`);
      },
    });

  const activate = (row: CodeRecord) => {
    patch(
      row.id,
      { status: row.owner ? "Active" : "Generated" },
      { action: "Code activated", detail: `${row.code} marked active` },
    );
    toast.success(`${row.code} activated`);
  };

  const isDealer = type === "Dealer";

  const columns: CommissionColumn<CodeRecord>[] = [
    {
      key: "code",
      label: isDealer ? "Dealer Code" : "Referral Code",
      render: (r) => <Mono>{r.code}</Mono>,
    },
    {
      key: "owner",
      label: isDealer ? "Dealer Name" : "Referral Name",
      render: (r) => r.owner || <span className="text-muted-foreground">Unassigned</span>,
    },
    ...(isDealer ? [{ key: "company", label: "Company" } as CommissionColumn<CodeRecord>] : []),
    { key: "generated", label: "Generated Date" },
    { key: "assigned", label: "Assigned Date", render: (r) => r.assigned || "—" },
    ...(isDealer
      ? [
          {
            key: "usage",
            label: "Usage",
            value: (r: CodeRecord) => r.usage,
            render: (r: CodeRecord) => `${r.usage} uses`,
          } as CommissionColumn<CodeRecord>,
        ]
      : [
          {
            key: "customers",
            label: "Referred Customers",
            value: (r: CodeRecord) => r.customers,
          } as CommissionColumn<CodeRecord>,
          {
            key: "commission",
            label: "Commission Generated",
            value: (r: CodeRecord) => r.commission,
            render: (r: CodeRecord) => money(r.commission),
          } as CommissionColumn<CodeRecord>,
        ]),
    { key: "status", label: "Status", render: (r) => <Pill value={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Unique {isDealer ? "DLR-2026-XXXX" : "REF-2026-YYYY"} codes. Duplicates are blocked at
          generation time.
        </p>
        <Button
          onClick={startCreate}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Ticket className="h-4 w-4" /> Generate {isDealer ? "Dealer" : "Referral"} Code
        </Button>
      </div>

      <CommissionTable
        columns={columns}
        rows={filtered}
        exportName={`${isDealer ? "Dealer" : "Referral"} Codes`}
        searchPlaceholder={`Search by code or ${isDealer ? "dealer" : "referral"} name…`}
        exportRow={(r) => ({
          Code: r.code,
          Name: r.owner || "Unassigned",
          Company: r.company,
          Generated: r.generated,
          Assigned: r.assigned || "—",
          Status: r.status,
          Usage: r.usage,
          Customers: r.customers,
          Commission: r.commission,
          Pending: r.pending,
          Paid: r.paid,
        })}
        filters={
          <>
            <FilterSelect
              label="All statuses"
              value={status}
              options={CODE_STATUSES}
              onChange={setStatus}
            />
            <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} label="Generated" />
            <Button
              variant="ghost"
              className="rounded-full h-10"
              onClick={() => {
                setStatus("all");
                setFrom("");
                setTo("");
              }}
            >
              Reset
            </Button>
          </>
        }
        actions={(r) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="View"
              onClick={() => setView(r)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Copy"
              onClick={() => copyCode(r.code)}
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Edit / assign"
              onClick={() => setDraft(r)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            {r.status === "Inactive" ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                title="Activate"
                onClick={() => activate(r)}
              >
                <Power className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                title="Deactivate"
                onClick={() => askDeactivate(r)}
              >
                <PowerOff className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Regenerate"
              onClick={() => askRegenerate(r)}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </>
        )}
      />

      <DetailsSheet row={view} onClose={() => setView(null)} />

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {draft?.id ? "Edit code" : `Generate ${isDealer ? "dealer" : "referral"} code`}
            </DialogTitle>
            <DialogDescription>
              Assign an owner and set the status. Codes stay unique across the module.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Code</Label>
                <div className="flex gap-2">
                  <Input value={draft.code} readOnly className="font-mono" />
                  <Button
                    variant="outline"
                    size="icon"
                    title="Copy"
                    onClick={() => copyCode(draft.code)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    title="Regenerate"
                    onClick={regenerateDraft}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>{isDealer ? "Assign dealer" : "Assign referral partner"}</Label>
                <Select
                  value={draft.owner || "unassigned"}
                  onValueChange={(v) => setDraft({ ...draft, owner: v === "unassigned" ? "" : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {owners.map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {isDealer && (
                <div className="space-y-1.5">
                  <Label>Company</Label>
                  <Select
                    value={draft.company}
                    onValueChange={(v) => setDraft({ ...draft, company: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CODE_COMPANIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Branch</Label>
                  <Select
                    value={draft.branch}
                    onValueChange={(v) => setDraft({ ...draft, branch: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CODE_BRANCHES.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={draft.status}
                    onValueChange={(v) => setDraft({ ...draft, status: v as CodeStatus })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CODE_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={save}
            >
              Save code
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirm?.action();
                setConfirm(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* -------------------------------------------------------------- commission */

function CommissionLinkTab({ all }: { all: CodeRecord[] }) {
  const [type, setType] = useState("all");
  const active = useMemo(
    () => all.filter((c) => ACTIVE_LIKE.includes(c.status) && (type === "all" || c.type === type)),
    [all, type],
  );

  const columns: CommissionColumn<CodeRecord>[] = [
    { key: "code", label: "Code", render: (r) => <Mono>{r.code}</Mono> },
    { key: "type", label: "Type" },
    { key: "owner", label: "Owner" },
    { key: "customers", label: "Customers", value: (r) => r.customers },
    { key: "invoices", label: "Subscriptions / invoices", value: (r) => r.invoices },
    {
      key: "commission",
      label: "Commission generated",
      value: (r) => r.commission,
      render: (r) => money(r.commission),
    },
    { key: "pending", label: "Pending", value: (r) => r.pending, render: (r) => money(r.pending) },
    { key: "paid", label: "Paid", value: (r) => r.paid, render: (r) => money(r.paid) },
  ];

  const totals = active.reduce(
    (a, c) => ({
      commission: a.commission + c.commission,
      pending: a.pending + c.pending,
      paid: a.paid + c.paid,
      customers: a.customers + c.customers,
    }),
    { commission: 0, pending: 0, paid: 0, customers: 0 },
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Linked customers", value: String(totals.customers), icon: Users },
          {
            label: "Commission generated",
            value: money(totals.commission),
            icon: BadgeIndianRupee,
          },
          { label: "Pending commission", value: money(totals.pending), icon: Handshake },
          { label: "Paid commission", value: money(totals.paid), icon: BadgeIndianRupee },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-3xl border border-border/60 bg-card p-5 shadow-soft"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <s.icon className="h-4 w-4 text-primary" />
              {s.label}
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight">{s.value}</div>
          </div>
        ))}
      </div>

      <CommissionTable
        columns={columns}
        rows={active}
        exportName="Code Commission Link"
        searchPlaceholder="Search code or owner…"
        exportRow={(r) => ({
          Code: r.code,
          Type: r.type,
          Owner: r.owner,
          Customers: r.customers,
          Invoices: r.invoices,
          Commission: r.commission,
          Pending: r.pending,
          Paid: r.paid,
        })}
        filters={
          <FilterSelect
            label="All code types"
            value={type}
            options={["Dealer", "Referral"]}
            onChange={setType}
          />
        }
        footer={<span>Commission values are sourced from Commission Management.</span>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------- page */

function CodesPage() {
  const { dealers, referrals } = useCodes();
  const all = useMemo(() => [...dealers.rows, ...referrals.rows], [dealers.rows, referrals.rows]);
  const allCodes = useMemo(() => all.map((c) => c.code), [all]);

  const isActive = (c: CodeRecord) => ACTIVE_LIKE.includes(c.status);

  return (
    <AdminPage
      title="Dealer & Referral Code Generation"
      subtitle="Generate unique dealer and referral codes, assign owners and track their commission impact."
      kpis={[
        { label: "Total codes", value: String(all.length) },
        { label: "Active codes", value: String(all.filter(isActive).length) },
        {
          label: "Generated today",
          value: String(all.filter((c) => c.generated === today()).length),
        },
        { label: "Unused codes", value: String(all.filter((c) => c.usage === 0).length) },
      ]}
      actions={
        <ExportMenu
          name="All Codes"
          rows={() =>
            all.map((c) => ({
              Code: c.code,
              Type: c.type,
              Owner: c.owner || "Unassigned",
              Company: c.company,
              Generated: c.generated,
              Assigned: c.assigned || "—",
              Status: c.status,
              Usage: c.usage,
              Customers: c.customers,
              Commission: c.commission,
            }))
          }
        />
      }
    >
      <AdminTabs
        tabs={[
          {
            value: "dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
            content: <DashboardTab all={all} />,
          },
          {
            value: "dealer",
            label: "Dealer Codes",
            icon: Ticket,
            content: (
              <CodesTab
                type="Dealer"
                rows={dealers.rows}
                setRows={dealers.setRows}
                allCodes={allCodes}
              />
            ),
          },
          {
            value: "referral",
            label: "Referral Codes",
            icon: Handshake,
            content: (
              <CodesTab
                type="Referral"
                rows={referrals.rows}
                setRows={referrals.setRows}
                allCodes={allCodes}
              />
            ),
          },
          {
            value: "commission",
            label: "Commission Link",
            icon: BadgeIndianRupee,
            content: <CommissionLinkTab all={all} />,
          },
        ]}
      />
    </AdminPage>
  );
}
