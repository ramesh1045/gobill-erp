/**
 * Dealer Approvals — /app/admin/dealer-approvals
 *
 * Admin approves dealer commissions and pays dealer payout requests.
 * Live data: /api/dealer-approvals. The server enforces the order
 * Pending -> Approved -> Paid and the dealer's balance.
 */
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminPage, AdminTabs, Mono, Pill, SectionCard } from "@/components/admin/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { api } from "@/lib/api-client";
import { dateLabel } from "@/lib/dealer-api";

export const Route = createFileRoute("/app/admin/dealer-approvals")({
  head: () => ({
    meta: [{ title: "Dealer Approvals — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: DealerApprovalsPage,
});

type Commission = {
  id: number;
  dealer_name: string;
  reference: string | null;
  customer_name: string | null;
  base_amount: string | null;
  tds_amount: string | null;
  net_commission: string | null;
  status: string;
  created_at: string | null;
};

type Payout = {
  id: number;
  payout_id: string;
  dealer_name: string;
  amount: string;
  payment_method: string | null;
  notes: string | null;
  payment_reference: string | null;
  payout_status: string;
  created_at: string | null;
};

type Action = {
  kind: "commissions" | "payouts";
  id: number;
  status: "Approved" | "Rejected" | "Paid";
  title: string;
  detail: string;
};

const money = (v: string | number | null) =>
  `₹${Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const KEY = ["dealer-approvals"];

function DealerApprovalsPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: KEY,
    queryFn: () => api<{ commissions: Commission[]; payouts: Payout[] }>("/api/dealer-approvals"),
  });
  const commissions = data?.commissions ?? [];
  const payouts = data?.payouts ?? [];

  const [action, setAction] = useState<Action | null>(null);
  const [reference, setReference] = useState("");

  const change = useMutation({
    mutationFn: (a: Action) =>
      api<{ message: string }>(`/api/dealer-approvals/${a.kind}/${a.id}/status`, {
        method: "PATCH",
        body: { status: a.status, reference: a.status === "Paid" ? reference.trim() : undefined },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      setAction(null);
    },
    onError: (e) => toast.error(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });

  const ask = (a: Action) => {
    setReference("");
    setAction(a);
  };

  const submit = () => {
    if (!action) return;
    if (action.status === "Paid" && !reference.trim()) {
      toast.error("Enter the bank or UPI reference number");
      return;
    }
    change.mutate(action);
  };

  const pendingCommissions = commissions.filter((c) => c.status === "Pending");
  const sum = (status: string) =>
    payouts
      .filter((p) => p.payout_status === status)
      .reduce((total, p) => total + Number(p.amount), 0);

  const message = isLoading ? "Loading…" : error ? error.message : "Nothing here yet.";
  const emptyRow = (cols: number) => (
    <TableRow>
      <TableCell colSpan={cols} className="py-10 text-center text-sm text-muted-foreground">
        {message}
      </TableCell>
    </TableRow>
  );

  const button = (label: string, a: Action) => (
    <Button
      size="sm"
      variant="ghost"
      className={`rounded-full ${a.status === "Rejected" ? "text-destructive" : "text-success"}`}
      onClick={() => ask(a)}
    >
      {label}
    </Button>
  );

  const payoutsTab = (
    <SectionCard
      title="Payout requests"
      description="Approve a request, send the money, then mark it as paid."
    >
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Payout</TableHead>
              <TableHead>Dealer</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Pay to</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Requested</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payouts.map((p) => {
              const base = { kind: "payouts" as const, id: p.id };
              const detail = `${money(p.amount)} to ${p.dealer_name}`;
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <Mono>{p.payout_id}</Mono>
                  </TableCell>
                  <TableCell className="font-medium">{p.dealer_name}</TableCell>
                  <TableCell className="text-right">{money(p.amount)}</TableCell>
                  <TableCell className="max-w-[220px] whitespace-pre-line text-xs">
                    {p.notes || p.payment_method || "—"}
                  </TableCell>
                  <TableCell>
                    <Mono>{p.payment_reference || "—"}</Mono>
                  </TableCell>
                  <TableCell>
                    <Pill value={p.payout_status} />
                  </TableCell>
                  <TableCell className="text-xs">{dateLabel(p.created_at)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {p.payout_status === "Pending" &&
                      button("Approve", {
                        ...base,
                        status: "Approved",
                        title: `Approve ${p.payout_id}?`,
                        detail,
                      })}
                    {p.payout_status === "Approved" &&
                      button("Mark as paid", {
                        ...base,
                        status: "Paid",
                        title: `Mark ${p.payout_id} as paid`,
                        detail: `Send ${detail} first, then enter the reference number.`,
                      })}
                    {["Pending", "Approved"].includes(p.payout_status) &&
                      button("Reject", {
                        ...base,
                        status: "Rejected",
                        title: `Reject ${p.payout_id}?`,
                        detail: `${detail}. The dealer can request this money again.`,
                      })}
                  </TableCell>
                </TableRow>
              );
            })}
            {!payouts.length && emptyRow(8)}
          </TableBody>
        </Table>
      </div>
    </SectionCard>
  );

  const commissionsTab = (
    <SectionCard
      title="Dealer commissions"
      description="A dealer can request a payout only for approved commission."
    >
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Dealer</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead className="text-right">Sale</TableHead>
              <TableHead className="text-right">TDS</TableHead>
              <TableHead className="text-right">To dealer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {commissions.map((c) => {
              const base = { kind: "commissions" as const, id: c.id };
              const name = c.reference ?? `#${c.id}`;
              const detail = `${money(c.net_commission)} for ${c.dealer_name}`;
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <Mono>{name}</Mono>
                  </TableCell>
                  <TableCell className="font-medium">{c.dealer_name}</TableCell>
                  <TableCell>{c.customer_name ?? "—"}</TableCell>
                  <TableCell className="text-right">{money(c.base_amount)}</TableCell>
                  <TableCell className="text-right">{money(c.tds_amount)}</TableCell>
                  <TableCell className="text-right font-medium">
                    {money(c.net_commission)}
                  </TableCell>
                  <TableCell>
                    <Pill value={c.status} />
                  </TableCell>
                  <TableCell className="text-xs">{dateLabel(c.created_at)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {c.status === "Pending" &&
                      button("Approve", {
                        ...base,
                        status: "Approved",
                        title: `Approve ${name}?`,
                        detail,
                      })}
                    {["Pending", "Approved"].includes(c.status) &&
                      button("Reject", {
                        ...base,
                        status: "Rejected",
                        title: `Reject ${name}?`,
                        detail,
                      })}
                  </TableCell>
                </TableRow>
              );
            })}
            {!commissions.length && emptyRow(9)}
          </TableBody>
        </Table>
      </div>
    </SectionCard>
  );

  return (
    <AdminPage
      title="Dealer Approvals"
      subtitle="Approve dealer commissions and pay dealer payout requests."
      kpis={[
        { label: "Commissions to approve", value: String(pendingCommissions.length) },
        { label: "Payouts to approve", value: money(sum("Pending")) },
        { label: "Payouts to pay", value: money(sum("Approved")) },
        { label: "Paid so far", value: money(sum("Paid")) },
      ]}
    >
      <AdminTabs
        tabs={[
          { value: "payouts", label: "Payouts", content: payoutsTab },
          { value: "commissions", label: "Commissions", content: commissionsTab },
        ]}
      />

      <Dialog open={!!action} onOpenChange={(o) => !o && !change.isPending && setAction(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>{action?.title}</DialogTitle>
            <DialogDescription>{action?.detail}</DialogDescription>
          </DialogHeader>
          {action?.status === "Paid" && (
            <div className="space-y-1.5">
              <Label htmlFor="pay-ref">Bank / UPI reference number</Label>
              <Input
                id="pay-ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              disabled={change.isPending}
              onClick={() => setAction(null)}
            >
              Cancel
            </Button>
            <Button className="rounded-full" disabled={change.isPending} onClick={submit}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
