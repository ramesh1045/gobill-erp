/**
 * Vendor Management — /dashboard/user/vendors
 *
 * Lightweight vendor directory for the logged-in customer's own company.
 * Aggregates the existing tenant-scoped vendor portal data (purchase orders,
 * deliveries, payments) per vendor — no new data systems are created.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, ChevronDown, ChevronUp, Loader2, Mail, Phone, Search } from "lucide-react";
import { DataCard, ExportMenu, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  deliveryStatusLabel,
  paymentStatusLabel,
  poStatusLabel,
  useVendorPortal,
} from "@/lib/vendor-portal-data";
import { userCompany } from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/vendors")({
  head: () => ({
    meta: [{ title: "Vendors — GoBill ERP" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  component: VendorsPage,
});

/** Contact details per vendor (demo directory for the user's own company). */
const VENDOR_CONTACTS: Record<
  string,
  { contact: string; email: string; phone: string; city: string }
> = {
  "Acme Traders": {
    contact: "R. Sharma",
    email: "sales@acmetraders.in",
    phone: "+91 98220 11223",
    city: "Chennai",
  },
  "Nova Supplies": {
    contact: "S. Patel",
    email: "orders@novasupplies.in",
    phone: "+91 98765 90908",
    city: "Mumbai",
  },
  "Globex Materials": {
    contact: "M. Iyer",
    email: "support@globex.in",
    phone: "+91 90040 77889",
    city: "Bengaluru",
  },
  "Kraft Industries": {
    contact: "V. Rao",
    email: "hello@kraftind.in",
    phone: "+91 99400 33445",
    city: "Hyderabad",
  },
  "Sunrise Traders": {
    contact: "A. Singh",
    email: "care@sunrisetraders.in",
    phone: "+91 98110 55667",
    city: "Delhi",
  },
};

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function vendorId(name: string) {
  return (
    "VEN-" +
    name
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, 4)
      .padEnd(4, "X")
  );
}

function VendorsPage() {
  const { pos, deliveries, payments } = useVendorPortal();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading] = useState(false);

  const vendors = useMemo(() => {
    const names = Array.from(
      new Set([
        ...pos.map((p) => p.vendor),
        ...payments.map((p) => p.vendor),
        ...deliveries.map((d) => d.vendor),
      ]),
    );
    return names.map((name) => {
      const vpos = pos.filter((p) => p.vendor === name);
      const vpays = payments.filter((p) => p.vendor === name);
      const vdels = deliveries.filter((d) => d.vendor === name);
      const pendingPayment = vpays.reduce((s, p) => s + (p.amount - p.paid), 0);
      const activeDel = vdels.find((d) => d.status === "in_transit" || d.status === "delayed");
      const deliveryStatus = activeDel
        ? activeDel.status
        : vdels.some((d) => d.status === "scheduled")
          ? "scheduled"
          : vdels.length
            ? "delivered"
            : null;
      const hasPending = vpos.some((p) => p.status === "pending") || pendingPayment > 0;
      return {
        id: vendorId(name),
        name,
        contact: VENDOR_CONTACTS[name] ?? { contact: "—", email: "—", phone: "—", city: "—" },
        pos: vpos,
        payments: vpays,
        deliveries: vdels,
        poCount: vpos.length,
        poValue: vpos.reduce((s, p) => s + p.amount, 0),
        pendingPayment,
        deliveryStatus,
        status: hasPending ? "pending" : "clear",
      };
    });
  }, [pos, deliveries, payments]);

  const filtered = useMemo(
    () =>
      vendors.filter((v) => {
        const q = search.toLowerCase();
        const matchQ =
          v.name.toLowerCase().includes(q) ||
          v.id.toLowerCase().includes(q) ||
          v.contact.email.toLowerCase().includes(q) ||
          v.contact.city.toLowerCase().includes(q);
        const matchS = status === "all" || v.status === status;
        return matchQ && matchS;
      }),
    [vendors, search, status],
  );

  const totals = useMemo(
    () => ({
      count: vendors.length,
      pos: vendors.reduce((s, v) => s + v.poCount, 0),
      pending: vendors.reduce((s, v) => s + v.pendingPayment, 0),
      inTransit: vendors.filter(
        (v) => v.deliveryStatus === "in_transit" || v.deliveryStatus === "delayed",
      ).length,
    }),
    [vendors],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendors"
        subtitle={`${userCompany.name} (${userCompany.code}) · supplier directory, orders, payments & deliveries`}
        actions={
          <ExportMenu
            name="Vendors"
            rows={() =>
              filtered.map((v) => ({
                "Vendor ID": v.id,
                "Vendor Name": v.name,
                Contact: v.contact.contact,
                Email: v.contact.email,
                Phone: v.contact.phone,
                City: v.contact.city,
                "Purchase Orders": v.poCount,
                "Order Value": v.poValue,
                "Pending Payment": v.pendingPayment,
                "Delivery Status": v.deliveryStatus ? deliveryStatusLabel[v.deliveryStatus] : "—",
              }))
            }
          />
        }
      />

      <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Vendors" value={String(totals.count)} i={0} />
        <KpiCard label="Purchase orders" value={String(totals.pos)} i={1} />
        <KpiCard label="Pending payments" value={inr(totals.pending)} i={2} />
        <KpiCard label="Active deliveries" value={String(totals.inTransit)} i={3} />
      </div>

      <DataCard>
        <div className="p-5 flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search vendors..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-44 h-10 rounded-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="clear">Clear</SelectItem>
            </SelectContent>
          </Select>
          <div className="text-sm text-muted-foreground sm:ml-auto">
            {filtered.length} of {vendors.length}
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-muted-foreground text-sm">
            <Loader2 className="h-5 w-5 animate-spin inline mr-2" />
            Loading vendors…
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Building2 className="h-8 w-8 mx-auto text-muted-foreground/50 mb-3" />
            <div className="text-sm font-medium">No vendors found</div>
            <div className="text-xs text-muted-foreground mt-1">
              Try a different search or status filter.
            </div>
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((v) => {
              const open = expanded === v.id;
              return (
                <div key={v.id}>
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : v.id)}
                    className="w-full text-left px-5 py-4 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                        <Building2 className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-5 items-center">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{v.name}</div>
                          <div className="text-xs text-muted-foreground font-mono">{v.id}</div>
                        </div>
                        <div className="text-sm min-w-0">
                          <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                            <Mail className="h-3.5 w-3.5 shrink-0" /> {v.contact.email}
                          </div>
                          <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                            <Phone className="h-3.5 w-3.5 shrink-0" /> {v.contact.phone}
                          </div>
                        </div>
                        <div className="text-sm">
                          <div className="font-medium">{v.poCount} orders</div>
                          <div className="text-xs text-muted-foreground">{inr(v.poValue)}</div>
                        </div>
                        <div className="text-sm">
                          <div
                            className={`font-medium ${v.pendingPayment > 0 ? "text-destructive" : ""}`}
                          >
                            {inr(v.pendingPayment)}
                          </div>
                          <div className="text-xs text-muted-foreground">pending payment</div>
                        </div>
                        <div className="flex items-center gap-2 lg:justify-end">
                          {v.deliveryStatus ? (
                            <StatusBadge status={deliveryStatusLabel[v.deliveryStatus]} />
                          ) : (
                            <span className="text-xs text-muted-foreground">No deliveries</span>
                          )}
                          {open ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                    </div>
                  </button>

                  {open && (
                    <div className="px-5 pb-5 pt-1 grid gap-4 md:grid-cols-3">
                      <div className="rounded-xl border p-4">
                        <div className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                          Contact
                        </div>
                        <div className="text-sm space-y-1">
                          <div className="font-medium">{v.contact.contact}</div>
                          <div className="text-muted-foreground">{v.contact.email}</div>
                          <div className="text-muted-foreground">{v.contact.phone}</div>
                          <div className="text-muted-foreground">{v.contact.city}</div>
                        </div>
                      </div>
                      <div className="rounded-xl border p-4">
                        <div className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                          Purchase Orders
                        </div>
                        {v.pos.length === 0 ? (
                          <div className="text-sm text-muted-foreground">No purchase orders.</div>
                        ) : (
                          <div className="text-sm space-y-1.5">
                            {v.pos.map((p) => (
                              <div key={p.id} className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs">{p.reference}</span>
                                <span className="flex items-center gap-2">
                                  <span>{inr(p.amount)}</span>
                                  <StatusBadge status={poStatusLabel[p.status]} />
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="rounded-xl border p-4">
                        <div className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                          Payments & Deliveries
                        </div>
                        {v.payments.length === 0 && v.deliveries.length === 0 ? (
                          <div className="text-sm text-muted-foreground">
                            No payments or deliveries.
                          </div>
                        ) : (
                          <div className="text-sm space-y-1.5">
                            {v.payments.map((p) => (
                              <div key={p.id} className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs">{p.reference}</span>
                                <span className="flex items-center gap-2">
                                  <span>{inr(p.amount - p.paid)} due</span>
                                  <StatusBadge status={paymentStatusLabel[p.status]} />
                                </span>
                              </div>
                            ))}
                            {v.deliveries.map((d) => (
                              <div key={d.id} className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs">{d.tracking}</span>
                                <StatusBadge status={deliveryStatusLabel[d.status]} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DataCard>
    </div>
  );
}
