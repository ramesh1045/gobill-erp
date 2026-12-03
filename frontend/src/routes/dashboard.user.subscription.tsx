/**
 * End-User subscription & plan — /dashboard/user/subscription
 * Read-only view of THIS company's subscription, built on the shared tariff
 * catalogue (@/lib/tariff-data) and the tenant licence data. Upgrades and
 * renewals are request-only; no pricing engine or payment flow lives here.
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertTriangle, ArrowRight, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TARIFF_PLANS, finalPrice, validityState, type TariffPlan } from "@/lib/tariff-data";
import {
  eligiblePlanCodes,
  getRenewalRequest,
  getUpgradeRequest,
  requestLicenseRenewal,
  requestPlanUpgrade,
  userAddonList,
  userInvoiceHistory,
  userLicense,
  userLicenseModules,
  userSubscription,
  type RenewalRequest,
  type UpgradeRequest,
} from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/subscription")({
  head: () => ({
    meta: [
      { title: "Subscription & Plan — GoBill ERP" },
      {
        name: "description",
        content: "Your GoBill subscription, plan features, upgrade options and renewal status.",
      },
      { property: "og:title", content: "Subscription & Plan — GoBill ERP" },
      {
        property: "og:description",
        content: "Your plan, validity, modules, add-ons and upgrade options.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserSubscriptionPage,
});

const EXPIRING_SOON_DAYS = 30;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function planFeatureList(plan: TariffPlan) {
  return Object.entries(plan.features)
    .filter(([, f]) => f.enabled)
    .map(([name]) => name);
}

function UserSubscriptionPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [renewal, setRenewal] = useState<RenewalRequest>({ status: "None" });
  const [upgrade, setUpgrade] = useState<UpgradeRequest>({ status: "None" });
  const [selected, setSelected] = useState<TariffPlan | null>(null);
  const [renewOpen, setRenewOpen] = useState(false);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const currentPlan = useMemo(
    () => TARIFF_PLANS.find((p) => p.code === userSubscription.planCode) ?? null,
    [],
  );

  const availablePlans = useMemo(
    () =>
      TARIFF_PLANS.filter((p) => eligiblePlanCodes.includes(p.code) && p.status === "Active").sort(
        (a, b) => finalPrice(a) - finalPrice(b),
      ),
    [],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setRenewal(getRenewalRequest());
        setUpgrade(getUpgradeRequest());
        setError(!currentPlan);
      } catch {
        setError(true);
      }
      setLoading(false);
    }, 350);
    return () => clearTimeout(t);
  }, [currentPlan]);

  const submitUpgrade = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      const r = await requestPlanUpgrade(selected.code, selected.name, note);
      setUpgrade(r);
      setSelected(null);
      setNote("");
      toast.success(`Upgrade request sent for ${r.planName}.`);
    } catch {
      toast.error("We couldn't send your upgrade request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitRenewal = async () => {
    setSubmitting(true);
    try {
      const r = await requestLicenseRenewal(note);
      setRenewal(r);
      setRenewOpen(false);
      setNote("");
      toast.success("Renewal request sent to GoBill.");
    } catch {
      toast.error("We couldn't send your renewal request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Subscription & Plan"
          subtitle="Your current plan, validity and upgrade options."
          actions={<></>}
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !currentPlan) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Subscription & Plan"
          subtitle="Your current plan, validity and upgrade options."
          actions={<></>}
        />
        <DataCard className="p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-destructive" />
          <div className="mt-3 text-sm font-semibold">We couldn't load your subscription</div>
          <p className="mt-1 text-sm text-muted-foreground">
            Please refresh the page or contact GoBill support.
          </p>
        </DataCard>
      </div>
    );
  }

  const derived = validityState(userSubscription.expiryDate, EXPIRING_SOON_DAYS);
  const suspended = userSubscription.status === "Suspended";
  const expiringSoon =
    !suspended &&
    userSubscription.daysRemaining >= 0 &&
    userSubscription.daysRemaining <= EXPIRING_SOON_DAYS;
  const expired = suspended ? false : userSubscription.daysRemaining < 0 || derived === "Expired";
  const displayStatus = suspended
    ? "Suspended"
    : expired
      ? "Expired"
      : expiringSoon
        ? "Expiring Soon"
        : "Active";

  const usedPct = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        ((userSubscription.totalDays - userSubscription.daysRemaining) /
          userSubscription.totalDays) *
          100,
      ),
    ),
  );

  const activeModules = userLicenseModules.filter((m) => m.enabled);
  const activeAddons = userAddonList.filter((a) => a.state === "Active");
  const currentFeatures = planFeatureList(currentPlan);
  const currentPrice = finalPrice(currentPlan);

  const overviewRows: Array<[string, string]> = [
    ["Plan name", currentPlan.name],
    ["Plan type", currentPlan.type],
    ["Subscription ID", userSubscription.id],
    ["Billing cycle", currentPlan.cycle],
    ["Started on", userSubscription.startDate],
    ["Expires on", userSubscription.expiryDate],
    ["Remaining days", expired ? "0 (expired)" : `${userSubscription.daysRemaining} days`],
    [
      "Renewal status",
      renewal.status === "Requested"
        ? `Renewal requested on ${renewal.requestedOn}`
        : userSubscription.autoRenew
          ? "Auto-renew ON"
          : "Auto-renew OFF",
    ],
    ["Amount", userLicense.amount],
  ];

  const limitRows: Array<[string, string]> = [
    ["Users / seats", `${userSubscription.seatsUsed} of ${userSubscription.seats} used`],
    ["Devices", `${userSubscription.devices} of ${userSubscription.deviceLimit} activated`],
    [
      "Validity period",
      `${currentPlan.validityDays} days per ${currentPlan.cycle.toLowerCase()} term`,
    ],
    ["Grace period", `${currentPlan.gracePeriodDays} days after expiry`],
    ["Renewal reminder", `${currentPlan.reminderDays} days before expiry`],
  ];

  const pendingInvoices = userInvoiceHistory.filter((i) => i.status !== "Paid").length;

  const changedFeatures = selected
    ? planFeatureList(selected).filter((f) => !currentFeatures.includes(f))
    : [];
  const removedFeatures = selected
    ? currentFeatures.filter((f) => !planFeatureList(selected).includes(f))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription & Plan"
        subtitle={`${currentPlan.name} · ${currentPlan.cycle} · ${userLicense.amount}`}
        actions={<></>}
      />

      {(expiringSoon || expired || suspended) && (
        <DataCard
          className={`p-4 border-l-4 ${expired || suspended ? "border-l-destructive" : "border-l-warning"}`}
        >
          <div className="flex flex-wrap items-start gap-3">
            <AlertTriangle
              className={`h-5 w-5 mt-0.5 ${expired || suspended ? "text-destructive" : "text-warning"}`}
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold">
                {expired
                  ? "Your subscription has expired"
                  : suspended
                    ? "Your subscription is suspended"
                    : `Your subscription expires in ${userSubscription.daysRemaining} days`}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {expired || suspended
                  ? "Request a renewal or contact GoBill support to restore access."
                  : `Renew before ${userSubscription.expiryDate} to avoid interruption.`}
                {pendingInvoices > 0 ? ` ${pendingInvoices} invoice(s) are still unpaid.` : ""}
              </p>
            </div>
            <Button className="ml-auto rounded-xl shrink-0" onClick={() => setRenewOpen(true)}>
              Request renewal
            </Button>
          </div>
        </DataCard>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard i={0} label="Plan" value={currentPlan.type} delta={currentPlan.name} />
        <KpiCard
          i={1}
          label="Status"
          value={displayStatus}
          delta={`Expires ${userSubscription.expiryDate}`}
          trend={expiringSoon || expired ? "down" : "up"}
        />
        <KpiCard
          i={2}
          label="Days Remaining"
          value={expired ? "0" : String(userSubscription.daysRemaining)}
          delta={`of ${userSubscription.totalDays} days`}
          trend={expiringSoon ? "down" : "up"}
        />
        <KpiCard
          i={3}
          label="Active Add-ons"
          value={String(activeAddons.length)}
          delta={`${activeModules.length} modules on`}
        />
      </div>

      {/* Current subscription overview */}
      <DataCard className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="text-sm font-semibold">Current subscription</div>
          <div className="ml-auto">
            <StatusBadge status={displayStatus} />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {overviewRows.map(([label, value]) => (
            <div key={label}>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
              <div className="mt-0.5 text-sm font-medium break-words">{value}</div>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            <span>Subscription period used</span>
            <span>{expired ? "Expired" : `${userSubscription.daysRemaining} days remaining`}</span>
          </div>
          <Progress value={usedPct} className="h-2" />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => setRenewOpen(true)}>
            Request renewal
          </Button>
          {renewal.status === "Requested" && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Renewal requested on{" "}
              {renewal.requestedOn}
            </span>
          )}
          {upgrade.status === "Requested" && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Upgrade to {upgrade.planName}{" "}
              requested on {upgrade.requestedOn}
            </span>
          )}
        </div>
      </DataCard>

      {/* Plan details */}
      <div className="grid gap-4 lg:grid-cols-2">
        <DataCard className="p-5">
          <div className="text-sm font-semibold mb-1">Plan features</div>
          <p className="text-sm text-muted-foreground mb-3">{currentPlan.description}</p>
          {currentFeatures.length === 0 ? (
            <p className="text-sm text-muted-foreground">No features are listed on your plan.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {currentFeatures.map((f) => (
                <Badge key={f} variant="secondary" className="rounded-lg">
                  {f}
                </Badge>
              ))}
            </div>
          )}
          <div className="mt-4 text-xs uppercase tracking-widest text-muted-foreground">
            Included modules
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {activeModules.map((m) => (
              <Badge key={m.name} variant="outline" className="rounded-lg">
                {m.name}
              </Badge>
            ))}
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="text-sm font-semibold mb-3">Plan limits & validity</div>
          <div className="grid gap-4 sm:grid-cols-2">
            {limitRows.map(([label, value]) => (
              <div key={label}>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">
                  {label}
                </div>
                <div className="mt-0.5 text-sm font-medium">{value}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 text-xs uppercase tracking-widest text-muted-foreground">
            Active add-ons
          </div>
          {activeAddons.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">You have no active add-ons.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {activeAddons.map((a) => (
                <Badge key={a.name} variant="secondary" className="rounded-lg">
                  {a.name}
                </Badge>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">
            Plan configuration is managed by GoBill. You can view it here and request changes.
          </p>
        </DataCard>
      </div>

      {/* Available plans */}
      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-1">Available plans</div>
        <p className="text-sm text-muted-foreground mb-4">
          Plans your account is eligible for. Current plan is highlighted.
        </p>
        {availablePlans.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No other plans are available for your account right now.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {availablePlans.map((p) => {
              const isCurrent = p.code === currentPlan.code;
              const price = finalPrice(p);
              const higher = price > currentPrice;
              const label = isCurrent ? "Current plan" : higher ? "Higher plan" : "Available";
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border p-4 flex flex-col ${isCurrent ? "border-primary bg-primary/5" : "bg-muted/20"}`}
                >
                  <div className="flex items-start gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{p.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.type} · {p.cycle}
                      </div>
                    </div>
                    <Badge
                      variant={isCurrent ? "default" : "outline"}
                      className="ml-auto rounded-lg shrink-0"
                    >
                      {label}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{p.description}</p>
                  <div className="mt-3 text-lg font-extrabold">
                    {price === 0 ? "Free" : inr(price)}
                    <span className="text-xs font-normal text-muted-foreground">
                      {" "}
                      / {p.cycle.toLowerCase()}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Validity {p.validityDays} days
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {planFeatureList(p)
                      .slice(0, 5)
                      .map((f) => (
                        <Badge key={f} variant="secondary" className="rounded-lg text-[11px]">
                          {f}
                        </Badge>
                      ))}
                    {planFeatureList(p).length > 5 && (
                      <Badge variant="outline" className="rounded-lg text-[11px]">
                        +{planFeatureList(p).length - 5} more
                      </Badge>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t">
                    {isCurrent ? (
                      <Button variant="outline" className="w-full rounded-xl" disabled>
                        Your current plan
                      </Button>
                    ) : (
                      <Button
                        className="w-full rounded-xl gap-1.5"
                        variant={higher ? "default" : "outline"}
                        onClick={() => {
                          setNote("");
                          setSelected(p);
                        }}
                      >
                        Compare & request <ArrowRight className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DataCard>

      {/* Invoices for this subscription */}
      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Invoice history</div>
        {userInvoiceHistory.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No invoices have been raised for your company yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {userInvoiceHistory.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.id}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.description}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.date}</TableCell>
                    <TableCell className="text-right">{inv.amount}</TableCell>
                    <TableCell>
                      <StatusBadge status={inv.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DataCard>

      {/* Upgrade comparison + confirmation */}
      <Dialog
        open={!!selected}
        onOpenChange={(o) => {
          if (!o) setSelected(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Request plan change</DialogTitle>
            <DialogDescription>
              Compare your current plan with the selected plan. Nothing is charged and your licence
              stays unchanged until GoBill approves the request.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border p-3">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">
                    Current plan
                  </div>
                  <div className="mt-1 text-sm font-semibold">{currentPlan.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {currentPlan.type} · {currentPlan.cycle}
                  </div>
                  <div className="mt-2 text-sm font-medium">
                    {currentPrice === 0 ? "Free" : inr(currentPrice)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Validity {currentPlan.validityDays} days
                  </div>
                </div>
                <div className="rounded-2xl border border-primary bg-primary/5 p-3">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">
                    Selected plan
                  </div>
                  <div className="mt-1 text-sm font-semibold">{selected.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {selected.type} · {selected.cycle}
                  </div>
                  <div className="mt-2 text-sm font-medium">
                    {finalPrice(selected) === 0 ? "Free" : inr(finalPrice(selected))}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Validity {selected.validityDays} days
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">
                  You gain
                </div>
                {changedFeatures.length === 0 ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    No additional features on this plan.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {changedFeatures.map((f) => (
                      <Badge key={f} variant="secondary" className="rounded-lg">
                        {f}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">
                  You lose
                </div>
                {removedFeatures.length === 0 ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Nothing — all your current features are retained.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {removedFeatures.map((f) => (
                      <Badge key={f} variant="outline" className="rounded-lg text-destructive">
                        {f}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <Textarea
                value={note}
                maxLength={500}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Anything we should know about this request? (optional)"
                className="rounded-xl"
              />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => setSelected(null)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              className="rounded-xl gap-2"
              onClick={() => void submitUpgrade()}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Sending…" : "Confirm request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Renewal request */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request renewal</DialogTitle>
            <DialogDescription>
              {currentPlan.name} expires on {userSubscription.expiryDate}
              {expired ? "." : ` (${userSubscription.daysRemaining} days left).`} We'll send this
              request to GoBill; your subscription is unchanged until it is approved.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything we should know? (optional)"
            className="rounded-xl"
          />
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => setRenewOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              className="rounded-xl gap-2"
              onClick={() => void submitRenewal()}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Sending…" : "Send request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
