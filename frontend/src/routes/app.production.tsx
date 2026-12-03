import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  Factory,
  Workflow,
  Cog,
  Package,
  ClipboardList,
  Boxes,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/app/production")({
  head: () => ({
    meta: [{ title: "Production — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: Production,
});

// ---------- Types ----------
const STATUSES = ["Planned", "In Progress", "Completed", "On Hold", "Cancelled"] as const;
type PStatus = (typeof STATUSES)[number];

type ProductionOrder = {
  id: string;
  order_no: string;
  product: string;
  qty: number;
  status: PStatus;
  start_date: string;
  end_date: string;
  team: string;
  notes?: string | null;
};
type Bom = {
  id: string;
  product: string;
  version: string;
  material: string;
  qty_per_unit: number;
  uom: string;
  notes?: string | null;
};
type RawMaterial = {
  id: string;
  name: string;
  uom: string;
  available: number;
  required: number;
  reorder: number;
};
type WorkOrder = {
  id: string;
  wo_no: string;
  production_order: string;
  operation: string;
  assigned_to: string;
  status: PStatus;
  due: string;
};
type PlanRow = {
  id: string;
  product: string;
  target_qty: number;
  start_date: string;
  end_date: string;
  team: string;
  status: PStatus;
};
type FinishedGood = {
  id: string;
  product: string;
  qty: number;
  quality: "Passed" | "Rejected" | "Pending";
  date: string;
  batch: string;
};

// ---------- Seed demo data ----------
const seedOrders: ProductionOrder[] = [
  {
    id: "1",
    order_no: "PO-1001",
    product: "Bearing Assembly A",
    qty: 200,
    status: "In Progress",
    start_date: "2026-07-20",
    end_date: "2026-07-28",
    team: "Line 1",
  },
  {
    id: "2",
    order_no: "PO-1002",
    product: "Gear Housing GH-12",
    qty: 120,
    status: "Planned",
    start_date: "2026-07-25",
    end_date: "2026-08-02",
    team: "Line 2",
  },
  {
    id: "3",
    order_no: "PO-1003",
    product: "Motor Coil MC-9",
    qty: 80,
    status: "Completed",
    start_date: "2026-07-10",
    end_date: "2026-07-19",
    team: "Line 1",
  },
];
const seedBoms: Bom[] = [
  {
    id: "b1",
    product: "Bearing Assembly A",
    version: "v1.2",
    material: "Steel Ring 22mm",
    qty_per_unit: 2,
    uom: "pcs",
  },
  {
    id: "b2",
    product: "Bearing Assembly A",
    version: "v1.2",
    material: "Grease Pack",
    qty_per_unit: 0.05,
    uom: "kg",
  },
  {
    id: "b3",
    product: "Gear Housing GH-12",
    version: "v1.0",
    material: "Aluminium Block",
    qty_per_unit: 1,
    uom: "pcs",
  },
];
const seedRaw: RawMaterial[] = [
  { id: "r1", name: "Steel Ring 22mm", uom: "pcs", available: 800, required: 400, reorder: 200 },
  { id: "r2", name: "Grease Pack", uom: "kg", available: 12, required: 10, reorder: 5 },
  { id: "r3", name: "Aluminium Block", uom: "pcs", available: 60, required: 120, reorder: 40 },
];
const seedWork: WorkOrder[] = [
  {
    id: "w1",
    wo_no: "WO-501",
    production_order: "PO-1001",
    operation: "Assembly",
    assigned_to: "Ravi K.",
    status: "In Progress",
    due: "2026-07-26",
  },
  {
    id: "w2",
    wo_no: "WO-502",
    production_order: "PO-1001",
    operation: "QC Check",
    assigned_to: "Meera S.",
    status: "Planned",
    due: "2026-07-27",
  },
];
const seedPlan: PlanRow[] = [
  {
    id: "p1",
    product: "Bearing Assembly A",
    target_qty: 200,
    start_date: "2026-07-20",
    end_date: "2026-07-28",
    team: "Line 1",
    status: "In Progress",
  },
  {
    id: "p2",
    product: "Gear Housing GH-12",
    target_qty: 120,
    start_date: "2026-07-25",
    end_date: "2026-08-02",
    team: "Line 2",
    status: "Planned",
  },
];
const seedFg: FinishedGood[] = [
  {
    id: "f1",
    product: "Motor Coil MC-9",
    qty: 80,
    quality: "Passed",
    date: "2026-07-19",
    batch: "B-0719-A",
  },
];

// ---------- Helpers ----------
function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function StatusChip({ s }: { s: PStatus }) {
  const map: Record<PStatus, string> = {
    Planned: "bg-muted text-muted-foreground",
    "In Progress": "bg-primary/15 text-primary",
    Completed: "bg-success/15 text-success",
    "On Hold": "bg-warning/15 text-warning",
    Cancelled: "bg-destructive/15 text-destructive",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${map[s]}`}
    >
      {s}
    </span>
  );
}

// ---------- Main ----------
function Production() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Production"
        subtitle="Orders, BOM, raw materials, work orders and finished goods."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Active orders" value="2" delta="+1" trend="up" i={0} />
        <KpiCard label="Work orders" value="2" i={1} />
        <KpiCard label="Raw materials" value="3" i={2} />
        <KpiCard label="Finished goods" value="80 units" i={3} />
      </div>

      <Tabs defaultValue="orders" className="space-y-4">
        <TabsList className="rounded-full bg-muted/60 p-1 h-auto flex flex-wrap">
          <TabsTrigger value="orders" className="rounded-full gap-1.5">
            <Factory className="h-4 w-4" />
            Production Orders
          </TabsTrigger>
          <TabsTrigger value="bom" className="rounded-full gap-1.5">
            <Workflow className="h-4 w-4" />
            BOM
          </TabsTrigger>
          <TabsTrigger value="raw" className="rounded-full gap-1.5">
            <Boxes className="h-4 w-4" />
            Raw Materials
          </TabsTrigger>
          <TabsTrigger value="work" className="rounded-full gap-1.5">
            <ClipboardList className="h-4 w-4" />
            Work Orders
          </TabsTrigger>
          <TabsTrigger value="plan" className="rounded-full gap-1.5">
            <Cog className="h-4 w-4" />
            Planning
          </TabsTrigger>
          <TabsTrigger value="fg" className="rounded-full gap-1.5">
            <Package className="h-4 w-4" />
            Finished Goods
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <OrdersTab />
        </TabsContent>
        <TabsContent value="bom">
          <BomTab />
        </TabsContent>
        <TabsContent value="raw">
          <RawTab />
        </TabsContent>
        <TabsContent value="work">
          <WorkTab />
        </TabsContent>
        <TabsContent value="plan">
          <PlanTab />
        </TabsContent>
        <TabsContent value="fg">
          <FinishedTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------- Production Orders ----------
function OrdersTab() {
  const [rows, setRows] = useState<ProductionOrder[]>(seedOrders);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductionOrder | null>(null);
  const [viewing, setViewing] = useState<ProductionOrder | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [date, setDate] = useState("");

  const fields: FieldDef[] = [
    { name: "order_no", label: "Order No.", type: "text", required: true, placeholder: "PO-1004" },
    { name: "product", label: "Product", type: "text", required: true },
    { name: "qty", label: "Quantity", type: "number", required: true, step: "1" },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: STATUSES.map((s) => ({ label: s, value: s })),
    },
    { name: "start_date", label: "Start Date", type: "date", required: true },
    { name: "end_date", label: "End Date", type: "date", required: true },
    { name: "team", label: "Assigned Team", type: "text" },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        const q = search.toLowerCase();
        if (q && !(r.order_no + r.product + r.team).toLowerCase().includes(q)) return false;
        if (status !== "all" && r.status !== status) return false;
        if (date && r.start_date > date) return false;
        return true;
      }),
    [rows, search, status, date],
  );

  const submit = async (v: Record<string, unknown>) => {
    const qty = Number(v.qty);
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error("Quantity must be a positive number");
      return;
    }
    const order_no = String(v.order_no ?? "").trim();
    if (!order_no) {
      toast.error("Order number is required");
      return;
    }
    const dup = rows.find(
      (r) => r.order_no.toLowerCase() === order_no.toLowerCase() && r.id !== editing?.id,
    );
    if (dup) {
      toast.error("Duplicate production order number");
      return;
    }
    const row: ProductionOrder = {
      id: editing?.id ?? uid(),
      order_no,
      product: String(v.product ?? ""),
      qty,
      status: (v.status as PStatus) ?? "Planned",
      start_date: String(v.start_date ?? ""),
      end_date: String(v.end_date ?? ""),
      team: String(v.team ?? ""),
      notes: (v.notes as string) ?? null,
    };
    setRows((prev) =>
      editing ? prev.map((p) => (p.id === editing.id ? row : p)) : [row, ...prev],
    );
    toast.success(editing ? "Production order updated" : "Production order created");
    setOpen(false);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search orders..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[160px] rounded-full h-10">
              <SelectValue placeholder="Status" />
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
          <Input
            type="date"
            className="w-[170px] h-10 rounded-full bg-muted/60 border-transparent"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <div className="flex-1" />
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Order
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order No.</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>End</TableHead>
              <TableHead>Team</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-sm text-muted-foreground">
                  No production orders match.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">{r.order_no}</TableCell>
                <TableCell className="font-medium">{r.product}</TableCell>
                <TableCell>{r.qty}</TableCell>
                <TableCell>
                  <StatusChip s={r.status} />
                </TableCell>
                <TableCell className="text-sm">{r.start_date}</TableCell>
                <TableCell className="text-sm">{r.end_date}</TableCell>
                <TableCell className="text-sm">{r.team || "—"}</TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => setViewing(r)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => {
                      if (confirm(`Delete ${r.order_no}?`)) {
                        setRows((p) => p.filter((x) => x.id !== r.id));
                        toast.success("Deleted");
                      }
                    }}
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
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Production Order" : "New Production Order"}
        fields={fields}
        initial={editing ?? { status: "Planned", qty: 1 }}
        onSubmit={submit}
      />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewing?.order_no}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Product</span>
                <span className="font-medium">{viewing.product}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Quantity</span>
                <span>{viewing.qty}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <StatusChip s={viewing.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Start</span>
                <span>{viewing.start_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">End</span>
                <span>{viewing.end_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Team</span>
                <span>{viewing.team || "—"}</span>
              </div>
              {viewing.notes && (
                <div className="pt-2">
                  <div className="text-muted-foreground text-xs mb-1">Notes</div>
                  <div>{viewing.notes}</div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- BOM ----------
function BomTab() {
  const [rows, setRows] = useState<Bom[]>(seedBoms);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Bom | null>(null);
  const [productFilter, setProductFilter] = useState<string>("all");

  const products = useMemo(() => Array.from(new Set(rows.map((r) => r.product))), [rows]);
  const filtered = productFilter === "all" ? rows : rows.filter((r) => r.product === productFilter);

  const fields: FieldDef[] = [
    { name: "product", label: "Product", type: "text", required: true },
    { name: "version", label: "Version", type: "text", required: true, placeholder: "v1.0" },
    { name: "material", label: "Raw Material", type: "text", required: true },
    { name: "qty_per_unit", label: "Qty per unit", type: "number", required: true },
    { name: "uom", label: "UOM", type: "text", required: true, placeholder: "pcs / kg / m" },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  const submit = async (v: Record<string, unknown>) => {
    const q = Number(v.qty_per_unit);
    if (!Number.isFinite(q) || q <= 0) {
      toast.error("Qty per unit must be positive");
      return;
    }
    const row: Bom = {
      id: editing?.id ?? uid(),
      product: String(v.product ?? ""),
      version: String(v.version ?? ""),
      material: String(v.material ?? ""),
      qty_per_unit: q,
      uom: String(v.uom ?? ""),
      notes: (v.notes as string) ?? null,
    };
    setRows((prev) =>
      editing ? prev.map((p) => (p.id === editing.id ? row : p)) : [row, ...prev],
    );
    toast.success(editing ? "BOM updated" : "BOM entry added");
    setOpen(false);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <Select value={productFilter} onValueChange={setProductFilter}>
            <SelectTrigger className="w-[240px] rounded-full h-10">
              <SelectValue placeholder="Product" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All products</SelectItem>
              {products.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex-1" />
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            Add BOM Line
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>Raw Material</TableHead>
              <TableHead>Qty / Unit</TableHead>
              <TableHead>UOM</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                  No BOM entries.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.product}</TableCell>
                <TableCell className="font-mono text-xs">{r.version}</TableCell>
                <TableCell>{r.material}</TableCell>
                <TableCell>{r.qty_per_unit}</TableCell>
                <TableCell>{r.uom}</TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => {
                      if (confirm("Delete BOM line?")) {
                        setRows((p) => p.filter((x) => x.id !== r.id));
                        toast.success("Deleted");
                      }
                    }}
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
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit BOM Entry" : "New BOM Entry"}
        fields={fields}
        initial={editing ?? { qty_per_unit: 1 }}
        onSubmit={submit}
      />
    </>
  );
}

// ---------- Raw Materials ----------
function RawTab() {
  const [rows, setRows] = useState<RawMaterial[]>(seedRaw);
  const [issueOpen, setIssueOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [target, setTarget] = useState<RawMaterial | null>(null);
  const [qty, setQty] = useState("");

  const doIssue = () => {
    const n = Number(qty);
    if (!target || !Number.isFinite(n) || n <= 0) {
      toast.error("Enter a positive quantity");
      return;
    }
    if (n > target.available) {
      toast.error("Cannot issue more than available (prevents negative stock)");
      return;
    }
    setRows((prev) =>
      prev.map((r) => (r.id === target.id ? { ...r, available: r.available - n } : r)),
    );
    toast.success(`Issued ${n} ${target.uom} of ${target.name}`);
    setIssueOpen(false);
    setQty("");
    setTarget(null);
  };
  const doReturn = () => {
    const n = Number(qty);
    if (!target || !Number.isFinite(n) || n <= 0) {
      toast.error("Enter a positive quantity");
      return;
    }
    setRows((prev) =>
      prev.map((r) => (r.id === target.id ? { ...r, available: r.available + n } : r)),
    );
    toast.success(`Returned ${n} ${target.uom} of ${target.name}`);
    setReturnOpen(false);
    setQty("");
    setTarget(null);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="text-sm text-muted-foreground">{rows.length} materials tracked</div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Material</TableHead>
              <TableHead>UOM</TableHead>
              <TableHead>Available</TableHead>
              <TableHead>Required</TableHead>
              <TableHead>Shortfall</TableHead>
              <TableHead>Reorder</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const short = Math.max(0, r.required - r.available);
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>{r.uom}</TableCell>
                  <TableCell className={r.available <= r.reorder ? "text-warning font-medium" : ""}>
                    {r.available}
                  </TableCell>
                  <TableCell>{r.required}</TableCell>
                  <TableCell className={short > 0 ? "text-destructive font-medium" : ""}>
                    {short}
                  </TableCell>
                  <TableCell>{r.reorder}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => {
                        setTarget(r);
                        setQty("");
                        setIssueOpen(true);
                      }}
                    >
                      Issue
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => {
                        setTarget(r);
                        setQty("");
                        setReturnOpen(true);
                      }}
                    >
                      Return
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </DataCard>

      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Issue Material</DialogTitle>
          </DialogHeader>
          <div className="text-sm text-muted-foreground">
            {target?.name} — available {target?.available} {target?.uom}
          </div>
          <Input
            type="number"
            placeholder="Quantity"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIssueOpen(false)}>
              Cancel
            </Button>
            <Button onClick={doIssue} className="bg-gradient-primary text-primary-foreground">
              Issue
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={returnOpen} onOpenChange={setReturnOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Return Material</DialogTitle>
          </DialogHeader>
          <div className="text-sm text-muted-foreground">{target?.name}</div>
          <Input
            type="number"
            placeholder="Quantity"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReturnOpen(false)}>
              Cancel
            </Button>
            <Button onClick={doReturn} className="bg-gradient-primary text-primary-foreground">
              Return
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- Work Orders ----------
function WorkTab() {
  const [rows, setRows] = useState<WorkOrder[]>(seedWork);
  const [history, setHistory] = useState<{ wo: string; from: PStatus; to: PStatus; at: string }[]>(
    [],
  );
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WorkOrder | null>(null);

  const fields: FieldDef[] = [
    { name: "wo_no", label: "Work Order No.", type: "text", required: true },
    { name: "production_order", label: "Production Order", type: "text", required: true },
    { name: "operation", label: "Operation", type: "text", required: true },
    { name: "assigned_to", label: "Assigned To", type: "text", required: true },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: STATUSES.map((s) => ({ label: s, value: s })),
    },
    { name: "due", label: "Due Date", type: "date", required: true },
  ];

  const submit = async (v: Record<string, unknown>) => {
    const row: WorkOrder = {
      id: editing?.id ?? uid(),
      wo_no: String(v.wo_no ?? ""),
      production_order: String(v.production_order ?? ""),
      operation: String(v.operation ?? ""),
      assigned_to: String(v.assigned_to ?? ""),
      status: (v.status as PStatus) ?? "Planned",
      due: String(v.due ?? ""),
    };
    if (editing && editing.status !== row.status) {
      setHistory((h) => [
        {
          wo: row.wo_no,
          from: editing.status,
          to: row.status,
          at: new Date().toISOString().slice(0, 16).replace("T", " "),
        },
        ...h,
      ]);
    }
    setRows((prev) =>
      editing ? prev.map((p) => (p.id === editing.id ? row : p)) : [row, ...prev],
    );
    toast.success(editing ? "Work order updated" : "Work order created");
    setOpen(false);
  };

  const setStatus = (r: WorkOrder, s: PStatus) => {
    if (r.status === s) return;
    setRows((prev) => prev.map((p) => (p.id === r.id ? { ...p, status: s } : p)));
    setHistory((h) => [
      {
        wo: r.wo_no,
        from: r.status,
        to: s,
        at: new Date().toISOString().slice(0, 16).replace("T", " "),
      },
      ...h,
    ]);
    toast.success(`Status → ${s}`);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="text-sm text-muted-foreground">{rows.length} work orders</div>
          <div className="flex-1" />
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Work Order
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>WO No.</TableHead>
              <TableHead>Production Order</TableHead>
              <TableHead>Operation</TableHead>
              <TableHead>Assigned</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">{r.wo_no}</TableCell>
                <TableCell className="font-mono text-xs">{r.production_order}</TableCell>
                <TableCell>{r.operation}</TableCell>
                <TableCell>{r.assigned_to}</TableCell>
                <TableCell className="text-sm">{r.due}</TableCell>
                <TableCell>
                  <Select value={r.status} onValueChange={(v) => setStatus(r, v as PStatus)}>
                    <SelectTrigger className="w-[140px] h-8 rounded-full text-xs">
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
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => {
                      if (confirm(`Delete ${r.wo_no}?`)) {
                        setRows((p) => p.filter((x) => x.id !== r.id));
                        toast.success("Deleted");
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <DataCard>
        <div className="p-5">
          <div className="font-semibold mb-2">Work Order History</div>
          {history.length === 0 ? (
            <div className="text-sm text-muted-foreground">No status changes yet.</div>
          ) : (
            <ul className="space-y-2 text-sm">
              {history.map((h, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="font-mono text-xs">{h.wo}</span>
                  <StatusChip s={h.from} />
                  <span>→</span>
                  <StatusChip s={h.to} />
                  <span className="text-muted-foreground ml-auto text-xs">{h.at}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Work Order" : "New Work Order"}
        fields={fields}
        initial={editing ?? { status: "Planned" }}
        onSubmit={submit}
      />
    </>
  );
}

// ---------- Planning ----------
function PlanTab() {
  const [rows, setRows] = useState<PlanRow[]>(seedPlan);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PlanRow | null>(null);

  const fields: FieldDef[] = [
    { name: "product", label: "Product", type: "text", required: true },
    { name: "target_qty", label: "Target Quantity", type: "number", required: true },
    { name: "start_date", label: "Start Date", type: "date", required: true },
    { name: "end_date", label: "End Date", type: "date", required: true },
    { name: "team", label: "Assigned Team", type: "text", required: true },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: STATUSES.map((s) => ({ label: s, value: s })),
    },
  ];

  const submit = async (v: Record<string, unknown>) => {
    const q = Number(v.target_qty);
    if (!Number.isFinite(q) || q <= 0) {
      toast.error("Target quantity must be positive");
      return;
    }
    const row: PlanRow = {
      id: editing?.id ?? uid(),
      product: String(v.product ?? ""),
      target_qty: q,
      start_date: String(v.start_date ?? ""),
      end_date: String(v.end_date ?? ""),
      team: String(v.team ?? ""),
      status: (v.status as PStatus) ?? "Planned",
    };
    setRows((prev) =>
      editing ? prev.map((p) => (p.id === editing.id ? row : p)) : [row, ...prev],
    );
    toast.success(editing ? "Plan updated" : "Plan added");
    setOpen(false);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="text-sm text-muted-foreground">Production schedule</div>
          <div className="flex-1" />
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Plan
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Target Qty</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>End</TableHead>
              <TableHead>Team</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.product}</TableCell>
                <TableCell>{r.target_qty}</TableCell>
                <TableCell className="text-sm">{r.start_date}</TableCell>
                <TableCell className="text-sm">{r.end_date}</TableCell>
                <TableCell>{r.team}</TableCell>
                <TableCell>
                  <StatusChip s={r.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => {
                      if (confirm("Delete plan?")) {
                        setRows((p) => p.filter((x) => x.id !== r.id));
                        toast.success("Deleted");
                      }
                    }}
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
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Plan" : "New Plan"}
        fields={fields}
        initial={editing ?? { status: "Planned", target_qty: 1 }}
        onSubmit={submit}
      />
    </>
  );
}

// ---------- Finished Goods ----------
function FinishedTab() {
  const [rows, setRows] = useState<FinishedGood[]>(seedFg);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FinishedGood | null>(null);

  const fields: FieldDef[] = [
    { name: "product", label: "Product", type: "text", required: true },
    { name: "qty", label: "Quantity", type: "number", required: true },
    { name: "batch", label: "Batch No.", type: "text", required: true },
    { name: "date", label: "Date", type: "date", required: true },
    {
      name: "quality",
      label: "Quality Status",
      type: "select",
      required: true,
      options: [
        { label: "Passed", value: "Passed" },
        { label: "Rejected", value: "Rejected" },
        { label: "Pending", value: "Pending" },
      ],
    },
  ];

  const submit = async (v: Record<string, unknown>) => {
    const q = Number(v.qty);
    if (!Number.isFinite(q) || q <= 0) {
      toast.error("Quantity must be positive");
      return;
    }
    const row: FinishedGood = {
      id: editing?.id ?? uid(),
      product: String(v.product ?? ""),
      qty: q,
      batch: String(v.batch ?? ""),
      date: String(v.date ?? ""),
      quality: (v.quality as FinishedGood["quality"]) ?? "Pending",
    };
    setRows((prev) =>
      editing ? prev.map((p) => (p.id === editing.id ? row : p)) : [row, ...prev],
    );
    toast.success(editing ? "Entry updated" : "Finished goods recorded");
    setOpen(false);
  };

  const moveToInventory = (r: FinishedGood) => {
    if (r.quality !== "Passed") {
      toast.error("Only Passed quality can move to inventory");
      return;
    }
    toast.success(`${r.qty} × ${r.product} moved to inventory (demo)`);
  };

  return (
    <>
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="text-sm text-muted-foreground">
            Production history &amp; finished goods
          </div>
          <div className="flex-1" />
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Entry
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Batch</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Quality</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                  No finished goods yet.
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.product}</TableCell>
                <TableCell className="font-mono text-xs">{r.batch}</TableCell>
                <TableCell>{r.qty}</TableCell>
                <TableCell className="text-sm">{r.date}</TableCell>
                <TableCell>
                  <StatusBadge
                    status={
                      r.quality === "Passed"
                        ? "Active"
                        : r.quality === "Rejected"
                          ? "Overdue"
                          : "Pending"
                    }
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => moveToInventory(r)}
                  >
                    To Inventory
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => {
                      if (confirm("Delete entry?")) {
                        setRows((p) => p.filter((x) => x.id !== r.id));
                        toast.success("Deleted");
                      }
                    }}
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
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Finished Goods" : "New Finished Goods Entry"}
        fields={fields}
        initial={editing ?? { quality: "Pending", qty: 1 }}
        onSubmit={submit}
      />
    </>
  );
}
