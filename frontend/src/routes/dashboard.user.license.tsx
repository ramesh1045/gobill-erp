/**
 * End-User license status — /dashboard/user/license
 * Read-only view of THIS company's licence. Customers cannot generate keys,
 * change validity or enable modules; renewal is request-only.
 */
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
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
  getRenewalRequest,
  requestLicenseRenewal,
  userAddonList,
  userLicense,
  userLicenseModules,
  type RenewalRequest,
} from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/license")({
  head: () => ({
    meta: [
      { title: "License Status — GoBill ERP" },
      {
        name: "description",
        content: "Your GoBill licence key, plan, validity, active modules and add-ons.",
      },
      { property: "og:title", content: "License Status — GoBill ERP" },
      {
        property: "og:description",
        content: "Licence key, plan, validity, active modules and add-ons.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserLicensePage,
});

const EXPIRING_SOON_DAYS = 30;

function UserLicensePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [renewal, setRenewal] = useState<RenewalRequest>({ status: "None" });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setRenewal(getRenewalRequest());
        setError(false);
      } catch {
        setError(true);
      }
      setLoading(false);
    }, 350);
    return () => clearTimeout(t);
  }, []);

  const submitRenewal = async () => {
    setSubmitting(true);
    try {
      const r = await requestLicenseRenewal(note);
      setRenewal(r);
      setDialogOpen(false);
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
          title="License Status"
          subtitle="Validity, plan, modules and add-ons for your company."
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

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="License Status"
          subtitle="Validity, plan, modules and add-ons for your company."
        />
        <DataCard className="p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-destructive" />
          <div className="mt-3 text-sm font-semibold">We couldn't load your licence</div>
          <p className="mt-1 text-sm text-muted-foreground">
            Please refresh the page or contact support.
          </p>
        </DataCard>
      </div>
    );
  }

  const usedDays = userLicense.totalDays - userLicense.daysRemaining;
  const usedPct = Math.min(100, Math.max(0, Math.round((usedDays / userLicense.totalDays) * 100)));
  const expiringSoon =
    userLicense.status === "Active" && userLicense.daysRemaining <= EXPIRING_SOON_DAYS;
  const expired = userLicense.status === "Expired";
  const suspended = userLicense.status === "Suspended";
  const displayStatus = expiringSoon ? "Expiring Soon" : userLicense.status;

  const activeModules = userLicenseModules.filter((m) => m.enabled);
  const activeAddons = userAddonList.filter((a) => a.state === "Active");

  const rows: Array<[string, string]> = [
    ["License key", userLicense.key],
    ["Plan / tariff", `${userLicense.plan} (${userLicense.planTier})`],
    ["Billing cycle", userLicense.billingCycle],
    ["Amount", userLicense.amount],
    ["Activated on", userLicense.activationDate],
    ["Expires on", userLicense.expiryDate],
    [
      "Renewal status",
      renewal.status === "Requested"
        ? `Renewal requested on ${renewal.requestedOn}`
        : userLicense.autoRenew
          ? "Auto-renew ON"
          : "Auto-renew OFF",
    ],
    ["Seats", `${userLicense.seatsUsed} of ${userLicense.seats} used`],
    ["Devices", `${userLicense.devices} of ${userLicense.deviceLimit} activated`],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="License Status"
        subtitle="Validity, plan, modules and add-ons for your company."
      />

      {(expiringSoon || expired || suspended) && (
        <DataCard
          className={`p-4 border-l-4 ${expired || suspended ? "border-l-destructive" : "border-l-warning"}`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`h-5 w-5 mt-0.5 ${expired || suspended ? "text-destructive" : "text-warning"}`}
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold">
                {expired
                  ? "Your licence has expired"
                  : suspended
                    ? "Your licence is suspended"
                    : `Your licence expires in ${userLicense.daysRemaining} days`}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {expired || suspended
                  ? "Request a renewal or contact GoBill support to restore access."
                  : `Renew before ${userLicense.expiryDate} to avoid interruption.`}
              </p>
            </div>
            <Button className="ml-auto rounded-xl shrink-0" onClick={() => setDialogOpen(true)}>
              Request renewal
            </Button>
          </div>
        </DataCard>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard i={0} label="License Status" value={displayStatus} delta={userLicense.plan} />
        <KpiCard
          i={1}
          label="Days Remaining"
          value={String(userLicense.daysRemaining)}
          delta={`Expires ${userLicense.expiryDate}`}
          trend={expiringSoon ? "down" : "up"}
        />
        <KpiCard
          i={2}
          label="Active Modules"
          value={String(activeModules.length)}
          delta={`of ${userLicenseModules.length}`}
        />
        <KpiCard
          i={3}
          label="Active Add-ons"
          value={String(activeAddons.length)}
          delta="on your plan"
        />
      </div>

      <DataCard className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="text-sm font-semibold">Full licence details</div>
          <div className="ml-auto">
            <StatusBadge status={displayStatus} />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
              <div className="mt-0.5 text-sm font-medium break-words">{value}</div>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            <span>Licence period used</span>
            <span>{userLicense.daysRemaining} days remaining</span>
          </div>
          <Progress value={usedPct} className="h-2" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => setDialogOpen(true)}>
            Request renewal
          </Button>
          {renewal.status === "Requested" && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Requested on{" "}
              {renewal.requestedOn}
            </span>
          )}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Licence keys, validity and module activation are controlled by GoBill. You can request
          changes only.
        </p>
      </DataCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <DataCard className="p-5">
          <div className="text-sm font-semibold mb-3">Active modules</div>
          {activeModules.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No modules are active on your licence yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {activeModules.map((m) => (
                <Badge key={m.name} variant="secondary" className="rounded-lg">
                  {m.name}
                </Badge>
              ))}
            </div>
          )}
          <div className="mt-4 text-xs uppercase tracking-widest text-muted-foreground">
            Not included
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {userLicenseModules
              .filter((m) => !m.enabled)
              .map((m) => (
                <Badge key={m.name} variant="outline" className="rounded-lg text-muted-foreground">
                  {m.name}
                </Badge>
              ))}
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="text-sm font-semibold mb-3">Active add-ons</div>
          {activeAddons.length === 0 ? (
            <p className="text-sm text-muted-foreground">You have no active add-ons.</p>
          ) : (
            <ul className="space-y-2.5">
              {activeAddons.map((a) => (
                <li
                  key={a.name}
                  className="flex items-center gap-3 rounded-2xl border bg-muted/30 p-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{a.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {a.category} · {a.price}
                    </div>
                  </div>
                  <div className="ml-auto">
                    <StatusBadge status="Active" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </DataCard>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request licence renewal</DialogTitle>
            <DialogDescription>
              We'll send this request to GoBill for {userLicense.plan}. Your licence is not changed
              until it is approved.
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
              onClick={() => setDialogOpen(false)}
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
