import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Truck, Check } from "lucide-react";
import {
  useVendorPortal,
  deliveryStatusLabel,
  type DeliveryStatus,
} from "@/lib/vendor-portal-data";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";

export const Route = createFileRoute("/app/vendor-delivery")({
  head: () => ({
    meta: [{ title: "Vendor Portal — Delivery" }, { name: "robots", content: "noindex" }],
  }),
  component: VendorDeliveryPage,
});

const TONE: Record<DeliveryStatus, string> = {
  scheduled: "Pending",
  in_transit: "Active",
  delivered: "Paid",
  delayed: "Overdue",
  cancelled: "Draft",
};

const deliveryFields: FieldDef[] = [
  {
    name: "po_reference",
    label: "PO reference",
    type: "text",
    required: true,
    placeholder: "PO-2026-007",
  },
  { name: "vendor", label: "Vendor", type: "text", required: true },
  { name: "scheduled_date", label: "Scheduled date", type: "date", required: true },
  { name: "driver", label: "Driver", type: "text" },
  { name: "vehicle", label: "Vehicle", type: "text", placeholder: "TN-01-AB-1234" },
  { name: "tracking", label: "Tracking no.", type: "text", placeholder: "auto-generated" },
];

const VALID: DeliveryStatus[] = ["scheduled", "in_transit", "delivered", "delayed", "cancelled"];

function VendorDeliveryPage() {
  const { deliveries, confirmDelivery, updateDeliveryStatus, addDelivery } = useVendorPortal();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | DeliveryStatus>("all");

  const filtered = useMemo(
    () =>
      deliveries.filter((d) => {
        if (status !== "all" && d.status !== status) return false;
        const q = search.toLowerCase();
        if (
          q &&
          !(d.po_reference + d.vendor + d.tracking + d.vehicle + d.driver).toLowerCase().includes(q)
        )
          return false;
        return true;
      }),
    [deliveries, search, status],
  );

  const kpis = {
    scheduled: deliveries.filter((d) => d.status === "scheduled").length,
    in_transit: deliveries.filter((d) => d.status === "in_transit").length,
    delivered: deliveries.filter((d) => d.status === "delivered").length,
    delayed: deliveries.filter((d) => d.status === "delayed").length,
  };

  const upcoming = deliveries.filter((d) => d.status === "scheduled" || d.status === "in_transit");
  const history = deliveries.filter((d) => d.status === "delivered" || d.status === "cancelled");

  const changeStatus = (id: string, next: string) => {
    if (!VALID.includes(next as DeliveryStatus)) {
      toast.error("Invalid delivery status");
      return;
    }
    updateDeliveryStatus(id, next as DeliveryStatus);
    toast.success(`Status updated to ${deliveryStatusLabel[next as DeliveryStatus]}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Delivery"
        subtitle="Schedule, track and confirm vendor deliveries."
        newLabel="Schedule Delivery"
        onNew={() => setCreating(true)}
        exportRows={() =>
          deliveries.map((d) => ({
            PO: d.po_reference,
            Vendor: d.vendor,
            Scheduled: d.scheduled_date,
            Delivered: d.delivered_date ?? "",
            Driver: d.driver,
            Vehicle: d.vehicle,
            Tracking: d.tracking,
            Status: deliveryStatusLabel[d.status],
          }))
        }
      />

      <CrudDialog
        open={creating}
        onOpenChange={setCreating}
        title="Schedule delivery"
        fields={deliveryFields}
        initial={{ scheduled_date: new Date().toISOString().slice(0, 10) }}
        onSubmit={(v) => {
          if (!v.po_reference || !v.vendor) {
            toast.error("PO reference and vendor are required");
            return;
          }
          addDelivery({
            id: crypto.randomUUID(),
            po_reference: String(v.po_reference),
            vendor: String(v.vendor),
            scheduled_date: String(v.scheduled_date ?? new Date().toISOString().slice(0, 10)),
            delivered_date: null,
            driver: String(v.driver ?? "—"),
            vehicle: String(v.vehicle ?? "—"),
            status: "scheduled",
            tracking: String(v.tracking ?? `TRK-${Math.floor(1000 + Math.random() * 9000)}`),
          });
          setCreating(false);
          toast.success("Delivery scheduled");
        }}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Scheduled" value={String(kpis.scheduled)} i={0} />
        <KpiCard label="In transit" value={String(kpis.in_transit)} i={1} />
        <KpiCard label="Delivered" value={String(kpis.delivered)} i={2} />
        <KpiCard label="Delayed" value={String(kpis.delayed)} i={3} />
      </div>

      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="text-sm font-semibold">Upcoming schedule & tracking</div>
          <div className="relative flex-1 min-w-[220px] max-w-md ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search PO, vendor, vehicle, tracking..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={(v) => setStatus(v as "all" | DeliveryStatus)}>
            <SelectTrigger className="h-10 w-[160px] rounded-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {VALID.map((s) => (
                <SelectItem key={s} value={s}>
                  {deliveryStatusLabel[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PO</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Scheduled</TableHead>
              <TableHead>Delivered</TableHead>
              <TableHead>Driver / Vehicle</TableHead>
              <TableHead>Tracking</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(filtered.length === 0
              ? []
              : filtered.filter((d) => upcoming.includes(d) || filtered.length > 0)
            ).length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-sm text-muted-foreground">
                  No deliveries match the filters.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono text-xs">{d.po_reference}</TableCell>
                  <TableCell className="font-medium">{d.vendor}</TableCell>
                  <TableCell className="text-sm">{d.scheduled_date}</TableCell>
                  <TableCell className="text-sm">{d.delivered_date ?? "—"}</TableCell>
                  <TableCell className="text-sm">
                    {d.driver} · <span className="font-mono">{d.vehicle}</span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{d.tracking}</TableCell>
                  <TableCell>
                    <StatusBadge status={TONE[d.status]} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Select value={d.status} onValueChange={(v) => changeStatus(d.id, v)}>
                      <SelectTrigger className="h-8 w-[130px] rounded-full inline-flex">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {VALID.map((s) => (
                          <SelectItem key={s} value={s}>
                            {deliveryStatusLabel[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {d.status !== "delivered" && d.status !== "cancelled" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-1 rounded-full text-success"
                        onClick={() => {
                          confirmDelivery(d.id);
                          toast.success(`Delivery ${d.tracking} confirmed`);
                        }}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Confirm
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </DataCard>

      <DataCard>
        <div className="p-5 flex items-center gap-2 text-sm font-semibold">
          <Truck className="h-4 w-4" />
          Delivery history
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PO</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Delivered</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Tracking</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6 text-sm text-muted-foreground">
                  No delivery history yet.
                </TableCell>
              </TableRow>
            )}
            {history.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="font-mono text-xs">{d.po_reference}</TableCell>
                <TableCell className="font-medium">{d.vendor}</TableCell>
                <TableCell className="text-sm">{d.delivered_date ?? "—"}</TableCell>
                <TableCell className="text-sm">{d.driver}</TableCell>
                <TableCell className="font-mono text-xs">{d.tracking}</TableCell>
                <TableCell>
                  <StatusBadge status={TONE[d.status]} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}
