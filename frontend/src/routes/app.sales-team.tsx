import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import {
  Users,
  MapPin,
  ClipboardList,
  Timer,
  Target as TargetIcon,
  IndianRupee,
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  Loader2,
  MapPinned,
  LogIn,
  LogOut,
} from "lucide-react";
import { PageHeader, DataCard, KpiCard, StatusBadge } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/app/sales-team")({
  head: () => ({
    meta: [
      { title: "Sales Team — GoBill ERP" },
      {
        name: "description",
        content:
          "Manage sales executives, territories, daily plans, GPS attendance, targets and incentives.",
      },
      { property: "og:title", content: "Sales Team — GoBill ERP" },
      { property: "og:description", content: "Field sales operations for your team." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SalesTeamPage,
});

// ---------- local persistence ----------
const KEYS = {
  execs: "gobill.salesTeam.execs",
  terr: "gobill.salesTeam.territories",
  plans: "gobill.salesTeam.plans",
  att: "gobill.salesTeam.attendance",
  tgt: "gobill.salesTeam.targets",
  inc: "gobill.salesTeam.incentives",
};

function useLocalList<T extends { id: string }>(key: string, seed: T[]) {
  const [items, setItems] = useState<T[]>(seed);
  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
      if (raw) setItems(JSON.parse(raw) as T[]);
    } catch {
      /* noop */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = (next: T[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* noop */
    }
  };
  return [items, save] as const;
}

// ---------- seeds ----------
type Exec = {
  id: string;
  employee_id: string;
  name: string;
  mobile: string;
  email: string;
  territory: string;
  branch: string;
  manager: string;
  status: "active" | "inactive";
};
type Territory = {
  id: string;
  name: string;
  region: string;
  assigned_to: string;
  customers: number;
  performance: number;
};
type Plan = {
  id: string;
  date: string;
  executive: string;
  customer: string;
  purpose: string;
  status: "planned" | "visited" | "missed";
};
type Attendance = {
  id: string;
  date: string;
  executive: string;
  check_in: string;
  check_out: string;
  location: string;
  hours: string;
  distance_km: number;
};
type Tgt = {
  id: string;
  executive: string;
  period: "Monthly" | "Quarterly" | "Annual";
  target: number;
  achieved: number;
};
type Incentive = {
  id: string;
  executive: string;
  period: string;
  sales: number;
  rule: string;
  amount: number;
  status: "Paid" | "Pending";
};

const SEED_EXECS: Exec[] = [
  {
    id: "e1",
    employee_id: "SE-1001",
    name: "Rahul Sharma",
    mobile: "+91 98110 22110",
    email: "rahul@gobillerp.com",
    territory: "South Mumbai",
    branch: "Head Office",
    manager: "Vikas Rao",
    status: "active",
  },
  {
    id: "e2",
    employee_id: "SE-1002",
    name: "Anita Desai",
    mobile: "+91 98220 33450",
    email: "anita@gobillerp.com",
    territory: "Pune East",
    branch: "Pune",
    manager: "Vikas Rao",
    status: "active",
  },
];
const SEED_TERR: Territory[] = [
  {
    id: "t1",
    name: "South Mumbai",
    region: "West",
    assigned_to: "Rahul Sharma",
    customers: 42,
    performance: 78,
  },
  {
    id: "t2",
    name: "Pune East",
    region: "West",
    assigned_to: "Anita Desai",
    customers: 31,
    performance: 64,
  },
  { id: "t3", name: "Thane", region: "West", assigned_to: "—", customers: 12, performance: 40 },
];
const SEED_PLANS: Plan[] = [
  {
    id: "p1",
    date: new Date().toISOString().slice(0, 10),
    executive: "Rahul Sharma",
    customer: "Acme Traders",
    purpose: "Order collection",
    status: "planned",
  },
  {
    id: "p2",
    date: new Date().toISOString().slice(0, 10),
    executive: "Anita Desai",
    customer: "Sunrise Retail",
    purpose: "Payment follow-up",
    status: "visited",
  },
];
const SEED_ATT: Attendance[] = [
  {
    id: "a1",
    date: new Date().toISOString().slice(0, 10),
    executive: "Rahul Sharma",
    check_in: "09:12",
    check_out: "18:40",
    location: "19.0760, 72.8777",
    hours: "9h 28m",
    distance_km: 42.3,
  },
];
const SEED_TGT: Tgt[] = [
  { id: "g1", executive: "Rahul Sharma", period: "Monthly", target: 500000, achieved: 385000 },
  { id: "g2", executive: "Anita Desai", period: "Monthly", target: 400000, achieved: 260000 },
  { id: "g3", executive: "Rahul Sharma", period: "Quarterly", target: 1500000, achieved: 900000 },
];
const SEED_INC: Incentive[] = [
  {
    id: "i1",
    executive: "Rahul Sharma",
    period: "Nov 2026",
    sales: 385000,
    rule: "2% on sales above ₹3L",
    amount: 1700,
    status: "Pending",
  },
  {
    id: "i2",
    executive: "Anita Desai",
    period: "Oct 2026",
    sales: 320000,
    rule: "1.5% flat",
    amount: 4800,
    status: "Paid",
  },
];

// ---------- Page ----------
function SalesTeamPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Team"
        subtitle="Executives, territories, plans, GPS attendance, targets and incentives."
        actions={<div />}
      />
      <Tabs defaultValue="executives" className="space-y-6">
        <TabsList className="flex flex-wrap gap-1 h-auto p-1 rounded-full bg-muted/60">
          <TabsTrigger value="executives" className="rounded-full gap-1.5">
            <Users className="h-4 w-4" />
            Sales Executive
          </TabsTrigger>
          <TabsTrigger value="territory" className="rounded-full gap-1.5">
            <MapPin className="h-4 w-4" />
            Territory
          </TabsTrigger>
          <TabsTrigger value="plan" className="rounded-full gap-1.5">
            <ClipboardList className="h-4 w-4" />
            Daily Plan
          </TabsTrigger>
          <TabsTrigger value="attendance" className="rounded-full gap-1.5">
            <Timer className="h-4 w-4" />
            GPS Attendance
          </TabsTrigger>
          <TabsTrigger value="target" className="rounded-full gap-1.5">
            <TargetIcon className="h-4 w-4" />
            Target
          </TabsTrigger>
          <TabsTrigger value="incentive" className="rounded-full gap-1.5">
            <IndianRupee className="h-4 w-4" />
            Incentive
          </TabsTrigger>
        </TabsList>
        <TabsContent value="executives">
          <ExecutivesTab />
        </TabsContent>
        <TabsContent value="territory">
          <TerritoryTab />
        </TabsContent>
        <TabsContent value="plan">
          <DailyPlanTab />
        </TabsContent>
        <TabsContent value="attendance">
          <AttendanceTab />
        </TabsContent>
        <TabsContent value="target">
          <TargetTab />
        </TabsContent>
        <TabsContent value="incentive">
          <IncentiveTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------- Sales Executive ----------
const execSchema = z.object({
  employee_id: z.string().trim().min(1, "Employee ID is required").max(30),
  name: z.string().trim().min(1, "Name is required").max(120),
  mobile: z.string().trim().min(6, "Mobile is required").max(30),
  email: z.union([z.literal(""), z.string().trim().email("Invalid email").max(255)]).optional(),
  territory: z.string().trim().max(100).optional(),
  branch: z.string().trim().max(100).optional(),
  manager: z.string().trim().max(100).optional(),
  status: z.enum(["active", "inactive"]),
});

const execFields: FieldDef[] = [
  { name: "employee_id", label: "Employee ID", type: "text", required: true },
  { name: "name", label: "Name", type: "text", required: true },
  { name: "mobile", label: "Mobile Number", type: "phone", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "territory", label: "Territory", type: "text" },
  { name: "branch", label: "Branch", type: "text" },
  { name: "manager", label: "Manager", type: "text" },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
    ],
  },
];

function ExecutivesTab() {
  const [items, setItems] = useLocalList<Exec>(KEYS.execs, SEED_EXECS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Exec | null>(null);
  const [viewing, setViewing] = useState<Exec | null>(null);
  const [toDelete, setToDelete] = useState<Exec | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.employee_id.toLowerCase().includes(q) ||
        e.mobile.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.territory.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter]);

  const active = items.filter((i) => i.status === "active").length;

  async function submit(values: Record<string, unknown>) {
    setSaving(true);
    try {
      const parsed = execSchema.safeParse(values);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      const empId = parsed.data.employee_id.trim();
      const dup = items.find(
        (i) => i.employee_id.toLowerCase() === empId.toLowerCase() && i.id !== editing?.id,
      );
      if (dup) throw new Error("Employee ID already exists");
      const row: Exec = {
        id: editing?.id ?? crypto.randomUUID(),
        employee_id: empId,
        name: parsed.data.name.trim(),
        mobile: parsed.data.mobile.trim(),
        email: (parsed.data.email ?? "").trim(),
        territory: (parsed.data.territory ?? "").trim(),
        branch: (parsed.data.branch ?? "").trim(),
        manager: (parsed.data.manager ?? "").trim(),
        status: parsed.data.status,
      };
      const next = editing ? items.map((i) => (i.id === editing.id ? row : i)) : [row, ...items];
      setItems(next);
      toast.success(editing ? "Executive updated" : "Executive added");
      setOpen(false);
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total executives" value={String(items.length)} i={0} />
        <KpiCard label="Active" value={String(active)} i={1} />
        <KpiCard
          label="Territories covered"
          value={String(new Set(items.map((i) => i.territory).filter(Boolean)).size)}
          i={2}
        />
        <KpiCard
          label="Branches"
          value={String(new Set(items.map((i) => i.branch).filter(Boolean)).size)}
          i={3}
        />
      </div>
      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search executives..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-10 rounded-full w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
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
            Add Executive
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Territory</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Manager</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-sm text-muted-foreground">
                  No executives found.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-mono text-xs">{e.employee_id}</TableCell>
                <TableCell className="font-medium">{e.name}</TableCell>
                <TableCell>
                  <div className="text-sm">{e.mobile}</div>
                  <div className="text-xs text-muted-foreground">{e.email}</div>
                </TableCell>
                <TableCell>{e.territory || "—"}</TableCell>
                <TableCell>{e.branch || "—"}</TableCell>
                <TableCell>{e.manager || "—"}</TableCell>
                <TableCell>
                  <StatusBadge status={e.status === "active" ? "Active" : "Inactive"} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => setViewing(e)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => {
                        setEditing(e);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full text-destructive"
                      onClick={() => setToDelete(e)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Sales Executive" : "Add Sales Executive"}
        fields={execFields}
        initial={editing ?? { status: "active" }}
        submitting={saving}
        onSubmit={submit}
      />

      <Dialog
        open={!!viewing}
        onOpenChange={(o) => {
          if (!o) setViewing(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Executive profile</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-muted-foreground">Employee ID: </span>
                <span className="font-mono">{viewing.employee_id}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Name: </span>
                {viewing.name}
              </div>
              <div>
                <span className="text-muted-foreground">Mobile: </span>
                {viewing.mobile}
              </div>
              <div>
                <span className="text-muted-foreground">Email: </span>
                {viewing.email || "—"}
              </div>
              <div>
                <span className="text-muted-foreground">Territory: </span>
                {viewing.territory || "—"}
              </div>
              <div>
                <span className="text-muted-foreground">Branch: </span>
                {viewing.branch || "—"}
              </div>
              <div>
                <span className="text-muted-foreground">Manager: </span>
                {viewing.manager || "—"}
              </div>
              <div>
                <span className="text-muted-foreground">Status: </span>
                <StatusBadge status={viewing.status === "active" ? "Active" : "Inactive"} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewing(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!toDelete}
        onOpenChange={(o) => {
          if (!o) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this executive?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!toDelete) return;
                setItems(items.filter((i) => i.id !== toDelete.id));
                toast.success("Executive deleted");
                setToDelete(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ---------- Territory ----------
function TerritoryTab() {
  const [items, setItems] = useLocalList<Territory>(KEYS.terr, SEED_TERR);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Territory | null>(null);

  const fields: FieldDef[] = [
    { name: "name", label: "Territory Name", type: "text", required: true },
    { name: "region", label: "Region", type: "text" },
    { name: "assigned_to", label: "Assign To (Executive)", type: "text" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Territories" value={String(items.length)} i={0} />
        <KpiCard
          label="Assigned"
          value={String(items.filter((i) => i.assigned_to && i.assigned_to !== "—").length)}
          i={1}
        />
        <KpiCard
          label="Unassigned"
          value={String(items.filter((i) => !i.assigned_to || i.assigned_to === "—").length)}
          i={2}
        />
        <KpiCard
          label="Avg. performance"
          value={`${Math.round(items.reduce((s, i) => s + i.performance, 0) / (items.length || 1))}%`}
          i={3}
        />
      </div>
      <DataCard>
        <div className="p-5 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">{items.length} territories</div>
          <Button
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Territory
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Territory</TableHead>
              <TableHead>Region</TableHead>
              <TableHead>Assigned To</TableHead>
              <TableHead>Customers</TableHead>
              <TableHead>Performance</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-medium">{t.name}</TableCell>
                <TableCell>{t.region}</TableCell>
                <TableCell>{t.assigned_to || "—"}</TableCell>
                <TableCell>{t.customers}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Progress value={t.performance} className="w-24" />
                    <span className="text-xs text-muted-foreground">{t.performance}%</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => {
                      setEditing(t);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit / Assign Territory" : "New Territory"}
        fields={fields}
        initial={editing ?? {}}
        onSubmit={(v) => {
          const name = String(v.name ?? "").trim();
          if (!name) {
            toast.error("Territory name is required");
            return;
          }
          const row: Territory = {
            id: editing?.id ?? crypto.randomUUID(),
            name,
            region: String(v.region ?? "").trim(),
            assigned_to: String(v.assigned_to ?? "").trim() || "—",
            customers: editing?.customers ?? 0,
            performance: editing?.performance ?? 0,
          };
          setItems(editing ? items.map((i) => (i.id === editing.id ? row : i)) : [row, ...items]);
          toast.success(editing ? "Territory updated" : "Territory created");
          setOpen(false);
          setEditing(null);
        }}
      />
    </div>
  );
}

// ---------- Daily Plan ----------
function DailyPlanTab() {
  const [items, setItems] = useLocalList<Plan>(KEYS.plans, SEED_PLANS);
  const [open, setOpen] = useState(false);

  const fields: FieldDef[] = [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "executive", label: "Executive", type: "text", required: true },
    { name: "customer", label: "Customer", type: "text", required: true },
    { name: "purpose", label: "Visit Purpose", type: "text" },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: [
        { label: "Planned", value: "planned" },
        { label: "Visited", value: "visited" },
        { label: "Missed", value: "missed" },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total visits" value={String(items.length)} i={0} />
        <KpiCard
          label="Completed"
          value={String(items.filter((i) => i.status === "visited").length)}
          i={1}
        />
        <KpiCard
          label="Planned"
          value={String(items.filter((i) => i.status === "planned").length)}
          i={2}
        />
        <KpiCard
          label="Missed"
          value={String(items.filter((i) => i.status === "missed").length)}
          i={3}
        />
      </div>
      <DataCard>
        <div className="p-5 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">{items.length} scheduled visits</div>
          <Button
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            onClick={() => setOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Create Plan
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Executive</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-mono text-xs">{p.date}</TableCell>
                <TableCell>{p.executive}</TableCell>
                <TableCell className="font-medium">{p.customer}</TableCell>
                <TableCell>{p.purpose}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {p.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Select
                    value={p.status}
                    onValueChange={(v) => {
                      setItems(
                        items.map((i) =>
                          i.id === p.id ? { ...i, status: v as Plan["status"] } : i,
                        ),
                      );
                      toast.success("Visit status updated");
                    }}
                  >
                    <SelectTrigger className="h-8 w-32 rounded-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planned">Planned</SelectItem>
                      <SelectItem value="visited">Visited</SelectItem>
                      <SelectItem value="missed">Missed</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title="Create Daily Plan"
        fields={fields}
        initial={{ date: new Date().toISOString().slice(0, 10), status: "planned" }}
        onSubmit={(v) => {
          if (!v.executive || !v.customer) {
            toast.error("Executive and customer are required");
            return;
          }
          const row: Plan = {
            id: crypto.randomUUID(),
            date: String(v.date),
            executive: String(v.executive),
            customer: String(v.customer),
            purpose: String(v.purpose ?? ""),
            status: (v.status as Plan["status"]) ?? "planned",
          };
          setItems([row, ...items]);
          toast.success("Plan created");
          setOpen(false);
        }}
      />
    </div>
  );
}

// ---------- GPS Attendance ----------
function AttendanceTab() {
  const [items, setItems] = useLocalList<Attendance>(KEYS.att, SEED_ATT);
  const [executive, setExecutive] = useState("Rahul Sharma");
  const [busy, setBusy] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const activeSession = items.find(
    (a) => a.date === today && a.executive === executive && !a.check_out,
  );

  function getLocation(): Promise<{ lat: number; lng: number } | null> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { timeout: 4000 },
      );
    });
  }

  async function checkIn() {
    if (activeSession) {
      toast.error("Already checked in");
      return;
    }
    setBusy(true);
    const loc = await getLocation();
    const now = new Date();
    const row: Attendance = {
      id: crypto.randomUUID(),
      date: today,
      executive,
      check_in: now.toTimeString().slice(0, 5),
      check_out: "",
      location: loc ? `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}` : "GPS unavailable",
      hours: "—",
      distance_km: 0,
    };
    setItems([row, ...items]);
    toast.success("Checked in");
    setBusy(false);
  }

  async function checkOut() {
    if (!activeSession) {
      toast.error("No active check-in");
      return;
    }
    setBusy(true);
    const now = new Date();
    const [h, m] = activeSession.check_in.split(":").map(Number);
    const start = new Date();
    start.setHours(h, m, 0, 0);
    const diffMs = now.getTime() - start.getTime();
    if (diffMs < 0) {
      toast.error("Invalid attendance record");
      setBusy(false);
      return;
    }
    const hrs = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    setItems(
      items.map((a) =>
        a.id === activeSession.id
          ? {
              ...a,
              check_out: now.toTimeString().slice(0, 5),
              hours: `${hrs}h ${mins}m`,
              distance_km: Number((Math.random() * 30 + 5).toFixed(1)),
            }
          : a,
      ),
    );
    toast.success("Checked out");
    setBusy(false);
  }

  const totals = useMemo(() => {
    const todays = items.filter((a) => a.date === today);
    return {
      present: new Set(todays.map((a) => a.executive)).size,
      distance: todays.reduce((s, a) => s + a.distance_km, 0).toFixed(1),
    };
  }, [items, today]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Present today" value={String(totals.present)} i={0} />
        <KpiCard label="Distance travelled" value={`${totals.distance} km`} i={1} />
        <KpiCard label="Records" value={String(items.length)} i={2} />
        <KpiCard
          label="Active sessions"
          value={String(items.filter((i) => !i.check_out).length)}
          i={3}
        />
      </div>
      <DataCard className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <div className="text-xs text-muted-foreground">Executive</div>
            <Input
              value={executive}
              onChange={(e) => setExecutive(e.target.value)}
              className="h-10 w-56 rounded-full"
            />
          </div>
          <div className="flex gap-2">
            <Button
              disabled={busy || !!activeSession}
              onClick={checkIn}
              className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}{" "}
              Check-in
            </Button>
            <Button
              disabled={busy || !activeSession}
              onClick={checkOut}
              variant="outline"
              className="rounded-full gap-1.5 h-10"
            >
              <LogOut className="h-4 w-4" /> Check-out
            </Button>
          </div>
          {activeSession && (
            <Badge variant="outline" className="gap-1.5">
              <MapPinned className="h-3.5 w-3.5" />
              {activeSession.location}
            </Badge>
          )}
        </div>
      </DataCard>
      <DataCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Executive</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead>Check-out</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Hours</TableHead>
              <TableHead>Distance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-mono text-xs">{a.date}</TableCell>
                <TableCell>{a.executive}</TableCell>
                <TableCell>{a.check_in}</TableCell>
                <TableCell>{a.check_out || "—"}</TableCell>
                <TableCell className="font-mono text-xs">{a.location}</TableCell>
                <TableCell>{a.hours}</TableCell>
                <TableCell>{a.distance_km} km</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

// ---------- Target ----------
function TargetTab() {
  const [items, setItems] = useLocalList<Tgt>(KEYS.tgt, SEED_TGT);
  const [open, setOpen] = useState(false);

  const fields: FieldDef[] = [
    { name: "executive", label: "Executive", type: "text", required: true },
    {
      name: "period",
      label: "Period",
      type: "select",
      required: true,
      options: [
        { label: "Monthly", value: "Monthly" },
        { label: "Quarterly", value: "Quarterly" },
        { label: "Annual", value: "Annual" },
      ],
    },
    { name: "target", label: "Target (₹)", type: "number", required: true, step: "1" },
    { name: "achieved", label: "Achieved (₹)", type: "number", step: "1" },
  ];

  const kpi = (period: Tgt["period"]) => {
    const list = items.filter((i) => i.period === period);
    const tgt = list.reduce((s, i) => s + i.target, 0);
    const ach = list.reduce((s, i) => s + i.achieved, 0);
    return { tgt, ach, pct: tgt ? Math.round((ach / tgt) * 100) : 0 };
  };
  const m = kpi("Monthly"),
    q = kpi("Quarterly"),
    a = kpi("Annual");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          ["Monthly", m],
          ["Quarterly", q],
          ["Annual", a],
        ].map(([label, k]) => {
          const kk = k as { tgt: number; ach: number; pct: number };
          return (
            <DataCard key={label as string} className="p-5">
              <div className="text-xs text-muted-foreground">{label as string} target</div>
              <div className="mt-1 text-2xl font-extrabold">
                ₹{kk.ach.toLocaleString("en-IN")}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  of ₹{kk.tgt.toLocaleString("en-IN")}
                </span>
              </div>
              <Progress value={kk.pct} className="mt-3" />
              <div className="mt-2 text-xs text-muted-foreground">{kk.pct}% achieved</div>
            </DataCard>
          );
        })}
      </div>
      <DataCard>
        <div className="p-5 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">Executive-wise targets</div>
          <Button
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            onClick={() => setOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Set Target
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Executive</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Achieved</TableHead>
              <TableHead>Achievement %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((t) => {
              const pct = t.target ? Math.round((t.achieved / t.target) * 100) : 0;
              return (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.executive}</TableCell>
                  <TableCell>{t.period}</TableCell>
                  <TableCell>₹{t.target.toLocaleString("en-IN")}</TableCell>
                  <TableCell>₹{t.achieved.toLocaleString("en-IN")}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={Math.min(pct, 100)} className="w-24" />
                      <span className="text-xs">{pct}%</span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title="Set Target"
        fields={fields}
        initial={{ period: "Monthly", achieved: 0 }}
        onSubmit={(v) => {
          const target = Number(v.target ?? 0);
          const achieved = Number(v.achieved ?? 0);
          if (!v.executive) {
            toast.error("Executive is required");
            return;
          }
          if (!(target > 0)) {
            toast.error("Target must be greater than 0");
            return;
          }
          if (achieved < 0) {
            toast.error("Achieved cannot be negative");
            return;
          }
          const row: Tgt = {
            id: crypto.randomUUID(),
            executive: String(v.executive),
            period: (v.period as Tgt["period"]) ?? "Monthly",
            target,
            achieved,
          };
          setItems([row, ...items]);
          toast.success("Target added");
          setOpen(false);
        }}
      />
    </div>
  );
}

// ---------- Incentive ----------
function IncentiveTab() {
  const [items, setItems] = useLocalList<Incentive>(KEYS.inc, SEED_INC);
  const [open, setOpen] = useState(false);

  const paid = items.filter((i) => i.status === "Paid").reduce((s, i) => s + i.amount, 0);
  const pending = items.filter((i) => i.status === "Pending").reduce((s, i) => s + i.amount, 0);

  const fields: FieldDef[] = [
    { name: "executive", label: "Executive", type: "text", required: true },
    { name: "period", label: "Period", type: "text", required: true, placeholder: "Nov 2026" },
    { name: "sales", label: "Sales (₹)", type: "number", required: true, step: "1" },
    {
      name: "percent",
      label: "Incentive %",
      type: "number",
      required: true,
      step: "0.1",
      placeholder: "e.g. 2",
    },
    { name: "rule", label: "Rule note", type: "text" },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: [
        { label: "Pending", value: "Pending" },
        { label: "Paid", value: "Paid" },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total incentives"
          value={`₹${(paid + pending).toLocaleString("en-IN")}`}
          i={0}
        />
        <KpiCard label="Paid" value={`₹${paid.toLocaleString("en-IN")}`} i={1} />
        <KpiCard label="Pending" value={`₹${pending.toLocaleString("en-IN")}`} i={2} />
        <KpiCard label="Records" value={String(items.length)} i={3} />
      </div>
      <DataCard>
        <div className="p-5 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">Incentive history</div>
          <Button
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            onClick={() => setOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Calculate Incentive
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Executive</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Sales</TableHead>
              <TableHead>Rule</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="font-medium">{i.executive}</TableCell>
                <TableCell>{i.period}</TableCell>
                <TableCell>₹{i.sales.toLocaleString("en-IN")}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{i.rule}</TableCell>
                <TableCell>₹{i.amount.toLocaleString("en-IN")}</TableCell>
                <TableCell>
                  <StatusBadge status={i.status} />
                </TableCell>
                <TableCell className="text-right">
                  {i.status === "Pending" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => {
                        setItems(items.map((x) => (x.id === i.id ? { ...x, status: "Paid" } : x)));
                        toast.success("Marked as paid");
                      }}
                    >
                      Mark paid
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title="Calculate Incentive"
        fields={fields}
        initial={{ status: "Pending", percent: 2 }}
        onSubmit={(v) => {
          const sales = Number(v.sales ?? 0);
          const percent = Number(v.percent ?? 0);
          if (!v.executive || !v.period) {
            toast.error("Executive and period are required");
            return;
          }
          if (!(sales > 0)) {
            toast.error("Sales must be greater than 0");
            return;
          }
          if (!(percent > 0)) {
            toast.error("Incentive % must be greater than 0");
            return;
          }
          const amount = Math.round((sales * percent) / 100);
          const row: Incentive = {
            id: crypto.randomUUID(),
            executive: String(v.executive),
            period: String(v.period),
            sales,
            rule: String(v.rule ?? `${percent}% on sales`),
            amount,
            status: (v.status as Incentive["status"]) ?? "Pending",
          };
          setItems([row, ...items]);
          toast.success(`Incentive calculated: ₹${amount.toLocaleString("en-IN")}`);
          setOpen(false);
        }}
      />
    </div>
  );
}
