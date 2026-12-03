import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Activity,
  Boxes,
  CheckCircle2,
  Copy,
  Eye,
  LayoutDashboard,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Puzzle,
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
  ADDONS,
  ADDON_CATEGORIES,
  ADDON_STATUSES,
  ASSIGNEE_TYPES,
  ASSIGNMENTS,
  BILLING_TYPES,
  MODULE_CATEGORIES,
  PLAN_NAMES,
  REQUESTS,
  REQUEST_STATUSES,
  emptyAddon,
  emptyFeature,
  nextRequestId,
  shift,
  uid,
  validateAddon,
  type Addon,
  type AddonAssignment,
  type AddonRequest,
  type AddonStatus,
  type AssigneeType,
  type BillingType,
  type PlanName,
  type RequestStatus,
} from "@/lib/addon-data";

export const Route = createFileRoute("/app/admin/addons")({
  head: () => ({
    meta: [
      { title: "Custom Add-on Management — GoBill ERP" },
      {
        name: "description",
        content:
          "Create add-ons, configure features, map plans, assign customers and track add-on requests.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AddonPage,
});

const money = (n: number) => inr(n);
const ev = (action: string, detail: string) => ({ at: today(), action, detail, actor: "Admin" });
const LIVE: AddonStatus[] = ["Active", "Approved", "Installed"];

/* -------------------------------------------------------------- dashboard */

function DashboardTab({
  addons,
  requests,
  assignments,
}: {
  addons: Addon[];
  requests: AddonRequest[];
  assignments: AddonAssignment[];
}) {
  const count = (s: AddonStatus) => addons.filter((a) => a.status === s).length;
  const stats = [
    { label: "Total add-ons", value: String(addons.length) },
    { label: "Active add-ons", value: String(count("Active")) },
    { label: "Inactive add-ons", value: String(count("Inactive")) },
    { label: "Draft add-ons", value: String(count("Draft")) },
    {
      label: "Requested add-ons",
      value: String(
        count("Requested") +
          requests.filter((r) => r.status === "Pending" || r.status === "Reviewing").length,
      ),
    },
    {
      label: "Installed add-ons",
      value: String(
        count("Installed") + addons.filter((a) => a.plugin.activationStatus === "Installed").length,
      ),
    },
    {
      label: "Active assignments",
      value: String(assignments.filter((a) => a.status === "Active").length),
    },
    { label: "Total add-on revenue", value: money(addons.reduce((s, a) => s + a.revenue, 0)) },
  ];

  const top = [...addons].sort((a, b) => b.revenue - a.revenue).slice(0, 6);
  const max = Math.max(...top.map((a) => a.revenue), 1);
  const recent = addons
    .flatMap((a) => a.history.map((h) => ({ ...h, code: a.code })))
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
          <SectionCard title="Revenue by add-on" description="Lifetime billed value per add-on.">
            <div className="space-y-3">
              {top.map((a) => (
                <div key={a.id} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                      {a.name} <Mono>{a.code}</Mono>
                    </span>
                    <span className="text-muted-foreground">{money(a.revenue)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-primary"
                      style={{ width: `${(a.revenue / max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Lifecycle spread" description="Add-ons by current lifecycle stage.">
          <div className="space-y-3">
            {ADDON_STATUSES.map((s) => (
              <div key={s} className="flex items-center justify-between text-sm">
                <Pill value={s} />
                <span className="text-muted-foreground">
                  {count(s)} add-on{count(s) === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Recent add-on activity"
        description="Latest catalogue, version and lifecycle changes."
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

/* ----------------------------------------------------------------- details */

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium break-words">{value}</div>
    </div>
  );
}

function AddonSheet({
  addon,
  assignments,
  requests,
  onClose,
}: {
  addon: Addon | null;
  assignments: AddonAssignment[];
  requests: AddonRequest[];
  onClose: () => void;
}) {
  const linked = addon ? assignments.filter((a) => a.addonCode === addon.code) : [];
  const reqs = addon ? requests.filter((r) => r.addonCode === addon.code) : [];
  const customers = linked.filter((a) => a.partyType === "Customer" || a.partyType === "Retailer");
  const dealers = linked.filter(
    (a) => a.partyType === "Dealer" || a.partyType === "Referral Partner",
  );

  return (
    <Sheet open={!!addon} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        {addon && (
          <>
            <SheetHeader>
              <SheetTitle>{addon.name}</SheetTitle>
              <SheetDescription>
                <Mono>{addon.code}</Mono> · {addon.description}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Category" value={addon.category} />
                <Info label="Version" value={`v${addon.version}`} />
                <Info label="Billing type" value={addon.billingType} />
                <Info label="Validity" value={`${addon.validityDays} days`} />
                <Info label="Start date" value={addon.startDate} />
                <Info label="Expiry date" value={addon.expiryDate} />
                <div>
                  <div className="text-xs text-muted-foreground">Status</div>
                  <div className="mt-1">
                    <Pill value={addon.status} />
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Plugin activation</div>
                  <div className="mt-1">
                    <Pill value={addon.plugin.activationStatus} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 p-4">
                <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-primary" /> Pricing
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="List price" value={money(addon.price)} />
                  <Info label="Billing type" value={addon.billingType} />
                  <Info label="Active customers" value={String(addon.activeCustomers)} />
                  <Info label="Lifetime revenue" value={money(addon.revenue)} />
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Feature list & usage limits</div>
                <div className="rounded-2xl border border-border/70 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Feature</TableHead>
                        <TableHead>Module</TableHead>
                        <TableHead>State</TableHead>
                        <TableHead className="text-right">Usage</TableHead>
                        <TableHead className="text-right">Users</TableHead>
                        <TableHead className="text-right">Docs</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {addon.features.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="text-center text-sm text-muted-foreground py-6"
                          >
                            No features configured
                          </TableCell>
                        </TableRow>
                      )}
                      {addon.features.map((f, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-sm">
                            <div className="font-medium">{f.name}</div>
                            <div className="text-xs text-muted-foreground">{f.description}</div>
                            {f.included && (
                              <div className="text-[11px] text-muted-foreground mt-0.5">
                                Includes: {f.included}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">{f.moduleCategory}</TableCell>
                          <TableCell>
                            <Pill value={f.enabled ? "Enabled" : "Disabled"} />
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {f.enabled ? f.usageLimit || "Unlimited" : "—"}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {f.enabled ? f.userLimit || "Unlimited" : "—"}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {f.enabled ? f.docLimit || "Unlimited" : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Plan mapping</div>
                <div className="space-y-2">
                  {addon.plans.map((p) => (
                    <div
                      key={p.plan}
                      className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0"
                    >
                      <span className="font-medium">{p.plan}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground">
                          {p.assigned ? money(p.price) : "Not assigned"}
                        </span>
                        <Pill value={p.assigned ? "Assigned" : "Available"} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">
                  Assigned customers ({customers.length})
                </div>
                <div className="space-y-2">
                  {customers.length === 0 && (
                    <div className="text-sm text-muted-foreground">
                      No customer assignments yet.
                    </div>
                  )}
                  {customers.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0"
                    >
                      <div>
                        <div className="font-medium">{a.party}</div>
                        <div className="text-xs text-muted-foreground">
                          {a.partyType} · expires {a.expiryDate}
                        </div>
                      </div>
                      <Pill value={a.status} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">
                  Assigned dealers & partners ({dealers.length})
                </div>
                <div className="space-y-2">
                  {dealers.length === 0 && (
                    <div className="text-sm text-muted-foreground">No dealer assignments yet.</div>
                  )}
                  {dealers.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0"
                    >
                      <div>
                        <div className="font-medium">{a.party}</div>
                        <div className="text-xs text-muted-foreground">
                          {a.partyType} · assigned {a.assignedDate}
                        </div>
                      </div>
                      <Pill value={a.status} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 p-4">
                <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Puzzle className="h-4 w-4 text-primary" /> Plugin readiness
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="Plugin identifier" value={addon.plugin.pluginIdentifier || "—"} />
                  <Info label="Module key" value={addon.plugin.moduleKey || "—"} />
                  <Info label="Plugin version" value={addon.plugin.version} />
                  <Info label="Activation status" value={addon.plugin.activationStatus} />
                </div>
                <pre className="mt-3 rounded-xl bg-muted/60 p-3 text-[11px] overflow-x-auto">
                  {addon.plugin.configJson || "{}"}
                </pre>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Request history</div>
                <div className="space-y-2">
                  {reqs.length === 0 && (
                    <div className="text-sm text-muted-foreground">
                      No requests raised for this add-on.
                    </div>
                  )}
                  {reqs.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0"
                    >
                      <div>
                        <div className="font-medium">
                          <Mono>{r.id}</Mono> · {r.party}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {r.requestedDate} · {r.description}
                        </div>
                      </div>
                      <Pill value={r.status} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Activation history</div>
                <div className="space-y-3">
                  {addon.history.map((h, i) => (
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

/* ------------------------------------------------------------ create/edit */

function AddonForm({
  open,
  draft,
  setDraft,
  onClose,
  onSave,
  isNew,
}: {
  open: boolean;
  draft: Addon;
  setDraft: (a: Addon) => void;
  onClose: () => void;
  onSave: () => void;
  isNew: boolean;
}) {
  const set = <K extends keyof Addon>(k: K, v: Addon[K]) => setDraft({ ...draft, [k]: v });
  const setFeature = (i: number, patch: Partial<Addon["features"][number]>) =>
    set(
      "features",
      draft.features.map((f, idx) => (idx === i ? { ...f, ...patch } : f)),
    );
  const setPlan = (plan: PlanName, patch: Partial<Addon["plans"][number]>) =>
    set(
      "plans",
      draft.plans.map((p) => (p.plan === plan ? { ...p, ...patch } : p)),
    );

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle>{isNew ? "New add-on" : `Edit ${draft.name || "add-on"}`}</DialogTitle>
          <DialogDescription>
            Define pricing, features, plan mapping and plugin metadata. Nothing is installed at this
            stage.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Add-on name</Label>
              <Input
                value={draft.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="GST E-Invoice & IRN"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Add-on code</Label>
              <Input
                value={draft.code}
                onChange={(e) => set("code", e.target.value.toUpperCase())}
                placeholder="ADD-GST-EINV"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea
              value={draft.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              placeholder="What this add-on unlocks for the customer"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={draft.category} onValueChange={(v) => set("category", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ADDON_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Version</Label>
              <Input
                value={draft.version}
                onChange={(e) => set("version", e.target.value)}
                placeholder="1.0.0"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Price (₹)</Label>
              <Input
                type="number"
                min={0}
                value={draft.price}
                onChange={(e) => set("price", Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Billing type</Label>
              <Select
                value={draft.billingType}
                onValueChange={(v) => set("billingType", v as BillingType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BILLING_TYPES.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Validity (days)</Label>
              <Input
                type="number"
                min={1}
                value={draft.validityDays}
                onChange={(e) => {
                  const days = Number(e.target.value);
                  setDraft({
                    ...draft,
                    validityDays: days,
                    expiryDate: shift(
                      days,
                      draft.startDate ? new Date(draft.startDate) : new Date(),
                    ),
                  });
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={draft.status} onValueChange={(v) => set("status", v as AddonStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ADDON_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Start date</Label>
              <Input
                type="date"
                value={draft.startDate}
                onChange={(e) => set("startDate", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry date</Label>
              <Input
                type="date"
                value={draft.expiryDate}
                onChange={(e) => set("expiryDate", e.target.value)}
              />
            </div>
          </div>

          {/* Feature configuration */}
          <div className="rounded-2xl border border-border/70 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Feature configuration</div>
                <div className="text-xs text-muted-foreground">
                  Define what each feature unlocks and its limits (0 = unlimited).
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => set("features", [...draft.features, emptyFeature()])}
              >
                <Plus className="h-4 w-4 mr-1" /> Add feature
              </Button>
            </div>
            {draft.features.length === 0 && (
              <div className="text-sm text-muted-foreground">No features yet.</div>
            )}
            {draft.features.map((f, i) => (
              <div key={i} className="rounded-xl border border-border/60 p-3 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Feature name</Label>
                    <Input
                      value={f.name}
                      onChange={(e) => setFeature(i, { name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Module category</Label>
                    <Select
                      value={f.moduleCategory}
                      onValueChange={(v) => setFeature(i, { moduleCategory: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MODULE_CATEGORIES.map((m) => (
                          <SelectItem key={m} value={m}>
                            {m}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Feature description</Label>
                  <Input
                    value={f.description}
                    onChange={(e) => setFeature(i, { description: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Included features (comma separated)</Label>
                  <Input
                    value={f.included}
                    onChange={(e) => setFeature(i, { included: e.target.value })}
                  />
                </div>
                <div className="grid sm:grid-cols-4 gap-3 items-end">
                  <div className="space-y-1.5">
                    <Label>Usage limit</Label>
                    <Input
                      type="number"
                      min={0}
                      value={f.usageLimit}
                      onChange={(e) => setFeature(i, { usageLimit: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>User limit</Label>
                    <Input
                      type="number"
                      min={0}
                      value={f.userLimit}
                      onChange={(e) => setFeature(i, { userLimit: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Document limit</Label>
                    <Input
                      type="number"
                      min={0}
                      value={f.docLimit}
                      onChange={(e) => setFeature(i, { docLimit: Number(e.target.value) })}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={f.enabled}
                        onCheckedChange={(v) => setFeature(i, { enabled: v })}
                      />
                      <span className="text-xs text-muted-foreground">
                        {f.enabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        set(
                          "features",
                          draft.features.filter((_, idx) => idx !== i),
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Plan mapping */}
          <div className="rounded-2xl border border-border/70 p-4 space-y-3">
            <div>
              <div className="text-sm font-semibold">Plan mapping</div>
              <div className="text-xs text-muted-foreground">
                Assign the add-on to plans and set the price per plan.
              </div>
            </div>
            {draft.plans.map((p) => (
              <div key={p.plan} className="flex flex-wrap items-center gap-3">
                <div className="w-28 text-sm font-medium">{p.plan}</div>
                <Switch
                  checked={p.assigned}
                  onCheckedChange={(v) => setPlan(p.plan, { assigned: v })}
                />
                <span className="text-xs text-muted-foreground w-20">
                  {p.assigned ? "Assigned" : "Available"}
                </span>
                <Input
                  type="number"
                  min={0}
                  disabled={!p.assigned}
                  value={p.price}
                  onChange={(e) => setPlan(p.plan, { price: Number(e.target.value) })}
                  className="h-9 w-36"
                />
              </div>
            ))}
          </div>

          {/* Plugin readiness */}
          <div className="rounded-2xl border border-border/70 p-4 space-y-3">
            <div>
              <div className="text-sm font-semibold">Plugin readiness (metadata only)</div>
              <div className="text-xs text-muted-foreground">
                Stored for a future plugin registry — nothing is installed or executed.
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Plugin identifier</Label>
                <Input
                  value={draft.plugin.pluginIdentifier}
                  onChange={(e) =>
                    set("plugin", { ...draft.plugin, pluginIdentifier: e.target.value })
                  }
                  placeholder="gobill.plugin.my-addon"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Module key</Label>
                <Input
                  value={draft.plugin.moduleKey}
                  onChange={(e) => set("plugin", { ...draft.plugin, moduleKey: e.target.value })}
                  placeholder="sales.myaddon"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Plugin version</Label>
                <Input
                  value={draft.plugin.version}
                  onChange={(e) => set("plugin", { ...draft.plugin, version: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Activation status</Label>
                <Select
                  value={draft.plugin.activationStatus}
                  onValueChange={(v) =>
                    set("plugin", {
                      ...draft.plugin,
                      activationStatus: v as Addon["plugin"]["activationStatus"],
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Not Installed", "Pending", "Installed", "Failed"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Configuration JSON</Label>
              <Textarea
                rows={3}
                className="font-mono text-xs"
                value={draft.plugin.configJson}
                onChange={(e) => set("plugin", { ...draft.plugin, configJson: e.target.value })}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose}>
            Cancel
          </Button>
          <Button className="rounded-full" onClick={onSave}>
            {isNew ? "Create add-on" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------- assignment */

function AssignDialog({
  open,
  onClose,
  addons,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  addons: Addon[];
  onSave: (a: AddonAssignment) => void;
}) {
  const [addonCode, setAddonCode] = useState("");
  const [party, setParty] = useState("");
  const [partyType, setPartyType] = useState<AssigneeType>("Customer");
  const [assignedDate, setAssignedDate] = useState(today());
  const [activationDate, setActivationDate] = useState(today());
  const [expiryDate, setExpiryDate] = useState(shift(365));

  const save = () => {
    const addon = addons.find((a) => a.code === addonCode);
    if (!addon) return toast.error("Select an add-on");
    if (!LIVE.includes(addon.status))
      return toast.error(`${addon.code} is ${addon.status} — activate it before assigning`);
    if (!party.trim()) return toast.error("Enter the customer / dealer name");
    if (new Date(expiryDate) <= new Date(assignedDate))
      return toast.error("Expiry date must be after the assigned date");
    onSave({
      id: uid("asg"),
      addonCode,
      party: party.trim(),
      partyType,
      assignedDate,
      activationDate,
      expiryDate,
      status: activationDate ? "Active" : "Pending",
    });
    setParty("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg rounded-3xl">
        <DialogHeader>
          <DialogTitle>Assign add-on</DialogTitle>
          <DialogDescription>
            Only active, approved or installed add-ons can be assigned.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Add-on</Label>
            <Select value={addonCode} onValueChange={setAddonCode}>
              <SelectTrigger>
                <SelectValue placeholder="Select add-on" />
              </SelectTrigger>
              <SelectContent>
                {addons.map((a) => (
                  <SelectItem key={a.id} value={a.code}>
                    {a.name} · {a.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Assign to</Label>
              <Input
                value={party}
                onChange={(e) => setParty(e.target.value)}
                placeholder="Sunrise Traders"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Party type</Label>
              <Select value={partyType} onValueChange={(v) => setPartyType(v as AssigneeType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSIGNEE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Assigned date</Label>
              <Input
                type="date"
                value={assignedDate}
                onChange={(e) => setAssignedDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Activation date</Label>
              <Input
                type="date"
                value={activationDate}
                onChange={(e) => setActivationDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry date</Label>
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose}>
            Cancel
          </Button>
          <Button className="rounded-full" onClick={save}>
            Assign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------------------------------------- main page */

type Confirm = { title: string; body: string; action: () => void } | null;

function AddonPage() {
  const addons = useCollection<Addon>("addons", ADDONS);
  const assignments = useCollection<AddonAssignment>("addon-assignments", ASSIGNMENTS);
  const requests = useCollection<AddonRequest>("addon-requests", REQUESTS);

  const [view, setView] = useState<Addon | null>(null);
  const [draft, setDraft] = useState<Addon | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [viewReq, setViewReq] = useState<AddonRequest | null>(null);

  // catalogue filters
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [billing, setBilling] = useState("all");
  const [plan, setPlan] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(
    () =>
      addons.rows.filter((a) => {
        if (category !== "all" && a.category !== category) return false;
        if (status !== "all" && a.status !== status) return false;
        if (billing !== "all" && a.billingType !== billing) return false;
        if (plan !== "all" && !a.plans.some((p) => p.plan === plan && p.assigned)) return false;
        if (from && a.startDate < from) return false;
        if (to && a.startDate > to) return false;
        return true;
      }),
    [addons.rows, category, status, billing, plan, from, to],
  );

  const openNew = () => {
    setDraft(emptyAddon());
    setIsNew(true);
  };
  const openEdit = (a: Addon) => {
    setDraft({ ...a });
    setIsNew(false);
  };

  const save = () => {
    if (!draft) return;
    const err = validateAddon(draft, addons.rows);
    if (err) return toast.error(err);
    const clean: Addon = {
      ...draft,
      code: draft.code.toUpperCase(),
      plugin: { ...draft.plugin, version: draft.version },
    };
    if (isNew) {
      addons.add({
        ...clean,
        history: [ev("Created", `Add-on ${clean.code} created as ${clean.status}`)],
      });
      toast.success(`Add-on ${clean.code} created`);
    } else {
      addons.update(clean.id, {
        ...clean,
        history: [ev("Updated", "Add-on details updated"), ...clean.history],
      });
      toast.success("Add-on updated");
    }
    setDraft(null);
  };

  const duplicate = (a: Addon) => {
    const copy: Addon = {
      ...a,
      id: uid("addon"),
      name: `${a.name} (Copy)`,
      code: `${a.code}-C${Math.floor(Math.random() * 90 + 10)}`,
      status: "Draft",
      activeCustomers: 0,
      revenue: 0,
      history: [ev("Duplicated", `Cloned from ${a.code}`)],
    };
    addons.add(copy);
    toast.success(`Duplicated as ${copy.code}`);
  };

  const setStatusOf = (a: Addon, next: AddonStatus, note: string) => {
    addons.update(a.id, {
      status: next,
      history: [ev(note, `Status changed to ${next}`), ...a.history],
    });
    toast.success(`${a.code} ${next.toLowerCase()}`);
  };

  const columns: CommissionColumn<Addon>[] = [
    {
      key: "name",
      label: "Add-on",
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium">{r.name}</div>
          <div className="text-xs text-muted-foreground line-clamp-1">{r.description}</div>
        </div>
      ),
    },
    { key: "code", label: "Code", sortable: true, render: (r) => <Mono>{r.code}</Mono> },
    { key: "category", label: "Category", sortable: true },
    { key: "version", label: "Version", sortable: true, render: (r) => <Mono>v{r.version}</Mono> },
    {
      key: "price",
      label: "Price",
      sortable: true,
      className: "text-right",
      value: (r) => r.price,
      render: (r) => <span className="tabular-nums">{money(r.price)}</span>,
    },
    { key: "billingType", label: "Billing", sortable: true },
    {
      key: "assignedPlans",
      label: "Assigned plans",
      value: (r) => r.plans.filter((p) => p.assigned).length,
      render: (r) => {
        const list = r.plans.filter((p) => p.assigned).map((p) => p.plan);
        return <span className="text-sm">{list.length ? list.join(", ") : "—"}</span>;
      },
    },
    {
      key: "activeCustomers",
      label: "Customers",
      sortable: true,
      className: "text-right",
      value: (r) => r.activeCustomers,
    },
    { key: "status", label: "Status", sortable: true, render: (r) => <Pill value={r.status} /> },
  ];

  const requestColumns: CommissionColumn<AddonRequest>[] = [
    { key: "id", label: "Request ID", sortable: true, render: (r) => <Mono>{r.id}</Mono> },
    { key: "requestedBy", label: "Requested by", sortable: true },
    {
      key: "party",
      label: "Customer / Dealer",
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-medium">{r.party}</div>
          <div className="text-xs text-muted-foreground">{r.partyType}</div>
        </div>
      ),
    },
    { key: "addonName", label: "Add-on", sortable: true },
    {
      key: "description",
      label: "Description",
      render: (r) => (
        <span className="text-sm text-muted-foreground line-clamp-2 max-w-[260px] block">
          {r.description}
        </span>
      ),
    },
    { key: "requestedDate", label: "Requested", sortable: true },
    { key: "status", label: "Status", sortable: true, render: (r) => <Pill value={r.status} /> },
  ];

  const assignmentColumns: CommissionColumn<AddonAssignment>[] = [
    {
      key: "addonCode",
      label: "Add-on",
      sortable: true,
      render: (r) => {
        const a = addons.rows.find((x) => x.code === r.addonCode);
        return (
          <div>
            <div className="font-medium">{a?.name ?? r.addonCode}</div>
            <Mono>{r.addonCode}</Mono>
          </div>
        );
      },
    },
    { key: "party", label: "Assigned to", sortable: true },
    { key: "partyType", label: "Type", sortable: true },
    { key: "assignedDate", label: "Assigned date", sortable: true },
    {
      key: "activationDate",
      label: "Activation date",
      sortable: true,
      render: (r) => r.activationDate || "—",
    },
    { key: "expiryDate", label: "Expiry date", sortable: true },
    { key: "status", label: "Status", sortable: true, render: (r) => <Pill value={r.status} /> },
  ];

  const iconBtn = (title: string, onClick: () => void, Icon: typeof Eye) => (
    <Button key={title} variant="ghost" size="icon" title={title} onClick={onClick}>
      <Icon className="h-4 w-4" />
    </Button>
  );

  const tabs = [
    {
      value: "dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      content: (
        <DashboardTab
          addons={addons.rows}
          requests={requests.rows}
          assignments={assignments.rows}
        />
      ),
    },
    {
      value: "catalogue",
      label: "Add-ons",
      icon: Boxes,
      content: (
        <CommissionTable
          columns={columns}
          rows={filtered}
          exportName="custom-addons"
          searchPlaceholder="Search by add-on name or code…"
          exportRow={(r) => ({
            "Add-on": r.name,
            Code: r.code,
            Category: r.category,
            Version: r.version,
            Price: r.price,
            "Billing type": r.billingType,
            "Assigned plans": r.plans
              .filter((p) => p.assigned)
              .map((p) => p.plan)
              .join(" / "),
            "Active customers": r.activeCustomers,
            Revenue: r.revenue,
            Status: r.status,
          })}
          filters={
            <>
              <FilterSelect
                label="Category"
                value={category}
                options={[...ADDON_CATEGORIES]}
                onChange={setCategory}
              />
              <FilterSelect
                label="Status"
                value={status}
                options={[...ADDON_STATUSES]}
                onChange={setStatus}
              />
              <FilterSelect
                label="Billing type"
                value={billing}
                options={[...BILLING_TYPES]}
                onChange={setBilling}
              />
              <FilterSelect
                label="Plan"
                value={plan}
                options={[...PLAN_NAMES]}
                onChange={setPlan}
              />
              <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} label="Start date" />
            </>
          }
          actions={(r) => (
            <>
              {iconBtn("View", () => setView(r), Eye)}
              {iconBtn("Edit", () => openEdit(r), Pencil)}
              {iconBtn("Duplicate", () => duplicate(r), Copy)}
              {r.status !== "Active"
                ? iconBtn(
                    "Activate",
                    () =>
                      setConfirm({
                        title: `Activate ${r.code}?`,
                        body: "The add-on becomes available for plan mapping and customer assignment.",
                        action: () => setStatusOf(r, "Active", "Activated"),
                      }),
                    Power,
                  )
                : iconBtn(
                    "Deactivate",
                    () =>
                      setConfirm({
                        title: `Deactivate ${r.code}?`,
                        body: "Existing assignments stay, but the add-on cannot be assigned to anyone new.",
                        action: () => setStatusOf(r, "Inactive", "Deactivated"),
                      }),
                    PowerOff,
                  )}
              {iconBtn(
                "Delete",
                () =>
                  setConfirm({
                    title: `Delete ${r.code}?`,
                    body: "This removes the add-on and its configuration from the catalogue. This cannot be undone.",
                    action: () => {
                      addons.remove(r.id);
                      toast.success(`${r.code} deleted`);
                    },
                  }),
                Trash2,
              )}
            </>
          )}
        />
      ),
    },
    {
      value: "assignments",
      label: "Assignments",
      icon: Users,
      content: (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button className="rounded-full gap-1.5" onClick={() => setAssignOpen(true)}>
              <Plus className="h-4 w-4" /> Assign add-on
            </Button>
          </div>
          <CommissionTable
            columns={assignmentColumns}
            rows={assignments.rows}
            exportName="addon-assignments"
            searchPlaceholder="Search customer, dealer or add-on code…"
            exportRow={(r) => ({
              "Add-on": r.addonCode,
              "Assigned to": r.party,
              Type: r.partyType,
              "Assigned date": r.assignedDate,
              "Activation date": r.activationDate || "—",
              "Expiry date": r.expiryDate,
              Status: r.status,
            })}
            actions={(r) => (
              <>
                {r.status !== "Active"
                  ? iconBtn(
                      "Activate",
                      () => {
                        assignments.update(r.id, {
                          status: "Active",
                          activationDate: r.activationDate || today(),
                        });
                        toast.success(`${r.party} activated`);
                      },
                      Power,
                    )
                  : iconBtn(
                      "Suspend",
                      () => {
                        assignments.update(r.id, { status: "Suspended" });
                        toast.success(`${r.party} suspended`);
                      },
                      PowerOff,
                    )}
                {iconBtn(
                  "Remove",
                  () =>
                    setConfirm({
                      title: `Remove assignment for ${r.party}?`,
                      body: "The add-on will no longer be linked to this party.",
                      action: () => {
                        assignments.remove(r.id);
                        toast.success("Assignment removed");
                      },
                    }),
                  Trash2,
                )}
              </>
            )}
          />
        </div>
      ),
    },
    {
      value: "requests",
      label: "Requests",
      icon: Puzzle,
      content: (
        <CommissionTable
          columns={requestColumns}
          rows={requests.rows}
          exportName="addon-requests"
          searchPlaceholder="Search request ID, requester or add-on…"
          exportRow={(r) => ({
            "Request ID": r.id,
            "Requested by": r.requestedBy,
            "Customer / Dealer": r.party,
            Type: r.partyType,
            "Add-on": r.addonName,
            Description: r.description,
            "Requested date": r.requestedDate,
            Status: r.status,
          })}
          actions={(r) => (
            <>
              {iconBtn("View", () => setViewReq(r), Eye)}
              {iconBtn(
                "Approve",
                () => {
                  requests.update(r.id, { status: "Approved" as RequestStatus });
                  toast.success(`${r.id} approved`);
                },
                CheckCircle2,
              )}
              {iconBtn(
                "Reject",
                () => {
                  requests.update(r.id, { status: "Rejected" as RequestStatus });
                  toast.success(`${r.id} rejected`);
                },
                XCircle,
              )}
              {iconBtn(
                "Mark completed",
                () => {
                  requests.update(r.id, { status: "Completed" as RequestStatus });
                  toast.success(`${r.id} marked completed`);
                },
                Power,
              )}
            </>
          )}
        />
      ),
    },
  ];

  return (
    <AdminPage
      title="Custom Add-on Management"
      subtitle="Build the add-on catalogue, configure features and limits, map plans and track customer requests."
      actions={
        <Button className="rounded-full gap-1.5" onClick={openNew}>
          <Plus className="h-4 w-4" /> New Add-on
        </Button>
      }
    >
      <AdminTabs tabs={tabs} />

      <AddonSheet
        addon={view}
        assignments={assignments.rows}
        requests={requests.rows}
        onClose={() => setView(null)}
      />

      {draft && (
        <AddonForm
          open={!!draft}
          draft={draft}
          setDraft={setDraft}
          isNew={isNew}
          onClose={() => setDraft(null)}
          onSave={save}
        />
      )}

      <AssignDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        addons={addons.rows}
        onSave={(a) => {
          assignments.add(a);
          toast.success(`${a.party} assigned to ${a.addonCode}`);
        }}
      />

      <Dialog open={!!viewReq} onOpenChange={(o) => !o && setViewReq(null)}>
        <DialogContent className="max-w-lg rounded-3xl">
          {viewReq && (
            <>
              <DialogHeader>
                <DialogTitle>{viewReq.addonName}</DialogTitle>
                <DialogDescription>
                  <Mono>{viewReq.id}</Mono> · raised {viewReq.requestedDate}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Requested by" value={viewReq.requestedBy} />
                <Info label="Customer / Dealer" value={`${viewReq.party} (${viewReq.partyType})`} />
                <Info label="Add-on code" value={viewReq.addonCode} />
                <div>
                  <div className="text-xs text-muted-foreground">Status</div>
                  <div className="mt-1">
                    <Pill value={viewReq.status} />
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{viewReq.description}</p>
              <DialogFooter>
                <Button variant="outline" className="rounded-full" onClick={() => setViewReq(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full"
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
    </AdminPage>
  );
}

/* Keep REQUEST_STATUSES / nextRequestId referenced for future request intake. */
export const REQUEST_STATUS_OPTIONS = REQUEST_STATUSES;
export const makeRequestId = nextRequestId;
