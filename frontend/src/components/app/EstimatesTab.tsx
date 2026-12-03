// Estimates / Quotations tab inside the existing Sales / Billing module.
// Uses the local estimate store (src/lib/estimate-data.ts) which is a drop-in
// swap for a future Estimate API — no UI change needed when the backend lands.
import { useEffect, useMemo, useState } from "react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ExportMenu, StatusBadge } from "@/components/app/parts";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  Copy,
  MoreHorizontal,
  FileUp,
  X,
  Printer,
  Download,
  Loader2,
} from "lucide-react";
import { formatMoney } from "@/lib/api";
import { toast } from "sonner";
import type { CompanySettings } from "@/hooks/use-company-settings";
import { INVOICE_CSS, buildInvoiceHtml } from "@/lib/invoice-template";
import { downloadInvoicePdf, printInvoice, printThermal } from "@/lib/invoice-print";
import { estimateToDoc } from "@/lib/invoice-doc";
import {
  DEFAULT_ESTIMATE_TERMS,
  ESTIMATE_STATUSES,
  computeEstimateItem,
  computeEstimateTotals,
  deleteEstimate,
  duplicateEstimate,
  estimateNoExists,
  listEstimates,
  markConverted,
  newEstimate,
  nextEstimateNo,
  saveEstimate,
  type Estimate,
  type EstimateItem,
  type EstimateStatus,
} from "@/lib/estimate-data";
import { BRANCHES, SALES_PERSONS, PAYMENT_TERMS } from "@/lib/billing-meta";

export type LiteCustomer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  billing_address: string | null;
};
export type LiteProduct = {
  id: string;
  name: string;
  sku: string;
  hsn_code: string | null;
  gst_rate: number;
  selling_price: number;
};

const PAGE_SIZE = 10;
const badge = (s: EstimateStatus) =>
  (
    ({
      draft: "Draft",
      sent: "Pending",
      accepted: "Approved",
      rejected: "Cancelled",
      expired: "Overdue",
      converted: "Completed",
    }) as Record<EstimateStatus, string>
  )[s];

export function EstimatesTab({
  customers,
  products,
  settings,
  defaultTax,
  onConvert,
}: {
  customers: LiteCustomer[];
  products: LiteProduct[];
  settings: CompanySettings | null;
  defaultTax: number;
  onConvert: (e: Estimate) => Promise<string | null>;
}) {
  const [rows, setRows] = useState<Estimate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [person, setPerson] = useState("all");
  const [branch, setBranch] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Estimate | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [viewing, setViewing] = useState<Estimate | null>(null);
  const [toDelete, setToDelete] = useState<Estimate | null>(null);
  const [converting, setConverting] = useState<Estimate | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    setLoading(true);
    setRows(await listEstimates());
    setLoading(false);
  };
  useEffect(() => {
    void reload();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((e) => {
      if (status !== "all" && e.status !== status) return false;
      if (person !== "all" && e.sales_person !== person) return false;
      if (branch !== "all" && e.branch !== branch) return false;
      if (from && e.estimate_date < from) return false;
      if (to && e.estimate_date > to) return false;
      if (!q) return true;
      return e.estimate_no.toLowerCase().includes(q) || e.customer_name.toLowerCase().includes(q);
    });
  }, [rows, search, status, person, branch, from, to]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(
    (Math.min(page, pages) - 1) * PAGE_SIZE,
    Math.min(page, pages) * PAGE_SIZE,
  );

  const exportRows = () =>
    filtered.map((e) => ({
      Estimate: e.estimate_no,
      Date: e.estimate_date,
      "Valid Until": e.valid_until,
      Customer: e.customer_name,
      Status: e.status,
      "Sales Person": e.sales_person,
      Branch: e.branch,
      Subtotal: e.subtotal,
      Tax: e.tax_amount,
      Total: e.total_amount,
      "Converted Invoice": e.converted_invoice_no ?? "",
    }));

  const doDuplicate = async (e: Estimate) => {
    await duplicateEstimate(e.id, settings?.invoice_format, "EST");
    toast.success("Estimate duplicated");
    void reload();
  };

  const doConvert = async (e: Estimate) => {
    setBusy(true);
    try {
      const invNo = await onConvert(e);
      if (!invNo) return;
      await markConverted(e.id, invNo);
      toast.success(`Converted to invoice ${invNo}`);
      setConverting(null);
      void reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search estimate # or customer..."
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 rounded-full w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            {ESTIMATE_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-10 rounded-full w-[160px]">
            <SelectValue placeholder="Sales person" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sales persons</SelectItem>
            {SALES_PERSONS.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="h-10 rounded-full w-[150px]">
            <SelectValue placeholder="Branch" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All branches</SelectItem>
            {BRANCHES.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          className="h-10 w-[150px] rounded-full"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <Input
          type="date"
          className="h-10 w-[150px] rounded-full"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <div className="flex-1" />
        <ExportMenu name="estimates" rows={exportRows} />
        <Button
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          onClick={() => {
            setEditing(null);
            setOpenForm(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Estimate
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Estimate</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Valid Until</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Sales Person</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                Loading…
              </TableCell>
            </TableRow>
          )}
          {!loading && pageRows.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-10 text-sm text-muted-foreground">
                No estimates match these filters.
              </TableCell>
            </TableRow>
          )}
          {pageRows.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="font-mono text-xs">{e.estimate_no}</TableCell>
              <TableCell className="font-medium">{e.customer_name}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{e.estimate_date}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{e.valid_until}</TableCell>
              <TableCell>{formatMoney(Number(e.total_amount))}</TableCell>
              <TableCell>
                <StatusBadge status={badge(e.status)} />
              </TableCell>
              <TableCell className="text-sm">{e.sales_person || "—"}</TableCell>
              <TableCell className="text-right">
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8"
                  onClick={() => setViewing(e)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8"
                  onClick={() => {
                    setEditing(e);
                    setOpenForm(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost" className="rounded-full h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="rounded-2xl">
                    <DropdownMenuItem onClick={() => doDuplicate(e)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={e.status === "converted"}
                      onClick={() => setConverting(e)}
                    >
                      <FileUp className="h-4 w-4 mr-2" />
                      Convert to Invoice
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => setToDelete(e)}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between px-1 pb-1">
        <div className="text-sm text-muted-foreground">{filtered.length} estimate(s)</div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {Math.min(page, pages)} / {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {openForm && (
        <EstimateFormDialog
          open={openForm}
          onOpenChange={(o) => {
            setOpenForm(o);
            if (!o) setEditing(null);
          }}
          editing={editing}
          customers={customers}
          products={products}
          defaultTax={defaultTax}
          numberFormat={settings?.invoice_format}
          onSaved={() => void reload()}
        />
      )}

      <EstimateViewDialog estimate={viewing} settings={settings} onClose={() => setViewing(null)} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete estimate?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.estimate_no} will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (toDelete) {
                  await deleteEstimate(toDelete.id);
                  toast.success("Estimate deleted");
                  setToDelete(null);
                  void reload();
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!converting} onOpenChange={(o) => !o && setConverting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Convert to invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              {converting?.estimate_no} will be copied into a new invoice with the next available
              invoice number. The estimate is then marked as Converted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(ev) => {
                ev.preventDefault();
                if (converting) void doConvert(converting);
              }}
            >
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Convert
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------------- form ---------------- */

function emptyItem(tax: number): EstimateItem {
  return {
    product_id: null,
    description: "",
    hsn: "",
    quantity: 1,
    unit: "NOS",
    unit_price: 0,
    discount: 0,
    tax_rate: tax,
    tax_amount: 0,
    line_total: 0,
  };
}

function EstimateFormDialog({
  open,
  onOpenChange,
  editing,
  customers,
  products,
  defaultTax,
  numberFormat,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Estimate | null;
  customers: LiteCustomer[];
  products: LiteProduct[];
  defaultTax: number;
  numberFormat?: string;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<Estimate>(() => newEstimate());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      if (editing) setDraft({ ...editing, items: editing.items.map((i) => ({ ...i })) });
      else {
        const no = await nextEstimateNo(numberFormat, "EST");
        setDraft(
          newEstimate({
            estimate_no: no,
            items: [emptyItem(defaultTax)],
            terms: DEFAULT_ESTIMATE_TERMS,
          }),
        );
      }
    })();
  }, [open, editing, defaultTax, numberFormat]);

  const gst = draft.tax_type === "gst";
  const totals = useMemo(
    () => computeEstimateTotals(draft.items, draft.discount_amount),
    [draft.items, draft.discount_amount],
  );

  const setItem = (idx: number, patch: Partial<EstimateItem>) =>
    setDraft((d) => ({
      ...d,
      items: d.items.map((it, i) =>
        i === idx
          ? computeEstimateItem({
              ...it,
              ...patch,
              tax_rate: gst ? (patch.tax_rate ?? it.tax_rate) : 0,
            })
          : it,
      ),
    }));

  const pickProduct = (idx: number, pid: string) => {
    const p = products.find((x) => x.id === pid);
    if (!p) return;
    setItem(idx, {
      product_id: p.id,
      description: p.name,
      hsn: p.hsn_code ?? "",
      unit_price: Number(p.selling_price),
      tax_rate: gst ? Number(p.gst_rate) : 0,
    });
  };

  const pickCustomer = (cid: string) => {
    const c = customers.find((x) => x.id === cid);
    if (!c) return;
    setDraft((d) => ({
      ...d,
      customer_id: c.id,
      customer_name: c.name,
      customer_gstin: c.gstin ?? "",
      customer_phone: c.phone ?? "",
      customer_email: c.email ?? "",
      customer_address: c.billing_address ?? "",
      shipping_address: d.shipping_address || (c.billing_address ?? ""),
    }));
  };

  const submit = async () => {
    if (!draft.estimate_no.trim()) return toast.error("Estimate number is required");
    if (await estimateNoExists(draft.estimate_no, draft.id))
      return toast.error("Estimate number already exists");
    if (!draft.customer_name.trim()) return toast.error("Customer is required");
    if (!draft.estimate_date) return toast.error("Estimate date is required");
    if (draft.valid_until && draft.valid_until < draft.estimate_date)
      return toast.error("Valid until must be after the estimate date");
    const items = draft.items.filter((i) => i.description.trim() && Number(i.quantity) > 0);
    if (!items.length) return toast.error("Add at least one item with a quantity");
    for (const it of items) {
      if (Number(it.unit_price) < 0) return toast.error(`Invalid price on "${it.description}"`);
      if (
        Number(it.discount) < 0 ||
        Number(it.discount) > Number(it.quantity) * Number(it.unit_price)
      )
        return toast.error(`Discount on "${it.description}" exceeds the line value`);
      if (Number(it.tax_rate) < 0 || Number(it.tax_rate) > 100)
        return toast.error(`Invalid tax rate on "${it.description}"`);
    }
    const t = computeEstimateTotals(items, draft.discount_amount);
    if (t.total < 0) return toast.error("Total cannot be negative");

    setSaving(true);
    try {
      await saveEstimate({
        ...draft,
        items,
        subtotal: t.subtotal,
        tax_amount: t.tax,
        total_amount: t.total,
      });
      toast.success(editing ? "Estimate updated" : "Estimate created");
      onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Edit Estimate ${editing.estimate_no}` : "New Estimate"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <Label>Estimate #</Label>
            <Input
              value={draft.estimate_no}
              onChange={(e) => setDraft((d) => ({ ...d, estimate_no: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input
              type="date"
              value={draft.estimate_date}
              onChange={(e) => setDraft((d) => ({ ...d, estimate_date: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Valid Until</Label>
            <Input
              type="date"
              value={draft.valid_until}
              onChange={(e) => setDraft((d) => ({ ...d, valid_until: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select
              value={draft.status}
              onValueChange={(v) => setDraft((d) => ({ ...d, status: v as EstimateStatus }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ESTIMATE_STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Customer</Label>
            <Select value={draft.customer_id ?? ""} onValueChange={pickCustomer}>
              <SelectTrigger>
                <SelectValue placeholder={draft.customer_name || "Select a customer..."} />
              </SelectTrigger>
              <SelectContent>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                    {c.gstin ? ` · ${c.gstin}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tax type</Label>
            <Select
              value={draft.tax_type}
              onValueChange={(v) =>
                setDraft((d) => ({
                  ...d,
                  tax_type: v as Estimate["tax_type"],
                  items: d.items.map((i) =>
                    computeEstimateItem({
                      ...i,
                      tax_rate: v === "gst" ? i.tax_rate || defaultTax : 0,
                    }),
                  ),
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gst">GST Estimate</SelectItem>
                <SelectItem value="non_gst">Non-GST Estimate</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Place of supply</Label>
            <Input
              value={draft.place_of_supply}
              onChange={(e) => setDraft((d) => ({ ...d, place_of_supply: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sales person</Label>
            <Select
              value={draft.sales_person || undefined}
              onValueChange={(v) => setDraft((d) => ({ ...d, sales_person: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select…" />
              </SelectTrigger>
              <SelectContent>
                {SALES_PERSONS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Branch</Label>
            <Select
              value={draft.branch}
              onValueChange={(v) => setDraft((d) => ({ ...d, branch: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BRANCHES.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Billing address</Label>
            <Textarea
              rows={2}
              value={draft.customer_address}
              onChange={(e) => setDraft((d) => ({ ...d, customer_address: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Shipping address</Label>
            <Textarea
              rows={2}
              value={draft.shipping_address}
              onChange={(e) => setDraft((d) => ({ ...d, shipping_address: e.target.value }))}
            />
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold">Line items</div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() =>
                setDraft((d) => ({ ...d, items: [...d.items, emptyItem(gst ? defaultTax : 0)] }))
              }
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add line
            </Button>
          </div>
          <div className="rounded-2xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr className="text-left">
                  <th className="p-2 min-w-[180px]">Product</th>
                  <th className="p-2 min-w-[160px]">Description</th>
                  <th className="p-2 w-24">HSN/SAC</th>
                  <th className="p-2 w-20">Qty</th>
                  <th className="p-2 w-20">Unit</th>
                  <th className="p-2 w-24">Rate</th>
                  <th className="p-2 w-24">Discount</th>
                  {gst && <th className="p-2 w-20">GST %</th>}
                  <th className="p-2 w-28 text-right">Total</th>
                  <th className="p-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {draft.items.map((it, idx) => (
                  <tr key={idx} className="border-t">
                    <td className="p-2">
                      <Select
                        value={it.product_id ?? ""}
                        onValueChange={(v) => pickProduct(idx, v)}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Select…" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-9"
                        value={it.description}
                        onChange={(e) => setItem(idx, { description: e.target.value })}
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-9"
                        value={it.hsn}
                        onChange={(e) => setItem(idx, { hsn: e.target.value })}
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-9"
                        type="number"
                        value={it.quantity}
                        onChange={(e) => setItem(idx, { quantity: Number(e.target.value) })}
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-9"
                        value={it.unit}
                        onChange={(e) => setItem(idx, { unit: e.target.value })}
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-9"
                        type="number"
                        value={it.unit_price}
                        onChange={(e) => setItem(idx, { unit_price: Number(e.target.value) })}
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-9"
                        type="number"
                        value={it.discount}
                        onChange={(e) => setItem(idx, { discount: Number(e.target.value) })}
                      />
                    </td>
                    {gst && (
                      <td className="p-2">
                        <Input
                          className="h-9"
                          type="number"
                          value={it.tax_rate}
                          onChange={(e) => setItem(idx, { tax_rate: Number(e.target.value) })}
                        />
                      </td>
                    )}
                    <td className="p-2 text-right font-medium">{formatMoney(it.line_total)}</td>
                    <td className="p-2">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive"
                        onClick={() =>
                          setDraft((d) => ({ ...d, items: d.items.filter((_, i) => i !== idx) }))
                        }
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                value={draft.notes}
                onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Terms</Label>
              <Textarea
                rows={3}
                value={draft.terms}
                onChange={(e) => setDraft((d) => ({ ...d, terms: e.target.value }))}
              />
            </div>
          </div>
          <div className="space-y-2 rounded-2xl border p-4 bg-muted/30">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatMoney(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{gst ? "Tax" : "Tax (non-GST)"}</span>
              <span>{formatMoney(totals.tax)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm">Estimate discount</Label>
              <Input
                type="number"
                className="h-9 w-32"
                value={draft.discount_amount}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, discount_amount: Number(e.target.value) }))
                }
              />
            </div>
            <div className="border-t pt-2 flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatMoney(totals.total)}</span>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={saving}
            className="bg-gradient-primary text-primary-foreground"
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save Estimate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- view / print ---------------- */

function EstimateViewDialog({
  estimate,
  settings,
  onClose,
}: {
  estimate: Estimate | null;
  settings: CompanySettings | null;
  onClose: () => void;
}) {
  const doc = useMemo(
    () => (estimate ? estimateToDoc(estimate, settings) : null),
    [estimate, settings],
  );
  return (
    <Dialog open={!!estimate} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[900px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Estimate {estimate?.estimate_no}</DialogTitle>
        </DialogHeader>
        {doc && (
          <>
            <style dangerouslySetInnerHTML={{ __html: INVOICE_CSS }} />
            <div className="overflow-x-auto rounded-xl border bg-white">
              <div
                style={{ width: "210mm" }}
                dangerouslySetInnerHTML={{ __html: buildInvoiceHtml(doc) }}
              />
            </div>
            <DialogFooter className="flex-wrap gap-2">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button variant="outline" className="gap-1.5" onClick={() => printInvoice(doc)}>
                <Printer className="h-4 w-4" />
                Print A4
              </Button>
              <Button variant="outline" className="gap-1.5" onClick={() => printThermal(doc)}>
                <Printer className="h-4 w-4" />
                Thermal
              </Button>
              <Button
                className="gap-1.5 bg-gradient-primary text-primary-foreground"
                onClick={() => downloadInvoicePdf(doc)}
              >
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
