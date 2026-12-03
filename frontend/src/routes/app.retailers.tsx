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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  Copy,
  Wallet as WalletIcon,
  Percent,
  Target as TargetIcon,
  Gift,
  Store,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/retailers")({
  head: () => ({
    meta: [{ title: "Retailers — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: Retailers,
});

// ---------- Types ----------
type RStatus = "Active" | "Inactive";
type Retailer = {
  id: string;
  retailer_id: string;
  name: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  gst: string;
  pan: string;
  referral_code: string;
  branch: string;
  status: RStatus;
};
type ReferralHist = {
  id: string;
  referral_code: string;
  referred: string;
  date: string;
  reward: number;
};
type WalletTxn = {
  id: string;
  retailer_id: string;
  type: "Credit" | "Debit";
  amount: number;
  note: string;
  date: string;
};
type CommissionRule = { id: string; name: string; rate: number; min_sale: number };
type CommissionRow = {
  id: string;
  retailer_id: string;
  period: string;
  amount: number;
  status: "Pending" | "Paid";
};
type TargetRow = {
  id: string;
  retailer_id: string;
  period: "Monthly" | "Quarterly" | "Annual";
  target: number;
  achieved: number;
};
type IncentiveRule = { id: string; name: string; threshold: number; reward: number };
type IncentiveRow = {
  id: string;
  retailer_id: string;
  rule: string;
  amount: number;
  status: "Pending" | "Paid";
  date: string;
};

// ---------- Seed ----------
const seedRetailers: Retailer[] = [
  {
    id: "1",
    retailer_id: "RT-1001",
    name: "Sunrise Traders",
    mobile: "9876543210",
    email: "sunrise@example.com",
    address: "12 MG Road",
    city: "Bengaluru",
    state: "Karnataka",
    gst: "29ABCDE1234F1Z5",
    pan: "ABCDE1234F",
    referral_code: "SUN1001",
    branch: "Bengaluru HQ",
    status: "Active",
  },
  {
    id: "2",
    retailer_id: "RT-1002",
    name: "Metro Distributors",
    mobile: "9812345678",
    email: "metro@example.com",
    address: "Nehru St",
    city: "Chennai",
    state: "Tamil Nadu",
    gst: "33AAACM1234K1Z2",
    pan: "AAACM1234K",
    referral_code: "MET1002",
    branch: "Chennai Br",
    status: "Active",
  },
  {
    id: "3",
    retailer_id: "RT-1003",
    name: "Prime Retail",
    mobile: "9900112233",
    email: "prime@example.com",
    address: "Park Rd",
    city: "Mumbai",
    state: "Maharashtra",
    gst: "27AABCP1234M1Z8",
    pan: "AABCP1234M",
    referral_code: "PRI1003",
    branch: "Mumbai Br",
    status: "Inactive",
  },
];
const seedReferrals: ReferralHist[] = [
  {
    id: "rh1",
    referral_code: "SUN1001",
    referred: "Kavya Stores",
    date: "2026-07-10",
    reward: 500,
  },
  { id: "rh2", referral_code: "SUN1001", referred: "Ravi Mart", date: "2026-07-15", reward: 500 },
  { id: "rh3", referral_code: "MET1002", referred: "City Bazaar", date: "2026-07-18", reward: 750 },
];
const seedWallet: WalletTxn[] = [
  {
    id: "w1",
    retailer_id: "RT-1001",
    type: "Credit",
    amount: 5000,
    note: "Commission Jun",
    date: "2026-07-02",
  },
  {
    id: "w2",
    retailer_id: "RT-1001",
    type: "Debit",
    amount: 1500,
    note: "Payout",
    date: "2026-07-12",
  },
  {
    id: "w3",
    retailer_id: "RT-1002",
    type: "Credit",
    amount: 3200,
    note: "Incentive Q2",
    date: "2026-07-05",
  },
];
const seedCommRules: CommissionRule[] = [
  { id: "cr1", name: "Standard 5%", rate: 5, min_sale: 10000 },
  { id: "cr2", name: "Premium 8%", rate: 8, min_sale: 50000 },
];
const seedCommissions: CommissionRow[] = [
  { id: "c1", retailer_id: "RT-1001", period: "2026-07", amount: 5000, status: "Paid" },
  { id: "c2", retailer_id: "RT-1002", period: "2026-07", amount: 3200, status: "Pending" },
];
const seedTargets: TargetRow[] = [
  { id: "t1", retailer_id: "RT-1001", period: "Monthly", target: 100000, achieved: 78000 },
  { id: "t2", retailer_id: "RT-1002", period: "Quarterly", target: 300000, achieved: 190000 },
];
const seedIncRules: IncentiveRule[] = [
  { id: "ir1", name: "Bronze", threshold: 50000, reward: 1000 },
  { id: "ir2", name: "Silver", threshold: 150000, reward: 4000 },
  { id: "ir3", name: "Gold", threshold: 300000, reward: 10000 },
];
const seedIncentives: IncentiveRow[] = [
  {
    id: "i1",
    retailer_id: "RT-1001",
    rule: "Bronze",
    amount: 1000,
    status: "Paid",
    date: "2026-07-01",
  },
  {
    id: "i2",
    retailer_id: "RT-1002",
    rule: "Silver",
    amount: 4000,
    status: "Pending",
    date: "2026-07-15",
  },
];

// ---------- helpers ----------
const uid = () => Math.random().toString(36).slice(2, 10);
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const MOB_RE = /^[6-9][0-9]{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function genReferral(name: string) {
  const base =
    (name || "REF")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "REF";
  return `${base}${Math.floor(1000 + Math.random() * 9000)}`;
}

function StatusPill({ s }: { s: string }) {
  const tone =
    s === "Active" || s === "Paid"
      ? "bg-success/15 text-success"
      : s === "Inactive" || s === "Pending"
        ? "bg-warning/15 text-warning"
        : "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${tone}`}
    >
      {s}
    </span>
  );
}

// ============ Component ============
function Retailers() {
  const [retailers, setRetailers] = useState<Retailer[]>(seedRetailers);
  const [referrals, setReferrals] = useState<ReferralHist[]>(seedReferrals);
  const [wallet, setWallet] = useState<WalletTxn[]>(seedWallet);
  const [commRules, setCommRules] = useState<CommissionRule[]>(seedCommRules);
  const [commissions] = useState<CommissionRow[]>(seedCommissions);
  const [targets, setTargets] = useState<TargetRow[]>(seedTargets);
  const [incRules, setIncRules] = useState<IncentiveRule[]>(seedIncRules);
  const [incentives] = useState<IncentiveRow[]>(seedIncentives);

  // Retailer registration state
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RStatus>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Retailer | null>(null);
  const [viewing, setViewing] = useState<Retailer | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () =>
      retailers.filter((r) => {
        const matchQ =
          !q ||
          [r.retailer_id, r.name, r.mobile, r.email, r.referral_code].some((v) =>
            v.toLowerCase().includes(q.toLowerCase()),
          );
        const matchS = statusFilter === "all" || r.status === statusFilter;
        return matchQ && matchS;
      }),
    [retailers, q, statusFilter],
  );

  const kpis = [
    { label: "Retailers", value: String(retailers.length) },
    { label: "Active", value: String(retailers.filter((r) => r.status === "Active").length) },
    {
      label: "Wallet Balance",
      value: `₹${wallet.reduce((s, w) => s + (w.type === "Credit" ? w.amount : -w.amount), 0).toLocaleString()}`,
    },
    {
      label: "Pending Commission",
      value: `₹${commissions
        .filter((c) => c.status === "Pending")
        .reduce((s, c) => s + c.amount, 0)
        .toLocaleString()}`,
    },
  ];

  const fields: FieldDef[] = [
    {
      name: "retailer_id",
      label: "Retailer ID",
      type: "text",
      required: true,
      placeholder: "RT-1004",
    },
    { name: "name", label: "Retailer Name", type: "text", required: true },
    {
      name: "mobile",
      label: "Mobile Number",
      type: "phone",
      required: true,
      placeholder: "10-digit",
    },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "city", label: "City", type: "text" },
    { name: "state", label: "State", type: "text" },
    { name: "gst", label: "GST Number", type: "text", placeholder: "29ABCDE1234F1Z5" },
    { name: "pan", label: "PAN Number", type: "text", placeholder: "ABCDE1234F" },
    {
      name: "referral_code",
      label: "Referral Code",
      type: "text",
      placeholder: "auto-generated if empty",
    },
    { name: "branch", label: "Branch", type: "text" },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: [
        { label: "Active", value: "Active" },
        { label: "Inactive", value: "Inactive" },
      ],
    },
    { name: "address", label: "Address", type: "textarea" },
  ];

  const handleSave = async (v: Record<string, unknown>) => {
    setSaving(true);
    try {
      const rec = v as unknown as Retailer;
      // Validations
      if (!rec.retailer_id?.trim()) throw new Error("Retailer ID is required");
      if (retailers.some((r) => r.retailer_id === rec.retailer_id && r.id !== editing?.id))
        throw new Error("Duplicate Retailer ID");
      if (!MOB_RE.test(rec.mobile || "")) throw new Error("Invalid mobile number");
      if (!EMAIL_RE.test(rec.email || "")) throw new Error("Invalid email");
      if (rec.gst && !GST_RE.test(rec.gst.toUpperCase())) throw new Error("Invalid GST number");
      if (rec.pan && !PAN_RE.test(rec.pan.toUpperCase())) throw new Error("Invalid PAN number");
      let code = (rec.referral_code || "").toUpperCase().trim();
      if (!code) code = genReferral(rec.name);
      if (retailers.some((r) => r.referral_code.toUpperCase() === code && r.id !== editing?.id))
        throw new Error("Duplicate referral code");

      const clean: Retailer = {
        ...rec,
        id: editing?.id ?? uid(),
        gst: (rec.gst || "").toUpperCase(),
        pan: (rec.pan || "").toUpperCase(),
        referral_code: code,
        status: (rec.status as RStatus) || "Active",
      };
      await new Promise((r) => setTimeout(r, 300));
      setRetailers((prev) =>
        editing ? prev.map((x) => (x.id === editing.id ? clean : x)) : [clean, ...prev],
      );
      toast.success(editing ? "Retailer updated" : "Retailer added");
      setDialogOpen(false);
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const del = (r: Retailer) => {
    if (!confirm(`Delete ${r.name}?`)) return;
    setRetailers((prev) => prev.filter((x) => x.id !== r.id));
    toast.success("Retailer deleted");
  };

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).then(
      () => toast.success(`Copied ${code}`),
      () => toast.error("Copy failed"),
    );
  };

  // Wallet dialog
  const [walletOpen, setWalletOpen] = useState<{
    retailer: Retailer;
    type: "Credit" | "Debit";
  } | null>(null);
  const [walletAmt, setWalletAmt] = useState("");
  const [walletNote, setWalletNote] = useState("");
  const walletBalance = (rid: string) =>
    wallet
      .filter((w) => w.retailer_id === rid)
      .reduce((s, w) => s + (w.type === "Credit" ? w.amount : -w.amount), 0);
  const submitWallet = () => {
    if (!walletOpen) return;
    const amt = Number(walletAmt);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (walletOpen.type === "Debit" && amt > walletBalance(walletOpen.retailer.retailer_id)) {
      toast.error("Insufficient wallet balance");
      return;
    }
    setWallet((prev) => [
      {
        id: uid(),
        retailer_id: walletOpen.retailer.retailer_id,
        type: walletOpen.type,
        amount: amt,
        note: walletNote || walletOpen.type,
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    toast.success(`${walletOpen.type} of ₹${amt} recorded`);
    setWalletOpen(null);
    setWalletAmt("");
    setWalletNote("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Retailers"
        subtitle="Registration, referrals, wallet, commission, targets & incentives"
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="rounded-full bg-gradient-primary text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add Retailer
          </Button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} {...k} i={i} />
        ))}
      </div>

      <Tabs defaultValue="registration">
        <TabsList className="flex-wrap">
          <TabsTrigger value="registration">
            <Store className="h-4 w-4 mr-1.5" />
            Registration
          </TabsTrigger>
          <TabsTrigger value="referral">
            <Gift className="h-4 w-4 mr-1.5" />
            Referral
          </TabsTrigger>
          <TabsTrigger value="wallet">
            <WalletIcon className="h-4 w-4 mr-1.5" />
            Wallet
          </TabsTrigger>
          <TabsTrigger value="commission">
            <Percent className="h-4 w-4 mr-1.5" />
            Commission
          </TabsTrigger>
          <TabsTrigger value="target">
            <TargetIcon className="h-4 w-4 mr-1.5" />
            Target
          </TabsTrigger>
          <TabsTrigger value="incentive">
            <Gift className="h-4 w-4 mr-1.5" />
            Incentive
          </TabsTrigger>
        </TabsList>

        {/* ---------- Registration ---------- */}
        <TabsContent value="registration" className="mt-4">
          <DataCard>
            <div className="p-5 flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search name, ID, mobile, code…"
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
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Retailer ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Referral</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.retailer_id}</TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.mobile}</TableCell>
                    <TableCell>{r.city}</TableCell>
                    <TableCell className="font-mono text-xs flex items-center gap-1">
                      {r.referral_code}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => copyCode(r.referral_code)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </TableCell>
                    <TableCell>{r.branch}</TableCell>
                    <TableCell>
                      <StatusPill s={r.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="icon" variant="ghost" onClick={() => setViewing(r)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditing(r);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => del(r)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                      No retailers found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Referral ---------- */}
        <TabsContent value="referral" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Referral Codes</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Retailer</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Referral Count</TableHead>
                  <TableHead>Total Reward</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {retailers.map((r) => {
                  const list = referrals.filter((x) => x.referral_code === r.referral_code);
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="font-mono text-xs">{r.referral_code}</TableCell>
                      <TableCell>{list.length}</TableCell>
                      <TableCell>
                        ₹{list.reduce((s, x) => s + x.reward, 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => copyCode(r.referral_code)}
                        >
                          <Copy className="h-3.5 w-3.5 mr-1" /> Copy
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DataCard>
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Referral History</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead>Referred</TableHead>
                  <TableHead>Reward</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referrals.map((x) => (
                  <TableRow key={x.id}>
                    <TableCell>{x.date}</TableCell>
                    <TableCell className="font-mono text-xs">{x.referral_code}</TableCell>
                    <TableCell>{x.referred}</TableCell>
                    <TableCell>₹{x.reward.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Wallet ---------- */}
        <TabsContent value="wallet" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Wallet Balances</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Retailer</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {retailers.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">
                      {r.name}{" "}
                      <span className="text-xs text-muted-foreground">({r.retailer_id})</span>
                    </TableCell>
                    <TableCell className="font-mono">
                      ₹{walletBalance(r.retailer_id).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setWalletOpen({ retailer: r, type: "Credit" })}
                      >
                        Credit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setWalletOpen({ retailer: r, type: "Debit" })}
                      >
                        Debit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Wallet History</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Retailer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {wallet.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell>{w.date}</TableCell>
                    <TableCell className="font-mono text-xs">{w.retailer_id}</TableCell>
                    <TableCell>
                      <StatusPill s={w.type === "Credit" ? "Paid" : "Pending"} />
                    </TableCell>
                    <TableCell
                      className={w.type === "Credit" ? "text-success" : "text-destructive"}
                    >
                      {w.type === "Credit" ? "+" : "-"}₹{w.amount.toLocaleString()}
                    </TableCell>
                    <TableCell>{w.note}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Commission ---------- */}
        <TabsContent value="commission" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="font-semibold">Commission Rules</div>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  const name = prompt("Rule name?");
                  if (!name) return;
                  const rate = Number(prompt("Rate %?") || 0);
                  const min = Number(prompt("Minimum sale?") || 0);
                  if (rate <= 0) {
                    toast.error("Invalid rate");
                    return;
                  }
                  setCommRules((prev) => [...prev, { id: uid(), name, rate, min_sale: min }]);
                  toast.success("Rule added");
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Rule
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rule</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Min Sale</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {commRules.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{c.rate}%</TableCell>
                    <TableCell>₹{c.min_sale.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Commission History</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Retailer</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {commissions.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs">{c.retailer_id}</TableCell>
                    <TableCell>{c.period}</TableCell>
                    <TableCell>₹{c.amount.toLocaleString()}</TableCell>
                    <TableCell>
                      <StatusPill s={c.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Target ---------- */}
        <TabsContent value="target" className="mt-4">
          <DataCard className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="font-semibold">Targets & Achievement</div>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  const rid = prompt("Retailer ID (e.g. RT-1001)?");
                  if (!rid) return;
                  const period = (prompt("Period (Monthly/Quarterly/Annual)") ||
                    "Monthly") as TargetRow["period"];
                  const target = Number(prompt("Target amount?") || 0);
                  if (target <= 0) {
                    toast.error("Invalid target");
                    return;
                  }
                  setTargets((prev) => [
                    ...prev,
                    { id: uid(), retailer_id: rid, period, target, achieved: 0 },
                  ]);
                  toast.success("Target added");
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Target
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Retailer</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Achieved</TableHead>
                  <TableHead>%</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {targets.map((t) => {
                  const pct = t.target ? Math.round((t.achieved / t.target) * 100) : 0;
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-xs">{t.retailer_id}</TableCell>
                      <TableCell>{t.period}</TableCell>
                      <TableCell>₹{t.target.toLocaleString()}</TableCell>
                      <TableCell>₹{t.achieved.toLocaleString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-gradient-primary"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <span className="text-xs">{pct}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ---------- Incentive ---------- */}
        <TabsContent value="incentive" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="font-semibold">Incentive Rules</div>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  const name = prompt("Rule name?");
                  if (!name) return;
                  const threshold = Number(prompt("Sales threshold?") || 0);
                  const reward = Number(prompt("Reward amount?") || 0);
                  if (threshold <= 0 || reward <= 0) {
                    toast.error("Invalid values");
                    return;
                  }
                  setIncRules((prev) => [...prev, { id: uid(), name, threshold, reward }]);
                  toast.success("Rule added");
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Rule
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rule</TableHead>
                  <TableHead>Threshold</TableHead>
                  <TableHead>Reward</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incRules.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>₹{r.threshold.toLocaleString()}</TableCell>
                    <TableCell>₹{r.reward.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
          <DataCard className="p-5">
            <div className="font-semibold mb-3">Incentive History</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Retailer</TableHead>
                  <TableHead>Rule</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incentives.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.date}</TableCell>
                    <TableCell className="font-mono text-xs">{i.retailer_id}</TableCell>
                    <TableCell>{i.rule}</TableCell>
                    <TableCell>₹{i.amount.toLocaleString()}</TableCell>
                    <TableCell>
                      <StatusPill s={i.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* Retailer form */}
      <CrudDialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Retailer" : "Add Retailer"}
        fields={fields}
        initial={editing ?? { status: "Active" }}
        onSubmit={handleSave}
        submitting={saving}
      />

      {/* View retailer */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewing?.name}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="text-sm space-y-2">
              {(
                [
                  ["Retailer ID", viewing.retailer_id],
                  ["Mobile", viewing.mobile],
                  ["Email", viewing.email],
                  ["Address", viewing.address],
                  ["City / State", `${viewing.city}, ${viewing.state}`],
                  ["GST", viewing.gst],
                  ["PAN", viewing.pan],
                  ["Referral Code", viewing.referral_code],
                  ["Branch", viewing.branch],
                  ["Status", viewing.status],
                  ["Wallet", `₹${walletBalance(viewing.retailer_id).toLocaleString()}`],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b py-1.5">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium text-right">{v || "—"}</span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Wallet credit/debit */}
      <Dialog open={!!walletOpen} onOpenChange={(o) => !o && setWalletOpen(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {walletOpen?.type} Wallet — {walletOpen?.retailer.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-xs text-muted-foreground">
              Current Balance:{" "}
              <span className="font-mono">
                ₹{walletOpen ? walletBalance(walletOpen.retailer.retailer_id).toLocaleString() : 0}
              </span>
            </div>
            <Input
              type="number"
              placeholder="Amount"
              value={walletAmt}
              onChange={(e) => setWalletAmt(e.target.value)}
            />
            <Input
              placeholder="Note (optional)"
              value={walletNote}
              onChange={(e) => setWalletNote(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setWalletOpen(null)}>
                Cancel
              </Button>
              <Button
                onClick={submitWallet}
                className="bg-gradient-primary text-primary-foreground"
              >
                Confirm
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
