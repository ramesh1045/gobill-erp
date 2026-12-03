import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Activity,
  CalendarClock,
  Copy,
  Eye,
  LayoutDashboard,
  Layers,
  Pencil,
  Power,
  PowerOff,
  Receipt,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { AdminPage, AdminTabs, Mono, Pill, SectionCard } from "@/components/admin/parts";
import {
  CommissionTable,
  FilterSelect,
  type CommissionColumn,
} from "@/components/admin/commission-parts";
import { ExportMenu } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { inr, today, useCollection } from "@/lib/admin-store";
import {
  BILLING_CYCLES,
  DEALERS,
  FEATURE_MODULES,
  PAYMENT_STATUSES,
  PLAN_STATUSES,
  PLAN_TYPES,
  RENEWAL_HISTORY,
  SUBSCRIPTIONS,
  SUBSCRIPTION_STATUSES,
  TARIFF_PLANS,
  CYCLE_DAYS,
  emptyPlan,
  finalPrice,
  shift,
  validatePlan,
  validityState,
  type BillingCycle,
  type FeatureConfig,
  type PaymentStatus,
  type PlanStatus,
  type PlanType,
  type Subscription,
  type SubscriptionStatus,
  type TariffPlan,
} from "@/lib/tariff-data";

export const Route = createFileRoute("/app/admin/tariffs")({
  head: () => ({
    meta: [
      { title: "Tariff Plans & Validity — GoBill ERP" },
      {
        name: "description",
        content:
          "Create tariff plans, configure feature matrices, manage validity and track subscriptions.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TariffPage,
});

const money = (n: number) => inr(n);
const ev = (action: string, detail: string) => ({ at: today(), action, detail, actor: "Admin" });

/* --------------------------------------------------------------- dashboard */

function DashboardTab({ plans, subs }: { plans: TariffPlan[]; subs: Subscription[] }) {
  const expiringSoon = plans.filter((p) => validityState(p.expiryDate) === "Expiring Soon");
  const stats = [
    { label: "Total plans", value: String(plans.length) },
    { label: "Active plans", value: String(plans.filter((p) => p.status === "Active").length) },
    { label: "Inactive plans", value: String(plans.filter((p) => p.status === "Inactive").length) },
    { label: "Free plans", value: String(plans.filter((p) => p.type === "Free").length) },
    { label: "Paid plans", value: String(plans.filter((p) => p.type !== "Free").length) },
    { label: "Plans expiring soon", value: String(expiringSoon.length) },
    {
      label: "Active subscriptions",
      value: String(
        subs.filter((s) => s.status === "Active" || s.status === "Expiring Soon").length,
      ),
    },
    {
      label: "Recurring value",
      value: money(subs.filter((s) => s.status === "Active").reduce((a, s) => a + s.amount, 0)),
    },
  ];

  const byType = PLAN_TYPES.map((t) => ({
    type: t,
    count: plans.filter((p) => p.type === t).length,
  }));
  const recent = plans
    .flatMap((p) => p.history.map((h) => ({ ...h, plan: p.code })))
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
            title="Subscribers by plan"
            description="Active subscriber distribution across the catalogue."
          >
            <div className="space-y-3">
              {[...plans]
                .sort((a, b) => b.subscribers - a.subscribers)
                .slice(0, 7)
                .map((p) => {
                  const max = Math.max(...plans.map((x) => x.subscribers), 1);
                  return (
                    <div key={p.id} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {p.name} <Mono>{p.code}</Mono>
                        </span>
                        <span className="text-muted-foreground">{p.subscribers}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-primary"
                          style={{ width: `${(p.subscribers / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Plan types" description="How the catalogue is split by tier.">
          <div className="space-y-3">
            {byType.map((t) => (
              <div key={t.type} className="flex items-center justify-between text-sm">
                <Pill value={t.type} />
                <span className="text-muted-foreground">
                  {t.count} plan{t.count === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Recent plan activity" description="Latest catalogue and pricing changes.">
        <div className="space-y-3">
          {recent.map((a, i) => (
            <div
              key={i}
              className="flex gap-3 text-sm border-b border-border/60 pb-3 last:border-0 last:pb-0"
            >
              <Activity className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <div className="font-medium">
                  {a.action} · <Mono>{a.plan}</Mono>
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

/* ------------------------------------------------------------ plan details */

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium">{value}</div>
    </div>
  );
}

function PlanSheet({
  plan,
  subs,
  onClose,
}: {
  plan: TariffPlan | null;
  subs: Subscription[];
  onClose: () => void;
}) {
  const linked = plan ? subs.filter((s) => s.planCode === plan.code) : [];
  const renewals = plan ? RENEWAL_HISTORY.filter((r) => r.planCode === plan.code) : [];
  return (
    <Sheet open={!!plan} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        {plan && (
          <>
            <SheetHeader>
              <SheetTitle>{plan.name}</SheetTitle>
              <SheetDescription>
                <Mono>{plan.code}</Mono> · {plan.description}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Plan type" value={plan.type} />
                <Info label="Billing cycle" value={plan.cycle} />
                <Info label="Validity" value={`${plan.validityDays} days`} />
                <Info label="Grace period" value={`${plan.gracePeriodDays} days`} />
                <div>
                  <div className="text-xs text-muted-foreground">Status</div>
                  <div className="mt-1">
                    <Pill value={plan.status} />
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Validity state</div>
                  <div className="mt-1">
                    <Pill value={validityState(plan.expiryDate)} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 p-4">
                <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-primary" /> Pricing
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="Base price" value={money(plan.basePrice)} />
                  <Info label="Discount" value={`${plan.discount}%`} />
                  <Info
                    label="Dealer price"
                    value={plan.dealerPrice ? money(plan.dealerPrice) : "—"}
                  />
                  <Info
                    label="Promotional price"
                    value={plan.promoPrice ? money(plan.promoPrice) : "—"}
                  />
                  <Info
                    label="Custom pricing"
                    value={plan.customPrice ? money(plan.customPrice) : "—"}
                  />
                  <Info label="Final price" value={money(finalPrice(plan))} />
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 p-4">
                <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-primary" /> Validity
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="Start date" value={plan.startDate} />
                  <Info label="Expiry date" value={plan.expiryDate} />
                  <Info
                    label="Renewal period"
                    value={plan.renewalDays ? `${plan.renewalDays} days` : "—"}
                  />
                  <Info
                    label="Renewal reminder"
                    value={plan.reminderDays ? `${plan.reminderDays} days before` : "—"}
                  />
                  <Info label="Auto renewal" value={plan.autoRenew ? "Enabled" : "Disabled"} />
                  <Info label="Active subscribers" value={String(plan.subscribers)} />
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Feature matrix & usage limits</div>
                <div className="rounded-2xl border border-border/70 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Module</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Usage</TableHead>
                        <TableHead className="text-right">Users</TableHead>
                        <TableHead className="text-right">Docs</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {FEATURE_MODULES.map((m) => {
                        const f = plan.features[m];
                        return (
                          <TableRow key={m}>
                            <TableCell className="text-sm">{m}</TableCell>
                            <TableCell>
                              <Pill value={f?.enabled ? "Enabled" : "Disabled"} />
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {f?.enabled ? f.usageLimit || "Unlimited" : "—"}
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {f?.enabled ? f.userLimit || "Unlimited" : "—"}
                            </TableCell>
                            <TableCell className="text-right text-sm">
                              {f?.enabled ? f.docLimit || "Unlimited" : "—"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">
                  Active subscribers ({linked.length})
                </div>
                <div className="space-y-2">
                  {linked.length === 0 && (
                    <div className="text-sm text-muted-foreground">
                      No subscriptions on this plan yet.
                    </div>
                  )}
                  {linked.slice(0, 8).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0"
                    >
                      <div>
                        <div className="font-medium">{s.customer}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.dealer} · expires {s.expiry}
                        </div>
                      </div>
                      <Pill value={s.status} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Renewal history</div>
                <div className="space-y-2">
                  {renewals.length === 0 && (
                    <div className="text-sm text-muted-foreground">No renewals recorded.</div>
                  )}
                  {renewals.map((r, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0"
                    >
                      <div>
                        <div className="font-medium">{r.customer}</div>
                        <div className="text-xs text-muted-foreground">
                          {r.at} · {r.note}
                        </div>
                      </div>
                      <span className="font-medium">{money(r.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Subscription history</div>
                <div className="space-y-3">
                  {plan.history.map((h, i) => (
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

/* ------------------------------------------------------------- plan dialog */

function NumberField({
  label,
  value,
  onChange,
  min = 0,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type="number"
        min={min}
        value={String(value)}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
      />
    </div>
  );
}

function PlanDialog({
  draft,
  setDraft,
  onSave,
}: {
  draft: TariffPlan | null;
  setDraft: (p: TariffPlan | null) => void;
  onSave: (p: TariffPlan) => void;
}) {
  return (
    <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{draft?.id ? "Edit tariff plan" : "New tariff plan"}</DialogTitle>
          <DialogDescription>
            Plan codes stay unique. Pricing and validity are validated before saving.
          </DialogDescription>
        </DialogHeader>
        {draft && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Plan name</Label>
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Premium Business"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Plan code</Label>
                <Input
                  value={draft.code}
                  className="font-mono"
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  placeholder="GB-PREM"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Plan type</Label>
                <Select
                  value={draft.type}
                  onValueChange={(v) =>
                    setDraft({
                      ...draft,
                      type: v as PlanType,
                      basePrice: v === "Free" ? 0 : draft.basePrice,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLAN_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Billing cycle</Label>
                <Select
                  value={draft.cycle}
                  onValueChange={(v) =>
                    setDraft({
                      ...draft,
                      cycle: v as BillingCycle,
                      validityDays: CYCLE_DAYS[v as BillingCycle],
                      renewalDays: CYCLE_DAYS[v as BillingCycle],
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BILLING_CYCLES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) => setDraft({ ...draft, status: v as PlanStatus })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLAN_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="rounded-2xl border border-border/70 p-4 space-y-3">
              <div className="text-sm font-semibold">Pricing</div>
              <div className="grid sm:grid-cols-3 gap-3">
                <NumberField
                  label="Base price (₹)"
                  value={draft.basePrice}
                  onChange={(v) => setDraft({ ...draft, basePrice: v })}
                />
                <NumberField
                  label="Discount (%)"
                  value={draft.discount}
                  onChange={(v) => setDraft({ ...draft, discount: v })}
                />
                <NumberField
                  label="Dealer price (₹)"
                  value={draft.dealerPrice}
                  onChange={(v) => setDraft({ ...draft, dealerPrice: v })}
                />
                <NumberField
                  label="Promotional price (₹)"
                  value={draft.promoPrice}
                  onChange={(v) => setDraft({ ...draft, promoPrice: v })}
                />
                <NumberField
                  label="Custom price (₹)"
                  value={draft.customPrice}
                  onChange={(v) => setDraft({ ...draft, customPrice: v })}
                />
                <div className="space-y-1.5">
                  <Label>Final price</Label>
                  <div className="h-9 flex items-center px-3 rounded-md bg-muted/60 text-sm font-semibold">
                    {money(finalPrice(draft))}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/70 p-4 space-y-3">
              <div className="text-sm font-semibold">Validity</div>
              <div className="grid sm:grid-cols-3 gap-3">
                <NumberField
                  label="Validity (days)"
                  value={draft.validityDays}
                  onChange={(v) => setDraft({ ...draft, validityDays: v })}
                  min={1}
                />
                <NumberField
                  label="Renewal period (days)"
                  value={draft.renewalDays}
                  onChange={(v) => setDraft({ ...draft, renewalDays: v })}
                />
                <NumberField
                  label="Grace period (days)"
                  value={draft.gracePeriodDays}
                  onChange={(v) => setDraft({ ...draft, gracePeriodDays: v })}
                />
                <div className="space-y-1.5">
                  <Label>Start date</Label>
                  <Input
                    type="date"
                    value={draft.startDate}
                    onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Expiry date</Label>
                  <Input
                    type="date"
                    value={draft.expiryDate}
                    onChange={(e) => setDraft({ ...draft, expiryDate: e.target.value })}
                  />
                </div>
                <NumberField
                  label="Reminder (days before)"
                  value={draft.reminderDays}
                  onChange={(v) => setDraft({ ...draft, reminderDays: v })}
                />
              </div>
              <div className="flex items-center gap-3 pt-1">
                <Switch
                  checked={draft.autoRenew}
                  onCheckedChange={(v) => setDraft({ ...draft, autoRenew: v })}
                />
                <span className="text-sm">Auto renewal</span>
              </div>
            </div>

            <div className="rounded-2xl border border-border/70 p-4 space-y-3">
              <div className="text-sm font-semibold">Feature matrix</div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Module</TableHead>
                      <TableHead className="w-24">Enabled</TableHead>
                      <TableHead className="w-28">Usage limit</TableHead>
                      <TableHead className="w-28">User limit</TableHead>
                      <TableHead className="w-28">Doc limit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {FEATURE_MODULES.map((m) => {
                      const f: FeatureConfig = draft.features[m] ?? {
                        enabled: false,
                        usageLimit: 0,
                        userLimit: 0,
                        docLimit: 0,
                      };
                      const set = (patch: Partial<FeatureConfig>) =>
                        setDraft({
                          ...draft,
                          features: { ...draft.features, [m]: { ...f, ...patch } },
                        });
                      return (
                        <TableRow key={m}>
                          <TableCell className="text-sm">{m}</TableCell>
                          <TableCell>
                            <Switch
                              checked={f.enabled}
                              onCheckedChange={(v) => set({ enabled: v })}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              disabled={!f.enabled}
                              value={String(f.usageLimit)}
                              onChange={(e) => set({ usageLimit: Number(e.target.value) || 0 })}
                              className="h-8"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              disabled={!f.enabled}
                              value={String(f.userLimit)}
                              onChange={(e) => set({ userLimit: Number(e.target.value) || 0 })}
                              className="h-8"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              disabled={!f.enabled}
                              value={String(f.docLimit)}
                              onChange={(e) => set({ docLimit: Number(e.target.value) || 0 })}
                              className="h-8"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <p className="text-[11px] text-muted-foreground">Use 0 for unlimited.</p>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => setDraft(null)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => draft && onSave(draft)}
          >
            Save plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------------------------------------- plans tab */

type Confirm = { title: string; description: string; action: () => void } | null;

function PlansTab({
  plans,
  setPlans,
  subs,
  onView,
}: {
  plans: TariffPlan[];
  setPlans: (p: TariffPlan[]) => void;
  subs: Subscription[];
  onView: (p: TariffPlan) => void;
}) {
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [cycle, setCycle] = useState("all");
  const [expiry, setExpiry] = useState("all");
  const [draft, setDraft] = useState<TariffPlan | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const filtered = plans.filter(
    (p) =>
      (type === "all" || p.type === type) &&
      (status === "all" || p.status === status) &&
      (cycle === "all" || p.cycle === cycle) &&
      (expiry === "all" || validityState(p.expiryDate) === expiry),
  );

  const save = (d: TariffPlan) => {
    const error = validatePlan(d, plans);
    if (error) {
      toast.error(error);
      return;
    }
    const isNew = !d.id;
    const row: TariffPlan = {
      ...d,
      code: d.code.trim().toUpperCase(),
      name: d.name.trim(),
      id: d.id || `PLN-${Date.now().toString().slice(-6)}`,
      history: isNew
        ? [ev("Plan created", `${d.name} created from the admin console`)]
        : [ev("Plan updated", `${d.code} details edited`), ...d.history],
    };
    setPlans(isNew ? [row, ...plans] : plans.map((p) => (p.id === row.id ? row : p)));
    setDraft(null);
    toast.success(isNew ? `Plan ${row.code} created` : `${row.code} updated`);
  };

  const duplicate = (p: TariffPlan) => {
    let code = `${p.code}-C`;
    let n = 2;
    while (plans.some((x) => x.code === code)) {
      code = `${p.code}-C${n}`;
      n += 1;
    }
    setDraft({ ...p, id: "", code, name: `${p.name} (Copy)`, subscribers: 0, history: [] });
  };

  const patch = (
    id: string,
    changes: Partial<TariffPlan>,
    log: { action: string; detail: string },
  ) =>
    setPlans(
      plans.map((p) =>
        p.id === id ? { ...p, ...changes, history: [ev(log.action, log.detail), ...p.history] } : p,
      ),
    );

  const activate = (p: TariffPlan) => {
    patch(
      p.id,
      { status: "Active" },
      { action: "Plan activated", detail: `${p.code} is open for new subscriptions` },
    );
    toast.success(`${p.code} activated`);
  };

  const askDeactivate = (p: TariffPlan) =>
    setConfirm({
      title: `Deactivate ${p.code}?`,
      description: `${p.subscribers} existing subscribers keep their access, but no new subscriptions can be created on this plan.`,
      action: () => {
        patch(
          p.id,
          { status: "Inactive" },
          { action: "Plan deactivated", detail: `${p.code} closed for new signups` },
        );
        toast.success(`${p.code} deactivated`);
      },
    });

  const askDelete = (p: TariffPlan) =>
    setConfirm({
      title: `Delete ${p.code}?`,
      description:
        p.subscribers > 0
          ? `This plan still has ${p.subscribers} subscribers. Deleting removes it from the catalogue permanently.`
          : "This removes the plan from the catalogue permanently.",
      action: () => {
        setPlans(plans.filter((x) => x.id !== p.id));
        toast.success(`${p.code} deleted`);
      },
    });

  const columns: CommissionColumn<TariffPlan>[] = [
    { key: "name", label: "Plan Name" },
    { key: "code", label: "Plan Code", render: (p) => <Mono>{p.code}</Mono> },
    { key: "type", label: "Plan Type", render: (p) => <Pill value={p.type} /> },
    {
      key: "price",
      label: "Price",
      value: (p) => finalPrice(p),
      render: (p) => (
        <span>
          {money(finalPrice(p))}
          {finalPrice(p) !== p.basePrice && (
            <span className="ml-1 text-xs text-muted-foreground line-through">
              {money(p.basePrice)}
            </span>
          )}
        </span>
      ),
    },
    { key: "cycle", label: "Billing Cycle" },
    {
      key: "validityDays",
      label: "Validity",
      value: (p) => p.validityDays,
      render: (p) => `${p.validityDays} days`,
    },
    { key: "subscribers", label: "Active Subscribers", value: (p) => p.subscribers },
    { key: "status", label: "Status", render: (p) => <Pill value={p.status} /> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Catalogue of tariff plans with pricing, validity and feature entitlements.
        </p>
        <Button
          onClick={() => setDraft(emptyPlan())}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Layers className="h-4 w-4" /> New Plan
        </Button>
      </div>

      <CommissionTable
        columns={columns}
        rows={filtered}
        exportName="Tariff Plans"
        searchPlaceholder="Search by plan name or code…"
        exportRow={(p) => ({
          Plan: p.name,
          Code: p.code,
          Type: p.type,
          "Base Price": p.basePrice,
          "Discount %": p.discount,
          "Final Price": finalPrice(p),
          Cycle: p.cycle,
          "Validity (days)": p.validityDays,
          "Grace (days)": p.gracePeriodDays,
          Start: p.startDate,
          Expiry: p.expiryDate,
          Validity: validityState(p.expiryDate),
          Subscribers: p.subscribers,
          Status: p.status,
        })}
        filters={
          <>
            <FilterSelect
              label="All plan types"
              value={type}
              options={[...PLAN_TYPES]}
              onChange={setType}
            />
            <FilterSelect
              label="All statuses"
              value={status}
              options={[...PLAN_STATUSES]}
              onChange={setStatus}
            />
            <FilterSelect
              label="All billing cycles"
              value={cycle}
              options={[...BILLING_CYCLES]}
              onChange={setCycle}
            />
            <FilterSelect
              label="Any expiry"
              value={expiry}
              options={["Active", "Expiring Soon", "Expired"]}
              onChange={setExpiry}
            />
            <Button
              variant="ghost"
              className="rounded-full h-10"
              onClick={() => {
                setType("all");
                setStatus("all");
                setCycle("all");
                setExpiry("all");
              }}
            >
              Reset
            </Button>
          </>
        }
        actions={(p) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="View"
              onClick={() => onView(p)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Edit"
              onClick={() => setDraft(p)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Duplicate"
              onClick={() => duplicate(p)}
            >
              <Copy className="h-4 w-4" />
            </Button>
            {p.status === "Inactive" ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                title="Activate"
                onClick={() => activate(p)}
              >
                <Power className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                title="Deactivate"
                onClick={() => askDeactivate(p)}
              >
                <PowerOff className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Delete"
              onClick={() => askDelete(p)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        )}
        footer={<span>{subs.length} subscriptions linked across the catalogue.</span>}
      />

      <PlanDialog draft={draft} setDraft={setDraft} onSave={save} />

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

/* ------------------------------------------------------------- feature tab */

function FeatureMatrixTab({
  plans,
  setPlans,
}: {
  plans: TariffPlan[];
  setPlans: (p: TariffPlan[]) => void;
}) {
  const [code, setCode] = useState(plans[0]?.code ?? "");
  const plan = plans.find((p) => p.code === code) ?? plans[0];

  const set = (module: string, patch: Partial<FeatureConfig>) => {
    if (!plan) return;
    const current = plan.features[module] ?? {
      enabled: false,
      usageLimit: 0,
      userLimit: 0,
      docLimit: 0,
    };
    setPlans(
      plans.map((p) =>
        p.id === plan.id
          ? { ...p, features: { ...p.features, [module]: { ...current, ...patch } } }
          : p,
      ),
    );
  };

  if (!plan) return <SectionCard title="Feature matrix">No plans available.</SectionCard>;

  return (
    <SectionCard
      title="Feature matrix"
      description="Configure which modules and limits each plan unlocks. Use 0 for unlimited."
      right={
        <div className="flex items-center gap-2">
          <Select value={plan.code} onValueChange={(v) => setCode(v)}>
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {plans.map((p) => (
                <SelectItem key={p.id} value={p.code}>
                  {p.name} · {p.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ExportMenu
            name={`Feature Matrix ${plan.code}`}
            rows={() =>
              FEATURE_MODULES.map((m) => ({
                Module: m,
                Enabled: plan.features[m]?.enabled ? "Yes" : "No",
                "Usage Limit": plan.features[m]?.usageLimit || "Unlimited",
                "User Limit": plan.features[m]?.userLimit || "Unlimited",
                "Document Limit": plan.features[m]?.docLimit || "Unlimited",
              }))
            }
          />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Module</TableHead>
              <TableHead className="w-28">Enabled</TableHead>
              <TableHead className="w-32">Usage limit</TableHead>
              <TableHead className="w-32">User limit</TableHead>
              <TableHead className="w-32">Document limit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {FEATURE_MODULES.map((m) => {
              const f = plan.features[m] ?? {
                enabled: false,
                usageLimit: 0,
                userLimit: 0,
                docLimit: 0,
              };
              return (
                <TableRow key={m}>
                  <TableCell className="text-sm">{m}</TableCell>
                  <TableCell>
                    <Switch
                      checked={f.enabled}
                      onCheckedChange={(v) => {
                        set(m, { enabled: v });
                        toast.success(`${m} ${v ? "enabled" : "disabled"} for ${plan.code}`);
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      disabled={!f.enabled}
                      className="h-8"
                      value={String(f.usageLimit)}
                      onChange={(e) => set(m, { usageLimit: Number(e.target.value) || 0 })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      disabled={!f.enabled}
                      className="h-8"
                      value={String(f.userLimit)}
                      onChange={(e) => set(m, { userLimit: Number(e.target.value) || 0 })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      disabled={!f.enabled}
                      className="h-8"
                      value={String(f.docLimit)}
                      onChange={(e) => set(m, { docLimit: Number(e.target.value) || 0 })}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </SectionCard>
  );
}

/* ------------------------------------------------------------ validity tab */

function ValidityTab({
  plans,
  setPlans,
}: {
  plans: TariffPlan[];
  setPlans: (p: TariffPlan[]) => void;
}) {
  const [state, setState] = useState("all");
  const rows = plans.filter((p) => state === "all" || validityState(p.expiryDate) === state);

  const patch = (id: string, changes: Partial<TariffPlan>) => {
    const plan = plans.find((p) => p.id === id);
    if (!plan) return;
    const next = { ...plan, ...changes };
    if (next.expiryDate < next.startDate) {
      toast.error("Expiry date cannot be before the start date.");
      return;
    }
    if (next.gracePeriodDays < 0 || next.gracePeriodDays > 90) {
      toast.error("Grace period must be between 0 and 90 days.");
      return;
    }
    setPlans(plans.map((p) => (p.id === id ? next : p)));
  };

  const columns: CommissionColumn<TariffPlan>[] = [
    { key: "name", label: "Plan" },
    {
      key: "startDate",
      label: "Start Date",
      render: (p) => (
        <Input
          type="date"
          className="h-8 w-[145px]"
          value={p.startDate}
          onChange={(e) => patch(p.id, { startDate: e.target.value })}
        />
      ),
    },
    {
      key: "expiryDate",
      label: "Expiry Date",
      render: (p) => (
        <Input
          type="date"
          className="h-8 w-[145px]"
          value={p.expiryDate}
          onChange={(e) => patch(p.id, { expiryDate: e.target.value })}
        />
      ),
    },
    {
      key: "validityDays",
      label: "Validity",
      value: (p) => p.validityDays,
      render: (p) => `${p.validityDays} d`,
    },
    {
      key: "renewalDays",
      label: "Renewal",
      value: (p) => p.renewalDays,
      render: (p) => `${p.renewalDays} d`,
    },
    {
      key: "gracePeriodDays",
      label: "Grace",
      value: (p) => p.gracePeriodDays,
      render: (p) => (
        <Input
          type="number"
          min={0}
          max={90}
          className="h-8 w-20"
          value={String(p.gracePeriodDays)}
          onChange={(e) => patch(p.id, { gracePeriodDays: Number(e.target.value) || 0 })}
        />
      ),
    },
    {
      key: "autoRenew",
      label: "Auto Renewal",
      sortable: false,
      render: (p) => (
        <Switch checked={p.autoRenew} onCheckedChange={(v) => patch(p.id, { autoRenew: v })} />
      ),
    },
    {
      key: "reminderDays",
      label: "Reminder",
      value: (p) => p.reminderDays,
      render: (p) => (
        <Input
          type="number"
          min={0}
          className="h-8 w-20"
          value={String(p.reminderDays)}
          onChange={(e) => patch(p.id, { reminderDays: Number(e.target.value) || 0 })}
        />
      ),
    },
    {
      key: "state",
      label: "Validity State",
      value: (p) => validityState(p.expiryDate),
      render: (p) => <Pill value={validityState(p.expiryDate)} />,
    },
  ];

  const counts = ["Active", "Expiring Soon", "Expired"].map((s) => ({
    s,
    n: plans.filter((p) => validityState(p.expiryDate) === s).length,
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {counts.map((c) => (
          <div key={c.s} className="rounded-3xl border border-border/60 bg-card p-5 shadow-soft">
            <div className="text-xs text-muted-foreground">{c.s}</div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight">{c.n}</div>
          </div>
        ))}
      </div>

      <CommissionTable
        columns={columns}
        rows={rows}
        exportName="Plan Validity"
        searchPlaceholder="Search plan…"
        exportRow={(p) => ({
          Plan: p.name,
          Code: p.code,
          Start: p.startDate,
          Expiry: p.expiryDate,
          "Validity (days)": p.validityDays,
          "Renewal (days)": p.renewalDays,
          "Grace (days)": p.gracePeriodDays,
          "Auto Renewal": p.autoRenew ? "Yes" : "No",
          "Reminder (days)": p.reminderDays,
          State: validityState(p.expiryDate),
        })}
        filters={
          <>
            <FilterSelect
              label="Any validity state"
              value={state}
              options={["Active", "Expiring Soon", "Expired"]}
              onChange={setState}
            />
            <Button variant="ghost" className="rounded-full h-10" onClick={() => setState("all")}>
              Reset
            </Button>
          </>
        }
        footer={<span>Plans within 30 days of expiry are flagged as Expiring Soon.</span>}
      />
    </div>
  );
}

/* -------------------------------------------------------- subscriptions tab */

function SubscriptionsTab({
  subs,
  setSubs,
  plans,
}: {
  subs: Subscription[];
  setSubs: (s: Subscription[]) => void;
  plans: TariffPlan[];
}) {
  const [status, setStatus] = useState("all");
  const [dealer, setDealer] = useState("all");
  const [plan, setPlan] = useState("all");
  const [payment, setPayment] = useState("all");
  const [view, setView] = useState<Subscription | null>(null);
  const [change, setChange] = useState<{ row: Subscription; mode: "Upgrade" | "Downgrade" } | null>(
    null,
  );
  const [target, setTarget] = useState("");
  const [confirm, setConfirm] = useState<Confirm>(null);

  const rows = subs.filter(
    (s) =>
      (status === "all" || s.status === status) &&
      (dealer === "all" || s.dealer === dealer) &&
      (plan === "all" || s.planName === plan) &&
      (payment === "all" || s.payment === payment),
  );

  const patch = (id: string, changes: Partial<Subscription>) =>
    setSubs(subs.map((s) => (s.id === id ? { ...s, ...changes } : s)));

  const renew = (s: Subscription) => {
    const p = plans.find((x) => x.code === s.planCode);
    const days = p?.renewalDays || p?.validityDays || 30;
    const expiry = shift(days);
    patch(s.id, { start: today(), expiry, renewal: expiry, status: "Active", payment: "Paid" });
    toast.success(`${s.customer} renewed until ${expiry}`);
  };

  const applyChange = () => {
    if (!change || !target) {
      toast.error("Select a plan first.");
      return;
    }
    const p = plans.find((x) => x.code === target);
    if (!p) {
      toast.error("Plan not found.");
      return;
    }
    if (p.code === change.row.planCode) {
      toast.error("Select a different plan.");
      return;
    }
    patch(change.row.id, { planCode: p.code, planName: p.name, amount: finalPrice(p) });
    toast.success(`${change.row.customer} ${change.mode.toLowerCase()}d to ${p.name}`);
    setChange(null);
    setTarget("");
  };

  const columns: CommissionColumn<Subscription>[] = [
    { key: "customer", label: "Customer" },
    { key: "dealer", label: "Dealer" },
    {
      key: "planName",
      label: "Plan",
      render: (s) => (
        <span>
          {s.planName} <Mono>{s.planCode}</Mono>
        </span>
      ),
    },
    { key: "start", label: "Start Date" },
    { key: "expiry", label: "Expiry Date" },
    { key: "renewal", label: "Renewal Date" },
    { key: "amount", label: "Amount", value: (s) => s.amount, render: (s) => money(s.amount) },
    { key: "payment", label: "Payment", render: (s) => <Pill value={s.payment} /> },
    { key: "status", label: "Status", render: (s) => <Pill value={s.status} /> },
  ];

  return (
    <div className="space-y-4">
      <CommissionTable
        columns={columns}
        rows={rows}
        exportName="Subscriptions"
        searchPlaceholder="Search by customer, dealer or plan…"
        exportRow={(s) => ({
          Customer: s.customer,
          Dealer: s.dealer,
          Plan: s.planName,
          Code: s.planCode,
          Start: s.start,
          Expiry: s.expiry,
          Renewal: s.renewal,
          Amount: s.amount,
          Payment: s.payment,
          Status: s.status,
        })}
        filters={
          <>
            <FilterSelect
              label="All statuses"
              value={status}
              options={[...SUBSCRIPTION_STATUSES]}
              onChange={setStatus}
            />
            <FilterSelect
              label="All dealers"
              value={dealer}
              options={DEALERS}
              onChange={setDealer}
            />
            <FilterSelect
              label="All plans"
              value={plan}
              options={plans.map((p) => p.name)}
              onChange={setPlan}
            />
            <FilterSelect
              label="Any payment"
              value={payment}
              options={[...PAYMENT_STATUSES]}
              onChange={setPayment}
            />
            <Button
              variant="ghost"
              className="rounded-full h-10"
              onClick={() => {
                setStatus("all");
                setDealer("all");
                setPlan("all");
                setPayment("all");
              }}
            >
              Reset
            </Button>
          </>
        }
        actions={(s) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="View"
              onClick={() => setView(s)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 rounded-full"
              title="Upgrade"
              onClick={() => {
                setChange({ row: s, mode: "Upgrade" });
                setTarget("");
              }}
            >
              Upgrade
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 rounded-full"
              title="Downgrade"
              onClick={() => {
                setChange({ row: s, mode: "Downgrade" });
                setTarget("");
              }}
            >
              Downgrade
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 rounded-full"
              title="Renew"
              onClick={() => renew(s)}
            >
              Renew
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 rounded-full"
              title="Suspend"
              onClick={() =>
                setConfirm({
                  title: `Suspend ${s.customer}?`,
                  description: "Access is blocked immediately until the subscription is renewed.",
                  action: () => {
                    patch(s.id, { status: "Suspended" });
                    toast.success(`${s.customer} suspended`);
                  },
                })
              }
            >
              Suspend
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 rounded-full text-destructive"
              title="Cancel"
              onClick={() =>
                setConfirm({
                  title: `Cancel ${s.customer}'s subscription?`,
                  description:
                    "The subscription is closed and will not renew. This cannot be undone from here.",
                  action: () => {
                    patch(s.id, { status: "Cancelled", payment: "Refunded" });
                    toast.success(`${s.customer} cancelled`);
                  },
                })
              }
            >
              Cancel
            </Button>
          </>
        )}
      />

      <Sheet open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          {view && (
            <>
              <SheetHeader>
                <SheetTitle>{view.customer}</SheetTitle>
                <SheetDescription>
                  Subscription {view.id} · {view.planName}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <Info label="Dealer" value={view.dealer} />
                <Info label="Plan code" value={view.planCode} />
                <Info label="Start date" value={view.start} />
                <Info label="Expiry date" value={view.expiry} />
                <Info label="Renewal date" value={view.renewal} />
                <Info label="Amount" value={money(view.amount)} />
                <div>
                  <div className="text-xs text-muted-foreground">Status</div>
                  <div className="mt-1">
                    <Pill value={view.status} />
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Payment</div>
                  <div className="mt-1">
                    <Pill value={view.payment} />
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-5">
                Billing and payment gateway settlement are handled outside this module.
              </p>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={!!change} onOpenChange={(o) => !o && setChange(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{change?.mode} plan</DialogTitle>
            <DialogDescription>
              {change?.row.customer} is currently on {change?.row.planName}. Select the new plan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>New plan</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger>
                <SelectValue placeholder="Select a plan" />
              </SelectTrigger>
              <SelectContent>
                {plans
                  .filter((p) => p.status === "Active")
                  .map((p) => (
                    <SelectItem key={p.id} value={p.code}>
                      {p.name} · {money(finalPrice(p))}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setChange(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={applyChange}
            >
              Confirm {change?.mode.toLowerCase()}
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
            <AlertDialogCancel>Keep as is</AlertDialogCancel>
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

/* ---------------------------------------------------------------- pricing */

function PricingTab({ plans }: { plans: TariffPlan[] }) {
  const columns: CommissionColumn<TariffPlan>[] = [
    { key: "name", label: "Plan" },
    {
      key: "basePrice",
      label: "Base Price",
      value: (p) => p.basePrice,
      render: (p) => money(p.basePrice),
    },
    {
      key: "discount",
      label: "Discount",
      value: (p) => p.discount,
      render: (p) => `${p.discount}%`,
    },
    {
      key: "dealerPrice",
      label: "Dealer Price",
      value: (p) => p.dealerPrice,
      render: (p) => (p.dealerPrice ? money(p.dealerPrice) : "—"),
    },
    {
      key: "promoPrice",
      label: "Promotional",
      value: (p) => p.promoPrice,
      render: (p) => (p.promoPrice ? money(p.promoPrice) : "—"),
    },
    {
      key: "customPrice",
      label: "Custom",
      value: (p) => p.customPrice,
      render: (p) => (p.customPrice ? money(p.customPrice) : "—"),
    },
    {
      key: "final",
      label: "Final Price",
      value: (p) => finalPrice(p),
      render: (p) => <span className="font-semibold">{money(finalPrice(p))}</span>,
    },
    { key: "cycle", label: "Billing Cycle" },
  ];
  return (
    <CommissionTable
      columns={columns}
      rows={plans}
      exportName="Plan Pricing"
      searchPlaceholder="Search plan…"
      exportRow={(p) => ({
        Plan: p.name,
        Code: p.code,
        Base: p.basePrice,
        "Discount %": p.discount,
        Dealer: p.dealerPrice,
        Promotional: p.promoPrice,
        Custom: p.customPrice,
        Final: finalPrice(p),
        Cycle: p.cycle,
      })}
      footer={
        <span>
          Final price = custom price, else promotional price, else base price after discount.
        </span>
      }
    />
  );
}

/* -------------------------------------------------------------------- page */

function TariffPage() {
  const plansStore = useCollection<TariffPlan>("tariff-plans", TARIFF_PLANS);
  const subsStore = useCollection<Subscription>("tariff-subscriptions", SUBSCRIPTIONS);
  const plans = plansStore.rows;
  const subs = subsStore.rows;
  const [view, setView] = useState<TariffPlan | null>(null);

  const kpis = useMemo(
    () => [
      { label: "Total plans", value: String(plans.length) },
      { label: "Active plans", value: String(plans.filter((p) => p.status === "Active").length) },
      {
        label: "Expiring soon",
        value: String(plans.filter((p) => validityState(p.expiryDate) === "Expiring Soon").length),
      },
      {
        label: "Active subscriptions",
        value: String(
          subs.filter((s) => s.status === "Active" || s.status === "Expiring Soon").length,
        ),
      },
    ],
    [plans, subs],
  );

  return (
    <AdminPage
      title="Tariff Plans & Validity"
      subtitle="Build tariff plans, control feature entitlements, manage validity windows and track subscriptions."
      kpis={kpis}
      actions={
        <ExportMenu
          name="Tariff Plans"
          rows={() =>
            plans.map((p) => ({
              Plan: p.name,
              Code: p.code,
              Type: p.type,
              Price: finalPrice(p),
              Cycle: p.cycle,
              Validity: p.validityDays,
              Subscribers: p.subscribers,
              Status: p.status,
              Expiry: p.expiryDate,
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
            content: <DashboardTab plans={plans} subs={subs} />,
          },
          {
            value: "plans",
            label: "Plans",
            icon: Layers,
            content: (
              <PlansTab plans={plans} setPlans={plansStore.setRows} subs={subs} onView={setView} />
            ),
          },
          {
            value: "features",
            label: "Feature Matrix",
            icon: Layers,
            content: <FeatureMatrixTab plans={plans} setPlans={plansStore.setRows} />,
          },
          {
            value: "validity",
            label: "Validity",
            icon: CalendarClock,
            content: <ValidityTab plans={plans} setPlans={plansStore.setRows} />,
          },
          {
            value: "subscriptions",
            label: "Subscriptions",
            icon: Users,
            content: <SubscriptionsTab subs={subs} setSubs={subsStore.setRows} plans={plans} />,
          },
          {
            value: "pricing",
            label: "Pricing",
            icon: Receipt,
            content: <PricingTab plans={plans} />,
          },
        ]}
      />
      <PlanSheet plan={view} subs={subs} onClose={() => setView(null)} />
    </AdminPage>
  );
}
