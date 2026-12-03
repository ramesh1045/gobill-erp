import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { BellRing, Pencil } from "lucide-react";
import { AdminPage, Pill, RecordTable, SectionCard, type Column } from "@/components/admin/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { inr } from "@/lib/admin-store";
import { SUBSCRIPTIONS, TARIFF_PLANS, daysBetween, type Subscription } from "@/lib/tariff-data";
import {
  saveGraceSettings,
  sendDunningReminder,
  suspendSubscription,
  type GraceSettings,
} from "@/lib/dunning-service";

export const Route = createFileRoute("/app/admin/tariff-dunning")({
  head: () => ({
    meta: [{ title: "Tariff & Dunning — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: TariffDunning,
});

type Bucket = "15 days" | "7 days" | "Expired" | "Grace Period";
type Stage = "First Reminder" | "Second Reminder" | "Final Reminder" | "Grace Period" | "Suspended";
type Row = Subscription & {
  days: number;
  bucket: Bucket | null;
  stage: Stage;
  lastReminder: string;
};

const STAGES: Stage[] = [
  "First Reminder",
  "Second Reminder",
  "Final Reminder",
  "Grace Period",
  "Suspended",
];
const today = () => new Date().toISOString().slice(0, 10);

function TariffDunning() {
  const [grace, setGrace] = useState<GraceSettings>({
    enabled: true,
    days: 7,
    before: 15,
    after: 3,
    autoSuspend: true,
  });
  const [overrides, setOverrides] = useState<Record<string, Partial<Row>>>({});
  const [confirm, setConfirm] = useState<Row | null>(null);
  const [editPlan, setEditPlan] = useState<string | null>(null);

  const rows: Row[] = useMemo(
    () =>
      SUBSCRIPTIONS.map((s) => {
        const days = daysBetween(today(), s.expiry);
        const bucket: Bucket | null =
          s.status === "Suspended"
            ? null
            : days < 0 && grace.enabled && -days <= grace.days
              ? "Grace Period"
              : days < 0
                ? "Expired"
                : days <= 7
                  ? "7 days"
                  : days <= 15
                    ? "15 days"
                    : null;
        const stage: Stage =
          s.status === "Suspended"
            ? "Suspended"
            : bucket === "Grace Period"
              ? "Grace Period"
              : days < 0
                ? grace.autoSuspend
                  ? "Suspended"
                  : "Final Reminder"
                : days <= 3
                  ? "Final Reminder"
                  : days <= 7
                    ? "Second Reminder"
                    : "First Reminder";
        return { ...s, days, bucket, stage, lastReminder: "—", ...overrides[s.id] };
      }),
    [grace, overrides],
  );

  const remind = (r: Row) => {
    const res = sendDunningReminder(r.id, r.stage);
    if (!res.ok) return toast.error(res.error);
    setOverrides((o) => ({
      ...o,
      [r.id]: {
        ...o[r.id],
        lastReminder: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      },
    }));
    toast.success(`${r.stage} queued for ${r.customer}`);
  };

  const columns: Column<Row>[] = [
    { key: "customer", label: "Customer" },
    { key: "planName", label: "Plan" },
    { key: "id", label: "License" },
    { key: "expiry", label: "Expiry Date" },
    {
      key: "days",
      label: "Days Remaining",
      render: (r) => (
        <span
          className={
            r.days < 0
              ? "text-destructive font-medium"
              : r.days <= 7
                ? "text-warning font-medium"
                : ""
          }
        >
          {r.days < 0 ? `${-r.days} overdue` : r.days}
        </span>
      ),
    },
    {
      key: "stage",
      label: "Status",
      render: (r) => (
        <Pill
          value={
            r.stage === "Suspended" ? "Suspended" : r.stage === "Grace Period" ? "Pending" : r.stage
          }
        />
      ),
    },
    { key: "lastReminder", label: "Last Reminder" },
  ];
  const actions = (r: Row) => (
    <>
      <Button
        size="sm"
        variant="outline"
        className="rounded-full gap-1"
        disabled={r.stage === "Suspended"}
        onClick={() => remind(r)}
      >
        <BellRing className="h-3.5 w-3.5" />
        Remind
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="rounded-full text-destructive"
        disabled={r.stage === "Suspended"}
        onClick={() => setConfirm(r)}
      >
        Suspend
      </Button>
    </>
  );

  const buckets: Bucket[] = ["15 days", "7 days", "Expired", "Grace Period"];
  const count = (b: Bucket) => rows.filter((r) => r.bucket === b).length;
  const plan = TARIFF_PLANS.find((p) => p.id === editPlan);

  return (
    <AdminPage
      title="Tariff & Dunning"
      subtitle="Subscription expiry alerts, grace period and payment follow-up."
      kpis={[
        { label: "Expiring in 15 days", value: String(count("15 days")) },
        { label: "Expiring in 7 days", value: String(count("7 days")), trend: "down" },
        { label: "Expired", value: String(count("Expired")), trend: "down" },
        { label: "In grace period", value: String(count("Grace Period")) },
      ]}
    >
      <SectionCard
        title="Dunning stages"
        description="Each subscription moves through these reminder stages."
      >
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {STAGES.map((s, i) => (
            <div key={s} className="rounded-xl border bg-muted/30 p-3 text-center">
              <div className="text-[11px] text-muted-foreground">Stage {i + 1}</div>
              <div className="text-sm font-semibold">{s}</div>
              <div className="text-lg font-bold mt-1">
                {rows.filter((r) => r.stage === s && (r.bucket || s === "Suspended")).length}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <Tabs defaultValue="15 days" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1 rounded-2xl bg-muted/60 p-1">
          {buckets.map((b) => (
            <TabsTrigger
              key={b}
              value={b}
              className="rounded-full data-[state=active]:bg-background"
            >
              {b === "15 days" || b === "7 days" ? `Expiring in ${b}` : b} ({count(b)})
            </TabsTrigger>
          ))}
        </TabsList>
        {buckets.map((b) => (
          <TabsContent key={b} value={b}>
            <RecordTable
              columns={columns}
              rows={rows.filter((r) => r.bucket === b)}
              actions={actions}
              empty="No subscriptions in this group."
            />
          </TabsContent>
        ))}
      </Tabs>

      <SectionCard title="Grace period controls">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div className="flex items-center gap-2">
            <Switch
              id="g-en"
              checked={grace.enabled}
              onCheckedChange={(v) => setGrace({ ...grace, enabled: v })}
            />
            <Label htmlFor="g-en">Grace period</Label>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="g-d">Duration (days)</Label>
            <Input
              id="g-d"
              type="number"
              value={grace.days}
              disabled={!grace.enabled}
              onChange={(e) => setGrace({ ...grace, days: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="g-b">Remind before expiry (days)</Label>
            <Input
              id="g-b"
              type="number"
              value={grace.before}
              onChange={(e) => setGrace({ ...grace, before: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="g-a">Remind after expiry (days)</Label>
            <Input
              id="g-a"
              type="number"
              value={grace.after}
              onChange={(e) => setGrace({ ...grace, after: Number(e.target.value) })}
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="g-s"
              checked={grace.autoSuspend}
              onCheckedChange={(v) => setGrace({ ...grace, autoSuspend: v })}
            />
            <Label htmlFor="g-s">Auto-suspend after grace</Label>
          </div>
        </div>
        <Button
          className="mt-4 rounded-full bg-gradient-primary text-primary-foreground"
          onClick={() => {
            const res = saveGraceSettings(grace);
            if (res.ok) {
              toast.success("Grace settings applied to this view");
            } else {
              toast.error(res.error);
            }
          }}
        >
          Apply settings
        </Button>
      </SectionCard>

      <SectionCard title="Tariff / plan pricing">
        <RecordTable
          columns={[
            { key: "name", label: "Plan" },
            { key: "m", label: "Monthly", render: (p) => inr(monthly(p.basePrice, p.cycle)) },
            { key: "q", label: "Quarterly", render: (p) => inr(monthly(p.basePrice, p.cycle) * 3) },
            { key: "y", label: "Annual", render: (p) => inr(monthly(p.basePrice, p.cycle) * 12) },
            {
              key: "autoRenew",
              label: "Renewal",
              render: (p) => <Pill value={p.autoRenew ? "Active" : "Pending"} />,
            },
          ]}
          rows={TARIFF_PLANS.filter((p) => p.cycle !== "Lifetime")}
          actions={(p) => (
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full"
              onClick={() => setEditPlan(p.id)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
        />
      </SectionCard>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Suspend {confirm?.customer}?</AlertDialogTitle>
            <AlertDialogDescription>
              Their {confirm?.planName} subscription will be marked suspended.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full"
              onClick={() => {
                if (!confirm) return;
                suspendSubscription(confirm.id);
                setOverrides((o) => ({
                  ...o,
                  [confirm.id]: { ...o[confirm.id], stage: "Suspended" },
                }));
                toast.success(`${confirm.customer} suspended`);
              }}
            >
              Suspend
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!plan} onOpenChange={(o) => !o && setEditPlan(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configure {plan?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Prices, validity and renewal rules for this plan are managed in Tariff Plans & Validity.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditPlan(null)}>
              Close
            </Button>
            <Button asChild className="bg-gradient-primary text-primary-foreground">
              <a href="/app/admin/tariffs">Open Tariff Plans</a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}

const CYCLE_MONTHS: Record<string, number> = {
  Monthly: 1,
  Quarterly: 3,
  "Half-Yearly": 6,
  Yearly: 12,
  Custom: 1,
};
const monthly = (price: number, cycle: string) => Math.round(price / (CYCLE_MONTHS[cycle] ?? 1));
