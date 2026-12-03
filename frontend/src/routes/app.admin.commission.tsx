import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BadgeIndianRupee,
  BookOpen,
  CheckCircle2,
  Coins,
  Eye,
  FileBarChart,
  Handshake,
  Pencil,
  Percent,
  Trash2,
  Users,
  Wallet,
  XCircle,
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
import { Textarea } from "@/components/ui/textarea";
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
  COMMISSION_AUDIT,
  COMMISSION_BRANCHES,
  COMMISSION_LEDGER,
  COMMISSION_MONTHLY,
  COMMISSION_PAYOUTS,
  COMMISSION_RULES,
  COMMISSION_TXNS,
  DEALER_NAMES,
  REFERRAL_NAMES,
  STAFF_NAMES,
  type AuditEntry,
  type BeneficiaryType,
  type CommissionRule,
  type CommissionTxn,
  type LedgerEntry,
  type Payout,
  type RuleType,
} from "@/lib/commission-data";

export const Route = createFileRoute("/app/admin/commission")({
  head: () => ({
    meta: [
      { title: "Commission Management — GoBill ERP" },
      {
        name: "description",
        content: "Configure commission rules and track dealer, referral and staff payouts.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CommissionPage,
});

const RULE_TYPES: RuleType[] = [
  "Dealer %",
  "Referral %",
  "Staff %",
  "Product-wise",
  "Category-wise",
  "Slab-based",
  "Target-based",
];
const STATUS_OPTIONS = ["Pending", "Approved", "Paid", "Rejected"];
const PIE_COLORS = [
  "var(--primary)",
  "var(--success)",
  "var(--warning)",
  "var(--muted-foreground)",
];

const money = (n: number) => inr(n);

function useCommissionData() {
  const rules = useCollection<CommissionRule>("commission-rules", COMMISSION_RULES);
  const txns = useCollection<CommissionTxn>("commission-txns", COMMISSION_TXNS);
  const ledger = useCollection<LedgerEntry>("commission-ledger", COMMISSION_LEDGER);
  const payouts = useCollection<Payout>("commission-payouts", COMMISSION_PAYOUTS);
  const audit = useCollection<AuditEntry>("commission-audit", COMMISSION_AUDIT);
  return { rules, txns, ledger, payouts, audit };
}

/* ------------------------------------------------------------------ Dashboard */

function DashboardTab({
  txns,
  payouts,
  audit,
}: {
  txns: CommissionTxn[];
  payouts: Payout[];
  audit: AuditEntry[];
}) {
  const byStatus = STATUS_OPTIONS.map((s) => ({
    name: s,
    value: txns.filter((t) => t.status === s).reduce((a, t) => a + t.amount, 0),
  }));
  const topEarners = useMemo(() => {
    const map = new Map<string, number>();
    txns.forEach((t) => map.set(t.dealer, (map.get(t.dealer) ?? 0) + t.amount));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [txns]);
  const maxEarner = topEarners[0]?.[1] ?? 1;

  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-3 gap-4">
        <SectionCard
          title="Commission trend"
          description="Monthly commission split by beneficiary type."
          right={
            <ExportMenu
              name="Commission Trend"
              rows={() =>
                COMMISSION_MONTHLY.map((m) => ({
                  Month: m.month,
                  Dealer: m.dealer,
                  Referral: m.referral,
                  Staff: m.staff,
                }))
              }
            />
          }
        >
          <div className="h-[280px] lg:col-span-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COMMISSION_MONTHLY}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(v) => money(Number(v))}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
                <Legend />
                <Bar
                  dataKey="dealer"
                  name="Dealer"
                  stackId="a"
                  fill="var(--primary)"
                  radius={[0, 0, 0, 0]}
                />
                <Bar dataKey="referral" name="Referral" stackId="a" fill="var(--success)" />
                <Bar
                  dataKey="staff"
                  name="Staff"
                  stackId="a"
                  fill="var(--warning)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Commission by status"
          description="Distribution of the current commission pool."
        >
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byStatus}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {byStatus.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip
                  formatter={(v) => money(Number(v))}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <SectionCard
          title="Top earning dealers"
          description="Highest commission accrued this cycle."
        >
          <div className="space-y-3">
            {topEarners.map(([name, amount]) => (
              <div key={name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{name}</span>
                  <span className="text-muted-foreground">{money(amount)}</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-primary"
                    style={{ width: `${(amount / maxEarner) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Audit trail"
          description="Recent commission configuration and payout activity."
        >
          <div className="space-y-3">
            {audit.slice(0, 6).map((a) => (
              <div
                key={a.id}
                className="flex gap-3 text-sm border-b border-border/60 pb-3 last:border-0 last:pb-0"
              >
                <Activity className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium">{a.action}</div>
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

      <SectionCard
        title="Payout snapshot"
        description="Latest payout requests awaiting finance action."
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {payouts.slice(0, 4).map((p) => (
            <div key={p.id} className="rounded-2xl border border-border/70 p-4">
              <Mono>{p.id}</Mono>
              <div className="font-medium text-sm mt-1">{p.beneficiary}</div>
              <div className="text-xs text-muted-foreground">
                {p.type} · {p.branch}
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="font-semibold">{money(p.amount)}</span>
                <Pill value={p.status} />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* ---------------------------------------------------------------------- Rules */

const emptyRule = (): CommissionRule => ({
  id: "",
  name: "",
  type: "Dealer %",
  applies: "",
  rate: 0,
  fromValue: 0,
  toValue: 0,
  branch: "All branches",
  status: "Active",
  updated: today(),
});

function RulesTab({
  rules,
  setRules,
  log,
}: {
  rules: CommissionRule[];
  setRules: (r: CommissionRule[]) => void;
  log: (action: string, detail: string) => void;
}) {
  const [type, setType] = useState("all");
  const [branch, setBranch] = useState("all");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<CommissionRule | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [remove, setRemove] = useState<CommissionRule | null>(null);

  const filtered = rules.filter(
    (r) =>
      (type === "all" || r.type === type) &&
      (branch === "all" || r.branch === branch) &&
      (status === "all" || r.status === status),
  );

  const save = () => {
    if (!draft) return;
    const next: Record<string, string> = {};
    if (!draft.name.trim()) next.name = "Rule name is required";
    if (!draft.applies.trim()) next.applies = "Applies to is required";
    if (!(draft.rate > 0 && draft.rate <= 100)) next.rate = "Rate must be between 0 and 100";
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    try {
      const isNew = !draft.id;
      const row: CommissionRule = {
        ...draft,
        id: draft.id || `CR-${1000 + rules.length + 1}`,
        updated: today(),
      };
      setRules(isNew ? [row, ...rules] : rules.map((r) => (r.id === row.id ? row : r)));
      log(isNew ? "Rule created" : "Rule updated", `${row.id} · ${row.name} @ ${row.rate}%`);
      toast.success(isNew ? "Commission rule created" : "Commission rule updated");
      setDraft(null);
    } catch {
      toast.error("Could not save the rule. Please try again.");
    }
  };

  const confirmDelete = () => {
    if (!remove) return;
    setRules(rules.filter((r) => r.id !== remove.id));
    log("Rule deleted", `${remove.id} · ${remove.name}`);
    toast.success(`Rule ${remove.id} deleted`);
    setRemove(null);
  };

  const columns: CommissionColumn<CommissionRule>[] = [
    { key: "id", label: "Rule ID", render: (r) => <Mono>{r.id}</Mono> },
    {
      key: "name",
      label: "Rule name",
      render: (r) => <span className="font-medium">{r.name}</span>,
    },
    { key: "type", label: "Type" },
    { key: "applies", label: "Applies to" },
    { key: "rate", label: "Rate %", render: (r) => `${r.rate}%` },
    {
      key: "range",
      label: "Value range",
      value: (r) => r.fromValue,
      render: (r) =>
        r.fromValue || r.toValue
          ? `${money(r.fromValue)} – ${r.toValue ? money(r.toValue) : "above"}`
          : "—",
    },
    { key: "branch", label: "Branch" },
    { key: "updated", label: "Last updated" },
    { key: "status", label: "Status", render: (r) => <Pill value={r.status} /> },
  ];

  return (
    <>
      <CommissionTable
        rows={filtered}
        columns={columns}
        exportName="Commission Rules"
        searchPlaceholder="Search rules by name, type or scope…"
        exportRow={(r) => ({
          "Rule ID": r.id,
          Name: r.name,
          Type: r.type,
          "Applies to": r.applies,
          "Rate %": r.rate,
          Branch: r.branch,
          Status: r.status,
          Updated: r.updated,
        })}
        filters={
          <>
            <FilterSelect label="All types" value={type} options={RULE_TYPES} onChange={setType} />
            <FilterSelect
              label="All branches"
              value={branch}
              options={["All branches", ...COMMISSION_BRANCHES]}
              onChange={setBranch}
            />
            <FilterSelect
              label="All statuses"
              value={status}
              options={["Active", "Inactive"]}
              onChange={setStatus}
            />
            <div className="flex-1" />
            <Button
              className="rounded-full h-10 bg-gradient-primary text-primary-foreground"
              onClick={() => {
                setErrors({});
                setDraft(emptyRule());
              }}
            >
              + New rule
            </Button>
          </>
        }
        actions={(r) => (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full h-8"
              onClick={() => {
                setErrors({});
                setDraft({ ...r });
              }}
            >
              <Pencil className="h-3.5 w-3.5 mr-1" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full h-8"
              onClick={() => setRemove(r)}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Delete
            </Button>
          </>
        )}
      />

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="rounded-2xl sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit commission rule" : "New commission rule"}</DialogTitle>
            <DialogDescription>Rules apply to future commission calculations.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="grid sm:grid-cols-2 gap-4 py-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs">
                  Rule name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="rounded-xl h-10"
                />
                {errors.name && <p className="text-[11px] text-destructive">{errors.name}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Commission type</Label>
                <Select
                  value={draft.type}
                  onValueChange={(v) => setDraft({ ...draft, type: v as RuleType })}
                >
                  <SelectTrigger className="rounded-xl h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    {RULE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">
                  Applies to <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={draft.applies}
                  onChange={(e) => setDraft({ ...draft, applies: e.target.value })}
                  placeholder="Dealer group, product, category…"
                  className="rounded-xl h-10"
                />
                {errors.applies && <p className="text-[11px] text-destructive">{errors.applies}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">
                  Commission rate % <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="number"
                  value={draft.rate}
                  onChange={(e) => setDraft({ ...draft, rate: Number(e.target.value) })}
                  className="rounded-xl h-10"
                />
                {errors.rate && <p className="text-[11px] text-destructive">{errors.rate}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Branch</Label>
                <Select
                  value={draft.branch}
                  onValueChange={(v) => setDraft({ ...draft, branch: v })}
                >
                  <SelectTrigger className="rounded-xl h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    {["All branches", ...COMMISSION_BRANCHES].map((b) => (
                      <SelectItem key={b} value={b}>
                        {b}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Slab / target from (₹)</Label>
                <Input
                  type="number"
                  value={draft.fromValue}
                  onChange={(e) => setDraft({ ...draft, fromValue: Number(e.target.value) })}
                  className="rounded-xl h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Slab / target to (₹, 0 = no cap)</Label>
                <Input
                  type="number"
                  value={draft.toValue}
                  onChange={(e) => setDraft({ ...draft, toValue: Number(e.target.value) })}
                  className="rounded-xl h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) =>
                    setDraft({ ...draft, status: v as CommissionRule["status"] })
                  }
                >
                  <SelectTrigger className="rounded-xl h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="ghost" className="rounded-full" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={save}
            >
              Save rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!remove} onOpenChange={(o) => !o && setRemove(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete commission rule?</AlertDialogTitle>
            <AlertDialogDescription>
              {remove?.id} — {remove?.name} will no longer apply to new commission calculations.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction className="rounded-full" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* ------------------------------------------------------------- Live tracking */

function TrackingTab({ txns }: { txns: CommissionTxn[] }) {
  const [dealer, setDealer] = useState("all");
  const [referral, setReferral] = useState("all");
  const [staff, setStaff] = useState("all");
  const [status, setStatus] = useState("all");
  const [branch, setBranch] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [detail, setDetail] = useState<CommissionTxn | null>(null);

  const rows = txns.filter(
    (t) =>
      (dealer === "all" || t.dealer === dealer) &&
      (referral === "all" || t.referral === referral) &&
      (staff === "all" || t.staff === staff) &&
      (status === "all" || t.status === status) &&
      (branch === "all" || t.branch === branch) &&
      (!from || t.created >= from) &&
      (!to || t.created <= to),
  );

  const columns: CommissionColumn<CommissionTxn>[] = [
    {
      key: "customer",
      label: "Customer",
      render: (t) => <span className="font-medium">{t.customer}</span>,
    },
    { key: "dealer", label: "Dealer" },
    { key: "referral", label: "Referral" },
    { key: "staff", label: "Staff" },
    { key: "invoice", label: "Invoice no.", render: (t) => <Mono>{t.invoice}</Mono> },
    { key: "value", label: "Subscription value", render: (t) => money(t.value) },
    { key: "pct", label: "Commission %", render: (t) => `${t.pct}%` },
    {
      key: "amount",
      label: "Commission amount",
      render: (t) => <span className="font-semibold">{money(t.amount)}</span>,
    },
    { key: "status", label: "Status", render: (t) => <Pill value={t.status} /> },
    { key: "created", label: "Created date" },
  ];

  return (
    <>
      <CommissionTable
        rows={rows}
        columns={columns}
        exportName="Live Commission Tracking"
        searchPlaceholder="Search by customer, invoice or beneficiary…"
        exportRow={(t) => ({
          Customer: t.customer,
          Dealer: t.dealer,
          Referral: t.referral,
          Staff: t.staff,
          Invoice: t.invoice,
          "Subscription value": t.value,
          "Commission %": t.pct,
          "Commission amount": t.amount,
          Status: t.status,
          Created: t.created,
        })}
        filters={
          <>
            <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
            <FilterSelect
              label="All dealers"
              value={dealer}
              options={DEALER_NAMES}
              onChange={setDealer}
            />
            <FilterSelect
              label="All referrals"
              value={referral}
              options={REFERRAL_NAMES}
              onChange={setReferral}
            />
            <FilterSelect
              label="All staff"
              value={staff}
              options={STAFF_NAMES}
              onChange={setStaff}
            />
            <FilterSelect
              label="All statuses"
              value={status}
              options={STATUS_OPTIONS}
              onChange={setStatus}
            />
            <FilterSelect
              label="All branches"
              value={branch}
              options={COMMISSION_BRANCHES}
              onChange={setBranch}
            />
          </>
        }
        actions={(t) => (
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full h-8"
            onClick={() => setDetail(t)}
          >
            <Eye className="h-3.5 w-3.5 mr-1" />
            View
          </Button>
        )}
      />

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Commission entry</SheetTitle>
            <SheetDescription>Full breakdown of this commission transaction.</SheetDescription>
          </SheetHeader>
          {detail && (
            <div className="mt-6 space-y-2">
              {[
                ["Entry ID", detail.id],
                ["Customer", detail.customer],
                ["Dealer", detail.dealer],
                ["Referral", detail.referral],
                ["Staff", detail.staff],
                ["Invoice number", detail.invoice],
                ["Subscription value", money(detail.value)],
                ["Commission %", `${detail.pct}%`],
                ["Commission amount", money(detail.amount)],
                ["Branch", detail.branch],
                ["Created date", detail.created],
                ["Status", detail.status],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-4 text-sm border-b border-border/60 py-2 last:border-0"
                >
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium text-right">{value}</span>
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

/* -------------------------------------------------- Beneficiary-wise summary */

type Summary = {
  id: string;
  beneficiary: string;
  entries: number;
  business: number;
  earned: number;
  paid: number;
  pending: number;
  branch: string;
};

function summarise(txns: CommissionTxn[], key: "dealer" | "referral" | "staff"): Summary[] {
  const map = new Map<string, Summary>();
  txns.forEach((t) => {
    const name = t[key];
    if (!name || name === "—") return;
    const row = map.get(name) ?? {
      id: name,
      beneficiary: name,
      entries: 0,
      business: 0,
      earned: 0,
      paid: 0,
      pending: 0,
      branch: t.branch,
    };
    row.entries += 1;
    row.business += t.value;
    row.earned += t.amount;
    if (t.status === "Paid") row.paid += t.amount;
    if (t.status === "Pending" || t.status === "Approved") row.pending += t.amount;
    map.set(name, row);
  });
  return [...map.values()].sort((a, b) => b.earned - a.earned);
}

function BeneficiaryTab({
  txns,
  kind,
  label,
}: {
  txns: CommissionTxn[];
  kind: "dealer" | "referral" | "staff";
  label: string;
}) {
  const [branch, setBranch] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [detail, setDetail] = useState<Summary | null>(null);

  const scoped = txns.filter(
    (t) =>
      (branch === "all" || t.branch === branch) &&
      (!from || t.created >= from) &&
      (!to || t.created <= to),
  );
  const rows = summarise(scoped, kind);

  const columns: CommissionColumn<Summary>[] = [
    {
      key: "beneficiary",
      label: `${label} name`,
      render: (r) => <span className="font-medium">{r.beneficiary}</span>,
    },
    { key: "entries", label: "Invoices" },
    { key: "business", label: "Business value", render: (r) => money(r.business) },
    {
      key: "earned",
      label: "Commission earned",
      render: (r) => <span className="font-semibold">{money(r.earned)}</span>,
    },
    { key: "pending", label: "Pending", render: (r) => money(r.pending) },
    { key: "paid", label: "Paid", render: (r) => money(r.paid) },
    { key: "branch", label: "Branch" },
  ];

  return (
    <>
      <CommissionTable
        rows={rows}
        columns={columns}
        exportName={`${label} Commission`}
        searchPlaceholder={`Search ${label.toLowerCase()}s…`}
        exportRow={(r) => ({
          [label]: r.beneficiary,
          Invoices: r.entries,
          "Business value": r.business,
          "Commission earned": r.earned,
          Pending: r.pending,
          Paid: r.paid,
          Branch: r.branch,
        })}
        filters={
          <>
            <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
            <FilterSelect
              label="All branches"
              value={branch}
              options={COMMISSION_BRANCHES}
              onChange={setBranch}
            />
          </>
        }
        actions={(r) => (
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full h-8"
            onClick={() => setDetail(r)}
          >
            <Eye className="h-3.5 w-3.5 mr-1" />
            View
          </Button>
        )}
      />

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{detail?.beneficiary}</SheetTitle>
            <SheetDescription>{label} commission detail for the selected period.</SheetDescription>
          </SheetHeader>
          {detail && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Commission earned", money(detail.earned)],
                  ["Pending", money(detail.pending)],
                  ["Paid", money(detail.paid)],
                  ["Business value", money(detail.business)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-2xl border border-border/70 p-3">
                    <div className="text-xs text-muted-foreground">{l}</div>
                    <div className="font-semibold mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Contributing invoices</div>
                {scoped
                  .filter((t) => t[kind] === detail.beneficiary)
                  .slice(0, 8)
                  .map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between text-sm border-b border-border/60 py-2 last:border-0"
                    >
                      <div>
                        <Mono>{t.invoice}</Mono>
                        <div className="text-xs text-muted-foreground">
                          {t.customer} · {t.created}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{money(t.amount)}</div>
                        <div className="text-xs text-muted-foreground">{t.pct}%</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

/* --------------------------------------------------------------------- Ledger */

function LedgerTab({ ledger }: { ledger: LedgerEntry[] }) {
  const [type, setType] = useState("all");
  const [branch, setBranch] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = ledger.filter(
    (l) =>
      (type === "all" || l.type === type) &&
      (branch === "all" || l.branch === branch) &&
      (!from || l.date >= from) &&
      (!to || l.date <= to),
  );

  const columns: CommissionColumn<LedgerEntry>[] = [
    { key: "id", label: "Ledger ID", render: (l) => <Mono>{l.id}</Mono> },
    {
      key: "beneficiary",
      label: "Beneficiary",
      render: (l) => <span className="font-medium">{l.beneficiary}</span>,
    },
    { key: "type", label: "Beneficiary type" },
    {
      key: "credit",
      label: "Credit",
      render: (l) => (l.credit ? <span className="text-success">{money(l.credit)}</span> : "—"),
    },
    {
      key: "debit",
      label: "Debit",
      render: (l) => (l.debit ? <span className="text-destructive">{money(l.debit)}</span> : "—"),
    },
    {
      key: "balance",
      label: "Balance",
      render: (l) => <span className="font-semibold">{money(l.balance)}</span>,
    },
    { key: "remarks", label: "Remarks" },
    { key: "date", label: "Date" },
  ];

  return (
    <CommissionTable
      rows={rows}
      columns={columns}
      exportName="Commission Ledger"
      searchPlaceholder="Search ledger by beneficiary or remarks…"
      exportRow={(l) => ({
        "Ledger ID": l.id,
        Beneficiary: l.beneficiary,
        Type: l.type,
        Credit: l.credit,
        Debit: l.debit,
        Balance: l.balance,
        Remarks: l.remarks,
        Date: l.date,
      })}
      filters={
        <>
          <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
          <FilterSelect
            label="All beneficiary types"
            value={type}
            options={["Dealer", "Referral", "Staff"]}
            onChange={setType}
          />
          <FilterSelect
            label="All branches"
            value={branch}
            options={COMMISSION_BRANCHES}
            onChange={setBranch}
          />
        </>
      }
      footer={<span>Net balance {money(rows.reduce((a, l) => a + l.credit - l.debit, 0))}</span>}
    />
  );
}

/* -------------------------------------------------------------------- Payouts */

type PayoutAction = { row: Payout; action: "Approved" | "Rejected" } | null;

function PayoutsTab({
  payouts,
  setPayouts,
  log,
}: {
  payouts: Payout[];
  setPayouts: (p: Payout[]) => void;
  log: (action: string, detail: string) => void;
}) {
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [branch, setBranch] = useState("all");
  const [confirm, setConfirm] = useState<PayoutAction>(null);
  const [payNow, setPayNow] = useState<Payout | null>(null);
  const [ref, setRef] = useState("");
  const [upi, setUpi] = useState("");
  const [note, setNote] = useState("");

  const rows = payouts.filter(
    (p) =>
      (status === "all" || p.status === status) &&
      (type === "all" || p.type === type) &&
      (branch === "all" || p.branch === branch),
  );

  const apply = (id: string, patch: Partial<Payout>) =>
    setPayouts(payouts.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const commit = () => {
    if (!confirm) return;
    const { row, action } = confirm;
    try {
      apply(row.id, {
        status: action,
        bankStatus: action === "Approved" ? "In Transit" : "Failed",
      });
      log(
        `Payout ${action.toLowerCase()}`,
        `${row.id} · ${row.beneficiary} · ${money(row.amount)}`,
      );
      toast.success(`Payout ${row.id} ${action.toLowerCase()}`);
      setConfirm(null);
    } catch {
      toast.error("Could not update the payout. Please try again.");
    }
  };

  const markPaid = () => {
    if (!payNow) return;
    if (payNow.method === "Bank Transfer" && !ref.trim()) {
      toast.error("Payment reference is required for bank transfers.");
      return;
    }
    if (payNow.method === "UPI" && !upi.trim()) {
      toast.error("UPI reference is required for UPI payouts.");
      return;
    }
    apply(payNow.id, {
      status: "Paid",
      bankStatus: "Settled",
      reference: ref.trim() || payNow.reference,
      upi: upi.trim() || payNow.upi,
      txnDate: today(),
    });
    log(
      "Payout paid",
      `${payNow.id} · ${payNow.beneficiary} · ${ref || upi}${note ? ` · ${note}` : ""}`,
    );
    toast.success(`Payout ${payNow.id} marked as paid`);
    setPayNow(null);
    setRef("");
    setUpi("");
    setNote("");
  };

  const columns: CommissionColumn<Payout>[] = [
    { key: "id", label: "Payout ID", render: (p) => <Mono>{p.id}</Mono> },
    {
      key: "beneficiary",
      label: "Beneficiary",
      render: (p) => <span className="font-medium">{p.beneficiary}</span>,
    },
    { key: "type", label: "Type" },
    {
      key: "amount",
      label: "Amount",
      render: (p) => <span className="font-semibold">{money(p.amount)}</span>,
    },
    { key: "method", label: "Method" },
    { key: "reference", label: "Payment reference", render: (p) => <Mono>{p.reference}</Mono> },
    { key: "upi", label: "UPI reference" },
    { key: "bankStatus", label: "Bank transfer status" },
    { key: "txnDate", label: "Transaction date" },
    { key: "status", label: "Status", render: (p) => <Pill value={p.status} /> },
  ];

  return (
    <>
      <CommissionTable
        rows={rows}
        columns={columns}
        exportName="Commission Payouts"
        searchPlaceholder="Search payouts by beneficiary or reference…"
        exportRow={(p) => ({
          "Payout ID": p.id,
          Beneficiary: p.beneficiary,
          Type: p.type,
          Amount: p.amount,
          Method: p.method,
          "Payment reference": p.reference,
          "UPI reference": p.upi,
          "Bank status": p.bankStatus,
          "Transaction date": p.txnDate,
          Status: p.status,
        })}
        filters={
          <>
            <FilterSelect
              label="All statuses"
              value={status}
              options={STATUS_OPTIONS}
              onChange={setStatus}
            />
            <FilterSelect
              label="All beneficiary types"
              value={type}
              options={["Dealer", "Referral", "Staff"]}
              onChange={setType}
            />
            <FilterSelect
              label="All branches"
              value={branch}
              options={COMMISSION_BRANCHES}
              onChange={setBranch}
            />
          </>
        }
        actions={(p) => (
          <>
            <Button
              size="sm"
              className="rounded-full h-8 bg-gradient-primary text-primary-foreground"
              disabled={p.status !== "Pending"}
              onClick={() => setConfirm({ row: p, action: "Approved" })}
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full h-8"
              disabled={p.status === "Paid" || p.status === "Rejected"}
              onClick={() => setConfirm({ row: p, action: "Rejected" })}
            >
              <XCircle className="h-3.5 w-3.5 mr-1" />
              Reject
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full h-8"
              disabled={p.status !== "Approved"}
              onClick={() => {
                setPayNow(p);
                setRef("");
                setUpi("");
                setNote("");
              }}
            >
              <Wallet className="h-3.5 w-3.5 mr-1" />
              Mark paid
            </Button>
          </>
        )}
      />

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.action === "Rejected" ? "Reject" : "Approve"} payout?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.row.id} for {confirm?.row.beneficiary} (
              {confirm ? money(confirm.row.amount) : ""}) will be marked{" "}
              {confirm?.action.toLowerCase()}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction className="rounded-full" onClick={commit}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!payNow} onOpenChange={(o) => !o && setPayNow(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark payout as paid</DialogTitle>
            <DialogDescription>
              {payNow?.id} · {payNow?.beneficiary} · {payNow ? money(payNow.amount) : ""} via{" "}
              {payNow?.method}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Payment reference (NEFT / RTGS)</Label>
              <Input
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                placeholder="NEFT880021"
                className="rounded-xl h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">UPI reference</Label>
              <Input
                value={upi}
                onChange={(e) => setUpi(e.target.value)}
                placeholder="4210 9987 3321"
                className="rounded-xl h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Remarks</Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="rounded-xl min-h-[72px]"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="ghost" className="rounded-full" onClick={() => setPayNow(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={markPaid}
            >
              Confirm payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* -------------------------------------------------------------------- Reports */

type Period = "Daily" | "Weekly" | "Monthly" | "Yearly";
type GroupBy = "Dealer-wise" | "Referral-wise" | "Staff-wise";

function ReportsTab({ txns }: { txns: CommissionTxn[] }) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const [group, setGroup] = useState<GroupBy>("Dealer-wise");
  const [branch, setBranch] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const scoped = txns.filter(
    (t) =>
      (branch === "all" || t.branch === branch) &&
      (!from || t.created >= from) &&
      (!to || t.created <= to),
  );

  const key = group === "Dealer-wise" ? "dealer" : group === "Referral-wise" ? "referral" : "staff";
  const grouped = summarise(scoped, key);

  const bucket = (date: string) => {
    const d = new Date(date);
    if (period === "Daily") return date;
    if (period === "Yearly") return String(d.getFullYear());
    if (period === "Monthly") return date.slice(0, 7);
    const week = Math.ceil(d.getDate() / 7);
    return `${date.slice(0, 7)} · W${week}`;
  };

  const periodRows = useMemo(() => {
    const map = new Map<
      string,
      { id: string; period: string; entries: number; business: number; commission: number }
    >();
    scoped.forEach((t) => {
      const k = bucket(t.created);
      const row = map.get(k) ?? { id: k, period: k, entries: 0, business: 0, commission: 0 };
      row.entries += 1;
      row.business += t.value;
      row.commission += t.amount;
      map.set(k, row);
    });
    return [...map.values()].sort((a, b) => (a.period < b.period ? 1 : -1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoped, period]);

  return (
    <div className="space-y-4">
      <SectionCard
        title="Report configuration"
        description="Pick a period and grouping, then export to PDF, Excel or CSV."
        right={
          <ExportMenu
            name={`Commission Report ${period} ${group}`}
            rows={() =>
              grouped.map((r) => ({
                Beneficiary: r.beneficiary,
                Invoices: r.entries,
                "Business value": r.business,
                "Commission earned": r.earned,
                Pending: r.pending,
                Paid: r.paid,
              }))
            }
          />
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="Period"
            value={period}
            options={["Daily", "Weekly", "Monthly", "Yearly"]}
            onChange={(v) => setPeriod((v === "all" ? "Monthly" : v) as Period)}
          />
          <FilterSelect
            label="Grouping"
            value={group}
            options={["Dealer-wise", "Referral-wise", "Staff-wise"]}
            onChange={(v) => setGroup((v === "all" ? "Dealer-wise" : v) as GroupBy)}
          />
          <FilterSelect
            label="All branches"
            value={branch}
            options={COMMISSION_BRANCHES}
            onChange={setBranch}
          />
          <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
        </div>
      </SectionCard>

      <div className="grid lg:grid-cols-2 gap-4">
        <SectionCard
          title={`${period} commission summary`}
          description="Aggregated commission for each period bucket."
        >
          <div className="space-y-2">
            {periodRows.slice(0, 8).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-sm border-b border-border/60 py-2 last:border-0"
              >
                <div>
                  <div className="font-medium">{r.period}</div>
                  <div className="text-xs text-muted-foreground">
                    {r.entries} invoices · {money(r.business)} business
                  </div>
                </div>
                <span className="font-semibold">{money(r.commission)}</span>
              </div>
            ))}
            {periodRows.length === 0 && (
              <div className="text-sm text-muted-foreground py-6 text-center">
                No data for this range
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title={`${group} report`}
          description="Beneficiary level commission for the selected filters."
          right={
            <ExportMenu
              name={`Commission ${period} Buckets`}
              rows={() =>
                periodRows.map((r) => ({
                  Period: r.period,
                  Invoices: r.entries,
                  "Business value": r.business,
                  Commission: r.commission,
                }))
              }
              label="Export buckets"
            />
          }
        >
          <div className="space-y-2">
            {grouped.slice(0, 8).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-sm border-b border-border/60 py-2 last:border-0"
              >
                <div>
                  <div className="font-medium">{r.beneficiary}</div>
                  <div className="text-xs text-muted-foreground">
                    {r.entries} invoices · pending {money(r.pending)}
                  </div>
                </div>
                <span className="font-semibold">{money(r.earned)}</span>
              </div>
            ))}
            {grouped.length === 0 && (
              <div className="text-sm text-muted-foreground py-6 text-center">
                No data for this range
              </div>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Page shell */

function CommissionPage() {
  const { rules, txns, ledger, payouts, audit } = useCommissionData();
  const day = today();

  const log = (action: string, detail: string) =>
    audit.setRows([
      {
        id: `CA-${Date.now().toString().slice(-5)}`,
        at: `${day} ${new Date().toTimeString().slice(0, 5)}`,
        actor: "Admin User",
        action,
        detail,
      },
      ...audit.rows,
    ]);

  const total = txns.rows.reduce((a, t) => a + t.amount, 0);
  const pending = txns.rows
    .filter((t) => t.status === "Pending" || t.status === "Approved")
    .reduce((a, t) => a + t.amount, 0);
  const paid = txns.rows.filter((t) => t.status === "Paid").reduce((a, t) => a + t.amount, 0);
  const todayTotal = txns.rows.filter((t) => t.created === day).reduce((a, t) => a + t.amount, 0);
  const monthly = txns.rows
    .filter((t) => t.created.slice(0, 7) === day.slice(0, 7))
    .reduce((a, t) => a + t.amount, 0);
  const beneficiaries = new Set([
    ...txns.rows.map((t) => t.dealer),
    ...txns.rows.map((t) => t.referral).filter((r) => r && r !== "—"),
    ...txns.rows.map((t) => t.staff),
  ]).size;

  return (
    <AdminPage
      title="Commission Management"
      subtitle="Configure commission rules and track dealer, referral and staff earnings end to end."
      kpis={[
        { label: "Total commission", value: money(total) },
        { label: "Pending commission", value: money(pending) },
        { label: "Paid commission", value: money(paid) },
        { label: "Today's commission", value: money(todayTotal) },
        { label: "Monthly commission", value: money(monthly) },
        { label: "Total beneficiaries", value: String(beneficiaries) },
      ]}
    >
      <AdminTabs
        tabs={[
          {
            value: "dashboard",
            label: "Dashboard",
            icon: BadgeIndianRupee,
            content: <DashboardTab txns={txns.rows} payouts={payouts.rows} audit={audit.rows} />,
          },
          {
            value: "rules",
            label: "Commission Rules",
            icon: Percent,
            content: <RulesTab rules={rules.rows} setRules={rules.setRows} log={log} />,
          },
          {
            value: "tracking",
            label: "Live Tracking",
            icon: Activity,
            content: <TrackingTab txns={txns.rows} />,
          },
          {
            value: "dealer",
            label: "Dealer Commission",
            icon: Handshake,
            content: <BeneficiaryTab txns={txns.rows} kind="dealer" label="Dealer" />,
          },
          {
            value: "referral",
            label: "Referral Commission",
            icon: Users,
            content: <BeneficiaryTab txns={txns.rows} kind="referral" label="Referral" />,
          },
          {
            value: "staff",
            label: "Staff Commission",
            icon: Coins,
            content: <BeneficiaryTab txns={txns.rows} kind="staff" label="Staff" />,
          },
          {
            value: "ledger",
            label: "Commission Ledger",
            icon: BookOpen,
            content: <LedgerTab ledger={ledger.rows} />,
          },
          {
            value: "payouts",
            label: "Payout Management",
            icon: Wallet,
            content: <PayoutsTab payouts={payouts.rows} setPayouts={payouts.setRows} log={log} />,
          },
          {
            value: "reports",
            label: "Reports",
            icon: FileBarChart,
            content: <ReportsTab txns={txns.rows} />,
          },
        ]}
      />
    </AdminPage>
  );
}

export type { BeneficiaryType };
