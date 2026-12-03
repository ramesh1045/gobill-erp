/**
 * Dealer Commissions — /dashboard/dealer/commissions
 *
 * Read-only: commissions are calculated by GoBill when a sale or subscription
 * is settled, and approved/paid by an Admin. The dealer sees their own
 * transactions and ledger (GET /api/dealers/:dealerId/commissions).
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Info, Loader2 } from "lucide-react";
import { DataCard, KpiCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { inr, type DealerCommissionRow } from "@/lib/dealer-dashboard-data";
import { useDealerData } from "@/lib/dealer-api";

export const Route = createFileRoute("/dashboard/dealer/commissions")({
  head: () => ({
    meta: [
      { title: "Dealer Commissions — GoBill ERP" },
      {
        name: "description",
        content: "Commission transactions and ledger for your dealer account.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerCommissionsPage,
});

const STATUSES: DealerCommissionRow["status"][] = ["Pending", "Approved", "Paid", "Rejected"];

function DealerCommissionsPage() {
  const {
    dealerCommissions: rows,
    dealerLedger: ledger,
    metrics,
    isLoading,
    error,
  } = useDealerData();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesTerm =
        !term || [r.reference, r.customer, r.status, r.date].join(" ").toLowerCase().includes(term);
      const matchesStatus = status === "all" || r.status.toLowerCase() === status;
      return matchesTerm && matchesStatus;
    });
  }, [rows, q, status]);

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Commissions" subtitle="Could not load your commissions" />
        <DataCard className="p-6 text-sm text-muted-foreground">{error}</DataCard>
      </div>
    );
  }

  const empty = (text: string, cols: number) => (
    <TableRow>
      <TableCell colSpan={cols} className="text-center text-sm text-muted-foreground py-10">
        {isLoading ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading…
          </span>
        ) : (
          text
        )}
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commissions"
        subtitle="Commission earnings, approvals and ledger."
        exportRows={() =>
          filtered.map((c) => ({
            Reference: c.reference,
            Customer: c.customer,
            "Txn Amount": c.txnAmount,
            "%": c.pct,
            "Commission (net of TDS)": c.amount,
            Status: c.status,
            Date: c.date,
          }))
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Earned" value={inr(metrics.totalCommission)} i={0} />
        <KpiCard label="Pending" value={inr(metrics.pendingCommission)} trend="down" i={1} />
        <KpiCard label="Approved" value={inr(metrics.approvedCommission)} i={2} />
        <KpiCard label="Paid" value={inr(metrics.paidCommission)} i={3} />
      </div>

      <div className="flex items-start gap-2 rounded-2xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
        <Info className="h-4 w-4 mt-0.5 shrink-0" />
        Commissions are calculated automatically when a sale or subscription is settled, and
        approved by GoBill. Amounts are net of TDS. To query an entry, contact your GoBill account
        manager.
      </div>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Commission Transactions</div>
        <TableToolbar
          placeholder="Search reference, customer or status"
          value={q}
          onChange={setQ}
          filters={[
            { label: "All statuses", value: "all" },
            ...STATUSES.map((s) => ({ label: s, value: s.toLowerCase() })),
          ]}
          filterValue={status}
          onFilterChange={setStatus}
        />
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Txn Amount</TableHead>
                <TableHead className="text-right">%</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.reference}</TableCell>
                  <TableCell>{c.customer}</TableCell>
                  <TableCell className="text-right">{inr(c.txnAmount)}</TableCell>
                  <TableCell className="text-right">{c.pct}%</TableCell>
                  <TableCell className="text-right font-medium">{inr(c.amount)}</TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{c.date}</TableCell>
                </TableRow>
              ))}
              {!filtered.length &&
                empty(rows.length ? "No commissions match your search." : "No commissions yet.", 7)}
            </TableBody>
          </Table>
        </div>
      </DataCard>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Commission Ledger</div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Particulars</TableHead>
                <TableHead className="text-right">Credit</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs text-muted-foreground">{r.date}</TableCell>
                  <TableCell>{r.particulars}</TableCell>
                  <TableCell className="text-right">{r.credit ? inr(r.credit) : "—"}</TableCell>
                  <TableCell className="text-right">{r.debit ? inr(r.debit) : "—"}</TableCell>
                  <TableCell className="text-right font-medium">{inr(r.balance)}</TableCell>
                </TableRow>
              ))}
              {!ledger.length && empty("No ledger entries yet.", 5)}
            </TableBody>
          </Table>
        </div>
      </DataCard>
    </div>
  );
}
