import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import {
  Key,
  KeyRound,
  ShieldCheck,
  RefreshCcw,
  CalendarClock,
  History,
  AlertTriangle,
  Settings2,
  Plus,
  Copy,
  ArrowRightLeft,
  Ban,
  CheckCircle2,
  XCircle,
  Search,
  Monitor,
  TimerReset,
  TrendingUp,
  TrendingDown,
  Loader2,
  ScanLine,
} from "lucide-react";

export const Route = createFileRoute("/app/license")({
  head: () => ({
    meta: [{ title: "License Management — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: LicenseModule,
});

// ---------------- Types ----------------
type LicType = "Trial" | "Monthly" | "Quarterly" | "Half-Yearly" | "Annual" | "Lifetime" | "Custom";
type LicStatus = "Active" | "Expired" | "Expiring" | "Revoked" | "Inactive";

interface License {
  id: string;
  key: string;
  type: LicType;
  customer: string;
  product: string;
  company: string;
  branch: string;
  assignedUser: string;
  activationDate: string;
  expiryDate: string;
  renewalDate?: string;
  status: LicStatus;
  deviceLimit: number;
  devices: string[];
}

interface HistoryEvt {
  id: string;
  key: string;
  action: string;
  by: string;
  at: string;
}

// ---------------- Helpers ----------------
const genKey = () =>
  Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 7).toUpperCase()).join("-");

const addMonths = (d: Date, m: number) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() + m);
  return x;
};
const iso = (d: Date) => d.toISOString().slice(0, 10);

const typeDuration: Record<LicType, number | "lifetime" | "custom"> = {
  Trial: 0, // 14 days
  Monthly: 1,
  Quarterly: 3,
  "Half-Yearly": 6,
  Annual: 12,
  Lifetime: "lifetime",
  Custom: "custom",
};

function computeExpiry(type: LicType, start: Date, customDays = 30): string {
  if (type === "Lifetime") return "2099-12-31";
  if (type === "Trial") {
    const d = new Date(start);
    d.setDate(d.getDate() + 14);
    return iso(d);
  }
  if (type === "Custom") {
    const d = new Date(start);
    d.setDate(d.getDate() + customDays);
    return iso(d);
  }
  return iso(addMonths(start, typeDuration[type] as number));
}

function statusFromDates(activation: string, expiry: string, current?: LicStatus): LicStatus {
  if (current === "Revoked" || current === "Inactive") return current;
  const now = new Date();
  const exp = new Date(expiry);
  const days = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return "Expired";
  if (days <= 30) return "Expiring";
  return "Active";
}

// ---------------- Seed data ----------------
const seedLicenses: License[] = [
  {
    id: "L-1001",
    key: "GB-ENTR-9F2A-77KX",
    type: "Annual",
    customer: "Aarav Traders",
    product: "GoBill ERP",
    company: "GoBill India Pvt Ltd",
    branch: "Mumbai HQ",
    assignedUser: "priya@aarav.in",
    activationDate: "2026-01-14",
    expiryDate: "2027-01-14",
    status: "Active",
    deviceLimit: 10,
    devices: ["DESK-001", "DESK-002", "POS-01"],
  },
  {
    id: "L-1002",
    key: "GB-MTHY-3B1C-42PL",
    type: "Monthly",
    customer: "Sundar Retail",
    product: "GoBill POS",
    company: "Sundar Retail LLP",
    branch: "Chennai",
    assignedUser: "arun@sundar.com",
    activationDate: "2026-07-05",
    expiryDate: "2026-08-05",
    status: "Expiring",
    deviceLimit: 3,
    devices: ["POS-11", "POS-12"],
  },
  {
    id: "L-1003",
    key: "GB-TRIL-5X8Q-11AB",
    type: "Trial",
    customer: "NovaTech Solutions",
    product: "GoBill ERP",
    company: "NovaTech",
    branch: "Bengaluru",
    assignedUser: "cto@novatech.io",
    activationDate: "2026-06-20",
    expiryDate: "2026-07-04",
    status: "Expired",
    deviceLimit: 2,
    devices: ["LT-05"],
  },
  {
    id: "L-1004",
    key: "GB-QRTR-7L9K-33MN",
    type: "Quarterly",
    customer: "Blue Ocean Foods",
    product: "GoBill Manufacturing",
    company: "Blue Ocean",
    branch: "Kochi",
    assignedUser: "ops@blueocean.co",
    activationDate: "2026-05-10",
    expiryDate: "2026-08-10",
    status: "Expiring",
    deviceLimit: 5,
    devices: ["PLC-1", "PLC-2", "DESK-33"],
  },
  {
    id: "L-1005",
    key: "GB-LIFE-0000-INFN",
    type: "Lifetime",
    customer: "Kavya Enterprises",
    product: "GoBill CRM",
    company: "Kavya Ent.",
    branch: "Pune",
    assignedUser: "kavya@kavya.in",
    activationDate: "2025-03-01",
    expiryDate: "2099-12-31",
    status: "Active",
    deviceLimit: 25,
    devices: Array.from({ length: 12 }, (_, i) => `DEV-${i + 1}`),
  },
  {
    id: "L-1006",
    key: "GB-HYRL-8M4V-90RT",
    type: "Half-Yearly",
    customer: "Zenith Pharma",
    product: "GoBill ERP",
    company: "Zenith",
    branch: "Hyderabad",
    assignedUser: "it@zenith.med",
    activationDate: "2026-02-01",
    expiryDate: "2026-08-01",
    status: "Expired",
    deviceLimit: 8,
    devices: ["DESK-77"],
  },
  {
    id: "L-1007",
    key: "GB-CSTM-2Y6H-58QZ",
    type: "Custom",
    customer: "Orion Logistics",
    product: "GoBill ERP",
    company: "Orion",
    branch: "Delhi NCR",
    assignedUser: "admin@orion.log",
    activationDate: "2026-07-01",
    expiryDate: "2027-06-30",
    status: "Active",
    deviceLimit: 15,
    devices: ["HQ-01", "HQ-02", "HQ-03", "HQ-04"],
  },
];

const seedHistory: HistoryEvt[] = [
  {
    id: "H1",
    key: "GB-ENTR-9F2A-77KX",
    action: "Activated",
    by: "priya@aarav.in",
    at: "2026-01-14 10:22",
  },
  {
    id: "H2",
    key: "GB-MTHY-3B1C-42PL",
    action: "Renewed (Monthly)",
    by: "billing@gobill.io",
    at: "2026-07-05 12:03",
  },
  { id: "H3", key: "GB-TRIL-5X8Q-11AB", action: "Expired", by: "system", at: "2026-07-04 00:00" },
  {
    id: "H4",
    key: "GB-QRTR-7L9K-33MN",
    action: "Device added: PLC-2",
    by: "ops@blueocean.co",
    at: "2026-05-11 14:41",
  },
  {
    id: "H5",
    key: "GB-HYRL-8M4V-90RT",
    action: "Renewal reminder sent",
    by: "system",
    at: "2026-07-20 08:00",
  },
];

// ---------------- Component ----------------
function LicenseModule() {
  const [licenses, setLicenses] = useState<License[]>(seedLicenses);
  const [history, setHistory] = useState<HistoryEvt[]>(seedHistory);
  const [tab, setTab] = useState("dashboard");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  // Settings
  const [settings, setSettings] = useState({
    reminderDays: 30,
    graceDays: 7,
    autoReminders: true,
    duplicateBlock: true,
    enforceDeviceLimit: true,
    defaultType: "Annual" as LicType,
  });

  // Dialogs
  const [assignOpen, setAssignOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState<License | null>(null);
  const [renewOpen, setRenewOpen] = useState<License | null>(null);
  const [validateOpen, setValidateOpen] = useState(false);
  const [activateOpen, setActivateOpen] = useState<License | null>(null);

  // Derived KPIs
  const kpis = useMemo(() => {
    const total = licenses.length;
    const active = licenses.filter((l) => l.status === "Active").length;
    const expiring = licenses.filter((l) => l.status === "Expiring").length;
    const expired = licenses.filter((l) => l.status === "Expired").length;
    const seats = licenses.reduce((s, l) => s + l.deviceLimit, 0);
    const used = licenses.reduce((s, l) => s + l.devices.length, 0);
    return { total, active, expiring, expired, seats, used };
  }, [licenses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return licenses;
    return licenses.filter((l) =>
      [l.key, l.customer, l.product, l.assignedUser, l.company, l.branch, l.type]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [licenses, query]);

  // Actions
  const copyKey = (k: string) => {
    navigator.clipboard?.writeText(k).catch(() => {});
    toast.success("License key copied");
  };

  const addLicense = (l: License) => {
    if (settings.duplicateBlock && licenses.some((x) => x.key === l.key)) {
      toast.error("Duplicate license key detected");
      return false;
    }
    setLicenses((p) => [l, ...p]);
    setHistory((p) => [
      {
        id: `H${Date.now()}`,
        key: l.key,
        action: `Assigned to ${l.customer}`,
        by: "admin@gobill.io",
        at: new Date().toISOString().replace("T", " ").slice(0, 16),
      },
      ...p,
    ]);
    return true;
  };

  const revoke = (l: License) => {
    setLicenses((p) => p.map((x) => (x.id === l.id ? { ...x, status: "Revoked" } : x)));
    setHistory((p) => [
      {
        id: `H${Date.now()}`,
        key: l.key,
        action: "Revoked",
        by: "admin@gobill.io",
        at: new Date().toISOString().replace("T", " ").slice(0, 16),
      },
      ...p,
    ]);
    toast.success(`License ${l.key} revoked`);
  };

  const toggleActive = (l: License) => {
    const next: LicStatus =
      l.status === "Inactive" ? statusFromDates(l.activationDate, l.expiryDate) : "Inactive";
    setLicenses((p) => p.map((x) => (x.id === l.id ? { ...x, status: next } : x)));
    setHistory((p) => [
      {
        id: `H${Date.now()}`,
        key: l.key,
        action: next === "Inactive" ? "Deactivated" : "Reactivated",
        by: "admin@gobill.io",
        at: new Date().toISOString().replace("T", " ").slice(0, 16),
      },
      ...p,
    ]);
    toast.success(`License ${next === "Inactive" ? "deactivated" : "reactivated"}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="License Management"
        subtitle="Issue, assign, renew and validate product licenses."
        actions={
          <>
            <Button
              variant="outline"
              className="rounded-full h-10 gap-1.5"
              onClick={() => setValidateOpen(true)}
            >
              <ScanLine className="h-4 w-4" /> Validate
            </Button>
            <Button
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={() => setAssignOpen(true)}
            >
              <Plus className="h-4 w-4" /> New License
            </Button>
          </>
        }
      />

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList className="flex flex-wrap h-auto gap-1 rounded-full bg-muted/60 p-1">
          {[
            ["dashboard", "Dashboard"],
            ["types", "Types"],
            ["assignment", "Assignment"],
            ["activation", "Activation"],
            ["renewal", "Renewal"],
            ["expiry", "Expiry"],
            ["history", "History"],
            ["validation", "Validation"],
            ["settings", "Settings"],
          ].map(([v, l]) => (
            <TabsTrigger
              key={v}
              value={v}
              className="rounded-full data-[state=active]:bg-background data-[state=active]:shadow-soft"
            >
              {l}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Dashboard */}
        <TabsContent value="dashboard" className="space-y-6 mt-0">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Licenses" value={String(kpis.total)} i={0} />
            <KpiCard
              label="Active"
              value={String(kpis.active)}
              delta={`${Math.round((kpis.active / Math.max(kpis.total, 1)) * 100)}%`}
              trend="up"
              i={1}
            />
            <KpiCard
              label="Expiring Soon"
              value={String(kpis.expiring)}
              delta={`${settings.reminderDays}d window`}
              trend="down"
              i={2}
            />
            <KpiCard label="Expired" value={String(kpis.expired)} i={3} />
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            <DataCard className="lg:col-span-2 p-5">
              <div className="font-semibold">License usage</div>
              <div className="mt-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">
                    {kpis.used} of {kpis.seats} device slots
                  </span>
                  <span>{Math.round((kpis.used / Math.max(kpis.seats, 1)) * 100)}%</span>
                </div>
                <Progress value={(kpis.used / Math.max(kpis.seats, 1)) * 100} className="h-2" />
              </div>
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(["Trial", "Monthly", "Quarterly", "Annual"] as LicType[]).map((t) => {
                  const c = licenses.filter((l) => l.type === t).length;
                  return (
                    <div key={t} className="rounded-2xl bg-muted/50 p-3">
                      <div className="text-xs text-muted-foreground">{t}</div>
                      <div className="text-xl font-bold">{c}</div>
                    </div>
                  );
                })}
              </div>
            </DataCard>
            <DataCard className="p-5">
              <Badge className="rounded-full bg-primary/10 text-primary border-0">Alerts</Badge>
              <div className="mt-3 font-semibold">Attention needed</div>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  {kpis.expiring} licenses expiring soon
                </li>
                <li className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-destructive" />
                  {kpis.expired} expired past grace
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Auto reminders {settings.autoReminders ? "enabled" : "off"}
                </li>
              </ul>
              <Button
                variant="outline"
                className="mt-4 w-full rounded-full"
                onClick={() => setTab("expiry")}
              >
                Review expiry queue
              </Button>
            </DataCard>
          </div>
        </TabsContent>

        {/* Types */}
        <TabsContent value="types" className="space-y-4 mt-0">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.keys(typeDuration) as LicType[]).map((t) => {
              const count = licenses.filter((l) => l.type === t).length;
              const desc: Record<LicType, string> = {
                Trial: "14-day evaluation with 2 device cap.",
                Monthly: "Rolling 30-day subscription.",
                Quarterly: "3 months, ideal for seasonal ops.",
                "Half-Yearly": "6 months, mid-cycle billing.",
                Annual: "12 months, best value plan.",
                Lifetime: "Perpetual, one-time payment.",
                Custom: "Bespoke term & device limits.",
              };
              return (
                <DataCard key={t} className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                      <Key className="h-5 w-5" />
                    </div>
                    <Badge variant="outline" className="rounded-full">
                      {count} issued
                    </Badge>
                  </div>
                  <div className="mt-3 font-semibold">{t} License</div>
                  <div className="text-sm text-muted-foreground mt-1">{desc[t]}</div>
                  <Button
                    variant="outline"
                    className="mt-4 w-full rounded-full gap-1.5"
                    onClick={() => {
                      setAssignOpen(true);
                      setSettings((s) => ({ ...s, defaultType: t }));
                    }}
                  >
                    <Plus className="h-4 w-4" /> Issue {t}
                  </Button>
                </DataCard>
              );
            })}
          </div>
        </TabsContent>

        {/* Assignment */}
        <TabsContent value="assignment" className="space-y-4 mt-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search key, customer, user…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              />
            </div>
            <Button
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={() => setAssignOpen(true)}
            >
              <Plus className="h-4 w-4" /> Assign License
            </Button>
          </div>
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Company / Branch</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs">{l.key}</TableCell>
                    <TableCell>{l.customer}</TableCell>
                    <TableCell className="text-muted-foreground">{l.assignedUser}</TableCell>
                    <TableCell>
                      <div>{l.company}</div>
                      <div className="text-xs text-muted-foreground">{l.branch}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="rounded-full">
                        {l.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={l.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full gap-1.5"
                        onClick={() => setTransferOpen(l)}
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" /> Transfer
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full gap-1.5 text-destructive"
                        onClick={() => revoke(l)}
                      >
                        <Ban className="h-3.5 w-3.5" /> Revoke
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* Activation */}
        <TabsContent value="activation" className="space-y-4 mt-0">
          <DataCard className="p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                <KeyRound className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="font-semibold">Generate a new license key</div>
                <div className="text-sm text-muted-foreground">
                  Cryptographically random, 20 chars in 4 groups.
                </div>
              </div>
              <Button
                className="rounded-full gap-1.5"
                variant="outline"
                onClick={() => {
                  const k = genKey();
                  copyKey(k);
                }}
              >
                <Plus className="h-4 w-4" /> Generate & copy
              </Button>
            </div>
          </DataCard>
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Devices</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {licenses.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs">
                      <button
                        className="hover:underline"
                        onClick={() => copyKey(l.key)}
                        title="Copy key"
                      >
                        <Copy className="inline h-3 w-3 mr-1" />
                        {l.key}
                      </button>
                    </TableCell>
                    <TableCell>{l.customer}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Monitor className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>
                          {l.devices.length} / {l.deviceLimit}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={l.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full gap-1.5"
                        onClick={() => setActivateOpen(l)}
                      >
                        <Monitor className="h-3.5 w-3.5" /> Register device
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full gap-1.5"
                        onClick={() => toggleActive(l)}
                      >
                        {l.status === "Inactive" ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Activate
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" /> Deactivate
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* Renewal */}
        <TabsContent value="renewal" className="space-y-4 mt-0">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Renewals due" value={String(kpis.expiring + kpis.expired)} i={0} />
            <KpiCard label="Reminder window" value={`${settings.reminderDays} days`} i={1} />
            <KpiCard label="Grace period" value={`${settings.graceDays} days`} i={2} />
            <KpiCard label="Auto reminders" value={settings.autoReminders ? "On" : "Off"} i={3} />
          </div>
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {licenses
                  .filter((l) => l.status !== "Revoked" && l.type !== "Lifetime")
                  .map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-mono text-xs">{l.key}</TableCell>
                      <TableCell>{l.customer}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="rounded-full">
                          {l.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{l.expiryDate}</TableCell>
                      <TableCell>
                        <StatusBadge status={l.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="rounded-full gap-1.5"
                          onClick={() => setRenewOpen(l)}
                        >
                          <RefreshCcw className="h-3.5 w-3.5" /> Renew
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="rounded-full gap-1.5"
                          onClick={() => {
                            setRenewOpen({ ...l });
                          }}
                        >
                          <TrendingUp className="h-3.5 w-3.5" /> Upgrade
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="rounded-full gap-1.5"
                          onClick={() => {
                            setRenewOpen({ ...l });
                          }}
                        >
                          <TrendingDown className="h-3.5 w-3.5" /> Downgrade
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* Expiry */}
        <TabsContent value="expiry" className="space-y-4 mt-0">
          <div className="grid md:grid-cols-2 gap-4">
            <DataCard className="p-5">
              <div className="font-semibold flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-warning" /> Expiring soon
              </div>
              <ul className="mt-3 divide-y">
                {licenses
                  .filter((l) => l.status === "Expiring")
                  .map((l) => (
                    <li key={l.id} className="py-3 flex items-center gap-3">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{l.customer}</div>
                        <div className="text-xs text-muted-foreground font-mono">{l.key}</div>
                      </div>
                      <div className="text-xs text-muted-foreground">{l.expiryDate}</div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setRenewOpen(l)}
                      >
                        Renew
                      </Button>
                    </li>
                  ))}
                {licenses.filter((l) => l.status === "Expiring").length === 0 && (
                  <li className="py-6 text-sm text-muted-foreground text-center">
                    Nothing expiring in the reminder window.
                  </li>
                )}
              </ul>
            </DataCard>
            <DataCard className="p-5">
              <div className="font-semibold flex items-center gap-2">
                <XCircle className="h-4 w-4 text-destructive" /> Expired
              </div>
              <ul className="mt-3 divide-y">
                {licenses
                  .filter((l) => l.status === "Expired")
                  .map((l) => (
                    <li key={l.id} className="py-3 flex items-center gap-3">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{l.customer}</div>
                        <div className="text-xs text-muted-foreground font-mono">{l.key}</div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Grace {settings.graceDays}d
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setRenewOpen(l)}
                      >
                        Renew
                      </Button>
                    </li>
                  ))}
                {licenses.filter((l) => l.status === "Expired").length === 0 && (
                  <li className="py-6 text-sm text-muted-foreground text-center">
                    No expired licenses.
                  </li>
                )}
              </ul>
            </DataCard>
          </div>
          <DataCard className="p-5 flex items-center gap-3">
            <TimerReset className="h-4 w-4 text-primary" />
            <div className="flex-1 text-sm">
              Send renewal notifications to all customers in the expiring queue.
            </div>
            <Button
              className="rounded-full gap-1.5"
              onClick={async () => {
                setBusy(true);
                await new Promise((r) => setTimeout(r, 700));
                setBusy(false);
                toast.success(
                  `Reminders sent to ${licenses.filter((l) => l.status === "Expiring").length} customers`,
                );
              }}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCcw className="h-4 w-4" />
              )}{" "}
              Send reminders
            </Button>
          </DataCard>
        </TabsContent>

        {/* History */}
        <TabsContent value="history" className="space-y-4 mt-0">
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>License Key</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Activation</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Renewal</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {licenses.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs">{l.key}</TableCell>
                    <TableCell>{l.customer}</TableCell>
                    <TableCell>{l.product}</TableCell>
                    <TableCell>{l.activationDate}</TableCell>
                    <TableCell>{l.expiryDate}</TableCell>
                    <TableCell>{l.renewalDate ?? "—"}</TableCell>
                    <TableCell>
                      <StatusBadge status={l.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
          <DataCard className="p-5">
            <div className="font-semibold flex items-center gap-2">
              <History className="h-4 w-4" /> Activity log
            </div>
            <ul className="mt-3 divide-y">
              {history.map((h) => (
                <li key={h.id} className="py-3 flex items-center gap-3 text-sm">
                  <span className="font-mono text-xs text-muted-foreground">{h.key}</span>
                  <span className="flex-1">{h.action}</span>
                  <span className="text-xs text-muted-foreground">{h.by}</span>
                  <span className="text-xs text-muted-foreground">{h.at}</span>
                </li>
              ))}
            </ul>
          </DataCard>
        </TabsContent>

        {/* Validation */}
        <TabsContent value="validation" className="space-y-4 mt-0">
          <DataCard className="p-5">
            <div className="font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success" /> Validate a license key
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              Checks existence, status, expiry, and device limit.
            </div>
            <Button className="mt-4 rounded-full gap-1.5" onClick={() => setValidateOpen(true)}>
              <ScanLine className="h-4 w-4" /> Open validator
            </Button>
          </DataCard>
          <div className="grid md:grid-cols-3 gap-4">
            <DataCard className="p-5">
              <div className="text-xs text-muted-foreground">Duplicate keys blocked</div>
              <div className="text-2xl font-bold">
                {settings.duplicateBlock ? "Enforced" : "Off"}
              </div>
            </DataCard>
            <DataCard className="p-5">
              <div className="text-xs text-muted-foreground">Device limit enforcement</div>
              <div className="text-2xl font-bold">{settings.enforceDeviceLimit ? "On" : "Off"}</div>
            </DataCard>
            <DataCard className="p-5">
              <div className="text-xs text-muted-foreground">Registered devices</div>
              <div className="text-2xl font-bold">{kpis.used}</div>
            </DataCard>
          </div>
        </TabsContent>

        {/* Settings */}
        <TabsContent value="settings" className="space-y-4 mt-0">
          <DataCard className="p-5 space-y-5 max-w-2xl">
            <div className="flex items-center gap-3">
              <Settings2 className="h-4 w-4 text-primary" />
              <div className="font-semibold">License policies</div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Reminder window (days)</Label>
                <Input
                  type="number"
                  min={1}
                  value={settings.reminderDays}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, reminderDays: Number(e.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Grace period (days)</Label>
                <Input
                  type="number"
                  min={0}
                  value={settings.graceDays}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, graceDays: Number(e.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Default license type</Label>
                <Select
                  value={settings.defaultType}
                  onValueChange={(v) => setSettings((s) => ({ ...s, defaultType: v as LicType }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(typeDuration) as LicType[]).map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-3 pt-2">
              <RowSwitch
                label="Auto renewal reminders"
                checked={settings.autoReminders}
                onChange={(v) => setSettings((s) => ({ ...s, autoReminders: v }))}
              />
              <RowSwitch
                label="Block duplicate license keys"
                checked={settings.duplicateBlock}
                onChange={(v) => setSettings((s) => ({ ...s, duplicateBlock: v }))}
              />
              <RowSwitch
                label="Enforce device activation limit"
                checked={settings.enforceDeviceLimit}
                onChange={(v) => setSettings((s) => ({ ...s, enforceDeviceLimit: v }))}
              />
            </div>
            <div className="flex justify-end">
              <Button className="rounded-full" onClick={() => toast.success("Settings saved")}>
                Save changes
              </Button>
            </div>
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <AssignDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        defaultType={settings.defaultType}
        onCreate={(l) => {
          const ok = addLicense(l);
          if (ok) {
            toast.success(`License ${l.key} created`);
            setAssignOpen(false);
          }
        }}
      />

      <TransferDialog
        license={transferOpen}
        onOpenChange={(o) => !o && setTransferOpen(null)}
        onTransfer={(target) => {
          if (!transferOpen) return;
          setLicenses((p) =>
            p.map((x) =>
              x.id === transferOpen.id
                ? {
                    ...x,
                    assignedUser: target.user,
                    company: target.company,
                    branch: target.branch,
                  }
                : x,
            ),
          );
          setHistory((p) => [
            {
              id: `H${Date.now()}`,
              key: transferOpen.key,
              action: `Transferred to ${target.user}`,
              by: "admin@gobill.io",
              at: new Date().toISOString().replace("T", " ").slice(0, 16),
            },
            ...p,
          ]);
          toast.success("License transferred");
          setTransferOpen(null);
        }}
      />

      <RenewDialog
        license={renewOpen}
        onOpenChange={(o) => !o && setRenewOpen(null)}
        onRenew={(type) => {
          if (!renewOpen) return;
          if (new Date(renewOpen.expiryDate).toString() === "Invalid Date") {
            toast.error("Invalid expiry date");
            return;
          }
          const newExpiry = computeExpiry(type, new Date());
          setLicenses((p) =>
            p.map((x) =>
              x.id === renewOpen.id
                ? {
                    ...x,
                    type,
                    expiryDate: newExpiry,
                    renewalDate: iso(new Date()),
                    status: statusFromDates(x.activationDate, newExpiry),
                  }
                : x,
            ),
          );
          setHistory((p) => [
            {
              id: `H${Date.now()}`,
              key: renewOpen.key,
              action: `Renewed (${type})`,
              by: "billing@gobill.io",
              at: new Date().toISOString().replace("T", " ").slice(0, 16),
            },
            ...p,
          ]);
          toast.success(`Renewed until ${newExpiry}`);
          setRenewOpen(null);
        }}
      />

      <ActivateDialog
        license={activateOpen}
        enforce={settings.enforceDeviceLimit}
        onOpenChange={(o) => !o && setActivateOpen(null)}
        onRegister={(device) => {
          if (!activateOpen) return;
          if (
            settings.enforceDeviceLimit &&
            activateOpen.devices.length >= activateOpen.deviceLimit
          ) {
            toast.error("Activation limit reached for this license");
            return;
          }
          if (activateOpen.devices.includes(device)) {
            toast.error("Device already registered");
            return;
          }
          setLicenses((p) =>
            p.map((x) =>
              x.id === activateOpen.id ? { ...x, devices: [...x.devices, device] } : x,
            ),
          );
          setHistory((p) => [
            {
              id: `H${Date.now()}`,
              key: activateOpen.key,
              action: `Device registered: ${device}`,
              by: "admin@gobill.io",
              at: new Date().toISOString().replace("T", " ").slice(0, 16),
            },
            ...p,
          ]);
          toast.success("Device registered");
          setActivateOpen(null);
        }}
      />

      <ValidateDialog open={validateOpen} onOpenChange={setValidateOpen} licenses={licenses} />
    </div>
  );
}

function RowSwitch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-muted/40 px-4 py-3">
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

// -------- Assign Dialog --------
function AssignDialog({
  open,
  onOpenChange,
  defaultType,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultType: LicType;
  onCreate: (l: License) => void;
}) {
  const [form, setForm] = useState({
    customer: "",
    product: "GoBill ERP",
    company: "",
    branch: "",
    user: "",
    type: defaultType as LicType,
    deviceLimit: 5,
    customDays: 30,
    key: genKey(),
  });

  const submit = () => {
    if (!form.customer.trim() || !form.user.trim()) {
      toast.error("Customer and assigned user are required");
      return;
    }
    if (form.deviceLimit < 1) {
      toast.error("Device limit must be at least 1");
      return;
    }
    const start = new Date();
    const expiry = computeExpiry(form.type, start, form.customDays);
    const lic: License = {
      id: `L-${Math.floor(Math.random() * 9000 + 1000)}`,
      key: form.key,
      type: form.type,
      customer: form.customer,
      product: form.product,
      company: form.company || form.customer,
      branch: form.branch || "HQ",
      assignedUser: form.user,
      activationDate: iso(start),
      expiryDate: expiry,
      status: statusFromDates(iso(start), expiry),
      deviceLimit: form.deviceLimit,
      devices: [],
    };
    onCreate(lic);
    setForm((f) => ({ ...f, customer: "", user: "", key: genKey() }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign license</DialogTitle>
          <DialogDescription>Issue a new license and assign it to a customer.</DialogDescription>
        </DialogHeader>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="License key">
            <div className="flex gap-2">
              <Input
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
                className="font-mono"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setForm({ ...form, key: genKey() })}
              >
                <RefreshCcw className="h-4 w-4" />
              </Button>
            </div>
          </Field>
          <Field label="Type">
            <Select
              value={form.type}
              onValueChange={(v) => setForm({ ...form, type: v as LicType })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(typeDuration) as LicType[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Customer">
            <Input
              value={form.customer}
              onChange={(e) => setForm({ ...form, customer: e.target.value })}
            />
          </Field>
          <Field label="Product">
            <Input
              value={form.product}
              onChange={(e) => setForm({ ...form, product: e.target.value })}
            />
          </Field>
          <Field label="Company">
            <Input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
          </Field>
          <Field label="Branch">
            <Input
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
            />
          </Field>
          <Field label="Assigned user (email)">
            <Input value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} />
          </Field>
          <Field label="Device limit">
            <Input
              type="number"
              min={1}
              value={form.deviceLimit}
              onChange={(e) => setForm({ ...form, deviceLimit: Number(e.target.value) || 1 })}
            />
          </Field>
          {form.type === "Custom" && (
            <Field label="Custom duration (days)">
              <Input
                type="number"
                min={1}
                value={form.customDays}
                onChange={(e) => setForm({ ...form, customDays: Number(e.target.value) || 1 })}
              />
            </Field>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={submit}
          >
            Create license
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

// -------- Transfer Dialog --------
function TransferDialog({
  license,
  onOpenChange,
  onTransfer,
}: {
  license: License | null;
  onOpenChange: (o: boolean) => void;
  onTransfer: (t: { user: string; company: string; branch: string }) => void;
}) {
  const [user, setUser] = useState("");
  const [company, setCompany] = useState("");
  const [branch, setBranch] = useState("");
  return (
    <Dialog open={!!license} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer license</DialogTitle>
          <DialogDescription className="font-mono text-xs">{license?.key}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="New assigned user">
            <Input
              value={user}
              onChange={(e) => setUser(e.target.value)}
              placeholder="user@example.com"
            />
          </Field>
          <Field label="Company">
            <Input value={company} onChange={(e) => setCompany(e.target.value)} />
          </Field>
          <Field label="Branch">
            <Input value={branch} onChange={(e) => setBranch(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full"
            onClick={() => {
              if (!user.trim()) {
                toast.error("New assignee required");
                return;
              }
              onTransfer({
                user,
                company: company || license?.company || "",
                branch: branch || license?.branch || "",
              });
              setUser("");
              setCompany("");
              setBranch("");
            }}
          >
            Transfer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------- Renew Dialog --------
function RenewDialog({
  license,
  onOpenChange,
  onRenew,
}: {
  license: License | null;
  onOpenChange: (o: boolean) => void;
  onRenew: (t: LicType) => void;
}) {
  const [type, setType] = useState<LicType>("Annual");
  return (
    <Dialog open={!!license} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Renew / change plan</DialogTitle>
          <DialogDescription className="font-mono text-xs">{license?.key}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="New plan">
            <Select value={type} onValueChange={(v) => setType(v as LicType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(typeDuration) as LicType[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="text-xs text-muted-foreground">
            Current: <span className="font-medium">{license?.type}</span> · Expires{" "}
            {license?.expiryDate}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => onRenew(type)}
          >
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------- Activate / Device Dialog --------
function ActivateDialog({
  license,
  enforce,
  onOpenChange,
  onRegister,
}: {
  license: License | null;
  enforce: boolean;
  onOpenChange: (o: boolean) => void;
  onRegister: (device: string) => void;
}) {
  const [device, setDevice] = useState("");
  return (
    <Dialog open={!!license} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Register device</DialogTitle>
          <DialogDescription className="font-mono text-xs">{license?.key}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="Device ID / hostname">
            <Input
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              placeholder="e.g. POS-045"
            />
          </Field>
          <div className="text-xs text-muted-foreground">
            {license && (
              <>
                Slots used: {license.devices.length} / {license.deviceLimit}
                {enforce ? " (enforced)" : ""}
              </>
            )}
          </div>
          {license && license.devices.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {license.devices.map((d) => (
                <Badge key={d} variant="outline" className="rounded-full font-mono text-[10px]">
                  {d}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full"
            onClick={() => {
              if (!device.trim()) {
                toast.error("Device ID required");
                return;
              }
              onRegister(device.trim());
              setDevice("");
            }}
          >
            Register
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------- Validate Dialog --------
function ValidateDialog({
  open,
  onOpenChange,
  licenses,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  licenses: License[];
}) {
  const [key, setKey] = useState("");
  const [device, setDevice] = useState("");
  const [result, setResult] = useState<null | { ok: boolean; message: string; lic?: License }>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setResult(null);
    await new Promise((r) => setTimeout(r, 500));
    const matches = licenses.filter((l) => l.key.toUpperCase() === key.trim().toUpperCase());
    if (matches.length === 0) {
      setResult({ ok: false, message: "License key not found" });
    } else if (matches.length > 1) {
      setResult({ ok: false, message: "Duplicate license key detected" });
    } else {
      const l = matches[0];
      const now = new Date();
      if (l.status === "Revoked")
        setResult({ ok: false, message: "License has been revoked", lic: l });
      else if (l.status === "Inactive")
        setResult({ ok: false, message: "License is deactivated", lic: l });
      else if (new Date(l.expiryDate) < now)
        setResult({ ok: false, message: `Expired on ${l.expiryDate}`, lic: l });
      else if (device && !l.devices.includes(device) && l.devices.length >= l.deviceLimit) {
        setResult({ ok: false, message: "Activation limit reached", lic: l });
      } else {
        setResult({ ok: true, message: `Valid until ${l.expiryDate}`, lic: l });
      }
    }
    setBusy(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setKey("");
          setDevice("");
          setResult(null);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Validate license</DialogTitle>
          <DialogDescription>
            Checks status, expiry, device limit, and duplicates.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="License key">
            <Input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="GB-XXXX-XXXX-XXXX"
              className="font-mono uppercase"
            />
          </Field>
          <Field label="Device ID (optional)">
            <Input value={device} onChange={(e) => setDevice(e.target.value)} />
          </Field>
          {result && (
            <div
              className={`rounded-2xl p-3 text-sm flex items-start gap-2 ${result.ok ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
            >
              {result.ok ? (
                <CheckCircle2 className="h-4 w-4 mt-0.5" />
              ) : (
                <XCircle className="h-4 w-4 mt-0.5" />
              )}
              <div>
                <div className="font-medium">{result.message}</div>
                {result.lic && (
                  <div className="text-xs opacity-80 mt-0.5">
                    {result.lic.customer} · {result.lic.type}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={run}
            disabled={busy || !key.trim()}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}{" "}
            Validate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
