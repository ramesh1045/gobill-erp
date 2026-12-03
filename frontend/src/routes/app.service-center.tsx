import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Headphones,
  Ticket as TicketIcon,
  Wrench,
  Package,
  Truck,
  Activity,
  Plus,
  Search,
  Edit,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  UserCog,
  History,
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

export const Route = createFileRoute("/app/service-center")({
  head: () => ({
    meta: [{ title: "Service Center — GoBill" }, { name: "robots", content: "noindex" }],
  }),
  component: ServiceCenterPage,
});

/* ---------------- Types & storage ---------------- */

type ServiceStatus = "Open" | "Assigned" | "In Progress" | "Completed" | "Closed";
const STATUSES: ServiceStatus[] = ["Open", "Assigned", "In Progress", "Completed", "Closed"];

type Complaint = {
  id: string;
  code: string;
  customer: string;
  product: string;
  contact: string;
  description: string;
  priority: "Low" | "Medium" | "High";
  status: ServiceStatus;
  createdAt: string;
  closedAt?: string | null;
};

type TimelineEntry = { at: string; event: string };

type Ticket = {
  id: string;
  code: string;
  complaintCode?: string;
  subject: string;
  engineerId?: string | null;
  status: ServiceStatus;
  createdAt: string;
  timeline: TimelineEntry[];
};

type Engineer = {
  id: string;
  name: string;
  phone: string;
  specialty: string;
  availability: "Available" | "Busy" | "Off Duty";
};

type SparePart = {
  id: string;
  sku: string;
  name: string;
  stock: number;
  price: number;
};

type SparePartUsage = {
  id: string;
  partSku: string;
  ticketCode: string;
  qty: number;
  at: string;
};

type Delivery = {
  id: string;
  code: string;
  ticketCode: string;
  customer: string;
  address: string;
  scheduledFor: string;
  status: "Scheduled" | "Out for Delivery" | "Delivered" | "Cancelled";
  signature?: string | null;
  deliveredAt?: string | null;
};

type Store = {
  complaints: Complaint[];
  tickets: Ticket[];
  engineers: Engineer[];
  parts: SparePart[];
  usage: SparePartUsage[];
  deliveries: Delivery[];
};

const KEY = "gobill.serviceCenter.v1";

const seed = (): Store => ({
  complaints: [
    {
      id: cryptoId(),
      code: "CMP-1001",
      customer: "Sharma Electronics",
      product: "OnePlus 13",
      contact: "+91 98200 11122",
      description: "Charging port loose",
      priority: "High",
      status: "Open",
      createdAt: today(),
    },
    {
      id: cryptoId(),
      code: "CMP-1002",
      customer: "Vijay Sales",
      product: "Sony WH-1000XM6",
      contact: "+91 98111 23344",
      description: "Right earcup no sound",
      priority: "Medium",
      status: "Assigned",
      createdAt: today(-1),
    },
  ],
  tickets: [
    {
      id: cryptoId(),
      code: "TCK-5001",
      complaintCode: "CMP-1002",
      subject: "Sony WH-1000XM6 - No sound",
      status: "Assigned",
      createdAt: today(-1),
      engineerId: null,
      timeline: [{ at: today(-1), event: "Ticket created" }],
    },
  ],
  engineers: [
    {
      id: cryptoId(),
      name: "Ravi Kumar",
      phone: "+91 98765 00011",
      specialty: "Mobile & Audio",
      availability: "Available",
    },
    {
      id: cryptoId(),
      name: "Ayesha Khan",
      phone: "+91 98765 00022",
      specialty: "Laptop & Peripherals",
      availability: "Busy",
    },
  ],
  parts: [
    { id: cryptoId(), sku: "SP-CHRG-01", name: "USB-C Charging Port", stock: 24, price: 350 },
    { id: cryptoId(), sku: "SP-SPK-02", name: "Headphone Driver 40mm", stock: 8, price: 890 },
  ],
  usage: [],
  deliveries: [
    {
      id: cryptoId(),
      code: "DLV-3001",
      ticketCode: "TCK-5001",
      customer: "Vijay Sales",
      address: "12/A MG Road, Bengaluru",
      scheduledFor: today(1),
      status: "Scheduled",
    },
  ],
});

function cryptoId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
function today(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
function now() {
  return new Date().toISOString();
}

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

/* ---------------- Root page ---------------- */

type Tab = "complaints" | "tickets" | "engineers" | "status" | "parts" | "delivery";

function ServiceCenterPage() {
  const [tab, setTab] = useState<Tab>("complaints");
  const s = useStore();

  if (!s.ready) {
    return (
      <div className="grid place-items-center py-20 text-muted-foreground text-sm">
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
    );
  }

  const openTickets = s.store.tickets.filter(
    (t) => t.status !== "Closed" && t.status !== "Completed",
  ).length;
  const openComplaints = s.store.complaints.filter((c) => c.status !== "Closed").length;
  const availEngineers = s.store.engineers.filter((e) => e.availability === "Available").length;
  const lowStock = s.store.parts.filter((p) => p.stock <= 5).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Center"
        subtitle="Complaints, tickets, engineers, spare parts and deliveries."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Open complaints" value={String(openComplaints)} i={0} />
        <KpiCard label="Active tickets" value={String(openTickets)} i={1} />
        <KpiCard label="Engineers available" value={String(availEngineers)} i={2} />
        <KpiCard label="Low-stock parts" value={String(lowStock)} i={3} trend="down" />
      </div>

      <DataCard className="p-2">
        <div className="flex flex-wrap gap-1 p-1">
          {[
            { k: "complaints", label: "Complaints", icon: Headphones },
            { k: "tickets", label: "Tickets", icon: TicketIcon },
            { k: "engineers", label: "Engineers", icon: UserCog },
            { k: "status", label: "Service Status", icon: Activity },
            { k: "parts", label: "Spare Parts", icon: Package },
            { k: "delivery", label: "Delivery", icon: Truck },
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

      {tab === "complaints" && <ComplaintsSection s={s} />}
      {tab === "tickets" && <TicketsSection s={s} />}
      {tab === "engineers" && <EngineersSection s={s} />}
      {tab === "status" && <StatusSection s={s} />}
      {tab === "parts" && <PartsSection s={s} />}
      {tab === "delivery" && <DeliverySection s={s} />}
    </div>
  );
}

type S = ReturnType<typeof useStore>;

/* ---------------- Complaints ---------------- */

function ComplaintsSection({ s }: { s: S }) {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; row?: Complaint } | null>(null);
  const [view, setView] = useState<Complaint | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fields: FieldDef[] = [
    {
      name: "customer",
      label: "Customer",
      type: "text",
      required: true,
      placeholder: "Reuses Customers module",
    },
    {
      name: "product",
      label: "Product",
      type: "text",
      required: true,
      placeholder: "Reuses Products module",
    },
    { name: "contact", label: "Contact", type: "phone", required: true },
    {
      name: "priority",
      label: "Priority",
      type: "select",
      required: true,
      options: [
        { label: "Low", value: "Low" },
        { label: "Medium", value: "Medium" },
        { label: "High", value: "High" },
      ],
    },
    { name: "description", label: "Description", type: "textarea", required: true },
  ];

  const rows = useMemo(
    () =>
      s.store.complaints.filter((c) => {
        const matchQ =
          !q ||
          c.code.toLowerCase().includes(q.toLowerCase()) ||
          c.customer.toLowerCase().includes(q.toLowerCase()) ||
          c.product.toLowerCase().includes(q.toLowerCase());
        const matchS = statusFilter === "all" || c.status === statusFilter;
        return matchQ && matchS;
      }),
    [s.store.complaints, q, statusFilter],
  );

  const submit = async (values: Record<string, unknown>) => {
    if (
      !values.customer ||
      !values.product ||
      !values.contact ||
      !values.description ||
      !values.priority
    ) {
      toast.error("Please fill all required fields");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 250));
    s.setStore((prev) => {
      if (dialog?.mode === "edit" && dialog.row) {
        return {
          ...prev,
          complaints: prev.complaints.map((c) =>
            c.id === dialog.row!.id ? ({ ...c, ...values } as Complaint) : c,
          ),
        };
      }
      const nextNum = 1000 + prev.complaints.length + 1;
      const c: Complaint = {
        id: cryptoId(),
        code: `CMP-${nextNum}`,
        customer: String(values.customer),
        product: String(values.product),
        contact: String(values.contact),
        description: String(values.description),
        priority: values.priority as Complaint["priority"],
        status: "Open",
        createdAt: today(),
      };
      return { ...prev, complaints: [c, ...prev.complaints] };
    });
    setSubmitting(false);
    setDialog(null);
    toast.success(dialog?.mode === "edit" ? "Complaint updated" : "Complaint registered");
  };

  const closeComplaint = (row: Complaint) => {
    s.setStore((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) =>
        c.id === row.id ? { ...c, status: "Closed", closedAt: today() } : c,
      ),
    }));
    toast.success(`Complaint ${row.code} closed`);
  };

  return (
    <DataCard>
      <div className="p-5 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search complaints..."
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px] h-10 rounded-full">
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
        <div className="flex-1" />
        <Button
          onClick={() => setDialog({ mode: "create" })}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Plus className="h-4 w-4" /> Register complaint
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Opened</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-10">
                No complaints found.
              </TableCell>
            </TableRow>
          )}
          {rows.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-mono text-xs">{c.code}</TableCell>
              <TableCell className="font-medium">{c.customer}</TableCell>
              <TableCell>{c.product}</TableCell>
              <TableCell>
                <Badge variant="secondary">{c.priority}</Badge>
              </TableCell>
              <TableCell>
                <StatusPill status={c.status} />
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{c.createdAt}</TableCell>
              <TableCell className="text-right">
                <div className="inline-flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setView(c)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDialog({ mode: "edit", row: c })}
                    disabled={c.status === "Closed"}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => closeComplaint(c)}
                    disabled={c.status === "Closed"}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <CrudDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog?.mode === "edit" ? "Edit complaint" : "Register complaint"}
        fields={fields}
        initial={dialog?.row ?? null}
        submitting={submitting}
        onSubmit={submit}
      />

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complaint {view?.code}</DialogTitle>
          </DialogHeader>
          {view && (
            <div className="space-y-3 text-sm">
              <Row label="Customer" value={view.customer} />
              <Row label="Product" value={view.product} />
              <Row label="Contact" value={view.contact} />
              <Row label="Priority" value={view.priority} />
              <Row label="Status" value={view.status} />
              <Row label="Opened" value={view.createdAt} />
              {view.closedAt && <Row label="Closed" value={view.closedAt} />}
              <div>
                <div className="text-xs text-muted-foreground">Description</div>
                <div className="mt-1">{view.description}</div>
              </div>
              <div className="pt-2 border-t">
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5" /> History
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  <li>
                    {view.createdAt} — Registered ({view.status === "Open" ? "Open" : "created"})
                  </li>
                  {view.closedAt && <li>{view.closedAt} — Closed</li>}
                </ul>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setView(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DataCard>
  );
}

/* ---------------- Tickets ---------------- */

function TicketsSection({ s }: { s: S }) {
  const [dialog, setDialog] = useState<{
    mode: "create" | "assign" | "status";
    row?: Ticket;
  } | null>(null);
  const [timelineFor, setTimelineFor] = useState<Ticket | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const engineerOptions = s.store.engineers.map((e) => ({
    label: `${e.name} (${e.availability})`,
    value: e.id,
  }));
  const complaintOptions = s.store.complaints.map((c) => ({
    label: `${c.code} — ${c.customer}`,
    value: c.code,
  }));

  const createFields: FieldDef[] = [
    { name: "subject", label: "Subject", type: "text", required: true },
    {
      name: "complaintCode",
      label: "Linked complaint",
      type: "select",
      options: [{ label: "None", value: "none" }, ...complaintOptions],
    },
  ];
  const assignFields: FieldDef[] = [
    {
      name: "engineerId",
      label: "Engineer",
      type: "select",
      required: true,
      options: engineerOptions,
    },
  ];
  const statusFields: FieldDef[] = [
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: STATUSES.map((x) => ({ label: x, value: x })),
    },
  ];

  const submit = async (values: Record<string, unknown>) => {
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      if (dialog?.mode === "create") {
        if (!values.subject) return prev;
        const num = 5000 + prev.tickets.length + 1;
        const t: Ticket = {
          id: cryptoId(),
          code: `TCK-${num}`,
          subject: String(values.subject),
          complaintCode:
            values.complaintCode && values.complaintCode !== "none"
              ? String(values.complaintCode)
              : undefined,
          engineerId: null,
          status: "Open",
          createdAt: today(),
          timeline: [{ at: now(), event: "Ticket created" }],
        };
        return { ...prev, tickets: [t, ...prev.tickets] };
      }
      if (dialog?.mode === "assign" && dialog.row) {
        const engId = String(values.engineerId);
        const eng = prev.engineers.find((e) => e.id === engId);
        return {
          ...prev,
          tickets: prev.tickets.map((t) =>
            t.id === dialog.row!.id
              ? {
                  ...t,
                  engineerId: engId,
                  status: t.status === "Open" ? "Assigned" : t.status,
                  timeline: [
                    ...t.timeline,
                    { at: now(), event: `Assigned to ${eng?.name ?? "engineer"}` },
                  ],
                }
              : t,
          ),
        };
      }
      if (dialog?.mode === "status" && dialog.row) {
        const next = values.status as ServiceStatus;
        return {
          ...prev,
          tickets: prev.tickets.map((t) =>
            t.id === dialog.row!.id
              ? {
                  ...t,
                  status: next,
                  timeline: [...t.timeline, { at: now(), event: `Status → ${next}` }],
                }
              : t,
          ),
        };
      }
      return prev;
    });
    setSubmitting(false);
    setDialog(null);
    toast.success("Ticket updated");
  };

  const closeTicket = (t: Ticket) => {
    s.setStore((prev) => ({
      ...prev,
      tickets: prev.tickets.map((x) =>
        x.id === t.id
          ? {
              ...x,
              status: "Closed",
              timeline: [...x.timeline, { at: now(), event: "Ticket closed" }],
            }
          : x,
      ),
    }));
    toast.success(`Ticket ${t.code} closed`);
  };

  const engineerName = (id?: string | null) =>
    s.store.engineers.find((e) => e.id === id)?.name ?? "—";

  return (
    <DataCard>
      <div className="p-5 flex items-center gap-2">
        <div className="flex-1" />
        <Button
          onClick={() => setDialog({ mode: "create" })}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Plus className="h-4 w-4" /> Create ticket
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Complaint</TableHead>
            <TableHead>Engineer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {s.store.tickets.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-10">
                No tickets yet.
              </TableCell>
            </TableRow>
          )}
          {s.store.tickets.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="font-mono text-xs">{t.code}</TableCell>
              <TableCell className="font-medium">{t.subject}</TableCell>
              <TableCell className="font-mono text-xs">{t.complaintCode ?? "—"}</TableCell>
              <TableCell>{engineerName(t.engineerId)}</TableCell>
              <TableCell>
                <StatusPill status={t.status} />
              </TableCell>
              <TableCell className="text-right">
                <div className="inline-flex gap-1 flex-wrap justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDialog({ mode: "assign", row: t })}
                    disabled={t.status === "Closed"}
                  >
                    {t.engineerId ? "Reassign" : "Assign"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDialog({ mode: "status", row: t })}
                    disabled={t.status === "Closed"}
                  >
                    Status
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setTimelineFor(t)}>
                    <History className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => closeTicket(t)}
                    disabled={t.status === "Closed"}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <CrudDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={
          dialog?.mode === "create"
            ? "Create ticket"
            : dialog?.mode === "assign"
              ? `Assign engineer — ${dialog.row?.code ?? ""}`
              : dialog?.mode === "status"
                ? `Update status — ${dialog.row?.code ?? ""}`
                : ""
        }
        fields={
          dialog?.mode === "create"
            ? createFields
            : dialog?.mode === "assign"
              ? assignFields
              : dialog?.mode === "status"
                ? statusFields
                : []
        }
        initial={
          dialog?.row
            ? { engineerId: dialog.row.engineerId ?? "", status: dialog.row.status }
            : null
        }
        submitting={submitting}
        onSubmit={submit}
      />

      <Dialog open={!!timelineFor} onOpenChange={(o) => !o && setTimelineFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Timeline — {timelineFor?.code}</DialogTitle>
          </DialogHeader>
          <ol className="relative border-l pl-5 space-y-3 text-sm">
            {timelineFor?.timeline.map((e, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                <div className="text-xs text-muted-foreground">
                  {new Date(e.at).toLocaleString()}
                </div>
                <div>{e.event}</div>
              </li>
            ))}
          </ol>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTimelineFor(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DataCard>
  );
}

/* ---------------- Engineers ---------------- */

function EngineersSection({ s }: { s: S }) {
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; row?: Engineer } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fields: FieldDef[] = [
    { name: "name", label: "Name", type: "text", required: true },
    { name: "phone", label: "Phone", type: "phone", required: true },
    { name: "specialty", label: "Specialty", type: "text", required: true },
    {
      name: "availability",
      label: "Availability",
      type: "select",
      required: true,
      options: [
        { label: "Available", value: "Available" },
        { label: "Busy", value: "Busy" },
        { label: "Off Duty", value: "Off Duty" },
      ],
    },
  ];

  const submit = async (values: Record<string, unknown>) => {
    if (!values.name || !values.phone || !values.specialty || !values.availability) {
      toast.error("Please fill all required fields");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      if (dialog?.mode === "edit" && dialog.row) {
        return {
          ...prev,
          engineers: prev.engineers.map((e) =>
            e.id === dialog.row!.id ? ({ ...e, ...values } as Engineer) : e,
          ),
        };
      }
      const eng: Engineer = {
        id: cryptoId(),
        name: String(values.name),
        phone: String(values.phone),
        specialty: String(values.specialty),
        availability: values.availability as Engineer["availability"],
      };
      return { ...prev, engineers: [eng, ...prev.engineers] };
    });
    setSubmitting(false);
    setDialog(null);
    toast.success("Engineer saved");
  };

  const setAvail = (e: Engineer, av: Engineer["availability"]) => {
    s.setStore((prev) => ({
      ...prev,
      engineers: prev.engineers.map((x) => (x.id === e.id ? { ...x, availability: av } : x)),
    }));
  };

  return (
    <DataCard>
      <div className="p-5 flex items-center gap-2">
        <div className="flex-1" />
        <Button
          onClick={() => setDialog({ mode: "create" })}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Plus className="h-4 w-4" /> Add engineer
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Specialty</TableHead>
            <TableHead>Availability</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {s.store.engineers.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="font-medium">{e.name}</TableCell>
              <TableCell className="text-sm">{e.phone}</TableCell>
              <TableCell>{e.specialty}</TableCell>
              <TableCell>
                <Select
                  value={e.availability}
                  onValueChange={(v) => setAvail(e, v as Engineer["availability"])}
                >
                  <SelectTrigger className="h-8 w-[140px] rounded-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Available">Available</SelectItem>
                    <SelectItem value="Busy">Busy</SelectItem>
                    <SelectItem value="Off Duty">Off Duty</SelectItem>
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDialog({ mode: "edit", row: e })}
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CrudDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog?.mode === "edit" ? "Edit engineer" : "Add engineer"}
        fields={fields}
        initial={dialog?.row ?? null}
        submitting={submitting}
        onSubmit={submit}
      />
    </DataCard>
  );
}

/* ---------------- Status board ---------------- */

function StatusSection({ s }: { s: S }) {
  const counts = STATUSES.reduce<Record<string, Ticket[]>>((acc, k) => {
    acc[k] = [];
    return acc;
  }, {});
  for (const t of s.store.tickets) counts[t.status].push(t);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {STATUSES.map((st) => (
        <DataCard key={st} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold text-sm">{st}</div>
            <Badge variant="secondary">{counts[st].length}</Badge>
          </div>
          <div className="space-y-2">
            {counts[st].length === 0 && (
              <div className="text-xs text-muted-foreground py-6 text-center">Empty</div>
            )}
            {counts[st].map((t) => (
              <div key={t.id} className="rounded-xl border p-3 bg-card">
                <div className="font-mono text-[11px] text-muted-foreground">{t.code}</div>
                <div className="text-sm font-medium mt-0.5 line-clamp-2">{t.subject}</div>
                <div className="text-[11px] text-muted-foreground mt-1">{t.createdAt}</div>
              </div>
            ))}
          </div>
        </DataCard>
      ))}
    </div>
  );
}

/* ---------------- Spare Parts ---------------- */

function PartsSection({ s }: { s: S }) {
  const [dialog, setDialog] = useState<{ mode: "create" | "edit" | "use"; row?: SparePart } | null>(
    null,
  );
  const [history, setHistory] = useState<SparePart | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fields: FieldDef[] = [
    { name: "sku", label: "SKU", type: "text", required: true },
    { name: "name", label: "Name", type: "text", required: true },
    { name: "stock", label: "Stock", type: "number", required: true, step: "1" },
    { name: "price", label: "Price", type: "number", required: true, step: "0.01" },
  ];
  const useFields: FieldDef[] = [
    {
      name: "ticketCode",
      label: "Ticket",
      type: "select",
      required: true,
      options: s.store.tickets.map((t) => ({ label: `${t.code} — ${t.subject}`, value: t.code })),
    },
    { name: "qty", label: "Quantity", type: "number", required: true, step: "1" },
  ];

  const submit = async (values: Record<string, unknown>) => {
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      if (dialog?.mode === "create") {
        if (!values.sku || !values.name) return prev;
        const p: SparePart = {
          id: cryptoId(),
          sku: String(values.sku),
          name: String(values.name),
          stock: Number(values.stock ?? 0),
          price: Number(values.price ?? 0),
        };
        return { ...prev, parts: [p, ...prev.parts] };
      }
      if (dialog?.mode === "edit" && dialog.row) {
        return {
          ...prev,
          parts: prev.parts.map((p) =>
            p.id === dialog.row!.id
              ? ({
                  ...p,
                  ...values,
                  stock: Number(values.stock),
                  price: Number(values.price),
                } as SparePart)
              : p,
          ),
        };
      }
      if (dialog?.mode === "use" && dialog.row) {
        const qty = Number(values.qty);
        if (qty > dialog.row.stock) {
          toast.error("Not enough stock");
          return prev;
        }
        return {
          ...prev,
          parts: prev.parts.map((p) =>
            p.id === dialog.row!.id ? { ...p, stock: p.stock - qty } : p,
          ),
          usage: [
            {
              id: cryptoId(),
              partSku: dialog.row.sku,
              ticketCode: String(values.ticketCode),
              qty,
              at: now(),
            },
            ...prev.usage,
          ],
        };
      }
      return prev;
    });
    setSubmitting(false);
    setDialog(null);
    toast.success("Saved");
  };

  return (
    <DataCard>
      <div className="p-5 flex items-center gap-2">
        <div className="flex-1" />
        <Button
          onClick={() => setDialog({ mode: "create" })}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Plus className="h-4 w-4" /> Add spare part
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Stock</TableHead>
            <TableHead>Price</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {s.store.parts.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-mono text-xs">{p.sku}</TableCell>
              <TableCell className="font-medium">{p.name}</TableCell>
              <TableCell>
                <span className={p.stock <= 5 ? "text-destructive font-semibold" : ""}>
                  {p.stock}
                </span>
              </TableCell>
              <TableCell>₹{p.price.toFixed(2)}</TableCell>
              <TableCell className="text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDialog({ mode: "use", row: p })}
                  >
                    <Wrench className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setHistory(p)}>
                    <History className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDialog({ mode: "edit", row: p })}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <CrudDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={
          dialog?.mode === "create"
            ? "Add spare part"
            : dialog?.mode === "edit"
              ? `Edit ${dialog.row?.sku ?? ""}`
              : dialog?.mode === "use"
                ? `Use ${dialog.row?.sku ?? ""} in ticket`
                : ""
        }
        fields={dialog?.mode === "use" ? useFields : fields}
        initial={dialog?.row ?? null}
        submitting={submitting}
        onSubmit={submit}
      />

      <Dialog open={!!history} onOpenChange={(o) => !o && setHistory(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Usage history — {history?.sku}</DialogTitle>
          </DialogHeader>
          <div className="text-sm">
            {(() => {
              const items = s.store.usage.filter((u) => u.partSku === history?.sku);
              if (items.length === 0)
                return (
                  <div className="text-muted-foreground py-6 text-center">
                    No usage recorded yet.
                  </div>
                );
              return (
                <ul className="space-y-2">
                  {items.map((u) => (
                    <li key={u.id} className="flex items-center justify-between border-b pb-2">
                      <div>
                        <span className="font-mono text-xs">{u.ticketCode}</span> — qty {u.qty}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(u.at).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHistory(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DataCard>
  );
}

/* ---------------- Delivery ---------------- */

function DeliverySection({ s }: { s: S }) {
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; row?: Delivery } | null>(null);
  const [sig, setSig] = useState<Delivery | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fields: FieldDef[] = [
    {
      name: "ticketCode",
      label: "Ticket",
      type: "select",
      required: true,
      options: s.store.tickets.map((t) => ({ label: `${t.code} — ${t.subject}`, value: t.code })),
    },
    { name: "customer", label: "Customer", type: "text", required: true },
    { name: "scheduledFor", label: "Delivery date", type: "date", required: true },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: [
        { label: "Scheduled", value: "Scheduled" },
        { label: "Out for Delivery", value: "Out for Delivery" },
        { label: "Delivered", value: "Delivered" },
        { label: "Cancelled", value: "Cancelled" },
      ],
    },
    { name: "address", label: "Address", type: "textarea", required: true },
  ];

  const submit = async (values: Record<string, unknown>) => {
    if (
      !values.ticketCode ||
      !values.customer ||
      !values.scheduledFor ||
      !values.status ||
      !values.address
    ) {
      toast.error("Please fill all required fields");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));
    s.setStore((prev) => {
      if (dialog?.mode === "edit" && dialog.row) {
        return {
          ...prev,
          deliveries: prev.deliveries.map((d) =>
            d.id === dialog.row!.id ? ({ ...d, ...values } as Delivery) : d,
          ),
        };
      }
      const num = 3000 + prev.deliveries.length + 1;
      const d: Delivery = {
        id: cryptoId(),
        code: `DLV-${num}`,
        ticketCode: String(values.ticketCode),
        customer: String(values.customer),
        address: String(values.address),
        scheduledFor: String(values.scheduledFor),
        status: values.status as Delivery["status"],
      };
      return { ...prev, deliveries: [d, ...prev.deliveries] };
    });
    setSubmitting(false);
    setDialog(null);
    toast.success("Delivery saved");
  };

  const markDelivered = (d: Delivery, signature: string) => {
    if (!signature.trim()) {
      toast.error("Signature is required");
      return;
    }
    s.setStore((prev) => ({
      ...prev,
      deliveries: prev.deliveries.map((x) =>
        x.id === d.id ? { ...x, status: "Delivered", signature, deliveredAt: now() } : x,
      ),
    }));
    toast.success(`${d.code} marked delivered`);
    setSig(null);
  };

  return (
    <DataCard>
      <div className="p-5 flex items-center gap-2">
        <div className="flex-1" />
        <Button
          onClick={() => setDialog({ mode: "create" })}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Plus className="h-4 w-4" /> New delivery
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Ticket</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Signature</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {s.store.deliveries.map((d) => (
            <TableRow key={d.id}>
              <TableCell className="font-mono text-xs">{d.code}</TableCell>
              <TableCell className="font-mono text-xs">{d.ticketCode}</TableCell>
              <TableCell className="font-medium">{d.customer}</TableCell>
              <TableCell>{d.scheduledFor}</TableCell>
              <TableCell>
                <StatusPill status={d.status} />
              </TableCell>
              <TableCell>
                {d.signature ? (
                  <span className="inline-flex items-center gap-1 text-success text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Signed
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDialog({ mode: "edit", row: d })}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSig(d)}
                    disabled={d.status === "Delivered" || d.status === "Cancelled"}
                  >
                    Sign
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <CrudDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog?.mode === "edit" ? `Edit ${dialog.row?.code ?? ""}` : "New delivery"}
        fields={fields}
        initial={dialog?.row ?? null}
        submitting={submitting}
        onSubmit={submit}
      />

      <SignatureDialog delivery={sig} onCancel={() => setSig(null)} onConfirm={markDelivered} />
    </DataCard>
  );
}

function SignatureDialog({
  delivery,
  onCancel,
  onConfirm,
}: {
  delivery: Delivery | null;
  onCancel: () => void;
  onConfirm: (d: Delivery, sig: string) => void;
}) {
  const [name, setName] = useState("");
  useEffect(() => {
    setName("");
  }, [delivery]);
  return (
    <Dialog open={!!delivery} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Customer signature — {delivery?.code}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Have the customer type their full name to confirm receipt of the delivery.
          </p>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Customer full name"
          />
          <div className="rounded-xl border border-dashed p-6 text-center bg-muted/40">
            <div className="text-xs text-muted-foreground mb-2">Signature preview</div>
            <div
              className="font-signature text-2xl italic tracking-wide"
              style={{ fontFamily: "cursive" }}
            >
              {name || "—"}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            onClick={() => delivery && onConfirm(delivery, name)}
            className="bg-gradient-primary text-primary-foreground"
          >
            Confirm delivery
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- shared bits ---------------- */

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone: Record<string, string> = {
    Open: "bg-info/15 text-info",
    Assigned: "bg-primary/15 text-primary",
    "In Progress": "bg-warning/15 text-warning",
    Completed: "bg-success/15 text-success",
    Closed: "bg-muted text-muted-foreground",
    Scheduled: "bg-info/15 text-info",
    "Out for Delivery": "bg-warning/15 text-warning",
    Delivered: "bg-success/15 text-success",
    Cancelled: "bg-destructive/15 text-destructive",
  };
  const cls = tone[status] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${cls}`}
    >
      {status}
    </span>
  );
}
