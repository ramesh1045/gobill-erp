// Sales / Billing module — Invoices + Estimates.
// Invoices persist to the existing `invoices` / `invoice_items` tables; the
// extra document metadata the schema does not carry yet (tax type, place of
// supply, payment terms, sales person, branch, shipping address, per-line
// HSN/unit) lives in src/lib/billing-meta.ts and swaps out for API fields
// without any UI change.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DataCard, ExportMenu, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Loader2,
  Eye,
  Printer,
  Download,
  X,
  Share2,
  Copy,
  MoreHorizontal,
  Ban,
  ArrowUpDown,
  Receipt,
} from "lucide-react";
import { formatMoney } from "@/lib/api";
import { INVOICE_CSS, buildInvoiceHtml, type InvoiceDocData } from "@/lib/invoice-template";
import {
  downloadInvoiceHtml,
  downloadInvoicePdf,
  printInvoice,
  printThermal,
  shareInvoiceEmail,
  shareInvoiceWhatsApp,
  upiQrDataUrl,
} from "@/lib/invoice-print";
import { invoiceToDoc, DEFAULT_TERMS } from "@/lib/invoice-doc";
import {
  BRANCHES,
  DEFAULT_META,
  PAYMENT_TERMS,
  SALES_PERSONS,
  formatDocNumber,
  getInvoiceMeta,
  nextSequence,
  removeInvoiceMeta,
  setInvoiceMeta,
  type InvoiceMeta,
  type TaxType,
} from "@/lib/billing-meta";
import { EstimatesTab } from "@/components/app/EstimatesTab";
import type { Estimate } from "@/lib/estimate-data";
import { useAuth } from "@/hooks/use-auth";
import { useCompanySettings } from "@/hooks/use-company-settings";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/app/sales")({ component: SalesPage });

type Invoice = {
  id: string;
  company_id: string;
  invoice_no: string;
  invoice_date: string;
  due_date: string | null;
  customer_id: string | null;
  status: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  paid_amount: number;
  notes: string | null;
  created_at: string;
  customer: {
    name: string;
    email: string | null;
    phone: string | null;
    gstin: string | null;
    billing_address: string | null;
  } | null;
};
type Item = {
  id?: string;
  invoice_id?: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  tax_amount: number;
  discount: number;
  line_total: number;
  hsn?: string;
  unit?: string;
  product?: { name: string; sku: string; hsn_code: string | null } | null;
};
type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  billing_address: string | null;
};
type Product = {
  id: string;
  name: string;
  sku: string;
  hsn_code: string | null;
  gst_rate: number;
  selling_price: number;
  stock_quantity: number;
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "partial", label: "Partially Paid" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
  { value: "cancelled", label: "Cancelled" },
];

const statusLabel = (s: string) =>
  STATUS_OPTIONS.find((o) => o.value === s)?.label ??
  (s === "posted" ? "Pending" : s.charAt(0).toUpperCase() + s.slice(1));

/** UI badge tone mapping onto the shared StatusBadge vocabulary. */
const badgeFor = (s: string) =>
  (
    ({
      draft: "Draft",
      posted: "Pending",
      pending: "Pending",
      partial: "Partial",
      paid: "Paid",
      overdue: "Overdue",
      cancelled: "Cancelled",
    }) as Record<string, string>
  )[s] ?? statusLabel(s);

const round2 = (n: number) => Math.round(n * 100) / 100;
const today = () => new Date().toISOString().slice(0, 10);

/** Payment state derived from amounts + due date (never from status alone). */
function paymentStatus(inv: Invoice): "paid" | "partial" | "overdue" | "unpaid" | "cancelled" {
  if (inv.status === "cancelled") return "cancelled";
  const total = Number(inv.total_amount) || 0;
  const paid = Number(inv.paid_amount) || 0;
  if (paid >= total && total > 0) return "paid";
  if (paid > 0) return "partial";
  if (inv.due_date && inv.due_date < today()) return "overdue";
  return "unpaid";
}

const PAGE_SIZE = 10;
type SortKey = "invoice_date" | "invoice_no" | "total_amount" | "customer";

function SalesPage() {
  const { company } = useAuth();
  const companyId = company?.id ?? null;
  const { settings } = useCompanySettings();
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [payFilter, setPayFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [personFilter, setPersonFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("invoice_date");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState<Invoice | null>(null);
  const [prefill, setPrefill] = useState<Partial<InvoiceDraft> | null>(null);
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [toDelete, setToDelete] = useState<Invoice | null>(null);
  const [toCancel, setToCancel] = useState<Invoice | null>(null);

  const invoicesQ = useQuery<Invoice[]>({
    queryKey: ["invoices", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*, customer:customers(name,email,phone,gstin,billing_address)")
        .eq("company_id", companyId!)
        .order("invoice_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Invoice[];
    },
  });

  const customersQ = useQuery<Customer[]>({
    queryKey: ["customers-lite", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("id,name,email,phone,gstin,billing_address")
        .eq("company_id", companyId!)
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Customer[];
    },
  });

  const productsQ = useQuery<Product[]>({
    queryKey: ["products-lite", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,sku,hsn_code,gst_rate,selling_price,stock_quantity")
        .eq("company_id", companyId!)
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });

  const invoices = invoicesQ.data ?? [];
  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["invoices", companyId] });
    qc.invalidateQueries({ queryKey: ["products-lite", companyId] });
  }, [qc, companyId]);

  const kpis = useMemo(() => {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const active = invoices.filter((s) => s.status !== "cancelled");
    const mtd = active.filter((s) => s.invoice_date >= monthStart);
    const mtdSum = mtd.reduce((n, s) => n + Number(s.total_amount), 0);
    const outstanding = active.reduce(
      (n, s) => n + Math.max(0, Number(s.total_amount) - Number(s.paid_amount)),
      0,
    );
    const avg = mtd.length ? mtdSum / mtd.length : 0;
    return { mtd: mtdSum, count: mtd.length, avg, outstanding };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = invoices.filter((s) => {
      const meta = getInvoiceMeta(s.id);
      if (statusFilter !== "all") {
        const norm = s.status === "posted" ? "pending" : s.status;
        if (norm !== statusFilter) return false;
      }
      if (payFilter !== "all" && paymentStatus(s) !== payFilter) return false;
      if (branchFilter !== "all" && meta.branch !== branchFilter) return false;
      if (personFilter !== "all" && meta.salesPerson !== personFilter) return false;
      if (from && s.invoice_date < from) return false;
      if (to && s.invoice_date > to) return false;
      if (!q) return true;
      return (
        s.invoice_no.toLowerCase().includes(q) ||
        (s.customer?.name ?? "").toLowerCase().includes(q) ||
        (s.notes ?? "").toLowerCase().includes(q)
      );
    });
    const dir = sortAsc ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sortKey === "total_amount")
        return (Number(a.total_amount) - Number(b.total_amount)) * dir;
      if (sortKey === "customer")
        return (a.customer?.name ?? "").localeCompare(b.customer?.name ?? "") * dir;
      if (sortKey === "invoice_no") return a.invoice_no.localeCompare(b.invoice_no) * dir;
      return (a.invoice_date < b.invoice_date ? -1 : a.invoice_date > b.invoice_date ? 1 : 0) * dir;
    });
  }, [
    invoices,
    search,
    statusFilter,
    payFilter,
    branchFilter,
    personFilter,
    from,
    to,
    sortKey,
    sortAsc,
  ]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const pageRows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("invoices").delete().eq("id", id);
      if (error) throw error;
      removeInvoiceMeta(id);
    },
    onSuccess: () => {
      refresh();
      toast.success("Invoice deleted");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("invoices")
        .update({ status: "cancelled" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      toast.success("Invoice cancelled");
      setToCancel(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const nextInvoiceNo = useCallback(async () => {
    const { data } = await supabase
      .from("invoices")
      .select("invoice_no")
      .eq("company_id", companyId!);
    return formatDocNumber({
      format: settings?.invoice_format,
      prefix: settings?.invoice_prefix || "INV",
      seq: nextSequence((data ?? []).map((r) => r.invoice_no as string)),
    });
  }, [companyId, settings?.invoice_format, settings?.invoice_prefix]);

  const duplicate = async (inv: Invoice) => {
    const { data: rows } = await supabase
      .from("invoice_items")
      .select("*")
      .eq("invoice_id", inv.id);
    const meta = getInvoiceMeta(inv.id);
    setEditing(null);
    setPrefill({
      invoiceNo: await nextInvoiceNo(),
      invoiceDate: today(),
      dueDate: "",
      customerId: inv.customer_id ?? "",
      status: "draft",
      discount: Number(inv.discount_amount) || 0,
      paid: 0,
      notes: inv.notes ?? "",
      meta,
      items: ((rows ?? []) as unknown as Item[]).map((r, i) => ({
        product_id: r.product_id,
        description: r.description,
        quantity: Number(r.quantity),
        unit_price: Number(r.unit_price),
        tax_rate: Number(r.tax_rate),
        tax_amount: Number(r.tax_amount),
        discount: Number(r.discount),
        line_total: Number(r.line_total),
        hsn: meta.items[i]?.hsn ?? "",
        unit: meta.items[i]?.unit ?? "NOS",
      })),
    });
    setOpenForm(true);
    toast.success("Invoice duplicated — review and save");
  };

  /** Estimate → Invoice: creates a real invoice row and returns its number. */
  const convertEstimate = async (e: Estimate): Promise<string | null> => {
    if (!companyId) {
      toast.error("No company selected");
      return null;
    }
    const invoiceNo = await nextInvoiceNo();
    const customer = (customersQ.data ?? []).find(
      (c) => c.id === e.customer_id || c.name.toLowerCase() === e.customer_name.toLowerCase(),
    );
    const payload = {
      company_id: companyId,
      invoice_no: invoiceNo,
      invoice_date: today(),
      due_date: e.valid_until || null,
      customer_id: customer?.id ?? null,
      status: "pending",
      subtotal: e.subtotal,
      tax_amount: e.tax_amount,
      discount_amount: e.discount_amount,
      total_amount: e.total_amount,
      paid_amount: 0,
      notes: `Converted from estimate ${e.estimate_no}`,
    };
    const { data, error } = await supabase.from("invoices").insert(payload).select("id").single();
    if (error)
      throw new Error(error.code === "23505" ? "Invoice number already exists" : error.message);
    const rows = e.items.map((it) => ({
      invoice_id: data.id,
      product_id: it.product_id,
      description: it.description,
      quantity: Number(it.quantity),
      unit_price: round2(Number(it.unit_price)),
      tax_rate: Number(it.tax_rate),
      tax_amount: round2(Number(it.tax_amount)),
      discount: round2(Number(it.discount)),
      line_total: round2(Number(it.line_total)),
    }));
    if (rows.length) {
      const { error: itemErr } = await supabase.from("invoice_items").insert(rows);
      if (itemErr) throw itemErr;
    }
    setInvoiceMeta(data.id, {
      taxType: e.tax_type,
      placeOfSupply: e.place_of_supply,
      paymentTerms: "Due on receipt",
      salesPerson: e.sales_person,
      shippingAddress: e.shipping_address,
      branch: e.branch,
      items: e.items.map((i) => ({ hsn: i.hsn, unit: i.unit })),
    });
    refresh();
    return invoiceNo;
  };

  const exportRows = () =>
    filtered.map((s) => {
      const meta = getInvoiceMeta(s.id);
      return {
        Invoice: s.invoice_no,
        Date: s.invoice_date,
        "Due Date": s.due_date ?? "",
        Customer: s.customer?.name ?? "",
        GSTIN: s.customer?.gstin ?? "",
        Status: statusLabel(s.status),
        "Payment Status": paymentStatus(s),
        "Tax Type": meta.taxType === "gst" ? "GST" : "Non-GST",
        Branch: meta.branch,
        "Sales Person": meta.salesPerson,
        Subtotal: s.subtotal,
        Tax: s.tax_amount,
        Discount: s.discount_amount,
        Total: s.total_amount,
        Paid: s.paid_amount,
        Balance: round2(Number(s.total_amount) - Number(s.paid_amount)),
      };
    });

  const sortBtn = (key: SortKey, label: string) => (
    <button
      type="button"
      className="inline-flex items-center gap-1 hover:text-foreground"
      onClick={() => {
        setSortKey(key);
        setSortAsc(sortKey === key ? !sortAsc : false);
      }}
    >
      {label}
      <ArrowUpDown className="h-3 w-3 opacity-60" />
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales / Billing"
        subtitle="Create GST & non-GST invoices, quote estimates and track payments."
        actions={
          <div className="flex items-center gap-2">
            <ExportMenu name="invoices" rows={exportRows} />
            <Button
              onClick={() => {
                setEditing(null);
                setPrefill(null);
                setOpenForm(true);
              }}
              className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            >
              <Plus className="h-4 w-4" />
              New Invoice
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Sales this month" value={formatMoney(kpis.mtd)} i={0} />
        <KpiCard label="Invoices (MTD)" value={String(kpis.count)} i={1} />
        <KpiCard label="Avg order value" value={formatMoney(kpis.avg)} i={2} />
        <KpiCard label="Outstanding" value={formatMoney(kpis.outstanding)} trend="down" i={3} />
      </div>

      <DataCard>
        <Tabs defaultValue="invoices" className="p-5 space-y-4">
          <TabsList className="rounded-full">
            <TabsTrigger value="invoices" className="rounded-full gap-1.5">
              <Receipt className="h-4 w-4" />
              Invoices
            </TabsTrigger>
            <TabsTrigger value="estimates" className="rounded-full">
              Estimates
            </TabsTrigger>
          </TabsList>

          <TabsContent value="invoices" className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search invoice # or customer..."
                  className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 rounded-full w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All status</SelectItem>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={payFilter}
                onValueChange={(v) => {
                  setPayFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 rounded-full w-[160px]">
                  <SelectValue placeholder="Payment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All payments</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="partial">Partially paid</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={branchFilter}
                onValueChange={(v) => {
                  setBranchFilter(v);
                  setPage(1);
                }}
              >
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
              <Select
                value={personFilter}
                onValueChange={(v) => {
                  setPersonFilter(v);
                  setPage(1);
                }}
              >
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
              <Input
                type="date"
                className="h-10 w-[150px] rounded-full"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
              />
              <Input
                type="date"
                className="h-10 w-[150px] rounded-full"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
              />
              <div className="flex-1" />
              <div className="text-sm text-muted-foreground">
                {filtered.length} of {invoices.length}
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{sortBtn("invoice_no", "Invoice")}</TableHead>
                  <TableHead>{sortBtn("customer", "Customer")}</TableHead>
                  <TableHead>{sortBtn("total_amount", "Total")}</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>{sortBtn("invoice_date", "Date")}</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoicesQ.isLoading && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                      Loading…
                    </TableCell>
                  </TableRow>
                )}
                {!invoicesQ.isLoading && pageRows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-10 text-sm text-muted-foreground"
                    >
                      No invoices match these filters.
                    </TableCell>
                  </TableRow>
                )}
                {pageRows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.invoice_no}</TableCell>
                    <TableCell className="font-medium">{s.customer?.name ?? "—"}</TableCell>
                    <TableCell>{formatMoney(Number(s.total_amount))}</TableCell>
                    <TableCell>
                      {formatMoney(Math.max(0, Number(s.total_amount) - Number(s.paid_amount)))}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={badgeFor(s.status)} />
                    </TableCell>
                    <TableCell className="text-sm capitalize text-muted-foreground">
                      {paymentStatus(s)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {s.invoice_date}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8"
                        onClick={() => setViewing(s)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8"
                        onClick={() => {
                          setPrefill(null);
                          setEditing(s);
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
                          <DropdownMenuItem onClick={() => void duplicate(s)}>
                            <Copy className="h-4 w-4 mr-2" />
                            Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={s.status === "cancelled"}
                            onClick={() => setToCancel(s)}
                          >
                            <Ban className="h-4 w-4 mr-2" />
                            Cancel invoice
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setToDelete(s)}
                          >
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

            <div className="flex items-center justify-between px-1">
              <div className="text-sm text-muted-foreground">{filtered.length} invoice(s)</div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={current <= 1}
                  onClick={() => setPage(current - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {current} / {pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={current >= pages}
                  onClick={() => setPage(current + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="estimates">
            <EstimatesTab
              customers={customersQ.data ?? []}
              products={productsQ.data ?? []}
              settings={settings}
              defaultTax={settings?.default_tax ?? 18}
              onConvert={convertEstimate}
            />
          </TabsContent>
        </Tabs>
      </DataCard>

      {openForm && (
        <InvoiceFormDialog
          open={openForm}
          onOpenChange={(o) => {
            setOpenForm(o);
            if (!o) {
              setEditing(null);
              setPrefill(null);
            }
          }}
          editing={editing}
          prefill={prefill}
          customers={customersQ.data ?? []}
          products={productsQ.data ?? []}
          companyId={companyId!}
          defaultTax={settings?.default_tax ?? 18}
          defaultState={settings?.state ?? ""}
          nextInvoiceNo={nextInvoiceNo}
          onSaved={refresh}
        />
      )}

      <InvoiceViewDialog invoice={viewing} onClose={() => setViewing(null)} settings={settings} />

      <AlertDialog open={!!toCancel} onOpenChange={(o) => !o && setToCancel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              {toCancel?.invoice_no} will be marked as Cancelled and excluded from sales totals.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep invoice</AlertDialogCancel>
            <AlertDialogAction
              onClick={(ev) => {
                ev.preventDefault();
                if (toCancel) cancel.mutate(toCancel.id);
              }}
            >
              {cancel.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Cancel invoice
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete invoice?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.invoice_no} will be permanently removed and any stock deducted will be
              restored.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(ev) => {
                ev.preventDefault();
                if (toDelete) del.mutate(toDelete.id);
              }}
            >
              {del.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------------- Invoice form dialog ---------------- */

type InvoiceDraft = {
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  customerId: string;
  status: string;
  discount: number;
  paid: number;
  notes: string;
  meta: InvoiceMeta;
  items: Item[];
};

function emptyItem(defaultTax: number): Item {
  return {
    product_id: null,
    description: "",
    quantity: 1,
    unit_price: 0,
    tax_rate: defaultTax,
    tax_amount: 0,
    discount: 0,
    line_total: 0,
    hsn: "",
    unit: "NOS",
  };
}

function computeItem(it: Item): Item {
  const qty = Number(it.quantity) || 0;
  const price = Number(it.unit_price) || 0;
  const disc = Number(it.discount) || 0;
  const taxable = Math.max(0, qty * price - disc);
  const tax = (taxable * (Number(it.tax_rate) || 0)) / 100;
  return { ...it, tax_amount: round2(tax), line_total: round2(taxable + tax) };
}

function InvoiceFormDialog({
  open,
  onOpenChange,
  editing,
  prefill,
  customers,
  products,
  companyId,
  defaultTax,
  defaultState,
  nextInvoiceNo,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Invoice | null;
  prefill: Partial<InvoiceDraft> | null;
  customers: Customer[];
  products: Product[];
  companyId: string;
  defaultTax: number;
  defaultState: string;
  nextInvoiceNo: () => Promise<string>;
  onSaved: () => void;
}) {
  const [invoiceNo, setInvoiceNo] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(today());
  const [dueDate, setDueDate] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [status, setStatus] = useState("pending");
  const [discount, setDiscount] = useState(0);
  const [paid, setPaid] = useState(0);
  const [notes, setNotes] = useState("");
  const [meta, setMeta] = useState<InvoiceMeta>({ ...DEFAULT_META, placeOfSupply: defaultState });
  const [items, setItems] = useState<Item[]>([emptyItem(defaultTax)]);
  const [saving, setSaving] = useState(false);
  const inited = useRef(false);

  useEffect(() => {
    if (!open) {
      inited.current = false;
      return;
    }
    if (inited.current) return;
    inited.current = true;
    (async () => {
      if (editing) {
        const m = getInvoiceMeta(editing.id);
        setInvoiceNo(editing.invoice_no);
        setInvoiceDate(editing.invoice_date);
        setDueDate(editing.due_date ?? "");
        setCustomerId(editing.customer_id ?? "");
        setStatus(editing.status === "posted" ? "pending" : editing.status);
        setDiscount(Number(editing.discount_amount) || 0);
        setPaid(Number(editing.paid_amount) || 0);
        setNotes(editing.notes ?? "");
        setMeta(m);
        const { data } = await supabase
          .from("invoice_items")
          .select("*, product:products(name,sku,hsn_code)")
          .eq("invoice_id", editing.id);
        setItems(
          ((data ?? []) as unknown as Item[]).map((r, i) => ({
            ...r,
            quantity: Number(r.quantity),
            unit_price: Number(r.unit_price),
            tax_rate: Number(r.tax_rate),
            tax_amount: Number(r.tax_amount),
            discount: Number(r.discount),
            line_total: Number(r.line_total),
            hsn: m.items[i]?.hsn || r.product?.hsn_code || "",
            unit: m.items[i]?.unit || "NOS",
          })),
        );
      } else if (prefill) {
        setInvoiceNo(prefill.invoiceNo ?? (await nextInvoiceNo()));
        setInvoiceDate(prefill.invoiceDate ?? today());
        setDueDate(prefill.dueDate ?? "");
        setCustomerId(prefill.customerId ?? "");
        setStatus(prefill.status ?? "draft");
        setDiscount(prefill.discount ?? 0);
        setPaid(prefill.paid ?? 0);
        setNotes(prefill.notes ?? "");
        setMeta({ ...DEFAULT_META, placeOfSupply: defaultState, ...(prefill.meta ?? {}) });
        setItems(prefill.items?.length ? prefill.items.map(computeItem) : [emptyItem(defaultTax)]);
      } else {
        setInvoiceNo(await nextInvoiceNo());
        setInvoiceDate(today());
        setDueDate("");
        setCustomerId("");
        setStatus("pending");
        setDiscount(0);
        setPaid(0);
        setNotes("");
        setMeta({ ...DEFAULT_META, placeOfSupply: defaultState });
        setItems([emptyItem(defaultTax)]);
      }
    })();
  }, [open, editing, prefill, defaultTax, defaultState, nextInvoiceNo]);

  const gst = meta.taxType === "gst";

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (n, it) =>
        n + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0) - (Number(it.discount) || 0),
      0,
    );
    const tax = gst ? items.reduce((n, it) => n + Number(it.tax_amount || 0), 0) : 0;
    const total = Math.max(0, subtotal + tax - (Number(discount) || 0));
    return { subtotal: round2(subtotal), tax: round2(tax), total: round2(total) };
  }, [items, discount, gst]);

  const setItem = (idx: number, patch: Partial<Item>) =>
    setItems((prev) => prev.map((it, i) => (i === idx ? computeItem({ ...it, ...patch }) : it)));

  const setTaxType = (v: TaxType) => {
    setMeta((m) => ({ ...m, taxType: v }));
    setItems((prev) =>
      prev.map((it) =>
        computeItem({ ...it, tax_rate: v === "gst" ? it.tax_rate || defaultTax : 0 }),
      ),
    );
  };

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
    setCustomerId(cid);
    const c = customers.find((x) => x.id === cid);
    if (c && !meta.shippingAddress)
      setMeta((m) => ({ ...m, shippingAddress: c.billing_address ?? "" }));
  };

  const submit = async () => {
    if (!invoiceNo.trim()) return toast.error("Invoice number is required");
    if (!invoiceDate) return toast.error("Invoice date is required");
    if (dueDate && dueDate < invoiceDate)
      return toast.error("Due date must be on or after the invoice date");
    if (!customerId) return toast.error("Customer is required");
    const valid = items.filter((it) => (Number(it.quantity) || 0) > 0 && it.description.trim());
    if (valid.length === 0) return toast.error("Add at least one line item with quantity");
    for (const it of valid) {
      if (Number(it.unit_price) < 0) return toast.error(`Invalid price on "${it.description}"`);
      if (
        Number(it.discount) < 0 ||
        Number(it.discount) > Number(it.quantity) * Number(it.unit_price)
      )
        return toast.error(`Discount on "${it.description}" exceeds the line value`);
      if (Number(it.tax_rate) < 0 || Number(it.tax_rate) > 100)
        return toast.error(`Invalid GST % on "${it.description}"`);
    }
    if (Number(discount) < 0) return toast.error("Invoice discount cannot be negative");
    if (totals.total < 0) return toast.error("Total cannot be negative");
    if (Number(paid) < 0) return toast.error("Paid amount cannot be negative");
    if (Number(paid) > totals.total + 1)
      return toast.error("Paid amount cannot exceed the invoice total");

    // Duplicate invoice number guard (unique index also enforces this server side).
    const { data: dupe } = await supabase
      .from("invoices")
      .select("id")
      .eq("company_id", companyId)
      .eq("invoice_no", invoiceNo.trim())
      .limit(1);
    if ((dupe ?? []).some((r) => r.id !== editing?.id))
      return toast.error("Invoice number already exists");

    if (!["draft", "cancelled"].includes(status)) {
      for (const it of valid) {
        if (!it.product_id) continue;
        const p = products.find((x) => x.id === it.product_id);
        if (p && Number(p.stock_quantity) < Number(it.quantity) && !editing) {
          const proceed = window.confirm(
            `${p.name} has only ${p.stock_quantity} in stock. Continue anyway?`,
          );
          if (!proceed) return;
          break;
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        company_id: companyId,
        invoice_no: invoiceNo.trim(),
        invoice_date: invoiceDate,
        due_date: dueDate || null,
        customer_id: customerId,
        status,
        subtotal: totals.subtotal,
        tax_amount: totals.tax,
        discount_amount: round2(Number(discount) || 0),
        total_amount: totals.total,
        paid_amount: round2(Number(paid) || 0),
        notes: notes || null,
      };

      let invoiceId = editing?.id;
      if (editing) {
        const { error } = await supabase.from("invoices").update(payload).eq("id", editing.id);
        if (error) throw error;
        const { error: delErr } = await supabase
          .from("invoice_items")
          .delete()
          .eq("invoice_id", editing.id);
        if (delErr) throw delErr;
      } else {
        const { data, error } = await supabase
          .from("invoices")
          .insert(payload)
          .select("id")
          .single();
        if (error)
          throw new Error(error.code === "23505" ? "Invoice number already exists" : error.message);
        invoiceId = data.id;
      }
      if (!invoiceId) throw new Error("Invoice id missing");
      const invId = invoiceId;

      const itemRows = valid.map((it) => ({
        invoice_id: invId,
        product_id: it.product_id,
        description: it.description,
        quantity: Number(it.quantity),
        unit_price: round2(Number(it.unit_price)),
        tax_rate: gst ? Number(it.tax_rate) : 0,
        tax_amount: gst ? round2(Number(it.tax_amount)) : 0,
        discount: round2(Number(it.discount)),
        line_total: round2(Number(it.line_total)),
      }));
      if (itemRows.length) {
        const { error: itemErr } = await supabase.from("invoice_items").insert(itemRows);
        if (itemErr) throw itemErr;
      }

      setInvoiceMeta(invId, {
        ...meta,
        items: valid.map((i) => ({ hsn: i.hsn ?? "", unit: i.unit || "NOS" })),
      });

      toast.success(editing ? "Invoice updated" : "Invoice created");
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
            {editing ? `Edit Invoice ${editing.invoice_no}` : "New Invoice"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <Label>Invoice #</Label>
            <Input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Due Date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Customer</Label>
            <Select value={customerId} onValueChange={pickCustomer}>
              <SelectTrigger>
                <SelectValue placeholder="Select a customer..." />
              </SelectTrigger>
              <SelectContent>
                {customers.length === 0 && (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    No customers. Add one first.
                  </div>
                )}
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
            <Select value={meta.taxType} onValueChange={(v) => setTaxType(v as TaxType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gst">GST Invoice</SelectItem>
                <SelectItem value="non_gst">Non-GST Invoice</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Place of supply</Label>
            <Input
              value={meta.placeOfSupply}
              onChange={(e) => setMeta((m) => ({ ...m, placeOfSupply: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Payment terms</Label>
            <Select
              value={meta.paymentTerms}
              onValueChange={(v) => setMeta((m) => ({ ...m, paymentTerms: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_TERMS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Sales person</Label>
            <Select
              value={meta.salesPerson || undefined}
              onValueChange={(v) => setMeta((m) => ({ ...m, salesPerson: v }))}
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
              value={meta.branch}
              onValueChange={(v) => setMeta((m) => ({ ...m, branch: v }))}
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
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
            <Label>Shipping address</Label>
            <Textarea
              rows={2}
              value={meta.shippingAddress}
              onChange={(e) => setMeta((m) => ({ ...m, shippingAddress: e.target.value }))}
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
              onClick={() => setItems((p) => [...p, emptyItem(gst ? defaultTax : 0)])}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add line
            </Button>
          </div>
          <div className="rounded-2xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr className="text-left">
                  <th className="p-2 w-10">#</th>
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
                {items.map((it, idx) => (
                  <tr key={idx} className="border-t">
                    <td className="p-2 text-muted-foreground">{idx + 1}</td>
                    <td className="p-2">
                      <Select
                        value={it.product_id ?? ""}
                        onValueChange={(v) => pickProduct(idx, v)}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Select…" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.length === 0 && (
                            <div className="px-3 py-2 text-sm text-muted-foreground">
                              No products.
                            </div>
                          )}
                          {products.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}{" "}
                              <span className="text-xs text-muted-foreground">
                                · {p.sku} · Stock {p.stock_quantity}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-2">
                      <Input
                        value={it.description}
                        onChange={(e) => setItem(idx, { description: e.target.value })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        value={it.hsn ?? ""}
                        onChange={(e) => setItem(idx, { hsn: e.target.value })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        type="number"
                        step="0.001"
                        value={it.quantity}
                        onChange={(e) => setItem(idx, { quantity: Number(e.target.value) })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        value={it.unit ?? "NOS"}
                        onChange={(e) => setItem(idx, { unit: e.target.value })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        type="number"
                        step="0.01"
                        value={it.unit_price}
                        onChange={(e) => setItem(idx, { unit_price: Number(e.target.value) })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        type="number"
                        step="0.01"
                        value={it.discount}
                        onChange={(e) => setItem(idx, { discount: Number(e.target.value) })}
                        className="h-9"
                      />
                    </td>
                    {gst && (
                      <td className="p-2">
                        <Input
                          type="number"
                          step="0.01"
                          value={it.tax_rate}
                          onChange={(e) => setItem(idx, { tax_rate: Number(e.target.value) })}
                          className="h-9"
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
                        onClick={() => setItems((p) => p.filter((_, i) => i !== idx))}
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
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </div>
          </div>
          <div className="space-y-2 rounded-2xl border p-4 bg-muted/30">
            <Row label="Subtotal (taxable)" value={formatMoney(totals.subtotal)} />
            <Row label={gst ? "Total tax" : "Tax (non-GST)"} value={formatMoney(totals.tax)} />
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm">Invoice discount</Label>
              <Input
                type="number"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="h-9 w-32"
              />
            </div>
            <div className="border-t pt-2 flex items-center justify-between font-semibold">
              <span>Grand total</span>
              <span>{formatMoney(totals.total)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              <Label className="text-sm">Paid amount</Label>
              <Input
                type="number"
                step="0.01"
                value={paid}
                onChange={(e) => setPaid(Number(e.target.value))}
                className="h-9 w-32"
              />
            </div>
            <Row
              label="Balance due"
              value={formatMoney(Math.max(0, totals.total - (Number(paid) || 0)))}
              bold
            />
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={saving}
            className="bg-gradient-primary text-primary-foreground"
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save Invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between text-sm ${bold ? "font-semibold" : ""}`}>
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}

/* ---------------- A4 / thermal invoice preview dialog ---------------- */

const COPY_LABELS = [
  "Original for Recipient",
  "Duplicate for Transporter",
  "Triplicate for Supplier",
];

function InvoiceViewDialog({
  invoice,
  onClose,
  settings,
}: {
  invoice: Invoice | null;
  onClose: () => void;
  settings: ReturnType<typeof useCompanySettings>["settings"];
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [copyLabel, setCopyLabel] = useState(COPY_LABELS[0]);
  const [qr, setQr] = useState("");

  useEffect(() => {
    if (!invoice) {
      setItems([]);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("invoice_items")
        .select("*, product:products(name,sku,hsn_code)")
        .eq("invoice_id", invoice.id);
      setItems((data ?? []) as unknown as Item[]);
    })();
  }, [invoice]);

  const s = settings as unknown as Record<string, string> | null;
  const upi = (s?.upi_id as string) || "";

  useEffect(() => {
    if (!invoice) return;
    upiQrDataUrl({
      upi,
      name: settings?.name || "GoBill ERP",
      amount: Math.max(0, Number(invoice.total_amount) - Number(invoice.paid_amount)),
      note: invoice.invoice_no,
    }).then(setQr);
  }, [invoice, upi, settings?.name]);

  const doc: InvoiceDocData | null = useMemo(() => {
    if (!invoice) return null;
    const meta = getInvoiceMeta(invoice.id);
    return invoiceToDoc(
      {
        invoiceNo: invoice.invoice_no,
        invoiceDate: invoice.invoice_date,
        dueDate: invoice.due_date ?? "",
        customer: {
          name: invoice.customer?.name ?? "—",
          address: invoice.customer?.billing_address ?? "",
          gstin: invoice.customer?.gstin ?? "",
          phone: invoice.customer?.phone ?? "",
          email: invoice.customer?.email ?? "",
        },
        shipping: meta.shippingAddress || (invoice.customer?.billing_address ?? ""),
        meta,
        items: items.map((it, i) => ({
          description: it.product?.name || it.description,
          hsn: meta.items[i]?.hsn || it.product?.hsn_code || "",
          unit: meta.items[i]?.unit || "NOS",
          quantity: Number(it.quantity),
          unit_price: Number(it.unit_price),
          discount: Number(it.discount) || 0,
          tax_rate: Number(it.tax_rate) || 0,
          tax_amount: Number(it.tax_amount) || 0,
          line_total: Number(it.line_total) || 0,
        })),
        subtotal: Number(invoice.subtotal) || 0,
        discount: Number(invoice.discount_amount) || 0,
        tax: Number(invoice.tax_amount) || 0,
        total: Number(invoice.total_amount) || 0,
        paid: Number(invoice.paid_amount) || 0,
        notes: invoice.notes ?? "",
        roundOffEnabled: settings?.round_off ?? true,
        bank: {
          name: (s?.bank_name as string) || "",
          account: (s?.bank_account as string) || "",
          ifsc: (s?.bank_ifsc as string) || "",
          holder: (s?.bank_holder as string) || settings?.name || "",
          upi,
        },
        qrDataUrl: qr,
        copyLabel,
        terms: DEFAULT_TERMS,
      },
      settings,
    );
  }, [invoice, items, settings, copyLabel, qr, s, upi]);

  const guard = (fn: (d: InvoiceDocData) => void, ok: string) => () => {
    if (!doc) return;
    fn(doc);
    toast.success(ok);
  };

  return (
    <Dialog open={!!invoice} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[900px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {doc?.docTitle === "INVOICE" ? "Invoice" : "Tax Invoice"} {invoice?.invoice_no}
            <Select value={copyLabel} onValueChange={setCopyLabel}>
              <SelectTrigger className="h-8 w-[230px] rounded-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COPY_LABELS.map((c) => (
                  <SelectItem key={c} value={c} className="text-xs">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </DialogTitle>
        </DialogHeader>

        {doc && (
          <>
            <style dangerouslySetInnerHTML={{ __html: INVOICE_CSS }} />
            <div className="overflow-x-auto rounded-xl border bg-white">
              <div
                className="origin-top-left"
                style={{ transform: "scale(var(--gb-scale, 1))", width: "210mm" }}
                dangerouslySetInnerHTML={{ __html: buildInvoiceHtml(doc) }}
              />
            </div>

            <DialogFooter className="flex-wrap gap-2">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button
                variant="outline"
                className="gap-1.5"
                onClick={guard(printInvoice, "Print dialog opened")}
              >
                <Printer className="h-4 w-4" />
                Print A4
              </Button>
              <Button
                variant="outline"
                className="gap-1.5"
                onClick={guard(printThermal, "Thermal receipt ready")}
              >
                <Printer className="h-4 w-4" />
                Thermal 80mm
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-1.5">
                    <Share2 className="h-4 w-4" />
                    Share
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={guard(shareInvoiceWhatsApp, "Opening WhatsApp")}>
                    WhatsApp
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={guard(shareInvoiceEmail, "Opening email client")}>
                    Email
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={guard(downloadInvoiceHtml, "Invoice file downloaded")}>
                    Download file
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                onClick={guard(downloadInvoicePdf, 'Choose "Save as PDF" to download')}
                className="gap-1.5 bg-gradient-primary text-primary-foreground"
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
