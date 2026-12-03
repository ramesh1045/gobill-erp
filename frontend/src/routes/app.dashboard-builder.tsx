import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  LayoutDashboard,
  Plus,
  Copy,
  Trash2,
  Edit3,
  Share2,
  Eye,
  Save,
  Send,
  Filter,
  BarChart3,
  LineChart as LineIcon,
  PieChart as PieIcon,
  Table as TableIcon,
  Calendar as CalendarIcon,
  Bell,
  Activity,
  Zap,
  Gauge,
  Image as ImageIcon,
  Type,
  TrendingUp,
  CircleDot,
  GripVertical,
  X,
  Loader2,
  Users,
  Building2,
  ArrowUp,
  ArrowDown,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { PageHeader, DataCard, KpiCard, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/app/dashboard-builder")({
  head: () => ({
    meta: [
      { title: "Dashboard Builder — GoBill ERP" },
      {
        name: "description",
        content: "Design custom dashboards with drag-and-drop widgets, charts and KPIs.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardBuilderPage,
});

// ---------- Types ----------
type WidgetType =
  | "kpi"
  | "line"
  | "bar"
  | "pie"
  | "area"
  | "donut"
  | "table"
  | "calendar"
  | "activities"
  | "notifications"
  | "quickActions"
  | "progress"
  | "gauge"
  | "text"
  | "image";

type Visibility = "private" | "shared" | "department" | "company";
type DashStatus = "Draft" | "Active" | "Inactive";
type PermKey = "view" | "edit" | "delete" | "share" | "publish";

type Widget = {
  id: string;
  type: WidgetType;
  title: string;
  w: 1 | 2 | 3 | 4; // grid columns (of 4)
  h: 1 | 2 | 3; // row spans
  config: Record<string, unknown>;
};

type FilterCfg = {
  dateRange?: { from: string; to: string };
  branch?: string;
  user?: string;
  customer?: string;
  product?: string;
  supplier?: string;
  salesExecutive?: string;
  status?: string;
};

type Dashboard = {
  id: string;
  name: string;
  description?: string;
  status: DashStatus;
  visibility: Visibility;
  sharedWith: string[]; // emails/user ids
  permissions: Record<string, PermKey[]>; // subject -> perms
  filters: FilterCfg;
  widgets: Widget[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

// ---------- Persistence ----------
const LS_KEY = "gobill.dashboard-builder.v1";

function useLocal<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [key, state]);
  return [state, setState];
}

const uid = () => Math.random().toString(36).slice(2, 10);
const nowIso = () => new Date().toISOString();

// ---------- Demo/sample data for widget previews ----------
const sampleSeries = [
  { name: "Jan", sales: 4200, orders: 24 },
  { name: "Feb", sales: 5100, orders: 31 },
  { name: "Mar", sales: 4800, orders: 28 },
  { name: "Apr", sales: 6100, orders: 42 },
  { name: "May", sales: 7400, orders: 51 },
  { name: "Jun", sales: 6800, orders: 47 },
];
const samplePie = [
  { name: "Retail", value: 42 },
  { name: "Wholesale", value: 28 },
  { name: "Online", value: 18 },
  { name: "Other", value: 12 },
];
const pieColors = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--info))",
];

// ---------- Widget catalog ----------
const WIDGET_CATALOG: {
  type: WidgetType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultSize: { w: Widget["w"]; h: Widget["h"] };
}[] = [
  { type: "kpi", label: "KPI Card", icon: TrendingUp, defaultSize: { w: 1, h: 1 } },
  { type: "line", label: "Line Chart", icon: LineIcon, defaultSize: { w: 2, h: 2 } },
  { type: "bar", label: "Bar Chart", icon: BarChart3, defaultSize: { w: 2, h: 2 } },
  { type: "pie", label: "Pie Chart", icon: PieIcon, defaultSize: { w: 2, h: 2 } },
  { type: "area", label: "Area Chart", icon: Activity, defaultSize: { w: 2, h: 2 } },
  { type: "donut", label: "Donut Chart", icon: CircleDot, defaultSize: { w: 2, h: 2 } },
  { type: "table", label: "Table", icon: TableIcon, defaultSize: { w: 4, h: 2 } },
  { type: "calendar", label: "Calendar", icon: CalendarIcon, defaultSize: { w: 2, h: 2 } },
  { type: "activities", label: "Recent Activities", icon: Activity, defaultSize: { w: 2, h: 2 } },
  { type: "notifications", label: "Notifications", icon: Bell, defaultSize: { w: 2, h: 2 } },
  { type: "quickActions", label: "Quick Actions", icon: Zap, defaultSize: { w: 2, h: 1 } },
  { type: "progress", label: "Progress Bar", icon: TrendingUp, defaultSize: { w: 2, h: 1 } },
  { type: "gauge", label: "Gauge Chart", icon: Gauge, defaultSize: { w: 1, h: 1 } },
  { type: "text", label: "Text Widget", icon: Type, defaultSize: { w: 2, h: 1 } },
  { type: "image", label: "Image Widget", icon: ImageIcon, defaultSize: { w: 2, h: 2 } },
];

// ---------- Seed ----------
const seedDashboard = (): Dashboard => ({
  id: uid(),
  name: "Sales Overview",
  description: "Monthly sales snapshot with KPIs and trends",
  status: "Active",
  visibility: "company",
  sharedWith: [],
  permissions: {
    admin: ["view", "edit", "delete", "share", "publish"],
    manager: ["view", "edit"],
    staff: ["view"],
  },
  filters: {},
  widgets: [
    {
      id: uid(),
      type: "kpi",
      title: "Revenue (MTD)",
      w: 1,
      h: 1,
      config: { value: "₹4.82L", delta: "+12.4%", trend: "up" },
    },
    {
      id: uid(),
      type: "kpi",
      title: "Orders",
      w: 1,
      h: 1,
      config: { value: "1,284", delta: "+6.1%", trend: "up" },
    },
    {
      id: uid(),
      type: "kpi",
      title: "Avg. Ticket",
      w: 1,
      h: 1,
      config: { value: "₹3,754", delta: "-1.2%", trend: "down" },
    },
    {
      id: uid(),
      type: "kpi",
      title: "Active Customers",
      w: 1,
      h: 1,
      config: { value: "312", delta: "+8", trend: "up" },
    },
    { id: uid(), type: "line", title: "Sales Trend", w: 2, h: 2, config: {} },
    { id: uid(), type: "pie", title: "Channel Mix", w: 2, h: 2, config: {} },
  ],
  createdBy: "you@gobill",
  createdAt: nowIso(),
  updatedAt: nowIso(),
});

// ---------- Main page ----------
function DashboardBuilderPage() {
  const [dashboards, setDashboards] = useLocal<Dashboard[]>(LS_KEY, [seedDashboard()]);
  const [activeId, setActiveId] = useState<string | null>(dashboards[0]?.id ?? null);
  const [designerOpen, setDesignerOpen] = useState(false);
  const [nameDlg, setNameDlg] = useState<{
    open: boolean;
    mode: "create" | "rename";
    id?: string;
    name: string;
    desc: string;
  }>({ open: false, mode: "create", name: "", desc: "" });
  const [shareDlg, setShareDlg] = useState<{ open: boolean; id?: string }>({ open: false });
  const [previewId, setPreviewId] = useState<string | null>(null);

  const active = useMemo(
    () => dashboards.find((d) => d.id === activeId) ?? null,
    [dashboards, activeId],
  );
  const previewDash = useMemo(
    () => dashboards.find((d) => d.id === previewId) ?? null,
    [dashboards, previewId],
  );

  const upsert = (d: Dashboard) =>
    setDashboards((prev) => {
      const exists = prev.some((x) => x.id === d.id);
      return exists
        ? prev.map((x) => (x.id === d.id ? { ...d, updatedAt: nowIso() } : x))
        : [...prev, d];
    });

  const nameExists = (name: string, ignoreId?: string) =>
    dashboards.some(
      (d) => d.name.trim().toLowerCase() === name.trim().toLowerCase() && d.id !== ignoreId,
    );

  const handleCreate = () => setNameDlg({ open: true, mode: "create", name: "", desc: "" });

  const handleSaveName = () => {
    const name = nameDlg.name.trim();
    if (!name) {
      toast.error("Name is required");
      return;
    }
    if (nameExists(name, nameDlg.id)) {
      toast.error("A dashboard with this name already exists");
      return;
    }
    if (nameDlg.mode === "create") {
      const d: Dashboard = {
        id: uid(),
        name,
        description: nameDlg.desc,
        status: "Draft",
        visibility: "private",
        sharedWith: [],
        permissions: { admin: ["view", "edit", "delete", "share", "publish"] },
        filters: {},
        widgets: [],
        createdBy: "you@gobill",
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      upsert(d);
      setActiveId(d.id);
      toast.success("Dashboard created");
    } else if (nameDlg.id) {
      const target = dashboards.find((x) => x.id === nameDlg.id);
      if (target) {
        upsert({ ...target, name, description: nameDlg.desc });
        toast.success("Dashboard renamed");
      }
    }
    setNameDlg({ open: false, mode: "create", name: "", desc: "" });
  };

  const handleDuplicate = (id: string) => {
    const src = dashboards.find((x) => x.id === id);
    if (!src) return;
    let base = `${src.name} (Copy)`;
    let n = 2;
    while (nameExists(base)) {
      base = `${src.name} (Copy ${n++})`;
    }
    const dup: Dashboard = {
      ...src,
      id: uid(),
      name: base,
      status: "Draft",
      widgets: src.widgets.map((w) => ({ ...w, id: uid() })),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    upsert(dup);
    toast.success("Dashboard duplicated");
  };

  const handleDelete = (id: string) => {
    setDashboards((prev) => prev.filter((x) => x.id !== id));
    if (activeId === id) setActiveId(null);
    toast.success("Dashboard deleted");
  };

  const handlePublish = (id: string) => {
    const t = dashboards.find((x) => x.id === id);
    if (!t) return;
    if (t.widgets.length === 0) {
      toast.error("Add at least one widget before publishing");
      return;
    }
    upsert({ ...t, status: "Active" });
    toast.success("Dashboard published");
  };

  const handleSaveDraft = (id: string) => {
    const t = dashboards.find((x) => x.id === id);
    if (!t) return;
    upsert({ ...t, status: "Draft" });
    toast.success("Draft saved");
  };

  const kpis = [
    { label: "Dashboards", value: String(dashboards.length) },
    { label: "Published", value: String(dashboards.filter((d) => d.status === "Active").length) },
    { label: "Drafts", value: String(dashboards.filter((d) => d.status === "Draft").length) },
    { label: "Shared", value: String(dashboards.filter((d) => d.visibility !== "private").length) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Builder"
        subtitle="Design custom dashboards with drag-and-drop widgets, charts and filters"
        actions={
          <>
            <Button
              variant="outline"
              className="rounded-full h-10 gap-1.5"
              onClick={() => active && setPreviewId(active.id)}
              disabled={!active}
            >
              <Eye className="h-4 w-4" /> Preview
            </Button>
            <Button
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={handleCreate}
            >
              <Plus className="h-4 w-4" /> New Dashboard
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} {...k} i={i} />
        ))}
      </div>

      <Tabs defaultValue="saved" className="space-y-4">
        <TabsList className="rounded-full">
          <TabsTrigger value="saved" className="rounded-full">
            Saved Dashboards
          </TabsTrigger>
          <TabsTrigger value="designer" className="rounded-full" disabled={!active}>
            Designer
          </TabsTrigger>
          <TabsTrigger value="filters" className="rounded-full" disabled={!active}>
            Filters
          </TabsTrigger>
          <TabsTrigger value="sharing" className="rounded-full" disabled={!active}>
            Sharing & Permissions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="saved">
          <DataCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead>Widgets</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboards.map((d) => (
                  <TableRow key={d.id} className={activeId === d.id ? "bg-muted/40" : ""}>
                    <TableCell>
                      <button
                        className="font-medium hover:underline text-left"
                        onClick={() => setActiveId(d.id)}
                      >
                        {d.name}
                      </button>
                      {d.description && (
                        <div className="text-xs text-muted-foreground mt-0.5">{d.description}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={d.status} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="capitalize">
                        {d.visibility}
                      </Badge>
                    </TableCell>
                    <TableCell>{d.widgets.length}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(d.updatedAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="sm" variant="ghost" className="rounded-full">
                            Actions
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-2xl">
                          <DropdownMenuItem
                            onClick={() => {
                              setActiveId(d.id);
                            }}
                          >
                            <Edit3 className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setPreviewId(d.id)}>
                            <Eye className="h-4 w-4 mr-2" /> Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              setNameDlg({
                                open: true,
                                mode: "rename",
                                id: d.id,
                                name: d.name,
                                desc: d.description ?? "",
                              })
                            }
                          >
                            <Edit3 className="h-4 w-4 mr-2" /> Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDuplicate(d.id)}>
                            <Copy className="h-4 w-4 mr-2" /> Duplicate
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setShareDlg({ open: true, id: d.id })}>
                            <Share2 className="h-4 w-4 mr-2" /> Share & Permissions
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {d.status === "Active" ? (
                            <DropdownMenuItem onClick={() => handleSaveDraft(d.id)}>
                              <Save className="h-4 w-4 mr-2" /> Unpublish (Draft)
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => handlePublish(d.id)}>
                              <Send className="h-4 w-4 mr-2" /> Publish
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(d.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {dashboards.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                      No dashboards yet. Click "New Dashboard" to start.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        <TabsContent value="designer">
          {active && (
            <Designer
              dashboard={active}
              onChange={upsert}
              onPublish={() => handlePublish(active.id)}
              onSaveDraft={() => handleSaveDraft(active.id)}
              onPreview={() => setPreviewId(active.id)}
            />
          )}
        </TabsContent>

        <TabsContent value="filters">
          {active && <FiltersPanel dashboard={active} onChange={upsert} />}
        </TabsContent>

        <TabsContent value="sharing">
          {active && <SharingPanel dashboard={active} onChange={upsert} />}
        </TabsContent>
      </Tabs>

      {/* Create / Rename dialog */}
      <Dialog open={nameDlg.open} onOpenChange={(o) => setNameDlg((s) => ({ ...s, open: o }))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {nameDlg.mode === "create" ? "Create Dashboard" : "Rename Dashboard"}
            </DialogTitle>
            <DialogDescription>Give your dashboard a unique name.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                value={nameDlg.name}
                onChange={(e) => setNameDlg((s) => ({ ...s, name: e.target.value }))}
                placeholder="e.g. Sales Overview"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={nameDlg.desc}
                onChange={(e) => setNameDlg((s) => ({ ...s, desc: e.target.value }))}
                placeholder="Optional description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setNameDlg({ open: false, mode: "create", name: "", desc: "" })}
            >
              Cancel
            </Button>
            <Button
              className="bg-gradient-primary text-primary-foreground"
              onClick={handleSaveName}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share dialog */}
      <ShareDialog
        open={shareDlg.open}
        onOpenChange={(o) => setShareDlg({ open: o, id: o ? shareDlg.id : undefined })}
        dashboard={dashboards.find((d) => d.id === shareDlg.id) ?? null}
        onChange={upsert}
      />

      {/* Preview */}
      <Dialog open={!!previewId} onOpenChange={(o) => !o && setPreviewId(null)}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4" /> {previewDash?.name}
              {previewDash && <StatusBadge status={previewDash.status} />}
            </DialogTitle>
            <DialogDescription>
              Preview mode — how end users will see this dashboard.
            </DialogDescription>
          </DialogHeader>
          {previewDash && <WidgetGrid widgets={previewDash.widgets} readOnly />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- Designer ----------
function Designer({
  dashboard,
  onChange,
  onPublish,
  onSaveDraft,
  onPreview,
}: {
  dashboard: Dashboard;
  onChange: (d: Dashboard) => void;
  onPublish: () => void;
  onSaveDraft: () => void;
  onPreview: () => void;
}) {
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [editing, setEditing] = useState<Widget | null>(null);

  const addWidget = (type: WidgetType) => {
    const meta = WIDGET_CATALOG.find((c) => c.type === type)!;
    const w: Widget = {
      id: uid(),
      type,
      title: meta.label,
      w: meta.defaultSize.w,
      h: meta.defaultSize.h,
      config: defaultConfigFor(type),
    };
    onChange({ ...dashboard, widgets: [...dashboard.widgets, w] });
    toast.success(`${meta.label} added`);
  };

  const removeWidget = (id: string) => {
    onChange({ ...dashboard, widgets: dashboard.widgets.filter((x) => x.id !== id) });
  };

  const moveWidget = (from: number, to: number) => {
    if (from === to || to < 0 || to >= dashboard.widgets.length) return;
    const arr = [...dashboard.widgets];
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);
    onChange({ ...dashboard, widgets: arr });
  };

  const resizeWidget = (id: string, dw: number, dh: number) => {
    onChange({
      ...dashboard,
      widgets: dashboard.widgets.map((x) => {
        if (x.id !== id) return x;
        const nw = Math.min(4, Math.max(1, x.w + dw)) as Widget["w"];
        const nh = Math.min(3, Math.max(1, x.h + dh)) as Widget["h"];
        return { ...x, w: nw, h: nh };
      }),
    });
  };

  const updateWidget = (w: Widget) => {
    onChange({ ...dashboard, widgets: dashboard.widgets.map((x) => (x.id === w.id ? w : x)) });
  };

  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-4">
      {/* Widget Library */}
      <DataCard className="p-4 h-max sticky top-20">
        <div className="text-sm font-semibold mb-3 flex items-center gap-2">
          <LayoutDashboard className="h-4 w-4" /> Widget Library
        </div>
        <div className="grid grid-cols-2 gap-2">
          {WIDGET_CATALOG.map((c) => (
            <button
              key={c.type}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("widget-type", c.type)}
              onClick={() => addWidget(c.type)}
              className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-border/60 hover:bg-accent/40 hover:border-primary/40 transition text-xs"
            >
              <c.icon className="h-4 w-4 text-primary" />
              <span className="truncate">{c.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 text-[11px] text-muted-foreground">Click or drag onto the canvas.</div>
      </DataCard>

      {/* Canvas */}
      <div className="space-y-3">
        <DataCard className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="font-semibold flex-1 min-w-0 truncate">{dashboard.name}</div>
            <StatusBadge status={dashboard.status} />
            <Button
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5"
              onClick={onPreview}
            >
              <Eye className="h-4 w-4" /> Preview
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full gap-1.5"
              onClick={onSaveDraft}
            >
              <Save className="h-4 w-4" /> Save Draft
            </Button>
            <Button
              size="sm"
              className="rounded-full gap-1.5 bg-gradient-primary text-primary-foreground"
              onClick={onPublish}
            >
              <Send className="h-4 w-4" /> Publish
            </Button>
          </div>
        </DataCard>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const t = e.dataTransfer.getData("widget-type") as WidgetType | "";
            if (t) addWidget(t);
          }}
          className="min-h-[400px] rounded-3xl border border-dashed border-border/60 bg-muted/20 p-3"
        >
          {dashboard.widgets.length === 0 ? (
            <div className="h-full min-h-[380px] grid place-items-center text-center text-muted-foreground text-sm">
              <div>
                <LayoutDashboard className="h-8 w-8 mx-auto mb-2 opacity-60" />
                Drag widgets here or click any tile in the library to get started.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-4 auto-rows-[140px] gap-3">
              {dashboard.widgets.map((w, i) => (
                <div
                  key={w.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("widget-idx", String(i))}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIdx(i);
                  }}
                  onDragLeave={() => setDragOverIdx(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromStr = e.dataTransfer.getData("widget-idx");
                    if (fromStr) moveWidget(Number(fromStr), i);
                    setDragOverIdx(null);
                  }}
                  className={`relative rounded-2xl border bg-card shadow-soft overflow-hidden group ${dragOverIdx === i ? "ring-2 ring-primary" : ""}`}
                  style={{
                    gridColumn: `span ${w.w} / span ${w.w}`,
                    gridRow: `span ${w.h} / span ${w.h}`,
                  }}
                >
                  <div className="flex items-center gap-1.5 px-3 py-2 border-b bg-muted/30">
                    <GripVertical className="h-3.5 w-3.5 text-muted-foreground cursor-grab" />
                    <div className="text-xs font-medium truncate flex-1">{w.title}</div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      title="Shrink width"
                      onClick={() => resizeWidget(w.id, -1, 0)}
                    >
                      <Minimize2 className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      title="Expand width"
                      onClick={() => resizeWidget(w.id, 1, 0)}
                    >
                      <Maximize2 className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      title="Shrink height"
                      onClick={() => resizeWidget(w.id, 0, -1)}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      title="Expand height"
                      onClick={() => resizeWidget(w.id, 0, 1)}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      onClick={() => setEditing(w)}
                    >
                      <Edit3 className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-destructive"
                      onClick={() => removeWidget(w.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="p-3 h-[calc(100%-36px)]">
                    <WidgetView widget={w} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <WidgetConfigDialog
        widget={editing}
        onClose={() => setEditing(null)}
        onSave={(w) => {
          updateWidget(w);
          setEditing(null);
          toast.success("Widget updated");
        }}
      />
    </div>
  );
}

function defaultConfigFor(type: WidgetType): Record<string, unknown> {
  switch (type) {
    case "kpi":
      return { value: "0", delta: "+0%", trend: "up" };
    case "progress":
      return { value: 60, label: "Target progress" };
    case "gauge":
      return { value: 72 };
    case "text":
      return { text: "Add your notes here…" };
    case "image":
      return { url: "" };
    default:
      return {};
  }
}

// ---------- Widget preview ----------
function WidgetView({ widget }: { widget: Widget }) {
  const cfg = widget.config as Record<string, string | number>;
  switch (widget.type) {
    case "kpi":
      return (
        <div className="h-full flex flex-col justify-center">
          <div className="text-2xl font-extrabold tracking-tight">{String(cfg.value ?? "—")}</div>
          {cfg.delta && (
            <div
              className={`mt-1 text-xs font-medium ${cfg.trend === "down" ? "text-destructive" : "text-success"}`}
            >
              {String(cfg.delta)}{" "}
              <span className="text-muted-foreground font-normal">vs last mo.</span>
            </div>
          )}
        </div>
      );
    case "line":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sampleSeries}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="name" fontSize={10} />
            <YAxis fontSize={10} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="sales"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      );
    case "bar":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sampleSeries}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="name" fontSize={10} />
            <YAxis fontSize={10} />
            <Tooltip />
            <Bar dataKey="orders" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    case "area":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sampleSeries}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="name" fontSize={10} />
            <YAxis fontSize={10} />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="hsl(var(--primary))"
              fill="hsl(var(--primary) / 0.25)"
            />
          </AreaChart>
        </ResponsiveContainer>
      );
    case "pie":
    case "donut":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={samplePie}
              dataKey="value"
              nameKey="name"
              innerRadius={widget.type === "donut" ? "55%" : 0}
              outerRadius="85%"
            >
              {samplePie.map((_, i) => (
                <Cell key={i} fill={pieColors[i % pieColors.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 10 }} />
          </PieChart>
        </ResponsiveContainer>
      );
    case "table":
      return (
        <div className="h-full overflow-auto text-xs">
          <table className="w-full">
            <thead className="text-muted-foreground">
              <tr>
                <th className="text-left py-1">Month</th>
                <th className="text-right py-1">Sales</th>
                <th className="text-right py-1">Orders</th>
              </tr>
            </thead>
            <tbody>
              {sampleSeries.map((r) => (
                <tr key={r.name} className="border-t">
                  <td className="py-1">{r.name}</td>
                  <td className="py-1 text-right">₹{r.sales.toLocaleString()}</td>
                  <td className="py-1 text-right">{r.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "calendar": {
      const today = new Date();
      const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
      return (
        <div className="text-xs h-full">
          <div className="font-medium mb-1.5">
            {today.toLocaleString("default", { month: "long", year: "numeric" })}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
              <div
                key={d}
                className={`aspect-square grid place-items-center rounded-md text-[10px] ${d === today.getDate() ? "bg-primary text-primary-foreground" : "bg-muted/50"}`}
              >
                {d}
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "activities":
      return (
        <ul className="text-xs space-y-1.5 h-full overflow-auto">
          {[
            "Invoice #INV-1043 created",
            "Payment received ₹12,500",
            "Product SKU-882 restocked",
            "New customer onboarded",
          ].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      );
    case "notifications":
      return (
        <ul className="text-xs space-y-1.5 h-full overflow-auto">
          {["3 invoices overdue", "Low stock: 5 items", "Backup completed"].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <Bell className="h-3 w-3 mt-0.5 text-warning" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      );
    case "quickActions":
      return (
        <div className="grid grid-cols-2 gap-2 h-full">
          {(
            [
              ["New Invoice", "/app/sales"],
              ["Add Customer", "/app/customers"],
              ["Add Product", "/app/products"],
              ["Record Payment", "/app/accounts"],
            ] as const
          ).map(([a, to]) => (
            <Button
              key={a}
              asChild
              variant="outline"
              size="sm"
              className="rounded-full text-xs h-8"
            >
              <Link to={to}>{a}</Link>
            </Button>
          ))}
        </div>
      );
    case "progress":
      return (
        <div className="h-full flex flex-col justify-center gap-2">
          <div className="flex items-center justify-between text-xs">
            <span>{String(cfg.label ?? "Progress")}</span>
            <span className="font-semibold">{Number(cfg.value ?? 0)}%</span>
          </div>
          <Progress value={Number(cfg.value ?? 0)} />
        </div>
      );
    case "gauge": {
      const v = Math.min(100, Math.max(0, Number(cfg.value ?? 0)));
      const angle = (v / 100) * 180;
      return (
        <div className="h-full flex flex-col items-center justify-center">
          <div className="relative w-28 h-14 overflow-hidden">
            <div className="absolute inset-0 rounded-t-full border-8 border-muted" />
            <div
              className="absolute inset-0 rounded-t-full border-8 border-primary"
              style={{
                clipPath: `polygon(0 100%, 0 0, ${50 + 50 * Math.sin((angle * Math.PI) / 180)}% ${50 - 50 * Math.cos((angle * Math.PI) / 180)}%, 50% 100%)`,
              }}
            />
          </div>
          <div className="text-lg font-bold mt-1">{v}%</div>
        </div>
      );
    }
    case "text":
      return (
        <div className="text-sm text-muted-foreground whitespace-pre-wrap">
          {String(cfg.text ?? "")}
        </div>
      );
    case "image":
      return cfg.url ? (
        <img
          src={String(cfg.url)}
          alt={widget.title}
          className="h-full w-full object-cover rounded-lg"
        />
      ) : (
        <div className="h-full grid place-items-center text-xs text-muted-foreground">
          <ImageIcon className="h-6 w-6 mb-1" /> Set an image URL
        </div>
      );
    default:
      return null;
  }
}

function WidgetGrid({ widgets, readOnly }: { widgets: Widget[]; readOnly?: boolean }) {
  if (widgets.length === 0)
    return (
      <div className="text-center text-muted-foreground py-8 text-sm">No widgets to display.</div>
    );
  return (
    <div className="grid grid-cols-4 auto-rows-[140px] gap-3">
      {widgets.map((w) => (
        <div
          key={w.id}
          className="rounded-2xl border bg-card shadow-soft overflow-hidden"
          style={{ gridColumn: `span ${w.w} / span ${w.w}`, gridRow: `span ${w.h} / span ${w.h}` }}
        >
          <div className="px-3 py-2 border-b bg-muted/30 text-xs font-medium truncate">
            {w.title}
          </div>
          <div className="p-3 h-[calc(100%-32px)]">
            <WidgetView widget={w} />
          </div>
        </div>
      ))}
      {!readOnly && null}
    </div>
  );
}

// ---------- Widget config dialog ----------
function WidgetConfigDialog({
  widget,
  onClose,
  onSave,
}: {
  widget: Widget | null;
  onClose: () => void;
  onSave: (w: Widget) => void;
}) {
  const [draft, setDraft] = useState<Widget | null>(widget);
  useEffect(() => {
    setDraft(widget);
  }, [widget]);
  if (!draft) return null;
  const cfg = draft.config as Record<string, string | number>;

  const setCfg = (patch: Record<string, string | number>) =>
    setDraft({ ...draft, config: { ...draft.config, ...patch } });

  const handleSave = () => {
    if (!draft.title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (draft.type === "image" && cfg.url && !/^https?:\/\//.test(String(cfg.url))) {
      toast.error("Image URL must start with http(s)://");
      return;
    }
    if (draft.type === "progress") {
      const v = Number(cfg.value ?? 0);
      if (isNaN(v) || v < 0 || v > 100) {
        toast.error("Progress must be 0–100");
        return;
      }
    }
    onSave(draft);
  };

  return (
    <Dialog open={!!widget} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Configure Widget</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Width (cols)</Label>
              <Select
                value={String(draft.w)}
                onValueChange={(v) => setDraft({ ...draft, w: Number(v) as Widget["w"] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Height (rows)</Label>
              <Select
                value={String(draft.h)}
                onValueChange={(v) => setDraft({ ...draft, h: Number(v) as Widget["h"] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {draft.type === "kpi" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <Label>Value</Label>
                <Input
                  value={String(cfg.value ?? "")}
                  onChange={(e) => setCfg({ value: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Delta</Label>
                <Input
                  value={String(cfg.delta ?? "")}
                  onChange={(e) => setCfg({ delta: e.target.value })}
                  placeholder="+12.4%"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Trend</Label>
                <Select
                  value={String(cfg.trend ?? "up")}
                  onValueChange={(v) => setCfg({ trend: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="up">Up</SelectItem>
                    <SelectItem value="down">Down</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          {draft.type === "progress" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Label</Label>
                <Input
                  value={String(cfg.label ?? "")}
                  onChange={(e) => setCfg({ label: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Value (%)</Label>
                <Input
                  type="number"
                  value={String(cfg.value ?? 0)}
                  onChange={(e) => setCfg({ value: Number(e.target.value) })}
                />
              </div>
            </div>
          )}
          {draft.type === "gauge" && (
            <div className="space-y-1.5">
              <Label>Value (%)</Label>
              <Input
                type="number"
                value={String(cfg.value ?? 0)}
                onChange={(e) => setCfg({ value: Number(e.target.value) })}
              />
            </div>
          )}
          {draft.type === "text" && (
            <div className="space-y-1.5">
              <Label>Text</Label>
              <Textarea
                rows={5}
                value={String(cfg.text ?? "")}
                onChange={(e) => setCfg({ text: e.target.value })}
              />
            </div>
          )}
          {draft.type === "image" && (
            <div className="space-y-1.5">
              <Label>Image URL</Label>
              <Input
                value={String(cfg.url ?? "")}
                onChange={(e) => setCfg({ url: e.target.value })}
                placeholder="https://…"
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button className="bg-gradient-primary text-primary-foreground" onClick={handleSave}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Filters ----------
function FiltersPanel({
  dashboard,
  onChange,
}: {
  dashboard: Dashboard;
  onChange: (d: Dashboard) => void;
}) {
  const f = dashboard.filters;
  const set = (patch: Partial<FilterCfg>) =>
    onChange({ ...dashboard, filters: { ...f, ...patch } });

  return (
    <DataCard className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="h-4 w-4 text-primary" />
        <div className="font-semibold">Dashboard Filters</div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Date from</Label>
          <Input
            type="date"
            value={f.dateRange?.from ?? ""}
            onChange={(e) =>
              set({ dateRange: { from: e.target.value, to: f.dateRange?.to ?? "" } })
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label>Date to</Label>
          <Input
            type="date"
            value={f.dateRange?.to ?? ""}
            onChange={(e) =>
              set({ dateRange: { from: f.dateRange?.from ?? "", to: e.target.value } })
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label>Branch</Label>
          <Input
            value={f.branch ?? ""}
            onChange={(e) => set({ branch: e.target.value })}
            placeholder="All branches"
          />
        </div>
        <div className="space-y-1.5">
          <Label>User</Label>
          <Input
            value={f.user ?? ""}
            onChange={(e) => set({ user: e.target.value })}
            placeholder="All users"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Customer</Label>
          <Input
            value={f.customer ?? ""}
            onChange={(e) => set({ customer: e.target.value })}
            placeholder="Any customer"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Product</Label>
          <Input
            value={f.product ?? ""}
            onChange={(e) => set({ product: e.target.value })}
            placeholder="Any product"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Supplier</Label>
          <Input
            value={f.supplier ?? ""}
            onChange={(e) => set({ supplier: e.target.value })}
            placeholder="Any supplier"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Sales Executive</Label>
          <Input
            value={f.salesExecutive ?? ""}
            onChange={(e) => set({ salesExecutive: e.target.value })}
            placeholder="Any executive"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={f.status ?? ""} onValueChange={(v) => set({ status: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Any status" />
            </SelectTrigger>
            <SelectContent>
              {["Paid", "Pending", "Overdue", "Draft", "Active", "Inactive"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => {
            onChange({ ...dashboard, filters: {} });
            toast.success("Filters cleared");
          }}
        >
          Clear
        </Button>
        <Button
          className="bg-gradient-primary text-primary-foreground"
          onClick={() => toast.success("Filters applied")}
        >
          Apply
        </Button>
      </div>
    </DataCard>
  );
}

// ---------- Sharing & Permissions ----------
const ROLE_LIST = ["admin", "manager", "staff", "viewer"];
const PERM_LIST: PermKey[] = ["view", "edit", "delete", "share", "publish"];

function SharingPanel({
  dashboard,
  onChange,
}: {
  dashboard: Dashboard;
  onChange: (d: Dashboard) => void;
}) {
  const setVisibility = (v: Visibility) => onChange({ ...dashboard, visibility: v });
  const togglePerm = (role: string, perm: PermKey) => {
    const cur = new Set(dashboard.permissions[role] ?? []);
    if (cur.has(perm)) cur.delete(perm);
    else cur.add(perm);
    onChange({ ...dashboard, permissions: { ...dashboard.permissions, [role]: Array.from(cur) } });
  };

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <DataCard className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Share2 className="h-4 w-4 text-primary" />
          <div className="font-semibold">Visibility</div>
        </div>
        <div className="space-y-2">
          {(["private", "shared", "department", "company"] as Visibility[]).map((v) => (
            <label
              key={v}
              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${dashboard.visibility === v ? "border-primary bg-primary/5" : "border-border/60 hover:bg-accent/30"}`}
            >
              <input
                type="radio"
                className="mt-1"
                checked={dashboard.visibility === v}
                onChange={() => setVisibility(v)}
              />
              <div>
                <div className="text-sm font-medium capitalize">{v} Dashboard</div>
                <div className="text-xs text-muted-foreground">
                  {v === "private" && "Only you can access."}
                  {v === "shared" && "Shared with selected users."}
                  {v === "department" && "Visible to your department members."}
                  {v === "company" && "Visible to the whole company."}
                </div>
              </div>
            </label>
          ))}
        </div>
      </DataCard>

      <DataCard className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="h-4 w-4 text-primary" />
          <div className="font-semibold">Permissions by Role</div>
        </div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="text-left py-2">Role</th>
                {PERM_LIST.map((p) => (
                  <th key={p} className="text-center capitalize py-2">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROLE_LIST.map((r) => (
                <tr key={r} className="border-t">
                  <td className="py-2 capitalize font-medium">{r}</td>
                  {PERM_LIST.map((p) => (
                    <td key={p} className="text-center py-2">
                      <Switch
                        checked={(dashboard.permissions[r] ?? []).includes(p)}
                        onCheckedChange={() => togglePerm(r, p)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataCard>
    </div>
  );
}

function ShareDialog({
  open,
  onOpenChange,
  dashboard,
  onChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  dashboard: Dashboard | null;
  onChange: (d: Dashboard) => void;
}) {
  const [email, setEmail] = useState("");
  if (!dashboard) return null;

  const add = () => {
    const v = email.trim();
    if (!v) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      toast.error("Enter a valid email");
      return;
    }
    if (dashboard.sharedWith.includes(v)) {
      toast.error("Already shared with this user");
      return;
    }
    onChange({ ...dashboard, sharedWith: [...dashboard.sharedWith, v] });
    setEmail("");
    toast.success("Shared");
  };
  const remove = (e: string) =>
    onChange({ ...dashboard, sharedWith: dashboard.sharedWith.filter((x) => x !== e) });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-4 w-4" /> Share "{dashboard.name}"
          </DialogTitle>
          <DialogDescription>Invite people by email or manage visibility.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Visibility</Label>
            <Select
              value={dashboard.visibility}
              onValueChange={(v) => onChange({ ...dashboard, visibility: v as Visibility })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["private", "shared", "department", "company"] as Visibility[]).map((v) => (
                  <SelectItem key={v} value={v} className="capitalize">
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Invite by email</Label>
            <div className="flex gap-2">
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
              <Button onClick={add}>Add</Button>
            </div>
          </div>
          {dashboard.sharedWith.length > 0 && (
            <div className="space-y-1.5">
              <Label>Shared with</Label>
              <div className="flex flex-wrap gap-1.5">
                {dashboard.sharedWith.map((e) => (
                  <Badge key={e} variant="secondary" className="gap-1">
                    {e}
                    <button onClick={() => remove(e)} className="ml-1 hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
