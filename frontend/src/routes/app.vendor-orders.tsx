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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Plus, Search, Check, X, Eye, Loader2 } from "lucide-react";
import { formatMoney } from "@/lib/api";
import {
  useVendorPortal,
  poStatusLabel,
  type POStatus,
  type VendorPO,
} from "@/lib/vendor-portal-data";

export const Route = createFileRoute("/app/vendor-orders")({
  head: () => ({
    meta: [{ title: "Vendor Portal — Purchase Orders" }, { name: "robots", content: "noindex" }],
  }),
  component: VendorOrdersPage,
});

const STATUS_TONE: Record<POStatus, string> = {
  pending: "Pending",
  accepted: "Active",
  rejected: "Overdue",
  delivered: "Paid",
  closed: "Draft",
};

function VendorOrdersPage() {
  const { pos, updatePOStatus, addPO } = useVendorPortal();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | POStatus>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [viewing, setViewing] = useState<VendorPO | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    reference: "",
    vendor: "",
    branch: "",
    order_date: "",
    expected_date: "",
    amount: "",
    items: "",
    notes: "",
  });

  const filtered = useMemo(() => {
    return pos.filter((p) => {
      if (status !== "all" && p.status !== status) return false;
      if (from && p.order_date < from) return false;
      if (to && p.order_date > to) return false;
      const q = search.toLowerCase();
      if (q && !(p.reference + p.vendor + p.branch).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pos, search, status, from, to]);

  const kpis = useMemo(
    () => ({
      total: pos.length,
      pending: pos.filter((p) => p.status === "pending").length,
      accepted: pos.filter((p) => p.status === "accepted").length,
      value: pos.reduce((sum, p) => sum + p.amount, 0),
    }),
    [pos],
  );

  const accept = (p: VendorPO) => {
    updatePOStatus(p.id, "accepted");
    toast.success(`Accepted ${p.reference}`);
  };
  const reject = (p: VendorPO) => {
    updatePOStatus(p.id, "rejected");
    toast.success(`Rejected ${p.reference}`);
  };

  const submitNew = async () => {
    if (!form.reference.trim() || !form.vendor.trim() || !form.order_date || !form.expected_date) {
      toast.error("Fill reference, vendor, and both dates");
      return;
    }
    if (pos.some((p) => p.reference.toLowerCase() === form.reference.trim().toLowerCase())) {
      toast.error("Duplicate purchase order reference");
      return;
    }
    const amt = Number(form.amount);
    if (Number.isNaN(amt) || amt < 0) {
      toast.error("Amount must be a positive number");
      return;
    }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 300));
    addPO({
      id: `po-${Date.now()}`,
      reference: form.reference.trim(),
      vendor: form.vendor.trim(),
      branch: form.branch.trim() || "HQ Warehouse",
      order_date: form.order_date,
      expected_date: form.expected_date,
      amount: amt,
      status: "pending",
      items: Number(form.items) || 1,
      notes: form.notes.trim() || undefined,
    });
    setSaving(false);
    setNewOpen(false);
    setForm({
      reference: "",
      vendor: "",
      branch: "",
      order_date: "",
      expected_date: "",
      amount: "",
      items: "",
      notes: "",
    });
    toast.success("Purchase order created");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Purchase Orders"
        subtitle="Review, accept and track purchase orders raised on vendors."
        actions={
          <Button
            onClick={() => setNewOpen(true)}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New PO
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total POs" value={String(kpis.total)} i={0} />
        <KpiCard label="Pending" value={String(kpis.pending)} i={1} />
        <KpiCard label="Accepted" value={String(kpis.accepted)} i={2} />
        <KpiCard label="Order value" value={formatMoney(kpis.value)} i={3} />
      </div>

      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search reference, vendor, branch..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={(v) => setStatus(v as "all" | POStatus)}>
            <SelectTrigger className="h-10 w-[160px] rounded-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(Object.keys(poStatusLabel) as POStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {poStatusLabel[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-10 w-[150px] rounded-full"
          />
          <Input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-10 w-[150px] rounded-full"
          />
          <div className="text-sm text-muted-foreground ml-auto">
            {filtered.length} of {pos.length}
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Order date</TableHead>
              <TableHead>Expected</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-sm text-muted-foreground">
                  No purchase orders match the filters.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                <TableCell className="font-medium">{p.vendor}</TableCell>
                <TableCell className="text-sm">{p.branch}</TableCell>
                <TableCell className="text-sm">{p.order_date}</TableCell>
                <TableCell className="text-sm">{p.expected_date}</TableCell>
                <TableCell className="text-sm">{p.items}</TableCell>
                <TableCell className="font-medium">{formatMoney(p.amount)}</TableCell>
                <TableCell>
                  <StatusBadge status={STATUS_TONE[p.status]} />
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => setViewing(p)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  {p.status === "pending" && (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8 text-success"
                        onClick={() => accept(p)}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8 text-destructive"
                        onClick={() => reject(p)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewing?.reference}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Info label="Vendor" value={viewing.vendor} />
              <Info label="Branch" value={viewing.branch} />
              <Info label="Order date" value={viewing.order_date} />
              <Info label="Expected" value={viewing.expected_date} />
              <Info label="Items" value={String(viewing.items)} />
              <Info label="Amount" value={formatMoney(viewing.amount)} />
              <Info label="Status" value={poStatusLabel[viewing.status]} />
              {viewing.notes && (
                <div className="col-span-2">
                  <div className="text-xs text-muted-foreground">Notes</div>
                  <div>{viewing.notes}</div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>New Purchase Order</DialogTitle>
          </DialogHeader>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Reference *">
              <Input
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
                placeholder="PO-2026-007"
              />
            </Field>
            <Field label="Vendor *">
              <Input
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
              />
            </Field>
            <Field label="Branch">
              <Input
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
              />
            </Field>
            <Field label="Items">
              <Input
                type="number"
                value={form.items}
                onChange={(e) => setForm({ ...form, items: e.target.value })}
              />
            </Field>
            <Field label="Order date *">
              <Input
                type="date"
                value={form.order_date}
                onChange={(e) => setForm({ ...form, order_date: e.target.value })}
              />
            </Field>
            <Field label="Expected date *">
              <Input
                type="date"
                value={form.expected_date}
                onChange={(e) => setForm({ ...form, expected_date: e.target.value })}
              />
            </Field>
            <Field label="Amount">
              <Input
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submitNew}
              disabled={saving}
              className="bg-gradient-primary text-primary-foreground"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Create PO
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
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
