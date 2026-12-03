import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Eye, Wallet, Loader2 } from "lucide-react";
import { formatMoney } from "@/lib/api";
import {
  useVendorPortal,
  paymentStatusLabel,
  type PaymentStatus,
  type VendorPayment,
} from "@/lib/vendor-portal-data";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";

export const Route = createFileRoute("/app/vendor-payments")({
  head: () => ({
    meta: [{ title: "Vendor Portal — Payments" }, { name: "robots", content: "noindex" }],
  }),
  component: VendorPaymentsPage,
});

const TONE: Record<PaymentStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  overdue: "Overdue",
  partial: "Active",
};
const METHODS = ["bank", "upi", "cash", "card", "cheque"];

const paymentFields: FieldDef[] = [
  { name: "reference", label: "Reference", type: "text", placeholder: "auto-generated" },
  { name: "vendor", label: "Vendor", type: "text", required: true },
  { name: "po_reference", label: "PO reference", type: "text" },
  { name: "invoice_date", label: "Invoice date", type: "date", required: true },
  { name: "due_date", label: "Due date", type: "date" },
  { name: "amount", label: "Amount (₹)", type: "number", required: true, step: "0.01" },
];

function VendorPaymentsPage() {
  const { payments, markPaid, addPayment } = useVendorPortal();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | PaymentStatus>("all");
  const [viewing, setViewing] = useState<VendorPayment | null>(null);
  const [payFor, setPayFor] = useState<VendorPayment | null>(null);
  const [method, setMethod] = useState("bank");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () =>
      payments.filter((p) => {
        if (status !== "all" && p.status !== status) return false;
        const q = search.toLowerCase();
        if (q && !(p.reference + p.po_reference + p.vendor).toLowerCase().includes(q)) return false;
        return true;
      }),
    [payments, search, status],
  );

  const pendingList = filtered.filter(
    (p) => p.status === "pending" || p.status === "overdue" || p.status === "partial",
  );
  const paidList = filtered.filter((p) => p.status === "paid");

  const kpis = {
    total: payments.reduce((s, p) => s + p.amount, 0),
    paid: payments.reduce((s, p) => s + p.paid, 0),
    pending: payments
      .filter((p) => p.status !== "paid")
      .reduce((s, p) => s + (p.amount - p.paid), 0),
    overdue: payments.filter((p) => p.status === "overdue").length,
  };

  const submitPay = async () => {
    if (!payFor) return;
    if (!METHODS.includes(method)) {
      toast.error("Invalid payment method");
      return;
    }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 300));
    markPaid(payFor.id, method);
    setSaving(false);
    setPayFor(null);
    toast.success(`Payment ${payFor.reference} recorded`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Payments"
        subtitle="Track pending and paid vendor invoices."
        newLabel="New Invoice"
        onNew={() => setCreating(true)}
        exportRows={() =>
          payments.map((p) => ({
            Reference: p.reference,
            Vendor: p.vendor,
            PO: p.po_reference,
            "Invoice date": p.invoice_date,
            Due: p.due_date,
            Amount: p.amount,
            Paid: p.paid,
            Status: paymentStatusLabel[p.status],
          }))
        }
      />

      <CrudDialog
        open={creating}
        onOpenChange={setCreating}
        title="New vendor invoice"
        fields={paymentFields}
        initial={{ invoice_date: new Date().toISOString().slice(0, 10) }}
        onSubmit={(v) => {
          const amount = Number(v.amount ?? 0);
          if (!v.vendor || !amount) {
            toast.error("Vendor and amount are required");
            return;
          }
          addPayment({
            id: crypto.randomUUID(),
            reference: String(v.reference || `PMT-${Math.floor(1000 + Math.random() * 9000)}`),
            po_reference: String(v.po_reference ?? "—"),
            vendor: String(v.vendor),
            invoice_date: String(v.invoice_date ?? new Date().toISOString().slice(0, 10)),
            due_date: String(v.due_date ?? v.invoice_date ?? new Date().toISOString().slice(0, 10)),
            amount,
            paid: 0,
            method: null,
            status: "pending",
          });
          setCreating(false);
          toast.success("Vendor invoice added");
        }}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Invoiced" value={formatMoney(kpis.total)} i={0} />
        <KpiCard label="Paid" value={formatMoney(kpis.paid)} i={1} />
        <KpiCard label="Outstanding" value={formatMoney(kpis.pending)} i={2} />
        <KpiCard label="Overdue" value={String(kpis.overdue)} i={3} />
      </div>

      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="text-sm font-semibold">Pending payments</div>
          <div className="relative flex-1 min-w-[220px] max-w-md ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search reference, PO, vendor..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={(v) => setStatus(v as "all" | PaymentStatus)}>
            <SelectTrigger className="h-10 w-[160px] rounded-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(Object.keys(paymentStatusLabel) as PaymentStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {paymentStatusLabel[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <PaymentTable rows={pendingList} onView={setViewing} onPay={setPayFor} />
      </DataCard>

      <DataCard>
        <div className="p-5 flex items-center gap-2 text-sm font-semibold">
          <Wallet className="h-4 w-4" />
          Paid payments
        </div>
        <PaymentTable rows={paidList} onView={setViewing} />
      </DataCard>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewing?.reference}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Info label="Vendor" value={viewing.vendor} />
              <Info label="PO" value={viewing.po_reference} />
              <Info label="Invoice date" value={viewing.invoice_date} />
              <Info label="Due date" value={viewing.due_date} />
              <Info label="Amount" value={formatMoney(viewing.amount)} />
              <Info label="Paid" value={formatMoney(viewing.paid)} />
              <Info label="Balance" value={formatMoney(viewing.amount - viewing.paid)} />
              <Info label="Method" value={viewing.method ?? "—"} />
              <Info label="Status" value={paymentStatusLabel[viewing.status]} />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!payFor} onOpenChange={(o) => !o && setPayFor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record payment · {payFor?.reference}</DialogTitle>
          </DialogHeader>
          {payFor && (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Balance due:{" "}
                <span className="font-semibold text-foreground">
                  {formatMoney(payFor.amount - payFor.paid)}
                </span>
              </div>
              <div className="space-y-1.5">
                <Label>Method</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPayFor(null)}>
              Cancel
            </Button>
            <Button
              onClick={submitPay}
              disabled={saving}
              className="bg-gradient-primary text-primary-foreground"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Mark paid
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PaymentTable({
  rows,
  onView,
  onPay,
}: {
  rows: VendorPayment[];
  onView: (p: VendorPayment) => void;
  onPay?: (p: VendorPayment) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Reference</TableHead>
          <TableHead>Vendor</TableHead>
          <TableHead>PO</TableHead>
          <TableHead>Due</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Paid</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow>
            <TableCell colSpan={8} className="text-center py-8 text-sm text-muted-foreground">
              No records.
            </TableCell>
          </TableRow>
        )}
        {rows.map((p) => (
          <TableRow key={p.id}>
            <TableCell className="font-mono text-xs">{p.reference}</TableCell>
            <TableCell className="font-medium">{p.vendor}</TableCell>
            <TableCell className="font-mono text-xs">{p.po_reference}</TableCell>
            <TableCell className="text-sm">{p.due_date}</TableCell>
            <TableCell className="font-medium">{formatMoney(p.amount)}</TableCell>
            <TableCell className="text-sm">{formatMoney(p.paid)}</TableCell>
            <TableCell>
              <StatusBadge
                status={
                  p.status === "paid"
                    ? "Paid"
                    : p.status === "overdue"
                      ? "Overdue"
                      : p.status === "partial"
                        ? "Active"
                        : "Pending"
                }
              />
            </TableCell>
            <TableCell className="text-right whitespace-nowrap">
              <Button
                size="icon"
                variant="ghost"
                className="rounded-full h-8 w-8"
                onClick={() => onView(p)}
              >
                <Eye className="h-4 w-4" />
              </Button>
              {onPay && p.status !== "paid" && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-full text-success"
                  onClick={() => onPay(p)}
                >
                  Pay
                </Button>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}
