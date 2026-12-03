import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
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
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  Download,
  FileText,
  Map as MapIcon,
  Layers,
  Tag,
  ShoppingCart,
  Wallet,
  BookOpen,
  TrendingUp,
  ShieldAlert,
  Store,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/dealers")({
  head: () => ({
    meta: [
      { title: "Dealer Management — GoBill ERP" },
      {
        name: "description",
        content:
          "Dealer registration, territories, orders, payments, ledger, performance and documents.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dealers,
});

// ---------- Types ----------
type DStatus = "Active" | "Inactive" | "Blocked" | "Suspended";
type Dealer = {
  id: string;
  dealer_id: string;
  name: string;
  company: string;
  contact_person: string;
  mobile: string;
  email: string;
  gst: string;
  pan: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  territory: string;
  branch: string;
  credit_limit: number;
  opening_balance: number;
  category: string;
  status: DStatus;
};
type DealerCategory = { id: string; name: string; discount: number; credit_days: number };
type Territory = { id: string; name: string; region: string; manager: string };
type PriceRow = {
  id: string;
  category: string;
  product: string;
  mrp: number;
  dealer_price: number;
};
type OrderStatus = "Pending" | "Completed" | "Cancelled";
type DealerOrder = {
  id: string;
  order_no: string;
  dealer_id: string;
  date: string;
  amount: number;
  status: OrderStatus;
};
type PaymentType = "Payment" | "Credit Note" | "Debit Note";
type DealerPayment = {
  id: string;
  dealer_id: string;
  date: string;
  type: PaymentType;
  mode: string;
  amount: number;
  ref: string;
};
type LedgerEntry = {
  id: string;
  dealer_id: string;
  date: string;
  particulars: string;
  debit: number;
  credit: number;
};
type PerfRow = { id: string; dealer_id: string; period: string; sales: number; target: number };
type TopProduct = { id: string; dealer_id: string; product: string; qty: number; value: number };
type DealerDoc = {
  id: string;
  dealer_id: string;
  type: string;
  name: string;
  uploaded: string;
  status: "Verified" | "Pending";
};

// ---------- Seed ----------
const seedCategories: DealerCategory[] = [
  { id: "dc1", name: "Platinum", discount: 18, credit_days: 60 },
  { id: "dc2", name: "Gold", discount: 12, credit_days: 45 },
  { id: "dc3", name: "Silver", discount: 8, credit_days: 30 },
];
const seedTerritories: Territory[] = [
  { id: "tr1", name: "South Zone", region: "Karnataka / Tamil Nadu", manager: "Arun Kumar" },
  { id: "tr2", name: "West Zone", region: "Maharashtra / Gujarat", manager: "Neha Shah" },
  { id: "tr3", name: "North Zone", region: "Delhi NCR / Punjab", manager: "Vikram Singh" },
];
const seedDealers: Dealer[] = [
  {
    id: "d1",
    dealer_id: "DL-1001",
    name: "Anand Enterprises",
    company: "Anand Enterprises Pvt Ltd",
    contact_person: "Anand Rao",
    mobile: "9876501234",
    email: "anand@example.com",
    gst: "29ABCDE1234F1Z5",
    pan: "ABCDE1234F",
    address: "45 Industrial Layout",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560001",
    territory: "South Zone",
    branch: "Bengaluru HQ",
    credit_limit: 500000,
    opening_balance: 120000,
    category: "Platinum",
    status: "Active",
  },
  {
    id: "d2",
    dealer_id: "DL-1002",
    name: "Shree Distributors",
    company: "Shree Distributors LLP",
    contact_person: "Mahesh Patel",
    mobile: "9812309876",
    email: "shree@example.com",
    gst: "27AABCP1234M1Z8",
    pan: "AABCP1234M",
    address: "Andheri East",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400069",
    territory: "West Zone",
    branch: "Mumbai Br",
    credit_limit: 300000,
    opening_balance: 45000,
    category: "Gold",
    status: "Active",
  },
  {
    id: "d3",
    dealer_id: "DL-1003",
    name: "Capital Traders",
    company: "Capital Traders",
    contact_person: "Ritu Sharma",
    mobile: "9900887766",
    email: "capital@example.com",
    gst: "07AAACM1234K1Z2",
    pan: "AAACM1234K",
    address: "Karol Bagh",
    city: "New Delhi",
    state: "Delhi",
    pincode: "110005",
    territory: "North Zone",
    branch: "Delhi Br",
    credit_limit: 200000,
    opening_balance: 0,
    category: "Silver",
    status: "Suspended",
  },
];
const seedPrices: PriceRow[] = [
  { id: "p1", category: "Platinum", product: "Inverter 1100VA", mrp: 12000, dealer_price: 9840 },
  { id: "p2", category: "Gold", product: "Inverter 1100VA", mrp: 12000, dealer_price: 10560 },
  { id: "p3", category: "Silver", product: "Battery 150Ah", mrp: 15000, dealer_price: 13800 },
];
const seedOrders: DealerOrder[] = [
  {
    id: "o1",
    order_no: "SO-2201",
    dealer_id: "DL-1001",
    date: "2026-07-04",
    amount: 184000,
    status: "Completed",
  },
  {
    id: "o2",
    order_no: "SO-2202",
    dealer_id: "DL-1001",
    date: "2026-07-18",
    amount: 96500,
    status: "Pending",
  },
  {
    id: "o3",
    order_no: "SO-2203",
    dealer_id: "DL-1002",
    date: "2026-07-12",
    amount: 142000,
    status: "Completed",
  },
  {
    id: "o4",
    order_no: "SO-2204",
    dealer_id: "DL-1003",
    date: "2026-07-22",
    amount: 38000,
    status: "Cancelled",
  },
  {
    id: "o5",
    order_no: "SO-2205",
    dealer_id: "DL-1002",
    date: "2026-07-27",
    amount: 61500,
    status: "Pending",
  },
];
const seedPayments: DealerPayment[] = [
  {
    id: "pm1",
    dealer_id: "DL-1001",
    date: "2026-07-08",
    type: "Payment",
    mode: "NEFT",
    amount: 150000,
    ref: "NEFT-88213",
  },
  {
    id: "pm2",
    dealer_id: "DL-1002",
    date: "2026-07-15",
    type: "Payment",
    mode: "Cheque",
    amount: 90000,
    ref: "CHQ-441",
  },
  {
    id: "pm3",
    dealer_id: "DL-1001",
    date: "2026-07-20",
    type: "Credit Note",
    mode: "Adjustment",
    amount: 8000,
    ref: "CN-118",
  },
  {
    id: "pm4",
    dealer_id: "DL-1003",
    date: "2026-07-24",
    type: "Debit Note",
    mode: "Adjustment",
    amount: 3500,
    ref: "DN-072",
  },
];
const seedLedger: LedgerEntry[] = [
  {
    id: "l1",
    dealer_id: "DL-1001",
    date: "2026-07-01",
    particulars: "Opening Balance",
    debit: 120000,
    credit: 0,
  },
  {
    id: "l2",
    dealer_id: "DL-1001",
    date: "2026-07-04",
    particulars: "Sales Order SO-2201",
    debit: 184000,
    credit: 0,
  },
  {
    id: "l3",
    dealer_id: "DL-1001",
    date: "2026-07-08",
    particulars: "Payment NEFT-88213",
    debit: 0,
    credit: 150000,
  },
  {
    id: "l4",
    dealer_id: "DL-1001",
    date: "2026-07-20",
    particulars: "Credit Note CN-118",
    debit: 0,
    credit: 8000,
  },
  {
    id: "l5",
    dealer_id: "DL-1002",
    date: "2026-07-01",
    particulars: "Opening Balance",
    debit: 45000,
    credit: 0,
  },
  {
    id: "l6",
    dealer_id: "DL-1002",
    date: "2026-07-12",
    particulars: "Sales Order SO-2203",
    debit: 142000,
    credit: 0,
  },
  {
    id: "l7",
    dealer_id: "DL-1002",
    date: "2026-07-15",
    particulars: "Payment CHQ-441",
    debit: 0,
    credit: 90000,
  },
];
const seedPerf: PerfRow[] = [
  { id: "pf1", dealer_id: "DL-1001", period: "2026-06", sales: 245000, target: 250000 },
  { id: "pf2", dealer_id: "DL-1001", period: "2026-07", sales: 280500, target: 250000 },
  { id: "pf3", dealer_id: "DL-1002", period: "2026-06", sales: 132000, target: 180000 },
  { id: "pf4", dealer_id: "DL-1002", period: "2026-07", sales: 203500, target: 180000 },
  { id: "pf5", dealer_id: "DL-1003", period: "2026-07", sales: 38000, target: 100000 },
];
const seedTopProducts: TopProduct[] = [
  { id: "tp1", dealer_id: "DL-1001", product: "Inverter 1100VA", qty: 42, value: 413280 },
  { id: "tp2", dealer_id: "DL-1001", product: "Battery 150Ah", qty: 28, value: 386400 },
  { id: "tp3", dealer_id: "DL-1002", product: "Solar Panel 330W", qty: 35, value: 297500 },
];
const seedDocs: DealerDoc[] = [
  {
    id: "dd1",
    dealer_id: "DL-1001",
    type: "GST Certificate",
    name: "gst-anand.pdf",
    uploaded: "2026-06-02",
    status: "Verified",
  },
  {
    id: "dd2",
    dealer_id: "DL-1001",
    type: "PAN Card",
    name: "pan-anand.pdf",
    uploaded: "2026-06-02",
    status: "Verified",
  },
  {
    id: "dd3",
    dealer_id: "DL-1002",
    type: "Agreement",
    name: "dealer-agreement.pdf",
    uploaded: "2026-06-18",
    status: "Pending",
  },
  {
    id: "dd4",
    dealer_id: "DL-1002",
    type: "Bank Details",
    name: "bank-shree.pdf",
    uploaded: "2026-06-18",
    status: "Verified",
  },
];

// ---------- helpers ----------
const uid = () => Math.random().toString(36).slice(2, 10);
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const MOB_RE = /^[6-9][0-9]{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PIN_RE = /^[1-9][0-9]{5}$/;
const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const DOC_TYPES = ["GST Certificate", "PAN Card", "Agreement", "Bank Details", "Other Documents"];
const STATUSES: DStatus[] = ["Active", "Inactive", "Blocked", "Suspended"];

function StatusPill({ s }: { s: string }) {
  const tone =
    s === "Active" || s === "Completed" || s === "Verified"
      ? "bg-success/15 text-success"
      : s === "Pending" || s === "Suspended"
        ? "bg-warning/15 text-warning"
        : s === "Blocked" || s === "Cancelled"
          ? "bg-destructive/15 text-destructive"
          : "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${tone}`}
    >
      {s}
    </span>
  );
}

function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

// ============ Component ============
function Dealers() {
  const [dealers, setDealers] = useState<Dealer[]>(seedDealers);
  const [categories, setCategories] = useState<DealerCategory[]>(seedCategories);
  const [territories, setTerritories] = useState<Territory[]>(seedTerritories);
  const [prices, setPrices] = useState<PriceRow[]>(seedPrices);
  const [orders] = useState<DealerOrder[]>(seedOrders);
  const [payments, setPayments] = useState<DealerPayment[]>(seedPayments);
  const [ledger, setLedger] = useState<LedgerEntry[]>(seedLedger);
  const [perf] = useState<PerfRow[]>(seedPerf);
  const [topProducts] = useState<TopProduct[]>(seedTopProducts);
  const [docs, setDocs] = useState<DealerDoc[]>(seedDocs);

  // registration state
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DStatus>("all");
  const [territoryFilter, setTerritoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Dealer | null>(null);
  const [viewing, setViewing] = useState<Dealer | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () =>
      dealers.filter((d) => {
        const needle = q.toLowerCase();
        const matchQ =
          !q ||
          [d.dealer_id, d.name, d.company, d.contact_person, d.mobile, d.email, d.city].some((v) =>
            (v || "").toLowerCase().includes(needle),
          );
        const matchS = statusFilter === "all" || d.status === statusFilter;
        const matchT = territoryFilter === "all" || d.territory === territoryFilter;
        return matchQ && matchS && matchT;
      }),
    [dealers, q, statusFilter, territoryFilter],
  );

  const outstandingFor = (did: string) =>
    ledger.filter((l) => l.dealer_id === did).reduce((s, l) => s + l.debit - l.credit, 0);
  const totalOutstanding = dealers.reduce((s, d) => s + outstandingFor(d.dealer_id), 0);

  const kpis = [
    { label: "Total Dealers", value: String(dealers.length) },
    { label: "Active Dealers", value: String(dealers.filter((d) => d.status === "Active").length) },
    { label: "Pending Orders", value: String(orders.filter((o) => o.status === "Pending").length) },
    { label: "Outstanding", value: money(totalOutstanding) },
  ];

  const fields: FieldDef[] = [
    { name: "dealer_id", label: "Dealer ID", type: "text", required: true, placeholder: "DL-1004" },
    { name: "name", label: "Dealer Name", type: "text", required: true },
    { name: "company", label: "Company Name", type: "text" },
    { name: "contact_person", label: "Contact Person", type: "text" },
    {
      name: "mobile",
      label: "Mobile Number",
      type: "phone",
      required: true,
      placeholder: "10-digit",
    },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "gst", label: "GST Number", type: "text", placeholder: "29ABCDE1234F1Z5" },
    { name: "pan", label: "PAN Number", type: "text", placeholder: "ABCDE1234F" },
    { name: "city", label: "City", type: "text" },
    { name: "state", label: "State", type: "text" },
    { name: "pincode", label: "Pincode", type: "text", placeholder: "560001" },
    {
      name: "territory",
      label: "Territory",
      type: "select",
      options: territories.map((t) => ({ label: t.name, value: t.name })),
    },
    {
      name: "category",
      label: "Dealer Category",
      type: "select",
      options: categories.map((c) => ({ label: c.name, value: c.name })),
    },
    { name: "branch", label: "Branch", type: "text" },
    { name: "credit_limit", label: "Credit Limit", type: "number", step: "1" },
    { name: "opening_balance", label: "Opening Balance", type: "number", step: "1" },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: STATUSES.map((s) => ({ label: s, value: s })),
    },
    { name: "address", label: "Address", type: "textarea" },
  ];

  const handleSave = async (v: Record<string, unknown>) => {
    setSaving(true);
    try {
      const rec = v as unknown as Dealer;
      if (!rec.dealer_id?.trim()) throw new Error("Dealer ID is required");
      if (
        dealers.some(
          (d) =>
            d.dealer_id.toUpperCase() === rec.dealer_id.trim().toUpperCase() &&
            d.id !== editing?.id,
        )
      )
        throw new Error("Duplicate Dealer ID");
      if (!rec.name?.trim()) throw new Error("Dealer name is required");
      if (!MOB_RE.test(rec.mobile || "")) throw new Error("Invalid mobile number");
      if (!EMAIL_RE.test(rec.email || "")) throw new Error("Invalid email");
      if (rec.gst && !GST_RE.test(String(rec.gst).toUpperCase()))
        throw new Error("Invalid GST number");
      if (rec.pan && !PAN_RE.test(String(rec.pan).toUpperCase()))
        throw new Error("Invalid PAN number");
      if (rec.pincode && !PIN_RE.test(String(rec.pincode))) throw new Error("Invalid pincode");

      const clean: Dealer = {
        ...rec,
        id: editing?.id ?? uid(),
        dealer_id: rec.dealer_id.trim().toUpperCase(),
        gst: (rec.gst || "").toUpperCase(),
        pan: (rec.pan || "").toUpperCase(),
        credit_limit: Number(rec.credit_limit) || 0,
        opening_balance: Number(rec.opening_balance) || 0,
        category: rec.category || "Silver",
        territory: rec.territory || "",
        status: (rec.status as DStatus) || "Active",
      };
      await new Promise((r) => setTimeout(r, 300));
      setDealers((prev) =>
        editing ? prev.map((x) => (x.id === editing.id ? clean : x)) : [clean, ...prev],
      );
      if (!editing && clean.opening_balance > 0) {
        setLedger((prev) => [
          {
            id: uid(),
            dealer_id: clean.dealer_id,
            date: new Date().toISOString().slice(0, 10),
            particulars: "Opening Balance",
            debit: clean.opening_balance,
            credit: 0,
          },
          ...prev,
        ]);
      }
      toast.success(editing ? "Dealer updated" : "Dealer added");
      setDialogOpen(false);
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const del = (d: Dealer) => {
    if (!confirm(`Delete ${d.name}?`)) return;
    setDealers((prev) => prev.filter((x) => x.id !== d.id));
    toast.success("Dealer deleted");
  };

  const setStatus = (d: Dealer, s: DStatus) => {
    setDealers((prev) => prev.map((x) => (x.id === d.id ? { ...x, status: s } : x)));
    toast.success(`${d.name} marked ${s}`);
  };

  // Ledger tab state
  const [ledgerDealer, setLedgerDealer] = useState(seedDealers[0].dealer_id);
  const ledgerRows = ledger.filter((l) => l.dealer_id === ledgerDealer);
  const exportLedger = (kind: "pdf" | "excel") => {
    const header = "Date,Particulars,Debit,Credit";
    const body = ledgerRows
      .map((l) => `${l.date},${l.particulars},${l.debit},${l.credit}`)
      .join("\n");
    if (kind === "excel") {
      downloadFile(`ledger-${ledgerDealer}.csv`, `${header}\n${body}`, "text/csv");
      toast.success("Excel (CSV) exported");
    } else {
      downloadFile(
        `ledger-${ledgerDealer}.txt`,
        `Account Statement — ${ledgerDealer}\n\n${header}\n${body}`,
        "text/plain",
      );
      toast.success("Statement exported");
    }
  };

  // Payment dialog
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({
    dealer_id: seedDealers[0].dealer_id,
    type: "Payment" as PaymentType,
    mode: "NEFT",
    amount: "",
    ref: "",
  });
  const submitPayment = () => {
    const amt = Number(payForm.amount);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    const date = new Date().toISOString().slice(0, 10);
    setPayments((prev) => [
      {
        id: uid(),
        dealer_id: payForm.dealer_id,
        date,
        type: payForm.type,
        mode: payForm.mode,
        amount: amt,
        ref: payForm.ref || "-",
      },
      ...prev,
    ]);
    setLedger((prev) => [
      {
        id: uid(),
        dealer_id: payForm.dealer_id,
        date,
        particulars: `${payForm.type} ${payForm.ref || ""}`.trim(),
        debit: payForm.type === "Debit Note" ? amt : 0,
        credit: payForm.type === "Debit Note" ? 0 : amt,
      },
      ...prev,
    ]);
    toast.success(`${payForm.type} of ${money(amt)} recorded`);
    setPayOpen(false);
    setPayForm({ ...payForm, amount: "", ref: "" });
  };

  // Documents upload
  const [docOpen, setDocOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    dealer_id: seedDealers[0].dealer_id,
    type: DOC_TYPES[0],
    name: "",
  });
  const submitDoc = () => {
    if (!docForm.name.trim()) {
      toast.error("Enter a document name");
      return;
    }
    setDocs((prev) => [
      {
        id: uid(),
        dealer_id: docForm.dealer_id,
        type: docForm.type,
        name: docForm.name.trim(),
        uploaded: new Date().toISOString().slice(0, 10),
        status: "Pending",
      },
      ...prev,
    ]);
    toast.success("Document added");
    setDocOpen(false);
    setDocForm({ ...docForm, name: "" });
  };

  // Category / territory / price quick add
  const [catForm, setCatForm] = useState({ name: "", discount: "", credit_days: "" });
  const [terForm, setTerForm] = useState({ name: "", region: "", manager: "" });
  const [priceForm, setPriceForm] = useState({
    category: seedCategories[0].name,
    product: "",
    mrp: "",
    dealer_price: "",
  });

  const orderStats = (s: OrderStatus) => orders.filter((o) => o.status === s);
  const perfFor = (did: string) => perf.filter((p) => p.dealer_id === did);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dealer Management"
        subtitle="Registration, territories, price lists, orders, payments, ledger, performance & documents"
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="rounded-full bg-gradient-primary text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add Dealer
          </Button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} {...k} i={i} />
        ))}
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="flex-wrap">
          <TabsTrigger value="dashboard">
            <Layers className="h-4 w-4 mr-1.5" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="registration">
            <Store className="h-4 w-4 mr-1.5" />
            Registration
          </TabsTrigger>
          <TabsTrigger value="category">
            <Tag className="h-4 w-4 mr-1.5" />
            Category
          </TabsTrigger>
          <TabsTrigger value="territory">
            <MapIcon className="h-4 w-4 mr-1.5" />
            Territory
          </TabsTrigger>
          <TabsTrigger value="price">
            <Tag className="h-4 w-4 mr-1.5" />
            Price List
          </TabsTrigger>
          <TabsTrigger value="orders">
            <ShoppingCart className="h-4 w-4 mr-1.5" />
            Orders
          </TabsTrigger>
          <TabsTrigger value="payments">
            <Wallet className="h-4 w-4 mr-1.5" />
            Payments
          </TabsTrigger>
          <TabsTrigger value="ledger">
            <BookOpen className="h-4 w-4 mr-1.5" />
            Ledger
          </TabsTrigger>
          <TabsTrigger value="performance">
            <TrendingUp className="h-4 w-4 mr-1.5" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="documents">
            <FileText className="h-4 w-4 mr-1.5" />
            Documents
          </TabsTrigger>
          <TabsTrigger value="status">
            <ShieldAlert className="h-4 w-4 mr-1.5" />
            Status
          </TabsTrigger>
        </TabsList>

        {/* ---------- Dashboard ---------- */}
        <TabsContent value="dashboard" className="mt-4 space-y-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {STATUSES.map((s, i) => (
              <KpiCard
                key={s}
                label={`${s} Dealers`}
                value={String(dealers.filter((d) => d.status === s).length)}
                i={i}
              />
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <DataCard className="p-5">
              <div className="font-semibold mb-3">Orders Summary</div>
              {(["Pending", "Completed", "Cancelled"] as OrderStatus[]).map((s) => (
                <div key={s} className="flex items-center justify-between py-1.5 text-sm">
                  <StatusPill s={s} />
                  <span className="text-muted-foreground">
                    {orderStats(s).length} orders ·{" "}
                    {money(orderStats(s).reduce((a, o) => a + o.amount, 0))}
                  </span>
                </div>
              ))}
            </DataCard>
            <DataCard className="p-5">
              <div className="font-semibold mb-3">Credit Utilisation</div>
              <div className="space-y-3">
                {dealers.map((d) => {
                  const used = Math.max(0, outstandingFor(d.dealer_id));
                  const pct = d.credit_limit
                    ? Math.min(100, Math.round((used / d.credit_limit) * 100))
                    : 0;
                  return (
                    <div key={d.id}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium">{d.name}</span>
                        <span className="text-muted-foreground">
                          {money(used)} / {money(d.credit_limit)}
                        </span>
                      </div>
                      <Progress value={pct} />
                    </div>
                  );
                })}
              </div>
            </DataCard>
          </div>
        </TabsContent>

        {/* ---------- Registration ---------- */}
        <TabsContent value="registration" className="mt-4">
          <DataCard>
            <div className="p-5 flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search dealer, company, mobile, city…"
                  className="pl-9"
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={territoryFilter} onValueChange={setTerritoryFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All territories</SelectItem>
                  {territories.map((t) => (
                    <SelectItem key={t.id} value={t.name}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dealer ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Territory</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Credit Limit</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-xs">{d.dealer_id}</TableCell>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell>{d.company}</TableCell>
                    <TableCell>{d.mobile}</TableCell>
                    <TableCell>{d.territory}</TableCell>
                    <TableCell>{d.category}</TableCell>
                    <TableCell>{money(d.credit_limit)}</TableCell>
                    <TableCell>
                      <StatusPill s={d.status} />
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button size="icon" variant="ghost" onClick={() => setViewing(d)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditing(d);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => del(d)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                      No dealers found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Category ---------- */}
        <TabsContent value="category" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Add Dealer Category</div>
            <div className="grid sm:grid-cols-4 gap-3">
              <Input
                placeholder="Category name"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Discount %"
                value={catForm.discount}
                onChange={(e) => setCatForm({ ...catForm, discount: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Credit days"
                value={catForm.credit_days}
                onChange={(e) => setCatForm({ ...catForm, credit_days: e.target.value })}
              />
              <Button
                className="bg-gradient-primary text-primary-foreground"
                onClick={() => {
                  if (!catForm.name.trim()) {
                    toast.error("Category name required");
                    return;
                  }
                  if (
                    categories.some(
                      (c) => c.name.toLowerCase() === catForm.name.trim().toLowerCase(),
                    )
                  ) {
                    toast.error("Duplicate category");
                    return;
                  }
                  setCategories((prev) => [
                    ...prev,
                    {
                      id: uid(),
                      name: catForm.name.trim(),
                      discount: Number(catForm.discount) || 0,
                      credit_days: Number(catForm.credit_days) || 0,
                    },
                  ]);
                  setCatForm({ name: "", discount: "", credit_days: "" });
                  toast.success("Category added");
                }}
              >
                Add
              </Button>
            </div>
          </DataCard>
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Credit Days</TableHead>
                  <TableHead>Dealers</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{c.discount}%</TableCell>
                    <TableCell>{c.credit_days} days</TableCell>
                    <TableCell>{dealers.filter((d) => d.category === c.name).length}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setCategories((prev) => prev.filter((x) => x.id !== c.id));
                          toast.success("Category removed");
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Territory ---------- */}
        <TabsContent value="territory" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Add Territory</div>
            <div className="grid sm:grid-cols-4 gap-3">
              <Input
                placeholder="Territory name"
                value={terForm.name}
                onChange={(e) => setTerForm({ ...terForm, name: e.target.value })}
              />
              <Input
                placeholder="Region / states"
                value={terForm.region}
                onChange={(e) => setTerForm({ ...terForm, region: e.target.value })}
              />
              <Input
                placeholder="Manager"
                value={terForm.manager}
                onChange={(e) => setTerForm({ ...terForm, manager: e.target.value })}
              />
              <Button
                className="bg-gradient-primary text-primary-foreground"
                onClick={() => {
                  if (!terForm.name.trim()) {
                    toast.error("Territory name required");
                    return;
                  }
                  if (
                    territories.some(
                      (t) => t.name.toLowerCase() === terForm.name.trim().toLowerCase(),
                    )
                  ) {
                    toast.error("Duplicate territory");
                    return;
                  }
                  setTerritories((prev) => [
                    ...prev,
                    {
                      id: uid(),
                      name: terForm.name.trim(),
                      region: terForm.region,
                      manager: terForm.manager,
                    },
                  ]);
                  setTerForm({ name: "", region: "", manager: "" });
                  toast.success("Territory added");
                }}
              >
                Add
              </Button>
            </div>
          </DataCard>
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Territory</TableHead>
                  <TableHead>Region</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Dealers</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {territories.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell>{t.region}</TableCell>
                    <TableCell>{t.manager}</TableCell>
                    <TableCell>{dealers.filter((d) => d.territory === t.name).length}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setTerritories((prev) => prev.filter((x) => x.id !== t.id));
                          toast.success("Territory removed");
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Price List ---------- */}
        <TabsContent value="price" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Add Price List Entry</div>
            <div className="grid sm:grid-cols-5 gap-3">
              <Select
                value={priceForm.category}
                onValueChange={(v) => setPriceForm({ ...priceForm, category: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.name}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Product"
                value={priceForm.product}
                onChange={(e) => setPriceForm({ ...priceForm, product: e.target.value })}
              />
              <Input
                type="number"
                placeholder="MRP"
                value={priceForm.mrp}
                onChange={(e) => setPriceForm({ ...priceForm, mrp: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Dealer price"
                value={priceForm.dealer_price}
                onChange={(e) => setPriceForm({ ...priceForm, dealer_price: e.target.value })}
              />
              <Button
                className="bg-gradient-primary text-primary-foreground"
                onClick={() => {
                  if (!priceForm.product.trim()) {
                    toast.error("Product required");
                    return;
                  }
                  const mrp = Number(priceForm.mrp) || 0;
                  const dp = Number(priceForm.dealer_price) || 0;
                  if (dp > mrp) {
                    toast.error("Dealer price cannot exceed MRP");
                    return;
                  }
                  setPrices((prev) => [
                    ...prev,
                    {
                      id: uid(),
                      category: priceForm.category,
                      product: priceForm.product.trim(),
                      mrp,
                      dealer_price: dp,
                    },
                  ]);
                  setPriceForm({ ...priceForm, product: "", mrp: "", dealer_price: "" });
                  toast.success("Price added");
                }}
              >
                Add
              </Button>
            </div>
          </DataCard>
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>MRP</TableHead>
                  <TableHead>Dealer Price</TableHead>
                  <TableHead>Margin</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prices.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.category}</TableCell>
                    <TableCell className="font-medium">{p.product}</TableCell>
                    <TableCell>{money(p.mrp)}</TableCell>
                    <TableCell>{money(p.dealer_price)}</TableCell>
                    <TableCell>
                      {p.mrp ? `${Math.round(((p.mrp - p.dealer_price) / p.mrp) * 100)}%` : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setPrices((prev) => prev.filter((x) => x.id !== p.id));
                          toast.success("Price removed");
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Orders ---------- */}
        <TabsContent value="orders" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Sales Orders" value={String(orders.length)} i={0} />
            <KpiCard label="Pending" value={String(orderStats("Pending").length)} i={1} />
            <KpiCard label="Completed" value={String(orderStats("Completed").length)} i={2} />
            <KpiCard label="Cancelled" value={String(orderStats("Cancelled").length)} i={3} />
          </div>
          <DataCard>
            <div className="p-5 font-semibold">Order History</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order No</TableHead>
                  <TableHead>Dealer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs">{o.order_no}</TableCell>
                    <TableCell>
                      {dealers.find((d) => d.dealer_id === o.dealer_id)?.name ?? o.dealer_id}
                    </TableCell>
                    <TableCell>{o.date}</TableCell>
                    <TableCell>{money(o.amount)}</TableCell>
                    <TableCell>
                      <StatusPill s={o.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Payments ---------- */}
        <TabsContent value="payments" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Collected"
              value={money(
                payments.filter((p) => p.type === "Payment").reduce((a, p) => a + p.amount, 0),
              )}
              i={0}
            />
            <KpiCard label="Outstanding" value={money(totalOutstanding)} i={1} />
            <KpiCard
              label="Credit Notes"
              value={String(payments.filter((p) => p.type === "Credit Note").length)}
              i={2}
            />
            <KpiCard
              label="Debit Notes"
              value={String(payments.filter((p) => p.type === "Debit Note").length)}
              i={3}
            />
          </div>
          <DataCard>
            <div className="p-5 flex items-center justify-between">
              <div className="font-semibold">Payment History</div>
              <Button
                className="rounded-full bg-gradient-primary text-primary-foreground"
                onClick={() => setPayOpen(true)}
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Collect Payment
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Dealer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.date}</TableCell>
                    <TableCell>
                      {dealers.find((d) => d.dealer_id === p.dealer_id)?.name ?? p.dealer_id}
                    </TableCell>
                    <TableCell>{p.type}</TableCell>
                    <TableCell>{p.mode}</TableCell>
                    <TableCell className="font-mono text-xs">{p.ref}</TableCell>
                    <TableCell>{money(p.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
          <DataCard>
            <div className="p-5 font-semibold">Outstanding Balance</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dealer</TableHead>
                  <TableHead>Credit Limit</TableHead>
                  <TableHead>Outstanding</TableHead>
                  <TableHead>Available</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dealers.map((d) => {
                  const out = outstandingFor(d.dealer_id);
                  return (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">{d.name}</TableCell>
                      <TableCell>{money(d.credit_limit)}</TableCell>
                      <TableCell>{money(out)}</TableCell>
                      <TableCell>{money(Math.max(0, d.credit_limit - out))}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Ledger ---------- */}
        <TabsContent value="ledger" className="mt-4">
          <DataCard>
            <div className="p-5 flex flex-wrap items-center gap-3">
              <Select value={ledgerDealer} onValueChange={setLedgerDealer}>
                <SelectTrigger className="w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dealers.map((d) => (
                    <SelectItem key={d.id} value={d.dealer_id}>
                      {d.dealer_id} — {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex-1" />
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => exportLedger("pdf")}
              >
                <Download className="h-4 w-4 mr-1.5" />
                Export PDF
              </Button>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => exportLedger("excel")}
              >
                <Download className="h-4 w-4 mr-1.5" />
                Export Excel
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Particulars</TableHead>
                  <TableHead>Debit</TableHead>
                  <TableHead>Credit</TableHead>
                  <TableHead>Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(() => {
                  let bal = 0;
                  const sorted = [...ledgerRows].sort((a, b) => a.date.localeCompare(b.date));
                  return sorted.map((l) => {
                    bal += l.debit - l.credit;
                    return (
                      <TableRow key={l.id}>
                        <TableCell>{l.date}</TableCell>
                        <TableCell>{l.particulars}</TableCell>
                        <TableCell>{l.debit ? money(l.debit) : "—"}</TableCell>
                        <TableCell>{l.credit ? money(l.credit) : "—"}</TableCell>
                        <TableCell className="font-medium">{money(bal)}</TableCell>
                      </TableRow>
                    );
                  });
                })()}
                {ledgerRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      No transactions
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <div className="p-5 text-sm font-semibold">
              Outstanding Amount: {money(outstandingFor(ledgerDealer))}
            </div>
          </DataCard>
        </TabsContent>

        {/* ---------- Performance ---------- */}
        <TabsContent value="performance" className="mt-4 space-y-4">
          <DataCard>
            <div className="p-5 font-semibold">Monthly Sales & Target Achievement</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dealer</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Sales</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Achievement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {perf.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {dealers.find((d) => d.dealer_id === p.dealer_id)?.name ?? p.dealer_id}
                    </TableCell>
                    <TableCell>{p.period}</TableCell>
                    <TableCell>{money(p.sales)}</TableCell>
                    <TableCell>{money(p.target)}</TableCell>
                    <TableCell className="w-56">
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(100, Math.round((p.sales / p.target) * 100))} />
                        <span className="text-xs text-muted-foreground w-10 text-right">
                          {Math.round((p.sales / p.target) * 100)}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
          <div className="grid lg:grid-cols-2 gap-4">
            <DataCard>
              <div className="p-5 font-semibold">Yearly Sales & Growth</div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Dealer</TableHead>
                    <TableHead>Yearly Sales</TableHead>
                    <TableHead>Growth</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dealers.map((d) => {
                    const rows = perfFor(d.dealer_id);
                    const total = rows.reduce((a, r) => a + r.sales, 0);
                    const growth =
                      rows.length > 1 && rows[0].sales
                        ? Math.round(
                            ((rows[rows.length - 1].sales - rows[0].sales) / rows[0].sales) * 100,
                          )
                        : 0;
                    return (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell>{money(total)}</TableCell>
                        <TableCell className={growth >= 0 ? "text-success" : "text-destructive"}>
                          {growth >= 0 ? "+" : ""}
                          {growth}%
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </DataCard>
            <DataCard>
              <div className="p-5 font-semibold">Top Selling Products</div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Dealer</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...topProducts]
                    .sort((a, b) => b.value - a.value)
                    .map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium">{t.product}</TableCell>
                        <TableCell>
                          {dealers.find((d) => d.dealer_id === t.dealer_id)?.name ?? t.dealer_id}
                        </TableCell>
                        <TableCell>{t.qty}</TableCell>
                        <TableCell>{money(t.value)}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </DataCard>
          </div>
        </TabsContent>

        {/* ---------- Documents ---------- */}
        <TabsContent value="documents" className="mt-4">
          <DataCard>
            <div className="p-5 flex items-center justify-between">
              <div className="font-semibold">Dealer Documents</div>
              <Button
                className="rounded-full bg-gradient-primary text-primary-foreground"
                onClick={() => setDocOpen(true)}
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Add Document
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dealer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {docs.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      {dealers.find((d) => d.dealer_id === doc.dealer_id)?.name ?? doc.dealer_id}
                    </TableCell>
                    <TableCell>{doc.type}</TableCell>
                    <TableCell className="font-mono text-xs">{doc.name}</TableCell>
                    <TableCell>{doc.uploaded}</TableCell>
                    <TableCell>
                      <StatusPill s={doc.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {doc.status === "Pending" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setDocs((prev) =>
                              prev.map((x) => (x.id === doc.id ? { ...x, status: "Verified" } : x)),
                            );
                            toast.success("Document verified");
                          }}
                        >
                          Verify
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setDocs((prev) => prev.filter((x) => x.id !== doc.id));
                          toast.success("Document removed");
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {docs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No documents
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Status ---------- */}
        <TabsContent value="status" className="mt-4">
          <DataCard>
            <div className="p-5 font-semibold">Dealer Status Control</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dealer ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Current Status</TableHead>
                  <TableHead className="text-right">Change Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dealers.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-xs">{d.dealer_id}</TableCell>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell>
                      <StatusPill s={d.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Select value={d.status} onValueChange={(v) => setStatus(d, v as DStatus)}>
                        <SelectTrigger className="w-40 ml-auto">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* ---------- Dialogs ---------- */}
      <CrudDialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Dealer" : "Add Dealer"}
        fields={fields}
        initial={editing as unknown as Record<string, unknown> | null}
        onSubmit={handleSave}
        submitting={saving}
      />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{viewing?.name}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              {[
                ["Dealer ID", viewing.dealer_id],
                ["Company", viewing.company],
                ["Contact Person", viewing.contact_person],
                ["Mobile", viewing.mobile],
                ["Email", viewing.email],
                ["GST", viewing.gst],
                ["PAN", viewing.pan],
                ["Address", viewing.address],
                ["City", viewing.city],
                ["State", viewing.state],
                ["Pincode", viewing.pincode],
                ["Territory", viewing.territory],
                ["Category", viewing.category],
                ["Branch", viewing.branch],
                ["Credit Limit", money(viewing.credit_limit)],
                ["Opening Balance", money(viewing.opening_balance)],
                ["Outstanding", money(outstandingFor(viewing.dealer_id))],
                ["Status", viewing.status],
              ].map(([k, v]) => (
                <div key={k as string}>
                  <div className="text-xs text-muted-foreground">{k}</div>
                  <div className="font-medium">{(v as string) || "—"}</div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment / Note</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Dealer</Label>
              <Select
                value={payForm.dealer_id}
                onValueChange={(v) => setPayForm({ ...payForm, dealer_id: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dealers.map((d) => (
                    <SelectItem key={d.id} value={d.dealer_id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={payForm.type}
                  onValueChange={(v) => setPayForm({ ...payForm, type: v as PaymentType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Payment">Payment</SelectItem>
                    <SelectItem value="Credit Note">Credit Note</SelectItem>
                    <SelectItem value="Debit Note">Debit Note</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Mode</Label>
                <Select
                  value={payForm.mode}
                  onValueChange={(v) => setPayForm({ ...payForm, mode: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["NEFT", "UPI", "Cash", "Cheque", "Adjustment"].map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Reference</Label>
                <Input
                  value={payForm.ref}
                  onChange={(e) => setPayForm({ ...payForm, ref: e.target.value })}
                  placeholder="NEFT-00123"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-gradient-primary text-primary-foreground" onClick={submitPayment}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={docOpen} onOpenChange={setDocOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Dealer Document</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Dealer</Label>
              <Select
                value={docForm.dealer_id}
                onValueChange={(v) => setDocForm({ ...docForm, dealer_id: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dealers.map((d) => (
                    <SelectItem key={d.id} value={d.dealer_id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Document Type</Label>
              <Select
                value={docForm.type}
                onValueChange={(v) => setDocForm({ ...docForm, type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>File name</Label>
              <Input
                value={docForm.name}
                onChange={(e) => setDocForm({ ...docForm, name: e.target.value })}
                placeholder="gst-certificate.pdf"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDocOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-gradient-primary text-primary-foreground" onClick={submitDoc}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
