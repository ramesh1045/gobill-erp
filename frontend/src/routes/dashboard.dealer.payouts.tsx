/**
 * Dealer Payouts — /dashboard/dealer/payouts
 *
 * Payout history and payout requests for the signed-in dealer. A request is
 * created as Pending (POST /api/dealers/:dealerId/payout-requests); the server
 * limits it to approved commission not yet requested, and an Admin pays it.
 */
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { inr, type DealerPayout } from "@/lib/dealer-dashboard-data";
import { useDealerData, useRequestPayout } from "@/lib/dealer-api";

export const Route = createFileRoute("/dashboard/dealer/payouts")({
  head: () => ({
    meta: [
      { title: "Dealer Payouts — GoBill ERP" },
      { name: "description", content: "Payout requests, transfers and settlement history." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerPayoutsPage,
});

const known = (v: string) => (v && v !== "—" ? v : "");

function DealerPayoutsPage() {
  const { dealerPayouts, dealerBank, eligiblePayout: eligible, isLoading, error } = useDealerData();
  const requestPayout = useRequestPayout();
  const bankDetails = [
    known(dealerBank.bankName),
    known(dealerBank.accountNumber),
    known(dealerBank.ifsc),
  ]
    .filter(Boolean)
    .join(" · ");
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<DealerPayout["method"]>("Bank Transfer");
  const [details, setDetails] = useState("");
  const [remarks, setRemarks] = useState("");

  const openDialog = () => {
    setAmount(eligible ? String(eligible) : "");
    setMethod("Bank Transfer");
    setDetails(bankDetails);
    setRemarks("");
    setOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0)) {
      toast.error("Enter an amount greater than zero");
      return;
    }
    if (value > eligible) {
      toast.error(`You can request up to ${inr(eligible)}`);
      return;
    }
    if (!details.trim()) {
      toast.error(method === "UPI" ? "Enter your UPI ID" : "Enter your bank account details");
      return;
    }
    requestPayout.mutate(
      { amount: value, method, details: details.trim(), remarks: remarks.trim() || undefined },
      {
        onSuccess: (res) => {
          toast.success(`Payout request ${res.payout.payout_id} submitted — status Pending`);
          setOpen(false);
        },
        onError: (err) => toast.error(err.message || "Could not submit payout request"),
      },
    );
  };

  const paid = dealerPayouts.filter((p) => p.status === "Paid").reduce((s, p) => s + p.amount, 0);
  const awaiting = dealerPayouts
    .filter((p) => p.status === "Pending" || p.status === "Approved")
    .reduce((s, p) => s + p.amount, 0);
  const last = dealerPayouts.find((p) => p.status === "Paid");

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Payouts" subtitle="Could not load your payouts" />
        <DataCard className="p-6 text-sm text-muted-foreground">{error}</DataCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payouts"
        subtitle="Payout requests, transfers and settlement history."
        actions={
          <Button
            className="rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            onClick={openDialog}
            disabled={isLoading || eligible <= 0}
            title={eligible <= 0 ? "No approved commission is available to request" : undefined}
          >
            Request Payout
          </Button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Available to Request" value={inr(eligible)} i={0} />
        <KpiCard label="Total Paid" value={inr(paid)} i={1} />
        <KpiCard label="Awaiting Payment" value={inr(awaiting)} trend="down" i={2} />
        <KpiCard label="Last Payout" value={last ? `${inr(last.amount)}` : "—"} i={3} />
      </div>
      <DataCard className="p-5">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payout ID</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Transfer</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dealerPayouts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.id}</TableCell>
                  <TableCell className="text-right">{inr(p.amount)}</TableCell>
                  <TableCell>{p.method}</TableCell>
                  <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {p.transferStatus}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{p.date}</TableCell>
                </TableRow>
              ))}
              {!dealerPayouts.length && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-sm text-muted-foreground py-10"
                  >
                    {isLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading…
                      </span>
                    ) : (
                      "No payouts yet."
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DataCard>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Request Payout</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="rounded-xl border bg-muted/40 p-3 text-sm">
              Available to request: <span className="font-semibold">{inr(eligible)}</span>
              <div className="text-xs text-muted-foreground mt-1">
                Approved commission (net of TDS) not already requested.
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="po-amount">
                Request amount (₹) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="po-amount"
                type="number"
                min="1"
                max={eligible}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Payout method <span className="text-destructive">*</span>
              </Label>
              <Select
                value={method}
                onValueChange={(v) => {
                  const m = v as DealerPayout["method"];
                  setMethod(m);
                  setDetails(m === "UPI" ? known(dealerBank.upi) : bankDetails);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="po-details">
                {method === "UPI" ? "UPI ID" : "Bank account details"}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="po-details"
                value={details}
                placeholder={method === "UPI" ? "name@bank" : "Bank · account number · IFSC"}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="po-remarks">Remarks (optional)</Label>
              <Textarea
                id="po-remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={requestPayout.isPending}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={requestPayout.isPending}
                className="bg-gradient-primary text-primary-foreground"
              >
                {requestPayout.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
                Submit Payout Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
