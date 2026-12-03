/**
 * Dealer Add-ons & Provisioning — /dashboard/dealer/provisioning
 *
 * Add-on catalog, customer add-on requests and SAFE demo file uploads.
 * Uploaded files are never read, executed or run as SQL — only their metadata
 * (name, size) is recorded locally so the flow is ready for a future
 * provisioning API.
 */
import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search, Upload } from "lucide-react";
import { inr } from "@/lib/dealer-dashboard-data";
import {
  addonCatalog,
  addonRequests,
  dealerCustomerRecords,
  provisioningUploads,
  type AddonRequest,
  type ProvisioningUpload,
} from "@/lib/dealer-portal-data";

export const Route = createFileRoute("/dashboard/dealer/provisioning")({
  head: () => ({
    meta: [
      { title: "Add-ons & Provisioning — GoBill ERP" },
      {
        name: "description",
        content: "Dealer add-on catalog, customer add-on requests and demo provisioning uploads.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerProvisioningPage,
});

const today = "01 Sep 2026";

function DealerProvisioningPage() {
  const [requests, setRequests] = useState<AddonRequest[]>(addonRequests);
  const [uploads, setUploads] = useState<ProvisioningUpload[]>(provisioningUploads);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [reqOpen, setReqOpen] = useState(false);
  const [upOpen, setUpOpen] = useState(false);
  const [customer, setCustomer] = useState("");
  const [addon, setAddon] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const authorized = addonCatalog.filter((a) => a.authorized);

  const filteredUploads = useMemo(
    () =>
      uploads.filter((u) => {
        const hay = `${u.customer} ${u.addon} ${u.fileName} ${u.id}`.toLowerCase();
        if (q.trim() && !hay.includes(q.trim().toLowerCase())) return false;
        if (statusFilter !== "all" && u.status !== statusFilter) return false;
        return true;
      }),
    [uploads, q, statusFilter],
  );

  const resetForm = () => {
    setCustomer("");
    setAddon("");
    setNotes("");
    setFile(null);
  };

  const submitRequest = () => {
    if (!customer) {
      toast.error("Select a customer");
      return;
    }
    if (!addon) {
      toast.error("Select an add-on");
      return;
    }
    setRequests((prev) => [
      { id: `AR-${4500 + prev.length}`, customer, addon, requestedOn: today, status: "Pending" },
      ...prev,
    ]);
    toast.success("Add-on request submitted (demo)");
    setReqOpen(false);
    resetForm();
  };

  const submitUpload = () => {
    if (!customer) {
      toast.error("Select a customer");
      return;
    }
    if (!addon) {
      toast.error("Select an add-on");
      return;
    }
    if (!file) {
      toast.error("Choose a file to upload");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("File must be 20 MB or smaller");
      return;
    }
    const version = addonCatalog.find((a) => a.name === addon)?.version ?? "1.0.0";
    const id = `PV-${9100 + uploads.length}`;
    setUploads((prev) => [
      {
        id,
        customer,
        addon,
        fileName: file.name,
        version,
        uploadDate: today,
        status: "Pending",
        uploadedBy: "Anand Rao",
        notes: notes || "Queued for review — file stored, never executed.",
      },
      ...prev,
    ]);
    toast.success("File queued for provisioning review (demo — nothing is executed)");
    setUpOpen(false);
    resetForm();
    if (fileRef.current) fileRef.current.value = "";
    // Demo lifecycle: Pending -> Processing -> Completed
    setTimeout(
      () => setUploads((p) => p.map((u) => (u.id === id ? { ...u, status: "Processing" } : u))),
      1500,
    );
    setTimeout(
      () =>
        setUploads((p) =>
          p.map((u) =>
            u.id === id ? { ...u, status: "Completed", notes: "Provisioned (demo)." } : u,
          ),
        ),
      4000,
    );
  };

  const pending = uploads.filter((u) => u.status === "Pending" || u.status === "Processing").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add-ons & Provisioning"
        subtitle="Request add-ons for your customers and submit provisioning files for review."
        actions={
          <>
            <Button
              variant="outline"
              className="rounded-full h-10"
              onClick={() => {
                resetForm();
                setReqOpen(true);
              }}
            >
              New Add-on Request
            </Button>
            <Button
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={() => {
                resetForm();
                setUpOpen(true);
              }}
            >
              <Upload className="h-4 w-4" /> Upload File
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Authorized Add-ons" value={String(authorized.length)} i={0} />
        <KpiCard
          label="Active Installs"
          value={String(authorized.reduce((s, a) => s + a.activeInstalls, 0))}
          i={1}
        />
        <KpiCard label="Pending Provisioning" value={String(pending)} trend="down" i={2} />
        <KpiCard
          label="Open Requests"
          value={String(requests.filter((r) => r.status === "Pending").length)}
          trend="down"
          i={3}
        />
      </div>

      {/* Catalog */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {addonCatalog.map((a) => (
          <DataCard key={a.id} className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{a.name}</div>
                <div className="text-xs text-muted-foreground">
                  {a.category} · v{a.version}
                </div>
              </div>
              <StatusBadge status={a.authorized ? "Active" : "Restricted"} />
            </div>
            <p className="text-sm text-muted-foreground">{a.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {a.compatiblePlans.map((p) => (
                <Badge key={p} variant="secondary" className="rounded-full text-[11px]">
                  {p}
                </Badge>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1">
              <div className="text-sm font-semibold">{inr(a.price)}</div>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                disabled={!a.authorized}
                onClick={() => {
                  resetForm();
                  setAddon(a.name);
                  setReqOpen(true);
                }}
              >
                {a.authorized ? "Request" : "Not authorized"}
              </Button>
            </div>
          </DataCard>
        ))}
      </div>

      {/* Requests */}
      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Add-on Requests</div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Add-on</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.id}</TableCell>
                  <TableCell>{r.customer}</TableCell>
                  <TableCell>{r.addon}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{r.requestedOn}</TableCell>
                  <TableCell>
                    <StatusBadge status={r.status} />
                  </TableCell>
                </TableRow>
              ))}
              {!requests.length && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                    No add-on requests yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DataCard>

      {/* Upload history */}
      <DataCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="text-sm font-semibold mr-auto">Upload History</div>
          <div className="relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search uploads"
              className="pl-9 h-10 rounded-full"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-10 rounded-full w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {["all", "Pending", "Processing", "Completed", "Failed"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s === "all" ? "All statuses" : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Upload ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Add-on</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUploads.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.id}</TableCell>
                  <TableCell>{u.customer}</TableCell>
                  <TableCell>{u.addon}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {u.fileName}
                    <div className="text-muted-foreground">v{u.version}</div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{u.uploadDate}</TableCell>
                  <TableCell>
                    <StatusBadge status={u.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[240px]">
                    {u.notes}
                  </TableCell>
                </TableRow>
              ))}
              {!filteredUploads.length && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                    No uploads match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">
          Files are stored for review only. GoBill never executes uploaded scripts or runs database
          provisioning from the dealer console.
        </p>
      </DataCard>

      {/* Request dialog */}
      <Dialog open={reqOpen} onOpenChange={setReqOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Add-on Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <CustomerSelect value={customer} onChange={setCustomer} />
            <AddonSelect value={addon} onChange={setAddon} />
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                rows={3}
                className="rounded-xl"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setReqOpen(false)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={submitRequest}
            >
              Submit request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload dialog */}
      <Dialog open={upOpen} onOpenChange={setUpOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Provisioning File</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <CustomerSelect value={customer} onChange={setCustomer} />
            <AddonSelect value={addon} onChange={setAddon} />
            <div className="space-y-2">
              <Label>File (max 20 MB)</Label>
              <Input
                ref={fileRef}
                type="file"
                className="h-11 rounded-xl"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {file && (
                <p className="text-xs text-muted-foreground">
                  {file.name} · {(file.size / 1024).toFixed(0)} KB
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                className="rounded-xl"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              The file is recorded for review only — it is never opened, executed or applied to a
              database.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setUpOpen(false)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={submitUpload}
            >
              Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CustomerSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>Customer *</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-11 rounded-xl">
          <SelectValue placeholder="Select customer" />
        </SelectTrigger>
        <SelectContent>
          {dealerCustomerRecords.map((c) => (
            <SelectItem key={c.id} value={c.name}>
              {c.name} · {c.plan}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function AddonSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>Add-on *</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-11 rounded-xl">
          <SelectValue placeholder="Select add-on" />
        </SelectTrigger>
        <SelectContent>
          {addonCatalog
            .filter((a) => a.authorized)
            .map((a) => (
              <SelectItem key={a.id} value={a.name}>
                {a.name} · v{a.version}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </div>
  );
}
