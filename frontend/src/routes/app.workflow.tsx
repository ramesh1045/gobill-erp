import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import {
  Workflow as WorkflowIcon,
  Plus,
  Pencil,
  Trash2,
  Copy,
  Play,
  Save,
  Search,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Bell,
  Mail,
  Timer,
  ShieldCheck,
  Loader2,
  Eye,
  ListChecks,
  Filter,
  Send,
  Archive,
} from "lucide-react";
import { PageHeader, DataCard, KpiCard, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  DialogDescription,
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
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/app/workflow")({
  head: () => ({
    meta: [
      { title: "Workflow Builder — GoBill ERP" },
      {
        name: "description",
        content:
          "Design, publish and monitor business workflows with steps, conditions, actions, approvals and notifications.",
      },
      { property: "og:title", content: "Workflow Builder — GoBill ERP" },
      { property: "og:description", content: "Visual workflow automation across your ERP." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WorkflowBuilderPage,
});

// ---------- Types ----------
type WFStatus = "Draft" | "Active" | "Running" | "Completed" | "Cancelled" | "Archived";
type StepType = "task" | "condition" | "action" | "approval" | "notification";
type FlowMode = "sequential" | "parallel";

type Condition = {
  kind: "status" | "date" | "amount" | "role" | "department" | "branch";
  op: "eq" | "neq" | "gt" | "lt" | "gte" | "lte" | "contains";
  value: string;
};

type ActionSpec = {
  kind:
    | "create_record"
    | "update_record"
    | "assign_user"
    | "send_notification"
    | "send_email"
    | "generate_approval"
    | "complete_workflow";
  target?: string;
  payload?: string;
};

type ApprovalSpec = {
  levels: number;
  approvers: string; // comma separated roles/users
};

type NotificationSpec = {
  channel: "in_app" | "email" | "alert" | "reminder";
  to: string;
  message: string;
};

type Step = {
  id: string;
  name: string;
  type: StepType;
  assignee: string; // user or role
  condition?: Condition;
  action?: ActionSpec;
  approval?: ApprovalSpec;
  notification?: NotificationSpec;
};

type Template = {
  id: string;
  name: string;
  description: string;
  mode: FlowMode;
  active: boolean;
  status: WFStatus;
  steps: Step[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

type HistoryEntry = {
  id: string;
  templateId: string;
  templateName: string;
  createdBy: string;
  startedOn: string;
  completedOn?: string;
  currentStage: string;
  status: WFStatus;
  timeline: { at: string; text: string }[];
};

// ---------- Storage ----------
const KEYS = {
  tpl: "gobill.workflow.templates",
  hist: "gobill.workflow.history",
};

function useLocal<T>(key: string, seed: T) {
  const [val, setVal] = useState<T>(seed);
  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
      if (raw) setVal(JSON.parse(raw) as T);
    } catch {
      /* noop */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = (next: T) => {
    setVal(next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* noop */
    }
  };
  return [val, save] as const;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

// ---------- Seed ----------
const seedTemplates: Template[] = [
  {
    id: uid(),
    name: "Purchase Order Approval",
    description: "Route POs above ₹50,000 through finance approval.",
    mode: "sequential",
    active: true,
    status: "Active",
    steps: [
      { id: uid(), name: "PO Created", type: "task", assignee: "Purchase Officer" },
      {
        id: uid(),
        name: "Amount Check",
        type: "condition",
        assignee: "system",
        condition: { kind: "amount", op: "gt", value: "50000" },
      },
      {
        id: uid(),
        name: "Finance Approval",
        type: "approval",
        assignee: "Finance Manager",
        approval: { levels: 2, approvers: "Finance Manager, CFO" },
      },
      {
        id: uid(),
        name: "Notify Vendor",
        type: "notification",
        assignee: "system",
        notification: { channel: "email", to: "vendor", message: "Your PO is approved." },
      },
    ],
    createdBy: "admin",
    createdAt: now(),
    updatedAt: now(),
  },
];

// ---------- Validation ----------
const templateSchema = z.object({
  name: z.string().trim().min(2, "Name too short").max(80),
  description: z.string().max(400).optional().default(""),
  mode: z.enum(["sequential", "parallel"]),
});

// ---------- Root Page ----------
function WorkflowBuilderPage() {
  const [templates, setTemplates] = useLocal<Template[]>(KEYS.tpl, seedTemplates);
  const [history, setHistory] = useLocal<HistoryEntry[]>(KEYS.hist, []);

  const activeCount = templates.filter((t) => t.active && t.status === "Active").length;
  const draftCount = templates.filter((t) => t.status === "Draft").length;
  const runningCount = history.filter((h) => h.status === "Running").length;
  const completedCount = history.filter((h) => h.status === "Completed").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow Builder"
        subtitle="Design, publish and monitor business workflows across every module."
        actions={
          <Badge variant="secondary" className="gap-1.5">
            <WorkflowIcon className="h-3.5 w-3.5" />
            {templates.length} templates
          </Badge>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Active Templates" value={String(activeCount)} i={0} />
        <KpiCard label="Drafts" value={String(draftCount)} i={1} />
        <KpiCard label="Running" value={String(runningCount)} i={2} />
        <KpiCard label="Completed" value={String(completedCount)} i={3} />
      </div>

      <Tabs defaultValue="templates" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="designer">Designer</TabsTrigger>
          <TabsTrigger value="approvals">Approvals</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="templates">
          <TemplatesTab
            templates={templates}
            setTemplates={setTemplates}
            history={history}
            setHistory={setHistory}
          />
        </TabsContent>

        <TabsContent value="designer">
          <DesignerTab templates={templates} setTemplates={setTemplates} />
        </TabsContent>

        <TabsContent value="approvals">
          <ApprovalsTab history={history} setHistory={setHistory} />
        </TabsContent>

        <TabsContent value="notifications">
          <NotificationsTab templates={templates} />
        </TabsContent>

        <TabsContent value="history">
          <HistoryTab history={history} setHistory={setHistory} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// =====================================================================
// Templates Tab
// =====================================================================
function TemplatesTab({
  templates,
  setTemplates,
  history,
  setHistory,
}: {
  templates: Template[];
  setTemplates: (t: Template[]) => void;
  history: HistoryEntry[];
  setHistory: (h: HistoryEntry[]) => void;
}) {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [mode, setMode] = useState<FlowMode>("sequential");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Template | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return templates.filter((t) => {
      const matchQ =
        !s || t.name.toLowerCase().includes(s) || t.description.toLowerCase().includes(s);
      const matchS = statusFilter === "all" || t.status === statusFilter;
      return matchQ && matchS;
    });
  }, [templates, q, statusFilter]);

  function openCreate() {
    setEditing(null);
    setName("");
    setDesc("");
    setMode("sequential");
    setOpen(true);
  }
  function openEdit(t: Template) {
    setEditing(t);
    setName(t.name);
    setDesc(t.description);
    setMode(t.mode);
    setOpen(true);
  }

  async function submit() {
    const parsed = templateSchema.safeParse({ name, description: desc, mode });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    const dup = templates.find(
      (t) => t.name.toLowerCase() === parsed.data.name.toLowerCase() && t.id !== editing?.id,
    );
    if (dup) {
      toast.error("A workflow with this name already exists.");
      return;
    }

    setSaving(true);
    await new Promise((r) => setTimeout(r, 250));

    if (editing) {
      setTemplates(
        templates.map((t) =>
          t.id === editing.id ? { ...t, ...parsed.data, updatedAt: now() } : t,
        ),
      );
      toast.success("Template updated");
    } else {
      const t: Template = {
        id: uid(),
        name: parsed.data.name,
        description: parsed.data.description,
        mode: parsed.data.mode,
        active: false,
        status: "Draft",
        steps: [],
        createdBy: "admin",
        createdAt: now(),
        updatedAt: now(),
      };
      setTemplates([t, ...templates]);
      toast.success("Template created");
    }
    setSaving(false);
    setOpen(false);
  }

  function duplicate(t: Template) {
    const base = `${t.name} (Copy)`;
    let candidate = base;
    let i = 2;
    while (templates.some((x) => x.name.toLowerCase() === candidate.toLowerCase())) {
      candidate = `${base} ${i++}`;
    }
    const copy: Template = {
      ...t,
      id: uid(),
      name: candidate,
      status: "Draft",
      active: false,
      steps: t.steps.map((s) => ({ ...s, id: uid() })),
      createdAt: now(),
      updatedAt: now(),
    };
    setTemplates([copy, ...templates]);
    toast.success("Template duplicated");
  }

  function toggleActive(t: Template) {
    const next = !t.active;
    if (next && t.steps.length === 0) {
      toast.error("Add at least one step before activating.");
      return;
    }
    setTemplates(
      templates.map((x) =>
        x.id === t.id
          ? { ...x, active: next, status: next ? "Active" : "Draft", updatedAt: now() }
          : x,
      ),
    );
    toast.success(next ? "Activated" : "Deactivated");
  }

  function remove() {
    if (!toDelete) return;
    setTemplates(templates.filter((x) => x.id !== toDelete.id));
    toast.success("Template deleted");
    setToDelete(null);
  }

  function runNow(t: Template) {
    if (t.status !== "Active") {
      toast.error("Activate the template first.");
      return;
    }
    if (t.steps.length === 0) {
      toast.error("No steps defined.");
      return;
    }
    const entry: HistoryEntry = {
      id: uid(),
      templateId: t.id,
      templateName: t.name,
      createdBy: "admin",
      startedOn: now(),
      currentStage: t.steps[0].name,
      status: "Running",
      timeline: [{ at: now(), text: `Workflow started at "${t.steps[0].name}"` }],
    };
    setHistory([entry, ...history]);
    setTemplates(
      templates.map((x) => (x.id === t.id ? { ...x, status: "Running", updatedAt: now() } : x)),
    );
    toast.success("Workflow started");
  }

  return (
    <div className="space-y-4">
      <DataCard>
        <div className="flex flex-col md:flex-row gap-2 md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(
                ["Draft", "Active", "Running", "Completed", "Cancelled", "Archived"] as WFStatus[]
              ).map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={openCreate} className="gap-1.5">
            <Plus className="h-4 w-4" />
            New Template
          </Button>
        </div>
      </DataCard>

      <DataCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Steps</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No workflows found.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((t) => (
              <TableRow key={t.id}>
                <TableCell>
                  <div className="font-medium">{t.name}</div>
                  <div className="text-xs text-muted-foreground line-clamp-1">
                    {t.description || "—"}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {t.mode}
                  </Badge>
                </TableCell>
                <TableCell>{t.steps.length}</TableCell>
                <TableCell>
                  <StatusBadge status={t.status} />
                </TableCell>
                <TableCell>
                  <Switch checked={t.active} onCheckedChange={() => toggleActive(t)} />
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {new Date(t.updatedAt).toLocaleString()}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" title="Run" onClick={() => runNow(t)}>
                      <Play className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Duplicate"
                      onClick={() => duplicate(t)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" title="Edit" onClick={() => openEdit(t)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Delete"
                      onClick={() => setToDelete(t)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Template" : "New Template"}</DialogTitle>
            <DialogDescription>
              Basic template details. Configure steps in the Designer tab.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Leave Approval"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Purpose of this workflow"
              />
            </div>
            <div>
              <Label>Execution Mode</Label>
              <Select value={mode} onValueChange={(v: FlowMode) => setMode(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sequential">Sequential</SelectItem>
                  <SelectItem value="parallel">Parallel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving} className="gap-1.5">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this template?</AlertDialogTitle>
            <AlertDialogDescription>
              "{toDelete?.name}" and its steps will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// =====================================================================
// Designer Tab — Steps, Conditions, Actions
// =====================================================================
function DesignerTab({
  templates,
  setTemplates,
}: {
  templates: Template[];
  setTemplates: (t: Template[]) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? "");
  const selected = templates.find((t) => t.id === selectedId) || null;

  useEffect(() => {
    if (!selected && templates[0]) setSelectedId(templates[0].id);
  }, [templates, selected]);

  const [stepOpen, setStepOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<Step | null>(null);
  const [draft, setDraft] = useState<Step>(newStep());

  function newStep(): Step {
    return { id: uid(), name: "", type: "task", assignee: "" };
  }

  function persist(next: Template) {
    setTemplates(templates.map((x) => (x.id === next.id ? { ...next, updatedAt: now() } : x)));
  }

  function openAddStep() {
    setEditingStep(null);
    setDraft(newStep());
    setStepOpen(true);
  }
  function openEditStep(s: Step) {
    setEditingStep(s);
    setDraft(structuredClone(s));
    setStepOpen(true);
  }

  function saveStep() {
    if (!selected) return;
    if (!draft.name.trim()) {
      toast.error("Step name is required");
      return;
    }
    if (draft.type === "approval" && !draft.approval) {
      draft.approval = { levels: 1, approvers: draft.assignee || "Manager" };
    }
    if (draft.type === "condition" && !draft.condition) {
      draft.condition = { kind: "status", op: "eq", value: "" };
    }
    if (draft.type === "action" && !draft.action) {
      draft.action = { kind: "send_notification" };
    }
    if (draft.type === "notification" && !draft.notification) {
      draft.notification = { channel: "in_app", to: "", message: "" };
    }

    // duplicate name check within template
    const dup = selected.steps.find(
      (s) => s.name.toLowerCase() === draft.name.trim().toLowerCase() && s.id !== editingStep?.id,
    );
    if (dup) {
      toast.error("A step with this name already exists in the workflow.");
      return;
    }

    const next = { ...selected };
    if (editingStep) {
      next.steps = next.steps.map((s) => (s.id === editingStep.id ? draft : s));
    } else {
      next.steps = [...next.steps, draft];
    }
    persist(next);
    toast.success(editingStep ? "Step updated" : "Step added");
    setStepOpen(false);
  }

  function deleteStep(id: string) {
    if (!selected) return;
    persist({ ...selected, steps: selected.steps.filter((s) => s.id !== id) });
    toast.success("Step deleted");
  }

  function move(id: string, dir: -1 | 1) {
    if (!selected) return;
    const idx = selected.steps.findIndex((s) => s.id === id);
    const to = idx + dir;
    if (idx < 0 || to < 0 || to >= selected.steps.length) return;
    const arr = [...selected.steps];
    [arr[idx], arr[to]] = [arr[to], arr[idx]];
    persist({ ...selected, steps: arr });
  }

  // Drag-and-drop reorder
  const [dragId, setDragId] = useState<string | null>(null);
  function onDrop(targetId: string) {
    if (!selected || !dragId || dragId === targetId) return;
    const arr = [...selected.steps];
    const from = arr.findIndex((s) => s.id === dragId);
    const to = arr.findIndex((s) => s.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    persist({ ...selected, steps: arr });
    setDragId(null);
  }

  function saveDraft() {
    if (!selected) return;
    persist({ ...selected, status: "Draft", active: false });
    toast.success("Saved as draft");
  }

  function publish() {
    if (!selected) return;
    if (selected.steps.length === 0) {
      toast.error("Add at least one step first.");
      return;
    }
    // circular / sequence validation: unique step names + non-empty assignees for tasks/approvals
    const names = new Set<string>();
    for (const s of selected.steps) {
      const key = s.name.trim().toLowerCase();
      if (!key) {
        toast.error("Every step needs a name.");
        return;
      }
      if (names.has(key)) {
        toast.error(`Circular / duplicate step: "${s.name}"`);
        return;
      }
      names.add(key);
      if ((s.type === "task" || s.type === "approval") && !s.assignee.trim()) {
        toast.error(`Assign a responsible user/role for "${s.name}"`);
        return;
      }
    }
    persist({ ...selected, status: "Active", active: true });
    toast.success("Workflow published");
  }

  if (templates.length === 0) {
    return (
      <DataCard>
        <div className="py-10 text-center text-muted-foreground">
          Create a template first, then design its steps here.
        </div>
      </DataCard>
    );
  }

  return (
    <div className="space-y-4">
      <DataCard>
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <Label className="mb-1 block text-xs">Workflow</Label>
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a template" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-1.5" onClick={saveDraft}>
              <Save className="h-4 w-4" />
              Save Draft
            </Button>
            <Button className="gap-1.5" onClick={publish}>
              <Send className="h-4 w-4" />
              Publish
            </Button>
            <Button variant="outline" className="gap-1.5" onClick={openAddStep}>
              <Plus className="h-4 w-4" />
              Add Step
            </Button>
          </div>
        </div>
      </DataCard>

      {selected && (
        <DataCard>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Drag & drop steps to reorder. Mode:{" "}
              <span className="font-medium capitalize">{selected.mode}</span>
            </div>
            <StatusBadge status={selected.status} />
          </div>
          {selected.steps.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground border border-dashed rounded-md">
              No steps yet. Click "Add Step" to begin.
            </div>
          ) : (
            <ol className="space-y-2">
              {selected.steps.map((s, i) => (
                <li
                  key={s.id}
                  draggable
                  onDragStart={() => setDragId(s.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(s.id)}
                  className="flex items-center gap-3 p-3 rounded-md border bg-card hover:shadow-sm cursor-grab active:cursor-grabbing"
                >
                  <div className="text-xs font-mono w-8 h-8 rounded-full grid place-items-center bg-muted">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{s.name}</div>
                    <div className="text-xs text-muted-foreground flex flex-wrap gap-2 items-center">
                      <Badge variant="secondary" className="capitalize">
                        {s.type}
                      </Badge>
                      {s.assignee && <span>Assignee: {s.assignee}</span>}
                      {s.condition && (
                        <span>
                          · {s.condition.kind} {s.condition.op} {s.condition.value}
                        </span>
                      )}
                      {s.action && <span>· action: {s.action.kind}</span>}
                      {s.approval && <span>· {s.approval.levels}-level approval</span>}
                      {s.notification && <span>· notify {s.notification.channel}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => move(s.id, -1)}
                      title="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => move(s.id, 1)}
                      title="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEditStep(s)}
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteStep(s.id)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </DataCard>
      )}

      <Dialog open={stepOpen} onOpenChange={setStepOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingStep ? "Edit Step" : "Add Step"}</DialogTitle>
            <DialogDescription>Define the step type and its behavior.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label>Step name</Label>
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select
                  value={draft.type}
                  onValueChange={(v: StepType) => setDraft({ ...draft, type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="condition">Condition</SelectItem>
                    <SelectItem value="action">Action</SelectItem>
                    <SelectItem value="approval">Approval</SelectItem>
                    <SelectItem value="notification">Notification</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Responsible user / role</Label>
                <Input
                  value={draft.assignee}
                  onChange={(e) => setDraft({ ...draft, assignee: e.target.value })}
                  placeholder="e.g. Manager"
                />
              </div>
            </div>

            {draft.type === "condition" && (
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs font-medium flex items-center gap-1">
                  <Filter className="h-3 w-3" /> Condition
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Select
                    value={draft.condition?.kind ?? "status"}
                    onValueChange={(v: Condition["kind"]) =>
                      setDraft({
                        ...draft,
                        condition: { ...(draft.condition ?? { op: "eq", value: "" }), kind: v },
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="status">Status</SelectItem>
                      <SelectItem value="date">Date</SelectItem>
                      <SelectItem value="amount">Amount</SelectItem>
                      <SelectItem value="role">User Role</SelectItem>
                      <SelectItem value="department">Department</SelectItem>
                      <SelectItem value="branch">Branch</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={draft.condition?.op ?? "eq"}
                    onValueChange={(v: Condition["op"]) =>
                      setDraft({
                        ...draft,
                        condition: { ...(draft.condition ?? { kind: "status", value: "" }), op: v },
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="eq">equals</SelectItem>
                      <SelectItem value="neq">not equals</SelectItem>
                      <SelectItem value="gt">greater than</SelectItem>
                      <SelectItem value="lt">less than</SelectItem>
                      <SelectItem value="gte">≥</SelectItem>
                      <SelectItem value="lte">≤</SelectItem>
                      <SelectItem value="contains">contains</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="value"
                    value={draft.condition?.value ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        condition: {
                          ...(draft.condition ?? { kind: "status", op: "eq" }),
                          value: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            )}

            {draft.type === "action" && (
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs font-medium flex items-center gap-1">
                  <ListChecks className="h-3 w-3" /> Action
                </div>
                <Select
                  value={draft.action?.kind ?? "send_notification"}
                  onValueChange={(v: ActionSpec["kind"]) =>
                    setDraft({ ...draft, action: { ...(draft.action ?? {}), kind: v } })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="create_record">Create Record</SelectItem>
                    <SelectItem value="update_record">Update Record</SelectItem>
                    <SelectItem value="assign_user">Assign User</SelectItem>
                    <SelectItem value="send_notification">Send Notification</SelectItem>
                    <SelectItem value="send_email">Send Email</SelectItem>
                    <SelectItem value="generate_approval">Generate Approval Task</SelectItem>
                    <SelectItem value="complete_workflow">Complete Workflow</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Target (module / user / email)"
                  value={draft.action?.target ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      action: {
                        ...(draft.action ?? { kind: "send_notification" }),
                        target: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}

            {draft.type === "approval" && (
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs font-medium flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Approval
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Levels</Label>
                    <Input
                      type="number"
                      min={1}
                      max={5}
                      value={draft.approval?.levels ?? 1}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          approval: {
                            levels: Math.max(1, +e.target.value || 1),
                            approvers: draft.approval?.approvers ?? "",
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Approvers (comma-separated)</Label>
                    <Input
                      value={draft.approval?.approvers ?? ""}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          approval: {
                            levels: draft.approval?.levels ?? 1,
                            approvers: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {draft.type === "notification" && (
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs font-medium flex items-center gap-1">
                  <Bell className="h-3 w-3" /> Notification
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={draft.notification?.channel ?? "in_app"}
                    onValueChange={(v: NotificationSpec["channel"]) =>
                      setDraft({
                        ...draft,
                        notification: {
                          ...(draft.notification ?? { to: "", message: "" }),
                          channel: v,
                        },
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in_app">In-App</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="alert">Alert</SelectItem>
                      <SelectItem value="reminder">Reminder</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Recipient"
                    value={draft.notification?.to ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        notification: {
                          ...(draft.notification ?? { channel: "in_app", message: "" }),
                          to: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <Textarea
                  placeholder="Message"
                  value={draft.notification?.message ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      notification: {
                        ...(draft.notification ?? { channel: "in_app", to: "" }),
                        message: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setStepOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveStep}>{editingStep ? "Save" : "Add"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// =====================================================================
// Approvals Tab
// =====================================================================
function ApprovalsTab({
  history,
  setHistory,
}: {
  history: HistoryEntry[];
  setHistory: (h: HistoryEntry[]) => void;
}) {
  const running = history.filter((h) => h.status === "Running");
  function act(id: string, kind: "approve" | "reject" | "return") {
    setHistory(
      history.map((h) => {
        if (h.id !== id) return h;
        const at = now();
        if (kind === "approve") {
          return {
            ...h,
            status: "Completed",
            completedOn: at,
            timeline: [...h.timeline, { at, text: "Approved" }],
          };
        }
        if (kind === "reject") {
          return {
            ...h,
            status: "Cancelled",
            completedOn: at,
            timeline: [...h.timeline, { at, text: "Rejected" }],
          };
        }
        return { ...h, timeline: [...h.timeline, { at, text: "Returned for changes" }] };
      }),
    );
    toast.success(
      kind === "approve" ? "Approved" : kind === "reject" ? "Rejected" : "Returned for changes",
    );
  }

  return (
    <DataCard>
      <div className="mb-2 text-sm text-muted-foreground">
        Pending approval tasks from running workflows.
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Workflow</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead>Started</TableHead>
            <TableHead>By</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {running.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                No pending approvals.
              </TableCell>
            </TableRow>
          )}
          {running.map((h) => (
            <TableRow key={h.id}>
              <TableCell className="font-medium">{h.templateName}</TableCell>
              <TableCell>{h.currentStage}</TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {new Date(h.startedOn).toLocaleString()}
              </TableCell>
              <TableCell>{h.createdBy}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => act(h.id, "approve")}
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => act(h.id, "return")}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Return
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    onClick={() => act(h.id, "reject")}
                  >
                    <XCircle className="h-4 w-4 text-destructive" />
                    Reject
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataCard>
  );
}

// =====================================================================
// Notifications Tab
// =====================================================================
function NotificationsTab({ templates }: { templates: Template[] }) {
  const rows = templates.flatMap((t) =>
    t.steps
      .filter((s) => s.type === "notification" && s.notification)
      .map((s) => ({
        id: `${t.id}-${s.id}`,
        workflow: t.name,
        step: s.name,
        channel: s.notification!.channel,
        to: s.notification!.to,
        message: s.notification!.message,
      })),
  );
  const icon = (c: string) =>
    c === "email" ? (
      <Mail className="h-4 w-4" />
    ) : c === "reminder" ? (
      <Timer className="h-4 w-4" />
    ) : c === "alert" ? (
      <Bell className="h-4 w-4 text-amber-500" />
    ) : (
      <Bell className="h-4 w-4" />
    );

  return (
    <DataCard>
      <div className="mb-2 text-sm text-muted-foreground">
        All notification steps configured across workflows.
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Workflow</TableHead>
            <TableHead>Step</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead>Recipient</TableHead>
            <TableHead>Message</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                No notifications configured.
              </TableCell>
            </TableRow>
          )}
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.workflow}</TableCell>
              <TableCell>{r.step}</TableCell>
              <TableCell>
                <span className="inline-flex items-center gap-1 capitalize">
                  {icon(r.channel)}
                  {r.channel.replace("_", " ")}
                </span>
              </TableCell>
              <TableCell>{r.to || "—"}</TableCell>
              <TableCell className="text-xs text-muted-foreground line-clamp-1 max-w-sm">
                {r.message || "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataCard>
  );
}

// =====================================================================
// History Tab
// =====================================================================
function HistoryTab({
  history,
  setHistory,
}: {
  history: HistoryEntry[];
  setHistory: (h: HistoryEntry[]) => void;
}) {
  const [view, setView] = useState<HistoryEntry | null>(null);

  function archive(id: string) {
    setHistory(history.map((h) => (h.id === id ? { ...h, status: "Archived" } : h)));
    toast.success("Archived");
  }
  function cancel(id: string) {
    setHistory(
      history.map((h) =>
        h.id === id
          ? {
              ...h,
              status: "Cancelled",
              completedOn: now(),
              timeline: [...h.timeline, { at: now(), text: "Cancelled" }],
            }
          : h,
      ),
    );
    toast.success("Cancelled");
  }

  return (
    <>
      <DataCard>
        <div className="mb-2 text-sm text-muted-foreground">
          Every workflow run with full audit timeline.
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Workflow</TableHead>
              <TableHead>Created By</TableHead>
              <TableHead>Started On</TableHead>
              <TableHead>Completed On</TableHead>
              <TableHead>Current Stage</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No workflow runs yet.
                </TableCell>
              </TableRow>
            )}
            {history.map((h) => (
              <TableRow key={h.id}>
                <TableCell className="font-medium">{h.templateName}</TableCell>
                <TableCell>{h.createdBy}</TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {new Date(h.startedOn).toLocaleString()}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {h.completedOn ? new Date(h.completedOn).toLocaleString() : "—"}
                </TableCell>
                <TableCell>{h.currentStage}</TableCell>
                <TableCell>
                  <StatusBadge status={h.status} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      title="View timeline"
                      onClick={() => setView(h)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {h.status === "Running" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Cancel"
                        onClick={() => cancel(h.id)}
                      >
                        <XCircle className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                    {h.status !== "Archived" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Archive"
                        onClick={() => archive(h.id)}
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Audit Timeline</DialogTitle>
            <DialogDescription>{view?.templateName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-auto">
            {view?.timeline.map((t, i) => (
              <div key={i} className="flex gap-3 text-sm">
                <div className="w-40 shrink-0 text-xs text-muted-foreground">
                  {new Date(t.at).toLocaleString()}
                </div>
                <div>{t.text}</div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
