/**
 * Referral → Customer Add-on Requests (/dashboard/referral/addon-requests)
 *
 * Referral-facing view of add-on requests raised for referred customers.
 * Reuses the existing add-on structures (`referralAddonCatalog`) — this page only
 * provides the referral request workflow. Swap the local state for an add-on API later.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { EmptyState, Field, RefBadge } from "@/components/referral/parts";
import { referralCustomers } from "@/lib/referral-dashboard-data";
import { nextReferralId, useReferralAddonRequests } from "@/lib/referral-store";
import {
  referralAddonCatalog,
  referralAddonRequests,
  type ReferralAddonRequest,
} from "@/lib/referral-portal-data";

export const Route = createFileRoute("/dashboard/referral/addon-requests")({
  head: () => ({
    meta: [
      { title: "Customer Add-on Requests — GoBill Referral" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReferralAddonRequestsPage,
});

const STATUSES = ["All", "Pending", "In Review", "Approved", "Rejected"] as const;

function ReferralAddonRequestsPage() {
  const { rows, add } = useReferralAddonRequests();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("All");
  const [view, setView] = useState<ReferralAddonRequest | null>(null);
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState("");
  const [addon, setAddon] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        const hit = `${r.id} ${r.customer} ${r.addon} ${r.plan}`
          .toLowerCase()
          .includes(q.trim().toLowerCase());
        return hit && (status === "All" || r.status === status);
      }),
    [rows, q, status],
  );

  const counts = useMemo(
    () => ({
      total: rows.length,
      pending: rows.filter((r) => r.status === "Pending").length,
      review: rows.filter((r) => r.status === "In Review").length,
      approved: rows.filter((r) => r.status === "Approved").length,
    }),
    [rows],
  );

  const submit = () => {
    if (!customer) return toast.error("Select a referred customer");
    if (!addon) return toast.error("Select an add-on to request");
    setSaving(true);
    const plan = referralCustomers.find((c) => c.name === customer)?.plan ?? "—";
    window.setTimeout(() => {
      add({
        id: nextReferralId("ARQ", rows),
        customer,
        addon,
        plan,
        requested: new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        status: "Pending",
        notes: notes.trim() || "Submitted by referral partner.",
      });
      setSaving(false);
      setOpen(false);
      setCustomer("");
      setAddon("");
      setNotes("");
      toast.success("Add-on request submitted for review");
    }, 500);
  };

  return (
    <div>
      <PageHeader
        title="Customer Add-on Requests"
        subtitle="Add-on requests raised for the customers you referred."
        onNew={() => setOpen(true)}
        newLabel="Request Add-on"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <KpiCard label="Total Requests" value={String(counts.total)} i={0} />
        <KpiCard label="Pending" value={String(counts.pending)} i={1} />
        <KpiCard label="In Review" value={String(counts.review)} i={2} />
        <KpiCard label="Approved" value={String(counts.approved)} i={3} />
      </div>

      <DataCard>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search customer, add-on or request ID…"
            className="h-10 rounded-xl max-w-xs"
          />
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-10 rounded-xl w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No add-on requests found" hint="Try a different search or filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground border-b">
                  <th className="py-2 pr-3">Request</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Add-on</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Requested</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-2.5 pr-3 font-mono text-xs">{r.id}</td>
                    <td className="py-2.5 pr-3 font-medium">{r.customer}</td>
                    <td className="py-2.5 pr-3">{r.addon}</td>
                    <td className="py-2.5 pr-3">{r.plan}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{r.requested}</td>
                    <td className="py-2.5 pr-3">
                      <RefBadge status={r.status} />
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setView(r)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Request an add-on</DialogTitle>
            <DialogDescription>
              Raise a request on behalf of one of your referred customers.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Customer</Label>
              <Select value={customer} onValueChange={setCustomer}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {referralCustomers.map((c) => (
                    <SelectItem key={c.id} value={c.name}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Add-on</Label>
              <Select value={addon} onValueChange={setAddon}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="Select add-on" />
                </SelectTrigger>
                <SelectContent>
                  {referralAddonCatalog.map((a) => (
                    <SelectItem key={a.id} value={a.name}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {addon && (
                <p className="text-xs text-muted-foreground">
                  {referralAddonCatalog.find((a) => a.name === addon)?.description} · Plans:{" "}
                  {referralAddonCatalog.find((a) => a.name === addon)?.plans}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any context that helps the review team"
                className="rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="rounded-xl bg-gradient-primary text-primary-foreground"
              disabled={saving}
              onClick={submit}
            >
              {saving ? "Submitting…" : "Submit request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Request {view?.id}</DialogTitle>
            <DialogDescription>Add-on request details.</DialogDescription>
          </DialogHeader>
          {view && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field k="Customer" v={view.customer} />
              <Field k="Add-on" v={view.addon} />
              <Field k="Plan" v={view.plan} />
              <Field k="Requested" v={view.requested} />
              <Field k="Status" v={<RefBadge status={view.status} />} />
              <div className="sm:col-span-2">
                <Field k="Notes" v={view.notes} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setView(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
