/**
 * Referral Live Commission Status — /dashboard/referral/commissions
 * Reuses the existing referral commission / payout demo structures; no new engine.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { DataCard, ExportMenu, KpiCard, PageHeader } from "@/components/app/parts";
import { EmptyState, Field, RefBadge } from "@/components/referral/parts";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  inr,
  referralCommissions,
  referralCustomers,
  referralMetrics,
  referralPayouts,
  referralProfile,
  type ReferralCommissionRow,
} from "@/lib/referral-dashboard-data";

export const Route = createFileRoute("/dashboard/referral/commissions")({
  head: () => ({
    meta: [
      { title: "Referral Commission Status — GoBill ERP" },
      {
        name: "description",
        content: "Pending, approved and paid referral commissions with payout history.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReferralCommissionsPage,
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const toISO = (d: string) => {
  const [dd, mmm, yyyy] = d.split(" ");
  const mi = MONTHS.indexOf(mmm);
  if (!dd || mi < 0 || !yyyy) return "";
  return `${yyyy}-${String(mi + 1).padStart(2, "0")}-${dd.padStart(2, "0")}`;
};

function ReferralCommissionsPage() {
  const m = useMemo(() => referralMetrics(), []);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [customer, setCustomer] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [detail, setDetail] = useState<ReferralCommissionRow | null>(null);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return referralCommissions.filter((c) => {
      if (status !== "all" && c.status !== status) return false;
      if (customer !== "all" && c.customer !== customer) return false;
      const iso = toISO(c.date);
      if (from && iso < from) return false;
      if (to && iso > to) return false;
      if (!term) return true;
      return [c.id, c.reference, c.customer, c.status].some((v) => v.toLowerCase().includes(term));
    });
  }, [q, status, customer, from, to]);

  const shown = rows.reduce((a, r) => a + r.amount, 0);
  const reset = () => {
    setQ("");
    setStatus("all");
    setCustomer("all");
    setFrom("");
    setTo("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Commission Status"
        subtitle={`Commissions earned by ${referralProfile.name} (${referralProfile.code}) at ${referralProfile.commissionRate}%.`}
        actions={<ExportMenu name="Referral Commissions" />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="Total Earnings"
          value={inr(m.totalCommission)}
          delta="all approved records"
        />
        <KpiCard
          i={1}
          label="Pending"
          value={inr(m.pendingCommission)}
          delta="awaiting approval"
          trend="down"
        />
        <KpiCard
          i={2}
          label="Approved"
          value={inr(m.approvedCommission)}
          delta="ready for payout"
        />
        <KpiCard
          i={3}
          label="Paid"
          value={inr(m.paidCommission)}
          delta={`${inr(m.totalPaidOut)} settled`}
        />
      </div>

      <DataCard className="p-5">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5 mb-4">
          <div className="relative xl:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search reference, customer…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9 rounded-xl"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {["Pending", "Approved", "Paid", "Rejected"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={customer} onValueChange={setCustomer}>
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder="Customer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All customers</SelectItem>
              {referralCustomers.map((c) => (
                <SelectItem key={c.id} value={c.name}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">From</Label>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">To</Label>
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-xl"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-muted-foreground">
          <span>
            {rows.length} of {referralCommissions.length} records · {inr(shown)} shown
          </span>
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset filters
          </Button>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="No commissions match these filters"
            hint="Try clearing the search or date range."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Transaction</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                  <TableHead className="text-right">Commission</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      {c.reference}
                      <div className="text-xs text-muted-foreground">{c.id}</div>
                    </TableCell>
                    <TableCell className="text-sm">{c.customer}</TableCell>
                    <TableCell className="text-right text-sm">{inr(c.txnAmount)}</TableCell>
                    <TableCell className="text-right text-sm">{c.pct}%</TableCell>
                    <TableCell className="text-right font-semibold">{inr(c.amount)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {c.date}
                    </TableCell>
                    <TableCell>
                      <RefBadge status={c.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => setDetail(c)}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DataCard>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Payout history</div>
        {referralPayouts.length === 0 ? (
          <EmptyState title="No payouts yet" />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payout</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Processed</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referralPayouts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.id}</TableCell>
                    <TableCell className="text-right font-semibold">{inr(p.amount)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.requested}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.processed}</TableCell>
                    <TableCell className="text-sm">{p.method}</TableCell>
                    <TableCell>
                      <RefBadge status={p.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DataCard>

      <Dialog open={Boolean(detail)} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle>Commission details</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field k="Commission ID" v={detail.id} />
              <Field k="Reference" v={detail.reference} />
              <Field k="Customer" v={detail.customer} />
              <Field
                k="Plan"
                v={referralCustomers.find((c) => c.name === detail.customer)?.plan ?? "—"}
              />
              <Field k="Transaction Amount" v={inr(detail.txnAmount)} />
              <Field k="Commission Rate" v={`${detail.pct}%`} />
              <Field k="Commission Amount" v={inr(detail.amount)} />
              <Field k="Date" v={detail.date} />
              <Field k="Status" v={<RefBadge status={detail.status} />} />
              <Field k="Referral Partner" v={referralProfile.code} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
