import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ShieldCheck,
  Search,
  Plus,
  Edit,
  Eye,
  Trash2,
  Loader2,
  CheckCircle2,
  XCircle,
  RefreshCcw,
  PackageCheck,
  CalendarClock,
  ListChecks,
  FileWarning,
} from "lucide-react";
import { PageHeader, DataCard, KpiCard } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/app/warranty")({
  head: () => ({ meta: [{ title: "Warranty — GoBill" }, { name: "robots", content: "noindex" }] }),
  component: WarrantyPage,
});

/* ---------------- Types & storage ---------------- */

type WarrantyStatus = "Active" | "Expiring" | "Expired" | "Claimed" | "Void";
type ClaimStatus = "Pending" | "Approved" | "Rejected" | "Closed";
type RmaStatus = "Open" | "In Transit" | "Received" | "Closed";
type WarrantyType = "Manufacturer" | "Extended" | "Seller" | "AMC";

type Warranty = {
  id: string;
  number: string;
  product: string;
  customer: string;
  invoiceNumber: string;
  purchaseDate: string;
  startDate: string;
  endDate: string;
  serial: string;
  type: WarrantyType;
  status: WarrantyStatus;
  notes?: string;
};

type Claim = {
  id: string;
  code: string;
  warrantyNumber: string;
  reason: string;
  status: ClaimStatus;
  createdAt: string;
  decidedAt?: string | null;
  decisionNote?: string;
};

type Replacement = {
  id: string;
  code: string;
  warrantyNumber: string;
  oldSerial: string;
  newSerial: string;
  reason: string;
  replacedOn: string;
};

type Rma = {
  id: string;
  number: string;
  warrantyNumber: string;
  carrier?: string;
  tracking?: string;
  status: RmaStatus;
  openedAt: string;
  receivedAt?: string | null;
  closedAt?: string | null;
};

type Store = {
  warranties: Warranty[];
  claims: Claim[];
  replacements: Replacement[];
  rmas: Rma[];
};

const KEY = "gobill.warranty.v1";

function cryptoId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
function today(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
function addDays(iso: string, days: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}
function computeStatus(w: Pick<Warranty, "startDate" | "endDate" | "status">): WarrantyStatus {
  if (w.status === "Claimed" || w.status === "Void") return w.status;
  const d = daysBetween(today(), w.endDate);
  if (d < 0) return "Expired";
  if (d <= 30) return "Expiring";
  return "Active";
}

const seed = (): Store => {
  const w1: Warranty = {
    id: cryptoId(),
    number: "WR-2001",
    product: "OnePlus 13",
    customer: "Sharma Electronics",
    invoiceNumber: "INV-10234",
    purchaseDate: today(-120),
    startDate: today(-120),
    endDate: addDays(today(-120), 365),
    serial: "IMEI-355112789012345",
    type: "Manufacturer",
    status: "Active",
  };
  const w2: Warranty = {
    id: cryptoId(),
    number: "WR-2002",
    product: "Dell XPS 14",
    customer: "Aditya Retailers",
    invoiceNumber: "INV-10251",
    purchaseDate: today(-350),
    startDate: today(-350),
    endDate: addDays(today(-350), 365),
    serial: "SN-DXPS14-8842",
    type: "Extended",
    status: "Active",
  };
  const w3: Warranty = {
    id: cryptoId(),
    number: "WR-2003",
    product: "Sony WH-1000XM6",
    customer: "Vijay Sales",
    invoiceNumber: "INV-10188",
    purchaseDate: today(-500),
    startDate: today(-500),
    endDate: addDays(today(-500), 365),
    serial: "SN-SNYWH-4471",
    type: "Manufacturer",
    status: "Expired",
  };
  return {
    warranties: [w1, w2, w3].map((w) => ({ ...w, status: computeStatus(w) })),
    claims: [
      {
        id: cryptoId(),
        code: "CLM-9001",
        warrantyNumber: "WR-2001",
        reason: "Charging port loose",
        status: "Pending",
        createdAt: today(-2),
      },
    ],
    replacements: [],
    rmas: [],
  };
};

function useStore() {
  const [store, setStore] = useState<Store>(seed);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
      if (raw) setStore(JSON.parse(raw) as Store);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(store));
    } catch {
      /* ignore */
    }
  }, [store, ready]);
  return { store, setStore, ready };
}
type S = ReturnType<typeof useStore>;

/* ---------------- Root ---------------- */

type Tab = "registration" | "search" | "claims" | "replacement" | "rma" | "expiry";

function WarrantyPage() {
  const [tab, setTab] = useState<Tab>("registration");
  const s = useStore();

  if (!s.ready) {
    return (
      <div className="grid place-items-center py-20 text-muted-foreground text-sm">
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
    );
  }

  const warranties = s.store.warranties.map((w) => ({ ...w, status: computeStatus(w) }));
  const active = warranties.filter((w) => w.status === "Active").length;
  const expiring = warranties.filter((w) => w.status === "Expiring").length;
  const expired = warranties.filter((w) => w.status === "Expired").length;
  const openClaims = s.store.claims.filter((c) => c.status === "Pending").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warranty"
        subtitle="Registrations, claims, replacements, RMA and expiry."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Active warranties" value={String(active)} i={0} />
        <KpiCard label="Expiring soon" value={String(expiring)} i={1} />
        <KpiCard label="Expired" value={String(expired)} i={2} trend="down" />
        <KpiCard label="Pending claims" value={String(openClaims)} i={3} />
      </div>

      <DataCard className="p-2">
        <div className="flex flex-wrap gap-1 p-1">
          {[
            { k: "registration", label: "Registration", icon: ShieldCheck },
            { k: "search", label: "Search", icon: Search },
            { k: "claims", label: "Claims", icon: ListChecks },
            { k: "replacement", label: "Replacement", icon: RefreshCcw },
            { k: "rma", label: "RMA", icon: PackageCheck },
            { k: "expiry", label: "Expiry", icon: CalendarClock },
          ].map((t) => {
            const active = tab === t.k;
            return (
              <button
                key={t.k}
                onClick={() => setTab(t.k as Tab)}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-medium transition ${
                  active
                    ? "bg-gradient-primary text-primary-foreground shadow-glow"
                    : "hover:bg-accent/60 text-muted-foreground"
                }`}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </DataCard>

      {tab === "registration" && <RegistrationSection s={s} />}
      {tab === "search" && <SearchSection s={s} />}
      {tab === "claims" && <ClaimsSection s={s} />}
      {tab === "replacement" && <ReplacementSection s={s} />}
      {tab === "rma" && <RmaSection s={s} />}
      {tab === "expiry" && <ExpirySection s={s} />}
    </div>
  );
}

/* ---------------- Shared ---------------- */

function statusTone(s: WarrantyStatus) {
  return s === "Active"
    ? "bg-success/15 text-success"
    : s === "Expiring"
      ? "bg-warning/15 text-warning"
      : s === "Expired"
        ? "bg-destructive/15 text-destructive"
        : s === "Claimed"
          ? "bg-primary/15 text-primary"
          : "bg-muted text-muted-foreground";
}
function claimTone(s: ClaimStatus) {
  return s === "Approved"
    ? "bg-success/15 text-success"
    : s === "Rejected"
      ? "bg-destructive/15 text-destructive"
      : s === "Pending"
        ? "bg-warning/15 text-warning"
        : "bg-muted text-muted-foreground";
}
function rmaTone(s: RmaStatus) {
  return s === "Received" || s === "Closed"
    ? "bg-success/15 text-success"
    : s === "In Transit"
      ? "bg-warning/15 text-warning"
      : "bg-primary/15 text-primary";
}

const warrantyFields = (): FieldDef[] => [
  {
    name: "number",
    label: "Warranty Number",
    type: "text",
    required: true,
    placeholder: "WR-2001",
  },
  {
    name: "product",
    label: "Product",
    type: "text",
    required: true,
    placeholder: "Reuses Products",
  },
  {
    name: "customer",
    label: "Customer",
    type: "text",
    required: true,
    placeholder: "Reuses Customers",
  },
  {
    name: "invoiceNumber",
    label: "Invoice Number",
    type: "text",
    required: true,
    placeholder: "Reuses Sales/Billing",
  },
  { name: "purchaseDate", label: "Purchase Date", type: "date", required: true },
  { name: "startDate", label: "Warranty Start", type: "date", required: true },
  { name: "endDate", label: "Warranty End", type: "date", required: true },
  {
    name: "serial",
    label: "Serial / IMEI",
    type: "text",
    required: true,
    placeholder: "15-digit IMEI or serial",
  },
  {
    name: "type",
    label: "Warranty Type",
    type: "select",
    required: true,
    options: [
      { label: "Manufacturer", value: "Manufacturer" },
      { label: "Extended", value: "Extended" },
      { label: "Seller", value: "Seller" },
      { label: "AMC", value: "AMC" },
    ],
  },
];

function validateSerial(v: string) {
  if (!v || v.trim().length < 4) return "Serial / IMEI is required (min 4 chars)";
  if (/^\d+$/.test(v) && v.length !== 15) return "Numeric IMEI must be 15 digits";
  return null;
}

/* ---------------- Registration ---------------- */

function RegistrationSection({ s }: { s: S }) {
  const [q, setQ] = useState("");
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; row?: Warranty } | null>(null);
  const [view, setView] = useState<Warranty | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rows = useMemo(
    () =>
      s.store.warranties
        .map((w) => ({ ...w, status: computeStatus(w) }))
        .filter(
          (w) =>
            !q ||
            w.number.toLowerCase().includes(q.toLowerCase()) ||
            w.customer.toLowerCase().includes(q.toLowerCase()) ||
            w.product.toLowerCase().includes(q.toLowerCase()),
        ),
    [s.store.warranties, q],
  );

  const submit = async (values: Record<string, unknown>) => {
    const v = values as Partial<Warranty>;
    if (
      !v.number ||
      !v.product ||
      !v.customer ||
      !v.invoiceNumber ||
      !v.purchaseDate ||
      !v.startDate ||
      !v.endDate ||
      !v.serial ||
      !v.type
    ) {
      toast.error("Please fill all required fields");
      return;
    }
    const serialErr = validateSerial(String(v.serial));
    if (serialErr) {
      toast.error(serialErr);
      return;
    }
    if (new Date(String(v.endDate)) <= new Date(String(v.startDate))) {
      toast.error("Warranty End must be after Start");
      return;
    }
    const dup = s.store.warranties.find(
      (w) => w.number.toLowerCase() === String(v.number).toLowerCase() && w.id !== dialog?.row?.id,
    );
    if (dup) {
      toast.error("Warranty Number already exists");
      return;
    }

    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      const next: Warranty = {
        id: dialog?.row?.id ?? cryptoId(),
        number: String(v.number),
        product: String(v.product),
        customer: String(v.customer),
        invoiceNumber: String(v.invoiceNumber),
        purchaseDate: String(v.purchaseDate),
        startDate: String(v.startDate),
        endDate: String(v.endDate),
        serial: String(v.serial),
        type: v.type as WarrantyType,
        status: dialog?.row?.status ?? "Active",
      };
      next.status = computeStatus(next);
      const list =
        dialog?.mode === "edit"
          ? prev.warranties.map((w) => (w.id === next.id ? next : w))
          : [next, ...prev.warranties];
      return { ...prev, warranties: list };
    });
    setSubmitting(false);
    setDialog(null);
    toast.success(dialog?.mode === "edit" ? "Warranty updated" : "Warranty registered");
  };

  const del = (w: Warranty) => {
    if (!confirm(`Delete warranty ${w.number}?`)) return;
    s.setStore((prev) => ({ ...prev, warranties: prev.warranties.filter((x) => x.id !== w.id) }));
    toast.success("Warranty deleted");
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search warranties..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="flex-1" />
          <Button
            onClick={() => setDialog({ mode: "create" })}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" /> Register Warranty
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Number</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Serial / IMEI</TableHead>
              <TableHead>Ends</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-sm text-muted-foreground">
                  No warranties yet.
                </TableCell>
              </TableRow>
            )}
            {rows.map((w) => (
              <TableRow key={w.id}>
                <TableCell className="font-mono text-xs">{w.number}</TableCell>
                <TableCell className="font-medium">{w.product}</TableCell>
                <TableCell>{w.customer}</TableCell>
                <TableCell className="font-mono text-xs">{w.serial}</TableCell>
                <TableCell className="text-sm">{w.endDate}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="rounded-full">
                    {w.type}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${statusTone(w.status)}`}
                  >
                    {w.status}
                  </span>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => setView(w)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => setDialog({ mode: "edit", row: w })}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => del(w)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog?.mode === "edit" ? "Edit Warranty" : "Register Warranty"}
        fields={warrantyFields()}
        initial={
          dialog?.row ?? {
            type: "Manufacturer",
            purchaseDate: today(),
            startDate: today(),
            endDate: addDays(today(), 365),
          }
        }
        submitting={submitting}
        onSubmit={submit}
      />

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Warranty {view?.number}</DialogTitle>
          </DialogHeader>
          {view && (
            <div className="text-sm space-y-2">
              <Row k="Product" v={view.product} />
              <Row k="Customer" v={view.customer} />
              <Row k="Invoice" v={view.invoiceNumber} />
              <Row k="Purchase Date" v={view.purchaseDate} />
              <Row k="Warranty" v={`${view.startDate} → ${view.endDate}`} />
              <Row k="Serial / IMEI" v={view.serial} />
              <Row k="Type" v={view.type} />
              <Row k="Status" v={computeStatus(view)} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setView(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/50 py-1.5 last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium text-right">{v}</span>
    </div>
  );
}

/* ---------------- Search ---------------- */

function SearchSection({ s }: { s: S }) {
  const [field, setField] = useState<
    "number" | "customer" | "product" | "serial" | "invoiceNumber"
  >("number");
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    if (!q) return [];
    return s.store.warranties
      .map((w) => ({ ...w, status: computeStatus(w) }))
      .filter((w) =>
        String(w[field] ?? "")
          .toLowerCase()
          .includes(q.toLowerCase()),
      );
  }, [s.store.warranties, q, field]);

  return (
    <DataCard>
      <div className="p-5 flex flex-wrap items-center gap-3">
        <Select value={field} onValueChange={(v) => setField(v as typeof field)}>
          <SelectTrigger className="w-56 h-10 rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="number">Warranty Number</SelectItem>
            <SelectItem value="customer">Customer</SelectItem>
            <SelectItem value="product">Product</SelectItem>
            <SelectItem value="serial">Serial / IMEI</SelectItem>
            <SelectItem value="invoiceNumber">Invoice Number</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Type to search..."
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="text-sm text-muted-foreground">
          {rows.length} result{rows.length === 1 ? "" : "s"}
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Invoice</TableHead>
            <TableHead>Serial</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {q && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                No matches.
              </TableCell>
            </TableRow>
          )}
          {!q && (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                Choose a field and start typing.
              </TableCell>
            </TableRow>
          )}
          {rows.map((w) => (
            <TableRow key={w.id}>
              <TableCell className="font-mono text-xs">{w.number}</TableCell>
              <TableCell className="font-medium">{w.product}</TableCell>
              <TableCell>{w.customer}</TableCell>
              <TableCell className="font-mono text-xs">{w.invoiceNumber}</TableCell>
              <TableCell className="font-mono text-xs">{w.serial}</TableCell>
              <TableCell>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${statusTone(w.status)}`}
                >
                  {w.status}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataCard>
  );
}

/* ---------------- Claims ---------------- */

function ClaimsSection({ s }: { s: S }) {
  const [dialog, setDialog] = useState<boolean>(false);
  const [history, setHistory] = useState<Claim | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const warrantyOpts = useMemo(
    () =>
      s.store.warranties.map((w) => ({
        label: `${w.number} — ${w.product}`,
        value: w.number,
      })),
    [s.store.warranties],
  );

  const fields: FieldDef[] = [
    {
      name: "warrantyNumber",
      label: "Warranty",
      type: "select",
      required: true,
      options: warrantyOpts,
    },
    { name: "reason", label: "Reason", type: "textarea", required: true },
  ];

  const submit = async (values: Record<string, unknown>) => {
    if (!values.warrantyNumber || !values.reason) {
      toast.error("Fill all required fields");
      return;
    }
    const w = s.store.warranties.find((x) => x.number === values.warrantyNumber);
    if (!w) {
      toast.error("Warranty not found");
      return;
    }
    if (computeStatus(w) === "Expired") {
      toast.error("Warranty has expired");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      const code = `CLM-${9000 + prev.claims.length + 1}`;
      const c: Claim = {
        id: cryptoId(),
        code,
        warrantyNumber: String(values.warrantyNumber),
        reason: String(values.reason),
        status: "Pending",
        createdAt: today(),
      };
      return { ...prev, claims: [c, ...prev.claims] };
    });
    setSubmitting(false);
    setDialog(false);
    toast.success("Claim created");
  };

  const decide = (c: Claim, decision: "Approved" | "Rejected") => {
    const note = prompt(`${decision} note (optional):`) ?? "";
    s.setStore((prev) => ({
      ...prev,
      claims: prev.claims.map((x) =>
        x.id === c.id ? { ...x, status: decision, decidedAt: today(), decisionNote: note } : x,
      ),
      warranties:
        decision === "Approved"
          ? prev.warranties.map((w) =>
              w.number === c.warrantyNumber ? { ...w, status: "Claimed" } : w,
            )
          : prev.warranties,
    }));
    toast.success(`Claim ${decision.toLowerCase()}`);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="text-sm text-muted-foreground">
            {s.store.claims.length} claim{s.store.claims.length === 1 ? "" : "s"}
          </div>
          <div className="flex-1" />
          <Button
            onClick={() => setDialog(true)}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" /> New Claim
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Claim</TableHead>
              <TableHead>Warranty</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {s.store.claims.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                  No claims yet.
                </TableCell>
              </TableRow>
            )}
            {s.store.claims.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-mono text-xs">{c.code}</TableCell>
                <TableCell className="font-mono text-xs">{c.warrantyNumber}</TableCell>
                <TableCell className="max-w-[280px] truncate" title={c.reason}>
                  {c.reason}
                </TableCell>
                <TableCell className="text-sm">{c.createdAt}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${claimTone(c.status)}`}
                  >
                    {c.status}
                  </span>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {c.status === "Pending" && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full text-success"
                        onClick={() => decide(c, "Approved")}
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full text-destructive"
                        onClick={() => decide(c, "Rejected")}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => setHistory(c)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={dialog}
        onOpenChange={setDialog}
        title="New Claim"
        fields={fields}
        initial={{}}
        submitting={submitting}
        onSubmit={submit}
      />

      <Dialog open={!!history} onOpenChange={(o) => !o && setHistory(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Claim {history?.code}</DialogTitle>
          </DialogHeader>
          {history && (
            <div className="text-sm space-y-2">
              <Row k="Warranty" v={history.warrantyNumber} />
              <Row k="Reason" v={history.reason} />
              <Row k="Created" v={history.createdAt} />
              <Row k="Status" v={history.status} />
              {history.decidedAt && <Row k="Decided" v={history.decidedAt} />}
              {history.decisionNote && <Row k="Note" v={history.decisionNote} />}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistory(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ---------------- Replacement ---------------- */

function ReplacementSection({ s }: { s: S }) {
  const [dialog, setDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const warrantyOpts = useMemo(
    () =>
      s.store.warranties.map((w) => ({
        label: `${w.number} — ${w.product}`,
        value: w.number,
      })),
    [s.store.warranties],
  );

  const fields: FieldDef[] = [
    {
      name: "warrantyNumber",
      label: "Warranty",
      type: "select",
      required: true,
      options: warrantyOpts,
    },
    { name: "oldSerial", label: "Old Serial / IMEI", type: "text", required: true },
    { name: "newSerial", label: "New Serial / IMEI", type: "text", required: true },
    { name: "replacedOn", label: "Replacement Date", type: "date", required: true },
    { name: "reason", label: "Reason", type: "textarea", required: true },
  ];

  const submit = async (values: Record<string, unknown>) => {
    if (
      !values.warrantyNumber ||
      !values.oldSerial ||
      !values.newSerial ||
      !values.replacedOn ||
      !values.reason
    ) {
      toast.error("Fill all required fields");
      return;
    }
    const oldErr = validateSerial(String(values.oldSerial));
    const newErr = validateSerial(String(values.newSerial));
    if (oldErr) {
      toast.error(`Old serial: ${oldErr}`);
      return;
    }
    if (newErr) {
      toast.error(`New serial: ${newErr}`);
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      const code = `REP-${7000 + prev.replacements.length + 1}`;
      const r: Replacement = {
        id: cryptoId(),
        code,
        warrantyNumber: String(values.warrantyNumber),
        oldSerial: String(values.oldSerial),
        newSerial: String(values.newSerial),
        reason: String(values.reason),
        replacedOn: String(values.replacedOn),
      };
      return {
        ...prev,
        replacements: [r, ...prev.replacements],
        warranties: prev.warranties.map((w) =>
          w.number === r.warrantyNumber ? { ...w, serial: r.newSerial } : w,
        ),
      };
    });
    setSubmitting(false);
    setDialog(false);
    toast.success("Replacement recorded");
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="text-sm text-muted-foreground">
            {s.store.replacements.length} replacement{s.store.replacements.length === 1 ? "" : "s"}
          </div>
          <div className="flex-1" />
          <Button
            onClick={() => setDialog(true)}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" /> New Replacement
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ref</TableHead>
              <TableHead>Warranty</TableHead>
              <TableHead>Old Serial</TableHead>
              <TableHead>New Serial</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {s.store.replacements.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                  No replacements yet.
                </TableCell>
              </TableRow>
            )}
            {s.store.replacements.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">{r.code}</TableCell>
                <TableCell className="font-mono text-xs">{r.warrantyNumber}</TableCell>
                <TableCell className="font-mono text-xs">{r.oldSerial}</TableCell>
                <TableCell className="font-mono text-xs">{r.newSerial}</TableCell>
                <TableCell className="text-sm">{r.replacedOn}</TableCell>
                <TableCell className="max-w-[280px] truncate" title={r.reason}>
                  {r.reason}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={dialog}
        onOpenChange={setDialog}
        title="New Replacement"
        fields={fields}
        initial={{ replacedOn: today() }}
        submitting={submitting}
        onSubmit={submit}
      />
    </>
  );
}

/* ---------------- RMA ---------------- */

function RmaSection({ s }: { s: S }) {
  const [dialog, setDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const warrantyOpts = useMemo(
    () =>
      s.store.warranties.map((w) => ({
        label: `${w.number} — ${w.product}`,
        value: w.number,
      })),
    [s.store.warranties],
  );

  const fields: FieldDef[] = [
    {
      name: "warrantyNumber",
      label: "Warranty",
      type: "select",
      required: true,
      options: warrantyOpts,
    },
    { name: "carrier", label: "Carrier", type: "text" },
    { name: "tracking", label: "Tracking Number", type: "text" },
  ];

  const submit = async (values: Record<string, unknown>) => {
    if (!values.warrantyNumber) {
      toast.error("Warranty is required");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      const num = `RMA-${5000 + prev.rmas.length + 1}`;
      const r: Rma = {
        id: cryptoId(),
        number: num,
        warrantyNumber: String(values.warrantyNumber),
        carrier: values.carrier ? String(values.carrier) : undefined,
        tracking: values.tracking ? String(values.tracking) : undefined,
        status: "Open",
        openedAt: today(),
      };
      return { ...prev, rmas: [r, ...prev.rmas] };
    });
    setSubmitting(false);
    setDialog(false);
    toast.success("RMA generated");
  };

  const advance = (r: Rma, next: RmaStatus) => {
    s.setStore((prev) => ({
      ...prev,
      rmas: prev.rmas.map((x) =>
        x.id === r.id
          ? {
              ...x,
              status: next,
              receivedAt: next === "Received" ? today() : x.receivedAt,
              closedAt: next === "Closed" ? today() : x.closedAt,
            }
          : x,
      ),
    }));
    toast.success(`RMA ${next}`);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="text-sm text-muted-foreground">
            {s.store.rmas.length} RMA{s.store.rmas.length === 1 ? "" : "s"}
          </div>
          <div className="flex-1" />
          <Button
            onClick={() => setDialog(true)}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" /> Generate RMA
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>RMA</TableHead>
              <TableHead>Warranty</TableHead>
              <TableHead>Carrier</TableHead>
              <TableHead>Tracking</TableHead>
              <TableHead>Opened</TableHead>
              <TableHead>Received</TableHead>
              <TableHead>Closed</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {s.store.rmas.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-sm text-muted-foreground">
                  No RMAs yet.
                </TableCell>
              </TableRow>
            )}
            {s.store.rmas.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">{r.number}</TableCell>
                <TableCell className="font-mono text-xs">{r.warrantyNumber}</TableCell>
                <TableCell>{r.carrier ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{r.tracking ?? "—"}</TableCell>
                <TableCell className="text-sm">{r.openedAt}</TableCell>
                <TableCell className="text-sm">{r.receivedAt ?? "—"}</TableCell>
                <TableCell className="text-sm">{r.closedAt ?? "—"}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${rmaTone(r.status)}`}
                  >
                    {r.status}
                  </span>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {r.status === "Open" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => advance(r, "In Transit")}
                    >
                      Ship
                    </Button>
                  )}
                  {r.status === "In Transit" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => advance(r, "Received")}
                    >
                      Receive
                    </Button>
                  )}
                  {r.status === "Received" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => advance(r, "Closed")}
                    >
                      Close
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={dialog}
        onOpenChange={setDialog}
        title="Generate RMA"
        fields={fields}
        initial={{}}
        submitting={submitting}
        onSubmit={submit}
      />
    </>
  );
}

/* ---------------- Expiry ---------------- */

function ExpirySection({ s }: { s: S }) {
  const [bucket, setBucket] = useState<"active" | "expiring" | "expired">("expiring");
  const rows = useMemo(
    () =>
      s.store.warranties
        .map((w) => ({ ...w, status: computeStatus(w) }))
        .filter((w) =>
          bucket === "active"
            ? w.status === "Active"
            : bucket === "expiring"
              ? w.status === "Expiring"
              : w.status === "Expired",
        ),
    [s.store.warranties, bucket],
  );

  return (
    <DataCard>
      <div className="p-5 flex flex-wrap items-center gap-2">
        {(
          [
            { k: "active", label: "Active", icon: ShieldCheck },
            { k: "expiring", label: "Expiring Soon", icon: CalendarClock },
            { k: "expired", label: "Expired", icon: FileWarning },
          ] as const
        ).map((b) => {
          const active = bucket === b.k;
          return (
            <button
              key={b.k}
              onClick={() => setBucket(b.k)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
                active
                  ? "bg-gradient-primary text-primary-foreground shadow-glow"
                  : "bg-muted/60 text-muted-foreground hover:bg-accent/60"
              }`}
            >
              <b.icon className="h-4 w-4" />
              {b.label}
            </button>
          );
        })}
        <div className="flex-1" />
        <div className="text-sm text-muted-foreground">
          {rows.length} record{rows.length === 1 ? "" : "s"}
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Ends</TableHead>
            <TableHead>Days</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                Nothing in this bucket.
              </TableCell>
            </TableRow>
          )}
          {rows.map((w) => {
            const d = daysBetween(today(), w.endDate);
            return (
              <TableRow key={w.id}>
                <TableCell className="font-mono text-xs">{w.number}</TableCell>
                <TableCell className="font-medium">{w.product}</TableCell>
                <TableCell>{w.customer}</TableCell>
                <TableCell className="text-sm">{w.endDate}</TableCell>
                <TableCell className="text-sm">
                  {d >= 0 ? `${d} left` : `${Math.abs(d)} ago`}
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${statusTone(w.status)}`}
                  >
                    {w.status}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </DataCard>
  );
}
