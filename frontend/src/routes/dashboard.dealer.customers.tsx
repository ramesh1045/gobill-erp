/**
 * Dealer Customers — /dashboard/dealer/customers
 *
 * Customer & license onboarding for the signed-in dealer: create, edit, view,
 * search, filter, sort and paginate customers with business registration, GST,
 * license mapping, tariff plan, commission structure and subscription status.
 * Data comes from GET/POST/PUT /api/dealers/:dealerId/customers.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, ExportMenu, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowUpDown, Eye, Loader2, Pencil, Plus, Search } from "lucide-react";
import { inr } from "@/lib/dealer-dashboard-data";
import {
  commissionStructures,
  tariffPlans,
  type DealerCustomerRecord,
} from "@/lib/dealer-portal-data";
import {
  dateLabel,
  daysUntil,
  isoDate,
  toCustomerPayload,
  useDealerCustomerRecords,
  useDealerData,
  useSaveDealerCustomer,
} from "@/lib/dealer-api";

export const Route = createFileRoute("/dashboard/dealer/customers")({
  head: () => ({
    meta: [
      { title: "Dealer Customers — GoBill ERP" },
      {
        name: "description",
        content: "Onboard, map licenses and manage customers for your dealer account.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerCustomersPage,
});

const PAGE_SIZE = 6;

type CustomerRow = DealerCustomerRecord & { code: string };

function remainingText(expiry: string) {
  const d = daysUntil(expiry);
  if (d === null) return "—";
  return d < 0 ? `Expired ${Math.abs(d)} days ago` : `${d} days remaining`;
}

/** Same date one year later (yyyy-mm-dd). */
function plusOneYear(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setFullYear(d.getFullYear() + 1);
  return isoDate(d.toISOString());
}

const emptyForm = (parentMapping: string): CustomerRow => ({
  id: "",
  code: "",
  name: "",
  businessName: "",
  contact: "",
  email: "",
  address: "",
  gstin: "",
  regNumber: "",
  plan: "GoBill Standard",
  licenseKey: "",
  licenseStatus: "Active",
  subscriptionStart: "",
  subscriptionExpiry: "",
  subscriptionStatus: "Active",
  commissionStructure: "Standard 6%",
  commissionPct: 6,
  outstanding: 0,
  creditLimit: 50000,
  parentMapping,
  status: "Active",
});

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl border bg-muted/30 p-3">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="text-sm font-semibold mt-1 break-words">{v || "—"}</div>
    </div>
  );
}

function DealerCustomersPage() {
  const { rows, isLoading, error } = useDealerCustomerRecords();
  const { dealerProfile } = useDealerData();
  const saveMutation = useSaveDealerCustomer();
  const directMapping =
    dealerProfile.companyName !== "—" ? `Direct — ${dealerProfile.companyName}` : "Direct";

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [subFilter, setSubFilter] = useState("all");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [dialog, setDialog] = useState<{ open: boolean; mode: "add" | "edit" | "view" }>({
    open: false,
    mode: "add",
  });
  const [form, setForm] = useState<CustomerRow>(emptyForm(directMapping));
  const [confirm, setConfirm] = useState<{ open: boolean; action: "renew" | "upgrade" }>({
    open: false,
    action: "renew",
  });

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = rows.filter((c) => {
      const hay =
        `${c.name} ${c.businessName} ${c.code} ${c.plan} ${c.contact} ${c.email} ${c.gstin} ${c.licenseKey}`.toLowerCase();
      if (term && !hay.includes(term)) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (planFilter !== "all" && c.plan !== planFilter) return false;
      if (subFilter !== "all" && c.subscriptionStatus !== subFilter) return false;
      return true;
    });
    out.sort((a, b) => (sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));
    return out;
  }, [rows, q, statusFilter, planFilter, subFilter, sortAsc]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const paged = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const metrics = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((c) => c.status === "Active").length,
      expiring: rows.filter((c) => c.subscriptionStatus === "Expiring Soon").length,
      outstanding: rows.reduce((s, c) => s + c.outstanding, 0),
    }),
    [rows],
  );

  // Plans already on customers but not in the catalogue still show in the filter.
  const planNames = useMemo(
    () => [
      ...new Set([...tariffPlans.map((p) => p.name), ...rows.map((r) => r.plan).filter(Boolean)]),
    ],
    [rows],
  );

  const openAdd = () => {
    setForm(emptyForm(directMapping));
    setDialog({ open: true, mode: "add" });
  };
  const openEdit = (row: CustomerRow) => {
    setForm({ ...row });
    setDialog({ open: true, mode: "edit" });
  };
  const openView = (row: CustomerRow) => {
    setForm({ ...row });
    setDialog({ open: true, mode: "view" });
  };

  const set = <K extends keyof CustomerRow>(k: K, v: CustomerRow[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  /** Saves `record` (create when it has no id). Resolves true on success. */
  const persist = (record: CustomerRow, success: string) =>
    new Promise<boolean>((resolve) => {
      saveMutation.mutate(
        { id: record.id || undefined, ...toCustomerPayload(record) },
        {
          onSuccess: () => {
            toast.success(success);
            resolve(true);
          },
          onError: (e) => {
            toast.error(e.message || "Could not save customer");
            resolve(false);
          },
        },
      );
    });

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Customer name is required");
      return;
    }
    if (!form.contact.trim()) {
      toast.error("Contact number is required");
      return;
    }
    if (form.gstin && !/^[0-9]{2}[A-Z0-9]{13}$/i.test(form.gstin.replace(/\s/g, ""))) {
      toast.error("GSTIN must be 15 characters (e.g. 29AACCA1234K1ZP)");
      return;
    }
    if (form.creditLimit < 0) {
      toast.error("Credit limit cannot be negative");
      return;
    }
    if (form.commissionPct < 0 || form.commissionPct > 100) {
      toast.error("Commission % must be between 0 and 100");
      return;
    }
    if (
      form.subscriptionStart &&
      form.subscriptionExpiry &&
      form.subscriptionExpiry < form.subscriptionStart
    ) {
      toast.error("Subscription expiry must be after the start date");
      return;
    }
    const ok = await persist(
      form,
      dialog.mode === "edit" ? "Customer updated" : "Customer onboarded",
    );
    if (ok) setDialog({ open: false, mode: "add" });
  };

  const renewOrUpgrade = async () => {
    let next: CustomerRow;
    let message: string;
    if (confirm.action === "renew") {
      // Extend 12 months from the current expiry, or from today if already expired.
      const today = isoDate(new Date().toISOString());
      const from =
        form.subscriptionExpiry && form.subscriptionExpiry > today
          ? form.subscriptionExpiry
          : today;
      const expiry = plusOneYear(from);
      next = {
        ...form,
        licenseStatus: "Active",
        subscriptionStatus: "Active",
        subscriptionExpiry: expiry,
      };
      message = `License renewed to ${dateLabel(expiry)}`;
    } else {
      const idx = tariffPlans.findIndex((p) => p.name === form.plan);
      const plan = tariffPlans[Math.min(idx + 1, tariffPlans.length - 1)];
      if (plan.name === form.plan) {
        toast.info(`${form.plan} is already the highest plan`);
        return;
      }
      // "GoBill Premium" -> "Premium 7.5%"; keep the current structure if none matches.
      const structure = commissionStructures.find((s) =>
        s.startsWith(plan.name.replace(/^GoBill\s+/, "")),
      );
      next = {
        ...form,
        plan: plan.name,
        commissionPct: plan.commissionPct,
        commissionStructure: structure ?? form.commissionStructure,
      };
      message = `Plan upgraded to ${plan.name}`;
    }
    const ok = await persist(next, message);
    if (ok) {
      setConfirm((c) => ({ ...c, open: false }));
      setDialog({ open: false, mode: "view" });
    }
  };

  const exportRows = () =>
    filtered.map((c) => ({
      "Customer ID": c.code,
      Customer: c.name,
      "Business Name": c.businessName,
      Contact: c.contact,
      Email: c.email,
      Address: c.address,
      GSTIN: c.gstin,
      "Reg. Number": c.regNumber,
      Plan: c.plan,
      "License Key": c.licenseKey,
      "License Status": c.licenseStatus,
      "Subscription Start": dateLabel(c.subscriptionStart),
      "Subscription Expiry": dateLabel(c.subscriptionExpiry),
      "Subscription Status": c.subscriptionStatus,
      "Commission Structure": c.commissionStructure,
      Outstanding: c.outstanding,
      "Account Status": c.status,
    }));

  const readOnly = dialog.mode === "view";
  const saving = saveMutation.isPending;

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Customers" subtitle="Could not load your customers" />
        <DataCard className="p-6 text-sm text-muted-foreground">{error}</DataCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        subtitle="Onboard customers, map licenses and manage subscriptions."
        actions={
          <>
            <ExportMenu name="dealer-customers" rows={exportRows} />
            <Button
              onClick={openAdd}
              className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            >
              <Plus className="h-4 w-4" /> New Customer
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Customers" value={String(metrics.total)} i={0} />
        <KpiCard label="Active Accounts" value={String(metrics.active)} i={1} />
        <KpiCard
          label="Expiring Subscriptions"
          value={String(metrics.expiring)}
          trend="down"
          i={2}
        />
        <KpiCard label="Outstanding" value={inr(metrics.outstanding)} trend="down" i={3} />
      </div>

      <DataCard className="p-5">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, GSTIN, license key…"
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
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
              <SelectValue placeholder="Account" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All accounts</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={planFilter}
            onValueChange={(v) => {
              setPlanFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 rounded-full w-[180px]">
              <SelectValue placeholder="Plan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All plans</SelectItem>
              {planNames.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={subFilter}
            onValueChange={(v) => {
              setSubFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 rounded-full w-[180px]">
              <SelectValue placeholder="Subscription" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subscriptions</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Expiring Soon">Expiring Soon</SelectItem>
              <SelectItem value="Expired">Expired</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="rounded-full h-10 gap-1.5"
            onClick={() => setSortAsc((v) => !v)}
          >
            <ArrowUpDown className="h-4 w-4" /> Name {sortAsc ? "A–Z" : "Z–A"}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>License</TableHead>
                <TableHead>Subscription</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead>Account</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paged.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">
                    {c.name}
                    <div className="text-xs text-muted-foreground">
                      {[c.businessName, c.code].filter(Boolean).join(" · ")}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {c.contact || "—"}
                    <div className="text-muted-foreground">{c.email}</div>
                  </TableCell>
                  <TableCell>{c.plan || "—"}</TableCell>
                  <TableCell>
                    <StatusBadge status={c.licenseStatus} />
                    <div className="text-[11px] text-muted-foreground mt-1 font-mono">
                      {c.licenseKey}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <StatusBadge status={c.subscriptionStatus} />
                    <div className="text-muted-foreground mt-1">
                      {dateLabel(c.subscriptionStart)} → {dateLabel(c.subscriptionExpiry)}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {c.commissionStructure || "—"}
                    <div className="text-muted-foreground">{c.commissionPct}%</div>
                  </TableCell>
                  <TableCell className="text-right">{inr(c.outstanding)}</TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`View ${c.name}`}
                      onClick={() => openView(c)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => openEdit(c)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!paged.length && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-sm text-muted-foreground py-8">
                    {isLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading customers…
                      </span>
                    ) : rows.length ? (
                      "No customers match the current filters."
                    ) : (
                      "No customers yet. Use New Customer to onboard your first one."
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
          <div className="text-xs text-muted-foreground">
            Showing {paged.length} of {filtered.length} customers
          </div>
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
            <span className="text-xs text-muted-foreground">
              Page {current} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={current >= pageCount}
              onClick={() => setPage(current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </DataCard>

      <Dialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialog.mode === "add"
                ? "Onboard New Customer"
                : dialog.mode === "edit"
                  ? "Edit Customer"
                  : form.name}
            </DialogTitle>
          </DialogHeader>

          {readOnly ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <Info k="Customer ID" v={form.code} />
              <Info k="Customer Name" v={form.name} />
              <Info k="Business Name" v={form.businessName} />
              <Info k="Contact Number" v={form.contact} />
              <Info k="Email" v={form.email} />
              <Info k="Address" v={form.address} />
              <Info k="GSTIN" v={form.gstin} />
              <Info k="Business Reg. Number" v={form.regNumber} />
              <Info k="Assigned Plan" v={form.plan} />
              <Info k="License Key" v={form.licenseKey} />
              <Info k="License Status" v={form.licenseStatus} />
              <Info k="Subscription Start" v={dateLabel(form.subscriptionStart)} />
              <Info k="Subscription Expiry" v={dateLabel(form.subscriptionExpiry)} />
              <Info k="Subscription Status" v={form.subscriptionStatus} />
              <Info
                k="Commission"
                v={`${form.commissionStructure || "—"} · ${form.commissionPct}%`}
              />
              <Info k="Remaining Days" v={remainingText(form.subscriptionExpiry)} />
              <Info k="Credit Limit" v={inr(form.creditLimit)} />
              <Info k="Outstanding" v={inr(form.outstanding)} />
              <Info k="Parent / Dealer Mapping" v={form.parentMapping} />
              <Info k="Account Status" v={form.status} />
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="text-sm font-semibold mb-2">Customer Details</div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Customer name *</Label>
                    <Input
                      className="h-11 rounded-xl"
                      value={form.name}
                      onChange={(e) => set("name", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Business name</Label>
                    <Input
                      className="h-11 rounded-xl"
                      value={form.businessName}
                      onChange={(e) => set("businessName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Contact number *</Label>
                    <Input
                      className="h-11 rounded-xl"
                      value={form.contact}
                      onChange={(e) => set("contact", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      className="h-11 rounded-xl"
                      value={form.email}
                      onChange={(e) => set("email", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Address</Label>
                    <Textarea
                      rows={2}
                      className="rounded-xl"
                      value={form.address}
                      onChange={(e) => set("address", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Business Registration & GST</div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>GSTIN</Label>
                    <Input
                      className="h-11 rounded-xl"
                      value={form.gstin}
                      onChange={(e) => set("gstin", e.target.value.toUpperCase())}
                      placeholder="29AACCA1234K1ZP"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Business registration number</Label>
                    <Input
                      className="h-11 rounded-xl"
                      value={form.regNumber}
                      onChange={(e) => set("regNumber", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">License & Subscription</div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Tariff plan</Label>
                    <Select
                      value={form.plan}
                      onValueChange={(v) => {
                        const p = tariffPlans.find((t) => t.name === v);
                        setForm((f) => ({
                          ...f,
                          plan: v,
                          commissionPct: p?.commissionPct ?? f.commissionPct,
                        }));
                      }}
                    >
                      <SelectTrigger className="h-11 rounded-xl">
                        <SelectValue placeholder="Select plan" />
                      </SelectTrigger>
                      <SelectContent>
                        {tariffPlans.map((p) => (
                          <SelectItem key={p.name} value={p.name}>
                            {p.name} · {inr(p.price)}/yr
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>License key</Label>
                    <Input
                      className="h-11 rounded-xl font-mono"
                      value={form.licenseKey}
                      onChange={(e) => set("licenseKey", e.target.value)}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>License status</Label>
                    <Select
                      value={form.licenseStatus}
                      onValueChange={(v) =>
                        set("licenseStatus", v as DealerCustomerRecord["licenseStatus"])
                      }
                    >
                      <SelectTrigger className="h-11 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Expiring Soon">Expiring Soon</SelectItem>
                        <SelectItem value="Expired">Expired</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Subscription start</Label>
                    <Input
                      type="date"
                      className="h-11 rounded-xl"
                      value={form.subscriptionStart}
                      onChange={(e) => set("subscriptionStart", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Subscription expiry</Label>
                    <Input
                      type="date"
                      className="h-11 rounded-xl"
                      value={form.subscriptionExpiry}
                      onChange={(e) => set("subscriptionExpiry", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Subscription status</Label>
                    <Select
                      value={form.subscriptionStatus}
                      onValueChange={(v) =>
                        set("subscriptionStatus", v as DealerCustomerRecord["subscriptionStatus"])
                      }
                    >
                      <SelectTrigger className="h-11 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["Active", "Trial", "Expiring Soon", "Expired", "Cancelled"].map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Commission & Account</div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Commission structure</Label>
                    <Select
                      value={form.commissionStructure}
                      onValueChange={(v) => set("commissionStructure", v)}
                    >
                      <SelectTrigger className="h-11 rounded-xl">
                        <SelectValue placeholder="Select structure" />
                      </SelectTrigger>
                      <SelectContent>
                        {commissionStructures.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Commission %</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      className="h-11 rounded-xl"
                      value={form.commissionPct}
                      onChange={(e) => set("commissionPct", Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Credit limit (₹)</Label>
                    <Input
                      type="number"
                      min={0}
                      className="h-11 rounded-xl"
                      value={form.creditLimit}
                      onChange={(e) => set("creditLimit", Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Parent / dealer mapping</Label>
                    <Input
                      className="h-11 rounded-xl"
                      value={form.parentMapping}
                      onChange={(e) => set("parentMapping", e.target.value)}
                      placeholder={directMapping}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Account status</Label>
                    <Select
                      value={form.status}
                      onValueChange={(v) => set("status", v as DealerCustomerRecord["status"])}
                    >
                      <SelectTrigger className="h-11 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            {readOnly ? (
              <>
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => setDialog({ open: false, mode: "view" })}
                >
                  Close
                </Button>
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => setConfirm({ open: true, action: "renew" })}
                >
                  Renew License
                </Button>
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => setConfirm({ open: true, action: "upgrade" })}
                >
                  Upgrade Plan
                </Button>
                <Button
                  className="rounded-full bg-gradient-primary text-primary-foreground"
                  onClick={() => setDialog({ open: true, mode: "edit" })}
                >
                  Edit
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="rounded-full"
                  disabled={saving}
                  onClick={() => setDialog({ open: false, mode: "add" })}
                >
                  Cancel
                </Button>
                <Button
                  className="rounded-full bg-gradient-primary text-primary-foreground"
                  disabled={saving}
                  onClick={save}
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
                  {dialog.mode === "edit" ? "Save changes" : "Onboard customer"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Renew / Upgrade confirmation */}
      <Dialog open={confirm.open} onOpenChange={(o) => setConfirm((c) => ({ ...c, open: o }))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirm.action === "renew" ? "Renew license" : "Upgrade plan"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {confirm.action === "renew"
              ? `Renew ${form.name}'s ${form.plan || "current"} license${form.licenseKey ? ` (${form.licenseKey})` : ""} for another 12 months?`
              : `Upgrade ${form.name} from ${form.plan || "the current plan"} to the next tariff plan? The commission % updates to the new plan's rate.`}
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              disabled={saving}
              onClick={() => setConfirm((c) => ({ ...c, open: false }))}
            >
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              disabled={saving}
              onClick={renewOrUpgrade}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
