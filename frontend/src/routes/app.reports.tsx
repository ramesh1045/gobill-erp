import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { FileText, Printer, Download, Loader2, Search, Filter } from "lucide-react";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMoney } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useCompanySettings } from "@/hooks/use-company-settings";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/app/reports")({ component: ReportsPage });

/* ---------------- Types ---------------- */
type Invoice = {
  id: string;
  invoice_no: string;
  invoice_date: string;
  customer_id: string | null;
  status: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  paid_amount: number;
  customer: { name: string; gstin: string | null } | null;
};
type Purchase = {
  id: string;
  bill_no: string;
  bill_date: string;
  supplier_id: string | null;
  status: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  paid_amount: number;
  payment_method: string | null;
  supplier: { name: string; gstin: string | null } | null;
};
type InvoiceItem = {
  invoice_id: string;
  product_id: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  tax_amount: number;
  product: { name: string; sku: string } | null;
  invoice: { invoice_date: string; status: string; customer_id: string | null } | null;
};
type PurchaseItem = {
  purchase_id: string;
  product_id: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  product: { name: string; sku: string } | null;
};
type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
};
type Supplier = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
};
type Product = {
  id: string;
  name: string;
  sku: string;
  hsn_code: string | null;
  stock_quantity: number;
  reorder_level: number | null;
  cost_price: number;
  selling_price: number;
};
type Expense = {
  id: string;
  expense_date: string;
  category: string | null;
  description: string | null;
  amount: number;
  payment_method: string;
  reference_no: string | null;
};
type Payment = {
  id: string;
  payment_date: string;
  amount: number;
  direction: string;
  method: string;
  reference_no: string | null;
  customer_id: string | null;
  supplier_id: string | null;
};

const INVOICE_STATUSES = ["all", "draft", "posted", "paid", "partial", "cancelled"];
const PAYMENT_STATUSES = ["all", "paid", "partial", "unpaid"];

const today = () => new Date().toISOString().slice(0, 10);
const firstOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() - 5, 1).toISOString().slice(0, 10);
};
const monthKey = (iso: string) => iso.slice(0, 7);

/* ---------------- Page ---------------- */
function ReportsPage() {
  const { company } = useAuth();
  const companyId = company?.id ?? null;
  const { settings } = useCompanySettings();

  // Global filters
  const [dateFrom, setDateFrom] = useState<string>(firstOfMonth());
  const [dateTo, setDateTo] = useState<string>(today());
  const [customerId, setCustomerId] = useState<string>("all");
  const [supplierId, setSupplierId] = useState<string>("all");
  const [productId, setProductId] = useState<string>("all");
  const [paymentStatus, setPaymentStatus] = useState<string>("all");
  const [invoiceStatus, setInvoiceStatus] = useState<string>("all");
  const [search, setSearch] = useState("");

  const printRef = useRef<HTMLDivElement>(null);

  /* ---- Queries ---- */
  const invoicesQ = useQuery<Invoice[]>({
    queryKey: ["rep-invoices", companyId, dateFrom, dateTo],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select(
          "id,invoice_no,invoice_date,customer_id,status,subtotal,tax_amount,discount_amount,total_amount,paid_amount, customer:customers(name,gstin)",
        )
        .eq("company_id", companyId!)
        .gte("invoice_date", dateFrom)
        .lte("invoice_date", dateTo)
        .order("invoice_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Invoice[];
    },
  });

  const purchasesQ = useQuery<Purchase[]>({
    queryKey: ["rep-purchases", companyId, dateFrom, dateTo],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchases")
        .select(
          "id,bill_no,bill_date,supplier_id,status,subtotal,tax_amount,discount_amount,total_amount,paid_amount,payment_method, supplier:suppliers(name,gstin)",
        )
        .eq("company_id", companyId!)
        .gte("bill_date", dateFrom)
        .lte("bill_date", dateTo)
        .order("bill_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Purchase[];
    },
  });

  const invoiceItemsQ = useQuery<InvoiceItem[]>({
    queryKey: ["rep-invoice-items", companyId, dateFrom, dateTo],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoice_items")
        .select(
          "invoice_id,product_id,quantity,unit_price,line_total,tax_amount, product:products(name,sku), invoice:invoices!inner(invoice_date,status,customer_id,company_id)",
        )
        .eq("invoice.company_id", companyId!)
        .gte("invoice.invoice_date", dateFrom)
        .lte("invoice.invoice_date", dateTo);
      if (error) throw error;
      return (data ?? []) as unknown as InvoiceItem[];
    },
  });

  const purchaseItemsQ = useQuery<PurchaseItem[]>({
    queryKey: ["rep-purchase-items", companyId, dateFrom, dateTo],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchase_items")
        .select(
          "purchase_id,product_id,quantity,unit_price,line_total, product:products(name,sku), purchase:purchases!inner(bill_date,company_id)",
        )
        .eq("purchase.company_id", companyId!)
        .gte("purchase.bill_date", dateFrom)
        .lte("purchase.bill_date", dateTo);
      if (error) throw error;
      return (data ?? []) as unknown as PurchaseItem[];
    },
  });

  const customersQ = useQuery<Customer[]>({
    queryKey: ["rep-customers", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("id,name,email,phone,gstin")
        .eq("company_id", companyId!)
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Customer[];
    },
  });

  const suppliersQ = useQuery<Supplier[]>({
    queryKey: ["rep-suppliers", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("suppliers")
        .select("id,name,email,phone,gstin")
        .eq("company_id", companyId!)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Supplier[];
    },
  });

  const productsQ = useQuery<Product[]>({
    queryKey: ["rep-products", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,sku,hsn_code,stock_quantity,reorder_level,cost_price,selling_price")
        .eq("company_id", companyId!)
        .is("deleted_at", null)
        .order("name");
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });

  const expensesQ = useQuery<Expense[]>({
    queryKey: ["rep-expenses", companyId, dateFrom, dateTo],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenses")
        .select("id,expense_date,category,description,amount,payment_method,reference_no")
        .eq("company_id", companyId!)
        .gte("expense_date", dateFrom)
        .lte("expense_date", dateTo)
        .order("expense_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Expense[];
    },
  });

  const paymentsQ = useQuery<Payment[]>({
    queryKey: ["rep-payments", companyId, dateFrom, dateTo],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id,payment_date,amount,direction,method,reference_no,customer_id,supplier_id")
        .eq("company_id", companyId!)
        .gte("payment_date", dateFrom)
        .lte("payment_date", dateTo)
        .order("payment_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Payment[];
    },
  });

  const loading =
    invoicesQ.isLoading ||
    purchasesQ.isLoading ||
    invoiceItemsQ.isLoading ||
    purchaseItemsQ.isLoading ||
    expensesQ.isLoading ||
    paymentsQ.isLoading;

  /* ---- Derived filters ---- */
  const paymentStatusOf = (total: number, paid: number) => {
    if (paid <= 0) return "unpaid";
    if (paid >= total) return "paid";
    return "partial";
  };

  const invoices = useMemo(() => {
    let list = invoicesQ.data ?? [];
    if (customerId !== "all") list = list.filter((x) => x.customer_id === customerId);
    if (invoiceStatus !== "all") list = list.filter((x) => x.status === invoiceStatus);
    if (paymentStatus !== "all")
      list = list.filter(
        (x) => paymentStatusOf(Number(x.total_amount), Number(x.paid_amount)) === paymentStatus,
      );
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (x) =>
          x.invoice_no.toLowerCase().includes(q) ||
          (x.customer?.name ?? "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [invoicesQ.data, customerId, invoiceStatus, paymentStatus, search]);

  const purchases = useMemo(() => {
    let list = purchasesQ.data ?? [];
    if (supplierId !== "all") list = list.filter((x) => x.supplier_id === supplierId);
    if (paymentStatus !== "all")
      list = list.filter(
        (x) => paymentStatusOf(Number(x.total_amount), Number(x.paid_amount)) === paymentStatus,
      );
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (x) =>
          x.bill_no.toLowerCase().includes(q) || (x.supplier?.name ?? "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [purchasesQ.data, supplierId, paymentStatus, search]);

  const invoiceItems = useMemo(() => {
    let list = invoiceItemsQ.data ?? [];
    if (productId !== "all") list = list.filter((x) => x.product_id === productId);
    if (customerId !== "all") list = list.filter((x) => x.invoice?.customer_id === customerId);
    return list.filter((x) => x.invoice?.status !== "cancelled");
  }, [invoiceItemsQ.data, productId, customerId]);

  const purchaseItems = useMemo(() => {
    let list = purchaseItemsQ.data ?? [];
    if (productId !== "all") list = list.filter((x) => x.product_id === productId);
    return list;
  }, [purchaseItemsQ.data, productId]);

  const expenses = useMemo(() => {
    let list = expensesQ.data ?? [];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (x) =>
          (x.category ?? "").toLowerCase().includes(q) ||
          (x.description ?? "").toLowerCase().includes(q) ||
          (x.reference_no ?? "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [expensesQ.data, search]);

  /* ---- KPIs ---- */
  const kpis = useMemo(() => {
    const activeInv = invoices.filter((i) => i.status !== "cancelled");
    const activePur = purchases.filter((p) => p.status !== "cancelled");
    const totalSales = activeInv.reduce((n, i) => n + Number(i.total_amount), 0);
    const totalPurchases = activePur.reduce((n, p) => n + Number(p.total_amount), 0);
    const salesGst = activeInv.reduce((n, i) => n + Number(i.tax_amount), 0);
    const purchasesGst = activePur.reduce((n, p) => n + Number(p.tax_amount), 0);
    const totalExpenses = expenses.reduce((n, e) => n + Number(e.amount), 0);
    const revenue = totalSales; // realised revenue proxy = active invoices in range
    const netProfit = revenue - totalPurchases - totalExpenses;
    return {
      totalSales,
      totalPurchases,
      revenue,
      totalExpenses,
      netProfit,
      gst: salesGst - purchasesGst,
      salesGst,
    };
  }, [invoices, purchases, expenses]);

  /* ---- Charts data ---- */
  const monthly = useMemo(() => {
    const map = new Map<
      string,
      { m: string; sales: number; purchases: number; expenses: number }
    >();
    const ensure = (m: string) => {
      if (!map.has(m)) map.set(m, { m, sales: 0, purchases: 0, expenses: 0 });
      return map.get(m)!;
    };
    invoices
      .filter((i) => i.status !== "cancelled")
      .forEach((i) => {
        ensure(monthKey(i.invoice_date)).sales += Number(i.total_amount);
      });
    purchases
      .filter((p) => p.status !== "cancelled")
      .forEach((p) => {
        ensure(monthKey(p.bill_date)).purchases += Number(p.total_amount);
      });
    expenses.forEach((e) => {
      ensure(monthKey(e.expense_date)).expenses += Number(e.amount);
    });
    return Array.from(map.values()).sort((a, b) => a.m.localeCompare(b.m));
  }, [invoices, purchases, expenses]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; value: number }>();
    invoiceItems.forEach((it) => {
      const key = it.product_id ?? it.product?.name ?? "unknown";
      const name = it.product?.name ?? "Unnamed";
      const cur = map.get(key) ?? { name, qty: 0, value: 0 };
      cur.qty += Number(it.quantity);
      cur.value += Number(it.line_total);
      map.set(key, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [invoiceItems]);

  const lowStock = useMemo(() => {
    return (productsQ.data ?? [])
      .filter((p) => Number(p.stock_quantity) <= Number(p.reorder_level ?? 0))
      .sort((a, b) => Number(a.stock_quantity) - Number(b.stock_quantity))
      .slice(0, 15);
  }, [productsQ.data]);

  const customerReport = useMemo(() => {
    const list = customersQ.data ?? [];
    return list
      .map((c) => {
        const rows = invoices.filter((i) => i.customer_id === c.id && i.status !== "cancelled");
        const total = rows.reduce((n, r) => n + Number(r.total_amount), 0);
        const paid = rows.reduce((n, r) => n + Number(r.paid_amount), 0);
        return { ...c, invoices: rows.length, total, paid, due: Math.max(0, total - paid) };
      })
      .filter((r) => r.invoices > 0 || customerId === r.id);
  }, [customersQ.data, invoices, customerId]);

  const supplierReport = useMemo(() => {
    const list = suppliersQ.data ?? [];
    return list
      .map((s) => {
        const rows = purchases.filter((p) => p.supplier_id === s.id && p.status !== "cancelled");
        const total = rows.reduce((n, r) => n + Number(r.total_amount), 0);
        const paid = rows.reduce((n, r) => n + Number(r.paid_amount), 0);
        return { ...s, bills: rows.length, total, paid, due: Math.max(0, total - paid) };
      })
      .filter((r) => r.bills > 0 || supplierId === r.id);
  }, [suppliersQ.data, purchases, supplierId]);

  const productReport = useMemo(() => {
    const list = productsQ.data ?? [];
    return list
      .map((p) => {
        const sold = invoiceItems
          .filter((i) => i.product_id === p.id)
          .reduce((n, i) => n + Number(i.quantity), 0);
        const purchased = purchaseItems
          .filter((i) => i.product_id === p.id)
          .reduce((n, i) => n + Number(i.quantity), 0);
        const revenue = invoiceItems
          .filter((i) => i.product_id === p.id)
          .reduce((n, i) => n + Number(i.line_total), 0);
        return { ...p, sold, purchased, revenue };
      })
      .filter((r) => r.sold > 0 || r.purchased > 0 || productId === r.id);
  }, [productsQ.data, invoiceItems, purchaseItems, productId]);

  /* ---- Export helpers ---- */
  const download = (filename: string, mime: string, content: string | Blob) => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const toCsv = (rows: Array<Record<string, unknown>>) => {
    if (rows.length === 0) return "";
    const headers = Object.keys(rows[0]);
    const esc = (v: unknown) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join(
      "\n",
    );
  };

  const toXlsHtml = (title: string, rows: Array<Record<string, unknown>>) => {
    if (rows.length === 0) return `<table><tr><td>${title}</td></tr></table>`;
    const headers = Object.keys(rows[0]);
    const th = headers.map((h) => `<th>${h}</th>`).join("");
    const tr = rows
      .map((r) => `<tr>${headers.map((h) => `<td>${r[h] ?? ""}</td>`).join("")}</tr>`)
      .join("");
    return `<html><head><meta charset="utf-8"><title>${title}</title></head><body><table border="1">${`<thead><tr>${th}</tr></thead>`}<tbody>${tr}</tbody></table></body></html>`;
  };

  const exportCsv = (name: string, rows: Array<Record<string, unknown>>) => {
    if (!rows.length) {
      toast.error("No data to export");
      return;
    }
    download(`${name}-${today()}.csv`, "text/csv;charset=utf-8", toCsv(rows));
    toast.success("CSV downloaded");
  };
  const exportXls = (name: string, rows: Array<Record<string, unknown>>) => {
    if (!rows.length) {
      toast.error("No data to export");
      return;
    }
    download(`${name}-${today()}.xls`, "application/vnd.ms-excel", toXlsHtml(name, rows));
    toast.success("Excel downloaded");
  };

  const openPrintWindow = () => {
    if (!printRef.current) return null;
    const w = window.open("", "_blank", "width=1000,height=800");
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
    w.document.write(`<!doctype html><html><head><title>Report</title><style>${styles}
      @page { margin: 12mm; } body { background: white; color: black; }
    </style></head><body>${printRef.current.innerHTML}</body></html>`);
    w.document.close();
    return w;
  };
  const handlePrint = () => {
    const w = openPrintWindow();
    if (!w) {
      toast.error("Popup blocked");
      return;
    }
    setTimeout(() => {
      w.focus();
      w.print();
    }, 300);
  };
  const handlePdf = () => {
    const w = openPrintWindow();
    if (!w) {
      toast.error("Popup blocked");
      return;
    }
    setTimeout(() => {
      w.focus();
      w.print();
    }, 300);
    toast.success("Choose 'Save as PDF' in the print dialog");
  };

  /* ---------------- Render ---------------- */
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Live business reports across sales, purchases, inventory and finance."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" className="rounded-full gap-1.5 h-10" onClick={handlePrint}>
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Button
              className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={handlePdf}
            >
              <FileText className="h-4 w-4" />
              PDF
            </Button>
          </div>
        }
      />

      {/* KPI summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Total Sales" value={formatMoney(kpis.totalSales)} i={0} />
        <KpiCard label="Total Purchases" value={formatMoney(kpis.totalPurchases)} i={1} />
        <KpiCard label="Total Revenue" value={formatMoney(kpis.revenue)} i={2} />
        <KpiCard label="Total Expenses" value={formatMoney(kpis.totalExpenses)} i={3} />
        <KpiCard
          label="Net Profit"
          value={formatMoney(kpis.netProfit)}
          trend={kpis.netProfit >= 0 ? "up" : "down"}
          i={4}
        />
        <KpiCard label="GST Collected" value={formatMoney(kpis.salesGst)} i={5} />
      </div>

      {/* Filters */}
      <DataCard className="p-4">
        <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
          <Filter className="h-4 w-4 text-primary" /> Filters
        </div>
        <div className="grid md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Customer</Label>
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All customers</SelectItem>
                {(customersQ.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Supplier</Label>
            <Select value={supplierId} onValueChange={setSupplierId}>
              <SelectTrigger className="h-9">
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
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Product</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All products</SelectItem>
                {(productsQ.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Invoice status</Label>
            <Select value={invoiceStatus} onValueChange={setInvoiceStatus}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INVOICE_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === "all" ? "All statuses" : s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Payment status</Label>
            <Select value={paymentStatus} onValueChange={setPaymentStatus}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === "all" ? "All payments" : s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1 md:col-span-2 lg:col-span-2">
            <Label className="text-xs">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="No, name, reference…"
                className="pl-9 h-9"
              />
            </div>
          </div>
        </div>
      </DataCard>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        <DataCard className="p-5">
          <div className="font-semibold mb-2">Monthly Sales vs Purchases</div>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={monthly}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Sales"
                  stroke="oklch(0.62 0.22 27)"
                  fill="oklch(0.62 0.22 27 / 0.2)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="purchases"
                  name="Purchases"
                  stroke="oklch(0.55 0.18 250)"
                  fill="oklch(0.55 0.18 250 / 0.15)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </DataCard>
        <DataCard className="p-5">
          <div className="font-semibold mb-2">Revenue vs Expense</div>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={monthly}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="sales"
                  name="Revenue"
                  stroke="oklch(0.62 0.22 27)"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="oklch(0.55 0.2 30)"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </DataCard>
        <DataCard className="p-5">
          <div className="font-semibold mb-2">Top Selling Products</div>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted-foreground)"
                  width={120}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
                <Bar
                  dataKey="value"
                  name="Value"
                  fill="oklch(0.62 0.22 27)"
                  radius={[0, 8, 8, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </DataCard>
        <DataCard className="p-5">
          <div className="font-semibold mb-2">Low Stock Products</div>
          {lowStock.length === 0 ? (
            <EmptyMini label="All products above reorder level" />
          ) : (
            <div className="max-h-64 overflow-auto -mx-1 px-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Reorder</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStock.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{p.sku}</div>
                      </TableCell>
                      <TableCell className="text-right">
                        <StatusBadge
                          status={Number(p.stock_quantity) === 0 ? "Overdue" : "Pending"}
                        />
                      </TableCell>
                      <TableCell className="text-right">{p.reorder_level ?? 0}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DataCard>
      </div>

      {/* Report Tabs */}
      <div ref={printRef}>
        <Tabs defaultValue="sales">
          <TabsList className="flex flex-wrap h-auto">
            <TabsTrigger value="sales">Sales</TabsTrigger>
            <TabsTrigger value="purchase">Purchase</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="customer">Customer</TabsTrigger>
            <TabsTrigger value="supplier">Supplier</TabsTrigger>
            <TabsTrigger value="product">Product</TabsTrigger>
            <TabsTrigger value="gst">GST</TabsTrigger>
            <TabsTrigger value="expense">Expense</TabsTrigger>
          </TabsList>

          {/* Sales */}
          <TabsContent value="sales" className="mt-4">
            <ReportShell
              title="Sales Report"
              subtitle={`${invoices.length} invoices · ${dateFrom} to ${dateTo}`}
              onCsv={() =>
                exportCsv(
                  "sales-report",
                  invoices.map((i) => ({
                    invoice_no: i.invoice_no,
                    date: i.invoice_date,
                    customer: i.customer?.name ?? "",
                    status: i.status,
                    subtotal: i.subtotal,
                    gst: i.tax_amount,
                    discount: i.discount_amount,
                    total: i.total_amount,
                    paid: i.paid_amount,
                    balance: Number(i.total_amount) - Number(i.paid_amount),
                  })),
                )
              }
              onXls={() =>
                exportXls(
                  "sales-report",
                  invoices.map((i) => ({
                    invoice_no: i.invoice_no,
                    date: i.invoice_date,
                    customer: i.customer?.name ?? "",
                    status: i.status,
                    total: i.total_amount,
                    paid: i.paid_amount,
                  })),
                )
              }
              loading={loading}
              empty={invoices.length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((i) => {
                    const bal = Math.max(0, Number(i.total_amount) - Number(i.paid_amount));
                    return (
                      <TableRow key={i.id}>
                        <TableCell className="font-mono">{i.invoice_no}</TableCell>
                        <TableCell>{i.invoice_date}</TableCell>
                        <TableCell>{i.customer?.name ?? "—"}</TableCell>
                        <TableCell>
                          <StatusBadge status={cap(i.status)} />
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMoney(Number(i.tax_amount))}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMoney(Number(i.total_amount))}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMoney(Number(i.paid_amount))}
                        </TableCell>
                        <TableCell className="text-right font-medium">{formatMoney(bal)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>

          {/* Purchase */}
          <TabsContent value="purchase" className="mt-4">
            <ReportShell
              title="Purchase Report"
              subtitle={`${purchases.length} bills · ${dateFrom} to ${dateTo}`}
              onCsv={() =>
                exportCsv(
                  "purchase-report",
                  purchases.map((p) => ({
                    bill_no: p.bill_no,
                    date: p.bill_date,
                    supplier: p.supplier?.name ?? "",
                    status: p.status,
                    gst: p.tax_amount,
                    total: p.total_amount,
                    paid: p.paid_amount,
                    balance: Number(p.total_amount) - Number(p.paid_amount),
                    method: p.payment_method ?? "",
                  })),
                )
              }
              onXls={() =>
                exportXls(
                  "purchase-report",
                  purchases.map((p) => ({
                    bill_no: p.bill_no,
                    date: p.bill_date,
                    supplier: p.supplier?.name ?? "",
                    status: p.status,
                    total: p.total_amount,
                    paid: p.paid_amount,
                  })),
                )
              }
              loading={loading}
              empty={purchases.length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchases.map((p) => {
                    const bal = Math.max(0, Number(p.total_amount) - Number(p.paid_amount));
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono">{p.bill_no}</TableCell>
                        <TableCell>{p.bill_date}</TableCell>
                        <TableCell>{p.supplier?.name ?? "—"}</TableCell>
                        <TableCell>
                          <StatusBadge status={cap(p.status)} />
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMoney(Number(p.tax_amount))}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMoney(Number(p.total_amount))}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMoney(Number(p.paid_amount))}
                        </TableCell>
                        <TableCell className="text-right font-medium">{formatMoney(bal)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>

          {/* Inventory */}
          <TabsContent value="inventory" className="mt-4">
            <ReportShell
              title="Inventory Report"
              subtitle={`${(productsQ.data ?? []).length} products`}
              onCsv={() =>
                exportCsv(
                  "inventory-report",
                  (productsQ.data ?? []).map((p) => ({
                    name: p.name,
                    sku: p.sku,
                    hsn: p.hsn_code ?? "",
                    stock: p.stock_quantity,
                    reorder: p.reorder_level ?? 0,
                    cost: p.cost_price,
                    price: p.selling_price,
                    value: Number(p.stock_quantity) * Number(p.cost_price),
                  })),
                )
              }
              onXls={() =>
                exportXls(
                  "inventory-report",
                  (productsQ.data ?? []).map((p) => ({
                    name: p.name,
                    sku: p.sku,
                    stock: p.stock_quantity,
                    cost: p.cost_price,
                    price: p.selling_price,
                  })),
                )
              }
              loading={productsQ.isLoading}
              empty={(productsQ.data ?? []).length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>HSN</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Reorder</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(productsQ.data ?? []).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{p.sku}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{p.hsn_code ?? "—"}</TableCell>
                      <TableCell className="text-right">{Number(p.stock_quantity)}</TableCell>
                      <TableCell className="text-right">{p.reorder_level ?? 0}</TableCell>
                      <TableCell className="text-right">
                        {formatMoney(Number(p.cost_price))}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatMoney(Number(p.selling_price))}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatMoney(Number(p.stock_quantity) * Number(p.cost_price))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>

          {/* Customer */}
          <TabsContent value="customer" className="mt-4">
            <ReportShell
              title="Customer Report"
              subtitle={`${customerReport.length} customers`}
              onCsv={() =>
                exportCsv(
                  "customer-report",
                  customerReport.map((c) => ({
                    name: c.name,
                    email: c.email ?? "",
                    phone: c.phone ?? "",
                    gstin: c.gstin ?? "",
                    invoices: c.invoices,
                    total: c.total,
                    paid: c.paid,
                    due: c.due,
                  })),
                )
              }
              onXls={() =>
                exportXls(
                  "customer-report",
                  customerReport.map((c) => ({
                    name: c.name,
                    invoices: c.invoices,
                    total: c.total,
                    due: c.due,
                  })),
                )
              }
              loading={customersQ.isLoading}
              empty={customerReport.length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead className="text-right">Invoices</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Due</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customerReport.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <div className="font-medium">{c.name}</div>
                        {c.gstin && (
                          <div className="text-xs font-mono text-muted-foreground">{c.gstin}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {c.email ?? "—"}
                        <div className="text-xs text-muted-foreground">{c.phone ?? ""}</div>
                      </TableCell>
                      <TableCell className="text-right">{c.invoices}</TableCell>
                      <TableCell className="text-right">{formatMoney(c.total)}</TableCell>
                      <TableCell className="text-right">{formatMoney(c.paid)}</TableCell>
                      <TableCell className="text-right font-medium">{formatMoney(c.due)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>

          {/* Supplier */}
          <TabsContent value="supplier" className="mt-4">
            <ReportShell
              title="Supplier Report"
              subtitle={`${supplierReport.length} suppliers`}
              onCsv={() =>
                exportCsv(
                  "supplier-report",
                  supplierReport.map((s) => ({
                    name: s.name,
                    email: s.email ?? "",
                    phone: s.phone ?? "",
                    gstin: s.gstin ?? "",
                    bills: s.bills,
                    total: s.total,
                    paid: s.paid,
                    due: s.due,
                  })),
                )
              }
              onXls={() =>
                exportXls(
                  "supplier-report",
                  supplierReport.map((s) => ({
                    name: s.name,
                    bills: s.bills,
                    total: s.total,
                    due: s.due,
                  })),
                )
              }
              loading={suppliersQ.isLoading}
              empty={supplierReport.length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead className="text-right">Bills</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right">Payable</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {supplierReport.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <div className="font-medium">{s.name}</div>
                        {s.gstin && (
                          <div className="text-xs font-mono text-muted-foreground">{s.gstin}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {s.email ?? "—"}
                        <div className="text-xs text-muted-foreground">{s.phone ?? ""}</div>
                      </TableCell>
                      <TableCell className="text-right">{s.bills}</TableCell>
                      <TableCell className="text-right">{formatMoney(s.total)}</TableCell>
                      <TableCell className="text-right">{formatMoney(s.paid)}</TableCell>
                      <TableCell className="text-right font-medium">{formatMoney(s.due)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>

          {/* Product */}
          <TabsContent value="product" className="mt-4">
            <ReportShell
              title="Product Report"
              subtitle={`${productReport.length} products with activity`}
              onCsv={() =>
                exportCsv(
                  "product-report",
                  productReport.map((p) => ({
                    name: p.name,
                    sku: p.sku,
                    stock: p.stock_quantity,
                    sold: p.sold,
                    purchased: p.purchased,
                    revenue: p.revenue,
                  })),
                )
              }
              onXls={() =>
                exportXls(
                  "product-report",
                  productReport.map((p) => ({
                    name: p.name,
                    sold: p.sold,
                    purchased: p.purchased,
                    revenue: p.revenue,
                  })),
                )
              }
              loading={productsQ.isLoading}
              empty={productReport.length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Sold</TableHead>
                    <TableHead className="text-right">Purchased</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productReport.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{p.sku}</div>
                      </TableCell>
                      <TableCell className="text-right">{Number(p.stock_quantity)}</TableCell>
                      <TableCell className="text-right">{p.sold}</TableCell>
                      <TableCell className="text-right">{p.purchased}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatMoney(p.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>

          {/* GST */}
          <TabsContent value="gst" className="mt-4">
            <ReportShell
              title="GST Report"
              subtitle={`Output ${formatMoney(kpis.salesGst)} · Input ${formatMoney(kpis.salesGst - kpis.gst)} · Net ${formatMoney(kpis.gst)}`}
              onCsv={() =>
                exportCsv("gst-report", [
                  ...invoices.map((i) => ({
                    type: "Sales",
                    no: i.invoice_no,
                    date: i.invoice_date,
                    party: i.customer?.name ?? "",
                    gstin: i.customer?.gstin ?? "",
                    taxable: i.subtotal,
                    gst: i.tax_amount,
                    total: i.total_amount,
                  })),
                  ...purchases.map((p) => ({
                    type: "Purchase",
                    no: p.bill_no,
                    date: p.bill_date,
                    party: p.supplier?.name ?? "",
                    gstin: p.supplier?.gstin ?? "",
                    taxable: p.subtotal,
                    gst: p.tax_amount,
                    total: p.total_amount,
                  })),
                ])
              }
              onXls={() =>
                exportXls("gst-report", [
                  ...invoices.map((i) => ({
                    type: "Sales",
                    no: i.invoice_no,
                    gst: i.tax_amount,
                    total: i.total_amount,
                  })),
                  ...purchases.map((p) => ({
                    type: "Purchase",
                    no: p.bill_no,
                    gst: p.tax_amount,
                    total: p.total_amount,
                  })),
                ])
              }
              loading={loading}
              empty={invoices.length + purchases.length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>No</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Party</TableHead>
                    <TableHead>GSTIN</TableHead>
                    <TableHead className="text-right">Taxable</TableHead>
                    <TableHead className="text-right">GST</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ...invoices.map((i) => ({
                      k: `s-${i.id}`,
                      type: "Sales",
                      no: i.invoice_no,
                      date: i.invoice_date,
                      party: i.customer?.name ?? "—",
                      gstin: i.customer?.gstin ?? "—",
                      taxable: Number(i.subtotal),
                      gst: Number(i.tax_amount),
                      total: Number(i.total_amount),
                    })),
                    ...purchases.map((p) => ({
                      k: `p-${p.id}`,
                      type: "Purchase",
                      no: p.bill_no,
                      date: p.bill_date,
                      party: p.supplier?.name ?? "—",
                      gstin: p.supplier?.gstin ?? "—",
                      taxable: Number(p.subtotal),
                      gst: Number(p.tax_amount),
                      total: Number(p.total_amount),
                    })),
                  ].map((r) => (
                    <TableRow key={r.k}>
                      <TableCell>{r.type}</TableCell>
                      <TableCell className="font-mono">{r.no}</TableCell>
                      <TableCell>{r.date}</TableCell>
                      <TableCell>{r.party}</TableCell>
                      <TableCell className="font-mono text-xs">{r.gstin}</TableCell>
                      <TableCell className="text-right">{formatMoney(r.taxable)}</TableCell>
                      <TableCell className="text-right">{formatMoney(r.gst)}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatMoney(r.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>

          {/* Expense */}
          <TabsContent value="expense" className="mt-4">
            <ReportShell
              title="Expense Report"
              subtitle={`${expenses.length} entries · Total ${formatMoney(kpis.totalExpenses)}`}
              onCsv={() =>
                exportCsv(
                  "expense-report",
                  expenses.map((e) => ({
                    date: e.expense_date,
                    category: e.category ?? "",
                    description: e.description ?? "",
                    method: e.payment_method,
                    reference: e.reference_no ?? "",
                    amount: e.amount,
                  })),
                )
              }
              onXls={() =>
                exportXls(
                  "expense-report",
                  expenses.map((e) => ({
                    date: e.expense_date,
                    category: e.category ?? "",
                    amount: e.amount,
                  })),
                )
              }
              loading={expensesQ.isLoading}
              empty={expenses.length === 0}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>{e.expense_date}</TableCell>
                      <TableCell>{e.category ?? "—"}</TableCell>
                      <TableCell className="max-w-md truncate">{e.description ?? "—"}</TableCell>
                      <TableCell className="capitalize">{e.payment_method}</TableCell>
                      <TableCell className="font-mono text-xs">{e.reference_no ?? "—"}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatMoney(Number(e.amount))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ReportShell>
          </TabsContent>
        </Tabs>
      </div>

      {/* Print header context (hidden except when printing via popup) */}
      <div className="hidden">
        <div>{settings?.name}</div>
      </div>

      {/* Referenced but silenced hooks */}
      <span className="hidden">{paymentsQ.data?.length ?? 0}</span>
    </div>
  );
}

/* ---------------- helpers ---------------- */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function EmptyMini({ label }: { label: string }) {
  return <div className="h-24 grid place-items-center text-sm text-muted-foreground">{label}</div>;
}

function ReportShell({
  title,
  subtitle,
  children,
  onCsv,
  onXls,
  loading,
  empty,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onCsv: () => void;
  onXls: () => void;
  loading: boolean;
  empty: boolean;
}) {
  return (
    <DataCard className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <div className="font-semibold">{title}</div>
          {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="rounded-full gap-1.5" onClick={onCsv}>
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
          <Button variant="outline" size="sm" className="rounded-full gap-1.5" onClick={onXls}>
            <Download className="h-3.5 w-3.5" />
            Excel
          </Button>
        </div>
      </div>
      {loading ? (
        <div className="h-40 grid place-items-center text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        </div>
      ) : empty ? (
        <div className="h-40 grid place-items-center text-sm text-muted-foreground">
          No data for the selected filters.
        </div>
      ) : (
        <div className="overflow-x-auto">{children}</div>
      )}
    </DataCard>
  );
}
