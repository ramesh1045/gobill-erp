import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
  Plus,
  Pencil,
  Trash2,
  Search,
  Loader2,
  Eye,
  Printer,
  Download,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatMoney } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useCompanySettings } from "@/hooks/use-company-settings";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { toast } from "sonner";

export const Route = createFileRoute("/app/purchase")({ component: PurchasePage });

// Generated Supabase types don't yet include the purchase/supplier/warehouse tables.
// Cast to a permissive client so the query builder accepts these table names.

type Purchase = {
  id: string;
  company_id: string;
  bill_no: string;
  bill_date: string;
  due_date: string | null;
  supplier_id: string | null;
  warehouse_id: string | null;
  status: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  transport_charges: number | null;
  other_charges: number | null;
  total_amount: number;
  paid_amount: number;
  payment_method: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  supplier: {
    name: string;
    email: string | null;
    phone: string | null;
    gstin: string | null;
    address: string | null;
    city: string | null;
  } | null;
  warehouse: { name: string } | null;
};
type Item = {
  id?: string;
  purchase_id?: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  tax_amount: number;
  discount: number;
  line_total: number;
  product?: { name: string; sku: string; hsn_code: string | null } | null;
};
type Supplier = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  address: string | null;
  city: string | null;
};
type Product = {
  id: string;
  name: string;
  sku: string;
  hsn_code: string | null;
  gst_rate: number;
  cost_price: number;
  stock_quantity: number;
};
type Warehouse = { id: string; name: string };

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "posted", label: "Posted" },
  { value: "paid", label: "Paid" },
  { value: "partial", label: "Partial" },
  { value: "cancelled", label: "Cancelled" },
];
const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank" },
  { value: "card", label: "Card" },
];
const PAGE_SIZE = 10;
const round2 = (n: number) => Math.round(n * 100) / 100;
const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function PurchasePage() {
  const { company, user } = useAuth();
  const companyId = company?.id ?? null;
  const { settings } = useCompanySettings();
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [supplierFilter, setSupplierFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Purchase | null>(null);
  const [viewing, setViewing] = useState<Purchase | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [toDelete, setToDelete] = useState<Purchase | null>(null);

  const purchasesQ = useQuery<Purchase[]>({
    queryKey: ["purchases", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchases")
        .select(
          "*, supplier:suppliers(name,email,phone,gstin,address,city), warehouse:warehouses(name)",
        )
        .eq("company_id", companyId!)
        .order("bill_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Purchase[];
    },
  });

  const suppliersQ = useQuery<Supplier[]>({
    queryKey: ["suppliers-lite", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("suppliers")
        .select("id,name,email,phone,gstin,address,city")
        .eq("company_id", companyId!)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Supplier[];
    },
  });

  const productsQ = useQuery<Product[]>({
    queryKey: ["products-lite-purchase", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,sku,hsn_code,gst_rate,cost_price,stock_quantity")
        .eq("company_id", companyId!)
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });

  const warehousesQ = useQuery<Warehouse[]>({
    queryKey: ["warehouses-lite", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("warehouses")
        .select("id,name")
        .eq("company_id", companyId!)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Warehouse[];
    },
  });

  const purchases = purchasesQ.data ?? [];

  const kpis = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const active = purchases.filter((p) => p.status !== "cancelled");
    const totalPurchases = active.reduce((n, p) => n + Number(p.total_amount), 0);
    const todaysCount = active.filter((p) => p.bill_date === today).length;
    const todaysSum = active
      .filter((p) => p.bill_date === today)
      .reduce((n, p) => n + Number(p.total_amount), 0);
    const pending = active.filter(
      (p) =>
        Number(p.total_amount) - Number(p.paid_amount) > 0.001 ||
        p.status === "draft" ||
        p.status === "posted" ||
        p.status === "partial",
    ).length;
    const payables = active.reduce(
      (n, p) => n + Math.max(0, Number(p.total_amount) - Number(p.paid_amount)),
      0,
    );
    const mtd = active
      .filter((p) => p.bill_date >= monthStart)
      .reduce((n, p) => n + Number(p.total_amount), 0);
    return { totalPurchases, todaysCount, todaysSum, pending, payables, mtd };
  }, [purchases]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchases.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (supplierFilter !== "all" && p.supplier_id !== supplierFilter) return false;
      if (!q) return true;
      return (
        p.bill_no.toLowerCase().includes(q) ||
        (p.supplier?.name ?? "").toLowerCase().includes(q) ||
        (p.notes ?? "").toLowerCase().includes(q)
      );
    });
  }, [purchases, search, statusFilter, supplierFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, supplierFilter]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("purchases").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchases", companyId] });
      qc.invalidateQueries({ queryKey: ["products-lite-purchase", companyId] });
      toast.success("Purchase bill deleted");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleExport = () => {
    const rows = [
      [
        "Bill No",
        "Date",
        "Supplier",
        "Status",
        "Subtotal",
        "GST",
        "Discount",
        "Total",
        "Paid",
        "Balance",
      ],
    ];
    filtered.forEach((p) =>
      rows.push([
        p.bill_no,
        p.bill_date,
        p.supplier?.name ?? "",
        p.status,
        String(p.subtotal),
        String(p.tax_amount),
        String(p.discount_amount),
        String(p.total_amount),
        String(p.paid_amount),
        String(Math.max(0, Number(p.total_amount) - Number(p.paid_amount))),
      ]),
    );
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `purchases-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export ready");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Management"
        subtitle="Record purchase bills, track payables and manage supplier stock intake."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="rounded-full gap-1.5 h-10" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setOpenForm(true);
              }}
              className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            >
              <Plus className="h-4 w-4" />
              New Bill
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Purchases" value={formatMoney(kpis.totalPurchases)} i={0} />
        <KpiCard
          label="Today's Purchases"
          value={`${formatMoney(kpis.todaysSum)}`}
          delta={`${kpis.todaysCount} bills`}
          trend="up"
          i={1}
        />
        <KpiCard label="Pending Bills" value={String(kpis.pending)} i={2} />
        <KpiCard label="Total Payables" value={formatMoney(kpis.payables)} trend="down" i={3} />
      </div>

      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search bill # or supplier..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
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
          <Select value={supplierFilter} onValueChange={setSupplierFilter}>
            <SelectTrigger className="h-10 rounded-full w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All suppliers</SelectItem>
              {(suppliersQ.data ?? []).map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex-1" />
          <div className="text-sm text-muted-foreground">
            {filtered.length} of {purchases.length}
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Purchase No</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Bill Date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">GST</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchasesQ.isLoading && (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-10 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                    Loading…
                  </TableCell>
                </TableRow>
              )}
              {!purchasesQ.isLoading && filtered.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="text-center py-10 text-sm text-muted-foreground"
                  >
                    No purchase bills yet. Click "New Bill" to create one.
                  </TableCell>
                </TableRow>
              )}
              {paged.map((p) => {
                const balance = Math.max(0, Number(p.total_amount) - Number(p.paid_amount));
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">{p.bill_no}</TableCell>
                    <TableCell className="font-medium">{p.supplier?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.bill_date}</TableCell>
                    <TableCell className="text-right">
                      {formatMoney(Number(p.total_amount))}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatMoney(Number(p.tax_amount))}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatMoney(Number(p.paid_amount))}
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatMoney(balance)}</TableCell>
                    <TableCell>
                      <StatusBadge status={statusLabel(p.status)} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {p.created_at?.slice(0, 10) ?? "—"}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8"
                        onClick={() => setViewing(p)}
                        title="View"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8"
                        onClick={() => {
                          setEditing(p);
                          setOpenForm(true);
                        }}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8"
                        onClick={() => setViewing(p)}
                        title="Print"
                      >
                        <Printer className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8"
                        onClick={() => setViewing(p)}
                        title="Download PDF"
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="rounded-full h-8 w-8 text-destructive"
                        onClick={() => setToDelete(p)}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {filtered.length > 0 && (
          <div className="p-4 flex items-center justify-between border-t">
            <div className="text-xs text-muted-foreground">
              Page {page} of {pageCount} · Showing {(page - 1) * PAGE_SIZE + 1}-
              {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-8"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-8"
                disabled={page >= pageCount}
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DataCard>

      {openForm && (
        <PurchaseFormDialog
          open={openForm}
          onOpenChange={(o) => {
            setOpenForm(o);
            if (!o) setEditing(null);
          }}
          editing={editing}
          suppliers={suppliersQ.data ?? []}
          products={productsQ.data ?? []}
          warehouses={warehousesQ.data ?? []}
          companyId={companyId!}
          createdBy={user?.id ?? null}
          defaultTax={settings?.default_tax ?? 18}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["purchases", companyId] });
            qc.invalidateQueries({ queryKey: ["products-lite-purchase", companyId] });
            qc.invalidateQueries({ queryKey: ["products-lite", companyId] });
          }}
        />
      )}

      <PurchaseViewDialog purchase={viewing} onClose={() => setViewing(null)} settings={settings} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete purchase bill?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.bill_no} will be permanently removed and any stock added will be reversed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => toDelete && del.mutate(toDelete.id)}
            >
              {del.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------------- Purchase form dialog ---------------- */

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

function PurchaseFormDialog({
  open,
  onOpenChange,
  editing,
  suppliers,
  products,
  warehouses,
  companyId,
  createdBy,
  defaultTax,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Purchase | null;
  suppliers: Supplier[];
  products: Product[];
  warehouses: Warehouse[];
  companyId: string;
  createdBy: string | null;
  defaultTax: number;
  onSaved: () => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [billNo, setBillNo] = useState("");
  const [billDate, setBillDate] = useState(today);
  const [dueDate, setDueDate] = useState<string>("");
  const [supplierId, setSupplierId] = useState<string>("");
  const [warehouseId, setWarehouseId] = useState<string>("");
  const [status, setStatus] = useState<string>("posted");
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [discount, setDiscount] = useState<number>(0);
  const [transport, setTransport] = useState<number>(0);
  const [other, setOther] = useState<number>(0);
  const [paid, setPaid] = useState<number>(0);
  const [notes, setNotes] = useState<string>("");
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
        setBillNo(editing.bill_no);
        setBillDate(editing.bill_date);
        setDueDate(editing.due_date ?? "");
        setSupplierId(editing.supplier_id ?? "");
        setWarehouseId(editing.warehouse_id ?? "");
        setStatus(editing.status);
        setPaymentMethod(editing.payment_method ?? "cash");
        setDiscount(Number(editing.discount_amount) || 0);
        setTransport(Number(editing.transport_charges ?? 0) || 0);
        setOther(Number(editing.other_charges ?? 0) || 0);
        setPaid(Number(editing.paid_amount) || 0);
        setNotes(editing.notes ?? "");
        const { data } = await supabase
          .from("purchase_items")
          .select("*, product:products(name,sku,hsn_code)")
          .eq("purchase_id", editing.id);
        setItems(
          ((data ?? []) as unknown as Item[]).map((r) => ({
            ...r,
            quantity: Number(r.quantity),
            unit_price: Number(r.unit_price),
            tax_rate: Number(r.tax_rate),
            tax_amount: Number(r.tax_amount),
            discount: Number(r.discount),
            line_total: Number(r.line_total),
          })),
        );
      } else {
        const yr = new Date().getFullYear();
        const { data } = await supabase
          .from("purchases")
          .select("bill_no")
          .eq("company_id", companyId)
          .ilike("bill_no", `PUR-${yr}-%`)
          .order("bill_no", { ascending: false })
          .limit(1);
        let seq = 1;
        const last = data?.[0]?.bill_no as string | undefined;
        if (last) {
          const m = last.match(/-(\d+)$/);
          if (m) seq = parseInt(m[1], 10) + 1;
        }
        setBillNo(`PUR-${yr}-${String(seq).padStart(4, "0")}`);
        setBillDate(today);
        setDueDate("");
        setSupplierId("");
        setWarehouseId("");
        setStatus("posted");
        setPaymentMethod("cash");
        setDiscount(0);
        setTransport(0);
        setOther(0);
        setPaid(0);
        setNotes("");
        setItems([emptyItem(defaultTax)]);
      }
    })();
  }, [open, editing, companyId, defaultTax, today]);

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (n, it) =>
        n + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0) - (Number(it.discount) || 0),
      0,
    );
    const tax = items.reduce((n, it) => n + Number(it.tax_amount || 0), 0);
    const grand = Math.max(
      0,
      subtotal + tax - (Number(discount) || 0) + (Number(transport) || 0) + (Number(other) || 0),
    );
    return { subtotal: round2(subtotal), tax: round2(tax), total: round2(grand) };
  }, [items, discount, transport, other]);

  const setItem = (idx: number, patch: Partial<Item>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? computeItem({ ...it, ...patch }) : it)));
  };

  const pickProduct = (idx: number, pid: string) => {
    const p = products.find((x) => x.id === pid);
    if (!p) return;
    setItem(idx, {
      product_id: p.id,
      description: p.name,
      unit_price: Number(p.cost_price),
      tax_rate: Number(p.gst_rate),
    });
  };

  const submit = async () => {
    if (!billNo.trim()) return toast.error("Purchase number is required");
    if (!billDate) return toast.error("Purchase date is required");
    if (!supplierId) return toast.error("Supplier is required");
    const valid = items.filter((it) => (Number(it.quantity) || 0) > 0 && it.description.trim());
    if (valid.length === 0) return toast.error("Add at least one product line");
    if (valid.some((it) => Number(it.quantity) <= 0))
      return toast.error("Quantity must be positive");
    if (valid.some((it) => Number(it.tax_rate) < 0 || Number(it.tax_rate) > 100))
      return toast.error("GST % must be between 0 and 100");

    setSaving(true);
    try {
      if (!companyId) throw new Error("Company not selected");
      const payload: Database["public"]["Tables"]["purchases"]["Insert"] = {
        company_id: companyId,
        bill_no: billNo.trim(),
        bill_date: billDate,
        due_date: dueDate || null,
        supplier_id: supplierId,
        warehouse_id: warehouseId || null,
        status,
        subtotal: totals.subtotal,
        tax_amount: totals.tax,
        discount_amount: round2(Number(discount) || 0),
        transport_charges: round2(Number(transport) || 0),
        other_charges: round2(Number(other) || 0),
        total_amount: totals.total,
        paid_amount: round2(Number(paid) || 0),
        payment_method: paymentMethod,
        notes: notes || null,
      };
      if (!editing && createdBy && /^[0-9a-f-]{36}$/i.test(createdBy))
        payload.created_by = createdBy;

      let purchaseId = editing?.id;
      if (editing) {
        const { error } = await supabase.from("purchases").update(payload).eq("id", editing.id);
        if (error) throw error;
        const { error: delErr } = await supabase
          .from("purchase_items")
          .delete()
          .eq("purchase_id", editing.id);
        if (delErr) throw delErr;
      } else {
        const { data, error } = await supabase
          .from("purchases")
          .insert(payload)
          .select("id")
          .single();
        if (error) {
          if (error.code === "23505") throw new Error("Purchase number already exists");
          throw error;
        }
        purchaseId = data.id;
      }

      if (!purchaseId) throw new Error("Purchase id missing");
      const pid = purchaseId;
      const itemRows = valid.map((it) => ({
        purchase_id: pid,
        product_id: it.product_id,
        description: it.description,
        quantity: Number(it.quantity),
        unit_price: round2(Number(it.unit_price)),
        tax_rate: Number(it.tax_rate),
        tax_amount: round2(Number(it.tax_amount)),
        discount: round2(Number(it.discount)),
        line_total: round2(Number(it.line_total)),
      }));
      if (itemRows.length) {
        const { error: itemErr } = await supabase.from("purchase_items").insert(itemRows);
        if (itemErr) throw itemErr;
      }

      toast.success(editing ? "Purchase bill updated" : "Purchase bill created");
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
            {editing ? `Edit Purchase ${editing.bill_no}` : "New Purchase Bill"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <Label>Purchase #</Label>
            <Input value={billNo} onChange={(e) => setBillNo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Purchase Date</Label>
            <Input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} />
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
            <Label>Supplier</Label>
            <Select value={supplierId} onValueChange={setSupplierId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a supplier..." />
              </SelectTrigger>
              <SelectContent>
                {suppliers.length === 0 && (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    No suppliers. Add one first.
                  </div>
                )}
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                    {s.gstin ? ` · ${s.gstin}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Warehouse</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger>
                <SelectValue placeholder="Select warehouse..." />
              </SelectTrigger>
              <SelectContent>
                {warehouses.length === 0 && (
                  <div className="px-3 py-2 text-sm text-muted-foreground">No warehouses.</div>
                )}
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Payment Method</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold">Products</div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setItems((p) => [...p, emptyItem(defaultTax)])}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add line
            </Button>
          </div>
          <div className="rounded-2xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr className="text-left">
                  <th className="p-2 min-w-[200px]">Product</th>
                  <th className="p-2 min-w-[180px]">Description</th>
                  <th className="p-2 w-20">Qty</th>
                  <th className="p-2 w-28">Purchase Price</th>
                  <th className="p-2 w-20">GST %</th>
                  <th className="p-2 w-24">Discount</th>
                  <th className="p-2 w-28 text-right">Total</th>
                  <th className="p-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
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
                        type="number"
                        step="0.001"
                        min="0"
                        value={it.quantity}
                        onChange={(e) => setItem(idx, { quantity: Number(e.target.value) })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={it.unit_price}
                        onChange={(e) => setItem(idx, { unit_price: Number(e.target.value) })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={it.tax_rate}
                        onChange={(e) => setItem(idx, { tax_rate: Number(e.target.value) })}
                        className="h-9"
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={it.discount}
                        onChange={(e) => setItem(idx, { discount: Number(e.target.value) })}
                        className="h-9"
                      />
                    </td>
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
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
            </div>
          </div>
          <div className="space-y-2 rounded-2xl border p-4 bg-muted/30">
            <Row label="Subtotal" value={formatMoney(totals.subtotal)} />
            <Row label="GST Amount" value={formatMoney(totals.tax)} />
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm">Bill discount</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="h-9 w-32"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm">Transport charges</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={transport}
                onChange={(e) => setTransport(Number(e.target.value))}
                className="h-9 w-32"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm">Other charges</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={other}
                onChange={(e) => setOther(Number(e.target.value))}
                className="h-9 w-32"
              />
            </div>
            <div className="border-t pt-2 flex items-center justify-between font-semibold">
              <span>Grand Total</span>
              <span>{formatMoney(totals.total)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              <Label className="text-sm">Paid amount</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={paid}
                onChange={(e) => setPaid(Number(e.target.value))}
                className="h-9 w-32"
              />
            </div>
            <Row
              label="Balance"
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
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save Purchase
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

/* ---------------- View / Print / PDF dialog ---------------- */

function PurchaseViewDialog({
  purchase,
  onClose,
  settings,
}: {
  purchase: Purchase | null;
  onClose: () => void;
  settings: ReturnType<typeof useCompanySettings>["settings"];
}) {
  const [items, setItems] = useState<Item[]>([]);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!purchase) {
      setItems([]);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("purchase_items")
        .select("*, product:products(name,sku,hsn_code)")
        .eq("purchase_id", purchase.id);
      setItems((data ?? []) as unknown as Item[]);
    })();
  }, [purchase]);

  const openPrintWindow = () => {
    if (!printRef.current) return null;
    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return null;
    const styles = Array.from(document.styleSheets)
      .map((s) => {
        try {
          return Array.from(s.cssRules)
            .map((r) => r.cssText)
            .join("\n");
        } catch {
          return "";
        }
      })
      .join("\n");
    w.document.write(`<!doctype html><html><head><title>${purchase?.bill_no}</title><style>${styles}
      @page { margin: 12mm; } body { background: white; color: black; }
    </style></head><body>${printRef.current.innerHTML}</body></html>`);
    w.document.close();
    return w;
  };

  const handlePrint = () => {
    const w = openPrintWindow();
    if (!w) return;
    setTimeout(() => {
      w.focus();
      w.print();
    }, 300);
  };

  const handleDownloadPdf = () => {
    // Use browser's Save-as-PDF via print dialog — no extra dependencies.
    const w = openPrintWindow();
    if (!w) return;
    setTimeout(() => {
      w.focus();
      w.print();
    }, 300);
    toast.success("Choose 'Save as PDF' in the print dialog");
  };

  const balance = purchase
    ? Math.max(0, Number(purchase.total_amount) - Number(purchase.paid_amount))
    : 0;

  return (
    <Dialog open={!!purchase} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Purchase Bill {purchase?.bill_no}</DialogTitle>
        </DialogHeader>
        {purchase && (
          <>
            <div ref={printRef} className="bg-card rounded-2xl p-6 border">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-bold">{settings?.name || "Your Company"}</div>
                  {settings?.address && (
                    <div className="text-xs text-muted-foreground whitespace-pre-line">
                      {settings.address}
                    </div>
                  )}
                  {settings?.gstin && (
                    <div className="text-xs mt-1">
                      GSTIN: <span className="font-mono">{settings.gstin}</span>
                    </div>
                  )}
                  {settings?.phone && <div className="text-xs">Phone: {settings.phone}</div>}
                  {settings?.email && <div className="text-xs">Email: {settings.email}</div>}
                </div>
                <div className="text-right">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">
                    Purchase Bill
                  </div>
                  <div className="font-mono font-semibold">{purchase.bill_no}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Date: {purchase.bill_date}
                  </div>
                  {purchase.due_date && (
                    <div className="text-xs text-muted-foreground">Due: {purchase.due_date}</div>
                  )}
                  {purchase.warehouse?.name && (
                    <div className="text-xs text-muted-foreground">
                      Warehouse: {purchase.warehouse.name}
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-5 grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    Supplier
                  </div>
                  <div className="font-medium">{purchase.supplier?.name ?? "—"}</div>
                  {purchase.supplier?.address && (
                    <div className="text-xs whitespace-pre-line">{purchase.supplier.address}</div>
                  )}
                  {purchase.supplier?.city && (
                    <div className="text-xs">{purchase.supplier.city}</div>
                  )}
                  {purchase.supplier?.gstin && (
                    <div className="text-xs mt-1">
                      GSTIN: <span className="font-mono">{purchase.supplier.gstin}</span>
                    </div>
                  )}
                  {purchase.supplier?.email && (
                    <div className="text-xs">{purchase.supplier.email}</div>
                  )}
                  {purchase.supplier?.phone && (
                    <div className="text-xs">{purchase.supplier.phone}</div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    Status
                  </div>
                  <StatusBadge status={statusLabel(purchase.status)} />
                  {purchase.payment_method && (
                    <div className="text-xs text-muted-foreground mt-2">
                      Payment: {purchase.payment_method.toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
              <table className="w-full mt-5 text-sm">
                <thead className="border-b">
                  <tr className="text-left">
                    <th className="py-2">Item</th>
                    <th className="py-2">HSN</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Price</th>
                    <th className="py-2 text-right">GST</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i} className="border-b">
                      <td className="py-2">
                        <div className="font-medium">{it.product?.name || it.description}</div>
                        {it.product?.sku && (
                          <div className="text-xs text-muted-foreground font-mono">
                            {it.product.sku}
                          </div>
                        )}
                      </td>
                      <td className="py-2 font-mono text-xs">{it.product?.hsn_code ?? "—"}</td>
                      <td className="py-2 text-right">{Number(it.quantity)}</td>
                      <td className="py-2 text-right">{formatMoney(Number(it.unit_price))}</td>
                      <td className="py-2 text-right">{Number(it.tax_rate)}%</td>
                      <td className="py-2 text-right">{formatMoney(Number(it.line_total))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 flex justify-end">
                <div className="w-64 space-y-1 text-sm">
                  <Row label="Subtotal" value={formatMoney(Number(purchase.subtotal))} />
                  <Row label="GST" value={formatMoney(Number(purchase.tax_amount))} />
                  <Row label="Discount" value={formatMoney(Number(purchase.discount_amount))} />
                  <Row
                    label="Transport"
                    value={formatMoney(Number(purchase.transport_charges ?? 0))}
                  />
                  <Row label="Other" value={formatMoney(Number(purchase.other_charges ?? 0))} />
                  <div className="border-t pt-1 flex items-center justify-between font-semibold">
                    <span>Grand Total</span>
                    <span>{formatMoney(Number(purchase.total_amount))}</span>
                  </div>
                  <Row label="Paid" value={formatMoney(Number(purchase.paid_amount))} />
                  <Row label="Balance" value={formatMoney(balance)} bold />
                </div>
              </div>
              {purchase.notes && (
                <div className="mt-6 text-xs text-muted-foreground">
                  <div className="font-semibold text-foreground mb-1">Notes</div>
                  <div className="whitespace-pre-line">{purchase.notes}</div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button variant="outline" onClick={handlePrint} className="gap-1.5">
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button
                onClick={handleDownloadPdf}
                className="gap-1.5 bg-gradient-primary text-primary-foreground"
              >
                <FileText className="h-4 w-4" />
                Download PDF
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
