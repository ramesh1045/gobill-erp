import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Plus,
  Copy,
  Trash2,
  Edit3,
  Eye,
  Save,
  Send,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Search,
  Download,
  Smartphone,
  Tablet,
  Monitor,
  Settings2,
  ArrowUp,
  ArrowDown,
  FileText,
  ListChecks,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader, DataCard, KpiCard, StatusBadge } from "@/components/app/parts";

export const Route = createFileRoute("/app/form-builder")({
  head: () => ({
    meta: [
      { title: "Form Builder — GoBill ERP" },
      {
        name: "description",
        content: "Design dynamic forms with drag & drop, validation and conditional logic.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FormBuilderPage,
});

// ---------------- Types ----------------
type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "email"
  | "mobile"
  | "password"
  | "date"
  | "time"
  | "datetime"
  | "dropdown"
  | "radio"
  | "checkbox"
  | "toggle"
  | "file"
  | "image"
  | "signature"
  | "url"
  | "currency"
  | "rating"
  | "barcode"
  | "qrcode"
  | "hidden";

type Validation = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  regex?: string;
  min?: number;
  max?: number;
  maxFileSizeMB?: number;
  fileTypes?: string; // comma sep
};

type ConditionalRule = {
  id: string;
  sourceFieldId: string;
  operator: "equals" | "notEquals" | "contains" | "empty" | "notEmpty" | "gt" | "lt";
  value?: string;
  action: "show" | "hide" | "enable" | "disable" | "require";
};

type Field = {
  id: string;
  fieldId: string; // machine name
  label: string;
  type: FieldType;
  placeholder?: string;
  defaultValue?: string;
  options?: string[]; // for dropdown/radio/checkbox
  validation: Validation;
  conditional?: ConditionalRule[];
  formula?: string; // auto-calc expression
};

type Section = {
  id: string;
  title: string;
  description?: string;
  collapsed?: boolean;
  fields: Field[];
};

type FormTemplate = {
  id: string;
  name: string;
  description?: string;
  status: "Draft" | "Active" | "Inactive";
  sections: Section[];
  createdAt: string;
  updatedAt: string;
};

type FormResponse = {
  id: string;
  formId: string;
  submittedAt: string;
  submittedBy: string;
  data: Record<string, string>;
};

// ---------------- Persistence ----------------
const K_FORMS = "gb.formbuilder.forms";
const K_RESP = "gb.formbuilder.responses";

function useLocal<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [state, setState] = useState<T>(() => {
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
      /* noop */
    }
  }, [key, state]);
  return [state, setState];
}

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

// ---------------- Field type catalogue ----------------
const FIELD_TYPES: { type: FieldType; label: string; group: string }[] = [
  { type: "text", label: "Text", group: "Basic" },
  { type: "textarea", label: "Text Area", group: "Basic" },
  { type: "number", label: "Number", group: "Basic" },
  { type: "email", label: "Email", group: "Basic" },
  { type: "mobile", label: "Mobile Number", group: "Basic" },
  { type: "password", label: "Password", group: "Basic" },
  { type: "url", label: "URL", group: "Basic" },
  { type: "currency", label: "Currency", group: "Basic" },
  { type: "hidden", label: "Hidden Field", group: "Basic" },
  { type: "date", label: "Date", group: "Date/Time" },
  { type: "time", label: "Time", group: "Date/Time" },
  { type: "datetime", label: "Date & Time", group: "Date/Time" },
  { type: "dropdown", label: "Dropdown", group: "Choice" },
  { type: "radio", label: "Radio Button", group: "Choice" },
  { type: "checkbox", label: "Checkbox", group: "Choice" },
  { type: "toggle", label: "Toggle Switch", group: "Choice" },
  { type: "rating", label: "Rating", group: "Choice" },
  { type: "file", label: "File Upload", group: "Media" },
  { type: "image", label: "Image Upload", group: "Media" },
  { type: "signature", label: "Signature", group: "Media" },
  { type: "barcode", label: "Barcode", group: "Advanced" },
  { type: "qrcode", label: "QR Code", group: "Advanced" },
];

function fieldTypeLabel(t: FieldType) {
  return FIELD_TYPES.find((f) => f.type === t)?.label ?? t;
}

function makeField(type: FieldType): Field {
  return {
    id: uid(),
    fieldId: `field_${uid()}`,
    label: fieldTypeLabel(type),
    type,
    placeholder: "",
    defaultValue: "",
    options: ["dropdown", "radio", "checkbox"].includes(type)
      ? ["Option 1", "Option 2"]
      : undefined,
    validation: {},
  };
}

function makeSection(): Section {
  return { id: uid(), title: "Untitled Section", description: "", collapsed: false, fields: [] };
}

// ---------------- Root Page ----------------
function FormBuilderPage() {
  const [forms, setForms] = useLocal<FormTemplate[]>(K_FORMS, []);
  const [responses, setResponses] = useLocal<FormResponse[]>(K_RESP, []);
  const [tab, setTab] = useState("templates");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [responsesId, setResponsesId] = useState<string | null>(null);

  const active = forms.filter((f) => f.status === "Active").length;
  const drafts = forms.filter((f) => f.status === "Draft").length;
  const totalResponses = responses.length;

  const openDesigner = (id: string) => {
    setEditingId(id);
    setTab("designer");
  };

  const createForm = () => {
    const name = window.prompt("Form name")?.trim();
    if (!name) return;
    if (forms.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
      toast.error("A form with this name already exists");
      return;
    }
    const f: FormTemplate = {
      id: uid(),
      name,
      description: "",
      status: "Draft",
      sections: [makeSection()],
      createdAt: now(),
      updatedAt: now(),
    };
    setForms([f, ...forms]);
    openDesigner(f.id);
    toast.success("Form created");
  };

  const duplicateForm = (id: string) => {
    const f = forms.find((x) => x.id === id);
    if (!f) return;
    let name = `${f.name} (Copy)`;
    let n = 2;
    while (forms.some((x) => x.name.toLowerCase() === name.toLowerCase())) {
      name = `${f.name} (Copy ${n++})`;
    }
    const clone: FormTemplate = {
      ...f,
      id: uid(),
      name,
      status: "Draft",
      createdAt: now(),
      updatedAt: now(),
      sections: f.sections.map((s) => ({
        ...s,
        id: uid(),
        fields: s.fields.map((fd) => ({ ...fd, id: uid(), fieldId: `field_${uid()}` })),
      })),
    };
    setForms([clone, ...forms]);
    toast.success("Form duplicated");
  };

  const deleteForm = (id: string) => {
    if (!window.confirm("Delete this form? Responses will remain.")) return;
    setForms(forms.filter((f) => f.id !== id));
    toast.success("Form deleted");
  };

  const toggleStatus = (id: string) => {
    setForms(
      forms.map((f) =>
        f.id === id
          ? { ...f, status: f.status === "Active" ? "Inactive" : "Active", updatedAt: now() }
          : f,
      ),
    );
  };

  const updateForm = (u: FormTemplate) =>
    setForms(forms.map((f) => (f.id === u.id ? { ...u, updatedAt: now() } : f)));

  const submitResponse = (formId: string, data: Record<string, string>) => {
    const r: FormResponse = {
      id: uid(),
      formId,
      submittedAt: now(),
      submittedBy: "preview.user@demo",
      data,
    };
    setResponses([r, ...responses]);
    toast.success("Response saved (demo)");
  };

  const editing = forms.find((f) => f.id === editingId) ?? null;

  return (
    <div>
      <PageHeader
        title="Form Builder"
        subtitle="Design dynamic forms with drag & drop, validation and conditional logic."
        actions={
          <Button
            onClick={createForm}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Form
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <KpiCard i={0} label="Total Forms" value={String(forms.length)} />
        <KpiCard i={1} label="Active" value={String(active)} />
        <KpiCard i={2} label="Drafts" value={String(drafts)} />
        <KpiCard i={3} label="Responses" value={String(totalResponses)} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="rounded-full bg-muted/60 p-1">
          <TabsTrigger value="templates" className="rounded-full gap-1.5">
            <FileText className="h-4 w-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="designer" className="rounded-full gap-1.5">
            <Settings2 className="h-4 w-4" />
            Designer
          </TabsTrigger>
          <TabsTrigger value="responses" className="rounded-full gap-1.5">
            <ListChecks className="h-4 w-4" />
            Responses
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="mt-4">
          <TemplatesTable
            forms={forms}
            responses={responses}
            onEdit={openDesigner}
            onDuplicate={duplicateForm}
            onDelete={deleteForm}
            onToggle={toggleStatus}
            onPreview={(id) => setPreviewId(id)}
            onResponses={(id) => {
              setResponsesId(id);
              setTab("responses");
            }}
            onCreate={createForm}
          />
        </TabsContent>

        <TabsContent value="designer" className="mt-4">
          {editing ? (
            <Designer
              form={editing}
              forms={forms}
              onChange={updateForm}
              onPreview={() => setPreviewId(editing.id)}
              onClose={() => {
                setEditingId(null);
                setTab("templates");
              }}
            />
          ) : (
            <DataCard className="p-10 text-center">
              <div className="text-sm text-muted-foreground">
                Select a form from Templates or create a new one to start designing.
              </div>
              <Button
                onClick={createForm}
                className="mt-4 rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground"
              >
                <Plus className="h-4 w-4" />
                New Form
              </Button>
            </DataCard>
          )}
        </TabsContent>

        <TabsContent value="responses" className="mt-4">
          <ResponsesView
            forms={forms}
            responses={responses}
            focusFormId={responsesId}
            onFocusChange={setResponsesId}
          />
        </TabsContent>
      </Tabs>

      <PreviewDialog
        open={!!previewId}
        onOpenChange={(o) => {
          if (!o) setPreviewId(null);
        }}
        form={forms.find((f) => f.id === previewId) ?? null}
        onSubmit={(data) => {
          if (previewId) submitResponse(previewId, data);
        }}
      />
    </div>
  );
}

// ---------------- Templates Table ----------------
function TemplatesTable({
  forms,
  responses,
  onEdit,
  onDuplicate,
  onDelete,
  onToggle,
  onPreview,
  onResponses,
  onCreate,
}: {
  forms: FormTemplate[];
  responses: FormResponse[];
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  onPreview: (id: string) => void;
  onResponses: (id: string) => void;
  onCreate: () => void;
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");

  const filtered = forms.filter((f) => {
    if (status !== "all" && f.status !== status) return false;
    if (q && !f.name.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <DataCard>
      <div className="p-4 flex flex-wrap items-center gap-2 border-b border-border/60">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search forms..."
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-10 rounded-full w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <Button
          onClick={onCreate}
          className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground"
        >
          <Plus className="h-4 w-4" />
          New Form
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center text-sm text-muted-foreground">
          No forms yet. Click <span className="font-medium">New Form</span> to create your first
          one.
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sections</TableHead>
              <TableHead>Fields</TableHead>
              <TableHead>Responses</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((f) => {
              const fields = f.sections.reduce((s, sec) => s + sec.fields.length, 0);
              const rCount = responses.filter((r) => r.formId === f.id).length;
              return (
                <TableRow key={f.id}>
                  <TableCell>
                    <div className="font-medium">{f.name}</div>
                    {f.description && (
                      <div className="text-xs text-muted-foreground truncate max-w-[280px]">
                        {f.description}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={f.status} />
                  </TableCell>
                  <TableCell>{f.sections.length}</TableCell>
                  <TableCell>{fields}</TableCell>
                  <TableCell>
                    <button
                      className="text-primary hover:underline text-sm"
                      onClick={() => onResponses(f.id)}
                    >
                      {rCount}
                    </button>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(f.updatedAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Preview"
                        onClick={() => onPreview(f.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" title="Edit" onClick={() => onEdit(f.id)}>
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Duplicate"
                        onClick={() => onDuplicate(f.id)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title={f.status === "Active" ? "Deactivate" : "Activate"}
                        onClick={() => onToggle(f.id)}
                      >
                        <Switch
                          checked={f.status === "Active"}
                          onCheckedChange={() => onToggle(f.id)}
                        />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Delete"
                        onClick={() => onDelete(f.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </DataCard>
  );
}

// ---------------- Designer ----------------
function Designer({
  form,
  forms,
  onChange,
  onPreview,
  onClose,
}: {
  form: FormTemplate;
  forms: FormTemplate[];
  onChange: (f: FormTemplate) => void;
  onPreview: () => void;
  onClose: () => void;
}) {
  const [editingField, setEditingField] = useState<{ sectionId: string; field: Field } | null>(
    null,
  );
  const [dragField, setDragField] = useState<{ sectionId: string; fieldId: string } | null>(null);

  const validate = (): string | null => {
    if (!form.name.trim()) return "Form name is required";
    if (
      forms.some((f) => f.id !== form.id && f.name.toLowerCase() === form.name.trim().toLowerCase())
    )
      return "Duplicate form name";
    const ids = new Set<string>();
    for (const s of form.sections) {
      for (const fd of s.fields) {
        if (!fd.fieldId.trim()) return `Field "${fd.label}" needs a field ID`;
        if (ids.has(fd.fieldId)) return `Duplicate field ID: ${fd.fieldId}`;
        ids.add(fd.fieldId);
      }
    }
    return null;
  };

  const save = (publish?: boolean) => {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    onChange({
      ...form,
      status: publish ? "Active" : form.status === "Active" ? "Active" : "Draft",
    });
    toast.success(publish ? "Form published" : "Draft saved");
  };

  const addSection = () => onChange({ ...form, sections: [...form.sections, makeSection()] });
  const updateSection = (id: string, patch: Partial<Section>) =>
    onChange({
      ...form,
      sections: form.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  const removeSection = (id: string) => {
    if (!window.confirm("Delete this section and its fields?")) return;
    onChange({ ...form, sections: form.sections.filter((s) => s.id !== id) });
  };
  const moveSection = (id: string, dir: -1 | 1) => {
    const idx = form.sections.findIndex((s) => s.id === id);
    const j = idx + dir;
    if (j < 0 || j >= form.sections.length) return;
    const arr = [...form.sections];
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    onChange({ ...form, sections: arr });
  };

  const addField = (sectionId: string, type: FieldType) => {
    const f = makeField(type);
    onChange({
      ...form,
      sections: form.sections.map((s) =>
        s.id === sectionId ? { ...s, fields: [...s.fields, f] } : s,
      ),
    });
  };

  const updateField = (sectionId: string, field: Field) => {
    onChange({
      ...form,
      sections: form.sections.map((s) =>
        s.id === sectionId
          ? { ...s, fields: s.fields.map((fd) => (fd.id === field.id ? field : fd)) }
          : s,
      ),
    });
  };

  const removeField = (sectionId: string, fieldId: string) => {
    onChange({
      ...form,
      sections: form.sections.map((s) =>
        s.id === sectionId ? { ...s, fields: s.fields.filter((fd) => fd.id !== fieldId) } : s,
      ),
    });
  };

  const reorderField = (sectionId: string, fromId: string, toId: string) => {
    if (fromId === toId) return;
    onChange({
      ...form,
      sections: form.sections.map((s) => {
        if (s.id !== sectionId) return s;
        const fromIdx = s.fields.findIndex((f) => f.id === fromId);
        const toIdx = s.fields.findIndex((f) => f.id === toId);
        if (fromIdx < 0 || toIdx < 0) return s;
        const arr = [...s.fields];
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, moved);
        return { ...s, fields: arr };
      }),
    });
  };

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Field palette */}
      <div className="col-span-12 lg:col-span-3">
        <DataCard className="p-4 sticky top-20">
          <div className="text-sm font-semibold mb-3">Field Types</div>
          {Object.entries(
            FIELD_TYPES.reduce<Record<string, typeof FIELD_TYPES>>((acc, f) => {
              (acc[f.group] ||= []).push(f);
              return acc;
            }, {}),
          ).map(([group, items]) => (
            <div key={group} className="mb-3">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold mb-1.5">
                {group}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {items.map((it) => (
                  <button
                    key={it.type}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("newFieldType", it.type)}
                    onClick={() => {
                      const first = form.sections[0];
                      if (!first) {
                        toast.error("Add a section first");
                        return;
                      }
                      addField(first.id, it.type);
                    }}
                    className="text-xs text-left px-2.5 py-2 rounded-lg border bg-card/60 hover:bg-accent/40 transition cursor-grab active:cursor-grabbing"
                    title="Drag into a section or click to add"
                  >
                    {it.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </DataCard>
      </div>

      {/* Canvas */}
      <div className="col-span-12 lg:col-span-9 space-y-4">
        <DataCard className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[240px] space-y-1.5">
              <Label>Form name</Label>
              <Input
                value={form.name}
                onChange={(e) => onChange({ ...form, name: e.target.value })}
              />
            </div>
            <div className="flex-[2] min-w-[280px] space-y-1.5">
              <Label>Description</Label>
              <Input
                value={form.description ?? ""}
                onChange={(e) => onChange({ ...form, description: e.target.value })}
                placeholder="Short description shown to respondents"
              />
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <StatusBadge status={form.status} />
              <Button variant="outline" className="rounded-full h-10 gap-1.5" onClick={onPreview}>
                <Eye className="h-4 w-4" />
                Preview
              </Button>
              <Button
                variant="outline"
                className="rounded-full h-10 gap-1.5"
                onClick={() => save(false)}
              >
                <Save className="h-4 w-4" />
                Save Draft
              </Button>
              <Button
                className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground"
                onClick={() => save(true)}
              >
                <Send className="h-4 w-4" />
                Publish
              </Button>
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </DataCard>

        {form.sections.map((section, sIdx) => (
          <DataCard key={section.id}>
            <div className="p-4 flex items-center gap-2 border-b border-border/60">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
              <Input
                value={section.title}
                onChange={(e) => updateSection(section.id, { title: e.target.value })}
                className="h-9 max-w-xs font-semibold"
              />
              <Input
                value={section.description ?? ""}
                onChange={(e) => updateSection(section.id, { description: e.target.value })}
                placeholder="Section description"
                className="h-9 flex-1"
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={() => moveSection(section.id, -1)}
                disabled={sIdx === 0}
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => moveSection(section.id, 1)}
                disabled={sIdx === form.sections.length - 1}
              >
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => updateSection(section.id, { collapsed: !section.collapsed })}
              >
                {section.collapsed ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronUp className="h-4 w-4" />
                )}
              </Button>
              <Button size="icon" variant="ghost" onClick={() => removeSection(section.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>

            {!section.collapsed && (
              <div
                className="p-4 space-y-2 min-h-[80px]"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const t = e.dataTransfer.getData("newFieldType") as FieldType;
                  if (t) addField(section.id, t);
                }}
              >
                {section.fields.length === 0 ? (
                  <div className="text-xs text-muted-foreground text-center py-6 border border-dashed rounded-xl">
                    Drag field types here or click one in the palette.
                  </div>
                ) : (
                  section.fields.map((fd) => (
                    <div
                      key={fd.id}
                      draggable
                      onDragStart={() => setDragField({ sectionId: section.id, fieldId: fd.id })}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragField && dragField.sectionId === section.id)
                          reorderField(section.id, dragField.fieldId, fd.id);
                        setDragField(null);
                      }}
                      className="flex items-center gap-2 p-3 rounded-xl border bg-card/40 hover:bg-accent/30 transition"
                    >
                      <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {fd.label}{" "}
                          {fd.validation.required && <span className="text-destructive">*</span>}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {fieldTypeLabel(fd.type)} · id:{" "}
                          <code className="font-mono">{fd.fieldId}</code>
                          {fd.conditional && fd.conditional.length > 0 && (
                            <>
                              {" "}
                              · {fd.conditional.length} rule{fd.conditional.length > 1 ? "s" : ""}
                            </>
                          )}
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-[10px]">
                        {fd.type}
                      </Badge>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setEditingField({ sectionId: section.id, field: fd })}
                      >
                        <Settings2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => removeField(section.id, fd.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </DataCard>
        ))}

        <Button variant="outline" onClick={addSection} className="rounded-full h-10 gap-1.5">
          <Plus className="h-4 w-4" />
          Add Section
        </Button>
      </div>

      <FieldEditor
        open={!!editingField}
        onOpenChange={(o) => {
          if (!o) setEditingField(null);
        }}
        entry={editingField}
        allFields={form.sections.flatMap((s) => s.fields)}
        onSave={(field) => {
          if (!editingField) return;
          updateField(editingField.sectionId, field);
          setEditingField(null);
        }}
      />
    </div>
  );
}

// ---------------- Field Editor ----------------
function FieldEditor({
  open,
  onOpenChange,
  entry,
  allFields,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  entry: { sectionId: string; field: Field } | null;
  allFields: Field[];
  onSave: (f: Field) => void;
}) {
  const [f, setF] = useState<Field | null>(null);
  useEffect(() => {
    setF(entry ? { ...entry.field } : null);
  }, [entry]);

  if (!f) return null;
  const hasOptions = ["dropdown", "radio", "checkbox"].includes(f.type);
  const otherFields = allFields.filter((x) => x.id !== f.id);

  const setV = (patch: Partial<Field>) => setF({ ...f!, ...patch });
  const setVal = (patch: Partial<Validation>) =>
    setF({ ...f!, validation: { ...f!.validation, ...patch } });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configure Field</DialogTitle>
          <DialogDescription>{fieldTypeLabel(f.type)}</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="general">
          <TabsList className="rounded-full bg-muted/60 p-1">
            <TabsTrigger value="general" className="rounded-full">
              General
            </TabsTrigger>
            <TabsTrigger value="validation" className="rounded-full">
              Validation
            </TabsTrigger>
            <TabsTrigger value="logic" className="rounded-full">
              Conditional Logic
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4 mt-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Label</Label>
                <Input value={f.label} onChange={(e) => setV({ label: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Field ID</Label>
                <Input
                  value={f.fieldId}
                  onChange={(e) => setV({ fieldId: e.target.value.replace(/\s+/g, "_") })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Placeholder</Label>
                <Input
                  value={f.placeholder ?? ""}
                  onChange={(e) => setV({ placeholder: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Default value</Label>
                <Input
                  value={f.defaultValue ?? ""}
                  onChange={(e) => setV({ defaultValue: e.target.value })}
                />
              </div>
            </div>
            {hasOptions && (
              <div className="space-y-1.5">
                <Label>Options (one per line)</Label>
                <Textarea
                  rows={4}
                  value={(f.options ?? []).join("\n")}
                  onChange={(e) =>
                    setV({
                      options: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
            )}
            {(f.type === "number" || f.type === "currency") && (
              <div className="space-y-1.5">
                <Label>Auto-calculation formula (optional)</Label>
                <Input
                  value={f.formula ?? ""}
                  onChange={(e) => setV({ formula: e.target.value })}
                  placeholder="e.g. {qty} * {price}"
                />
                <p className="text-[11px] text-muted-foreground">
                  Use <code>{"{field_id}"}</code> tokens to reference other fields.
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="validation" className="space-y-4 mt-4">
            <div className="flex items-center justify-between p-3 rounded-xl border">
              <Label className="cursor-pointer">Required field</Label>
              <Switch
                checked={!!f.validation.required}
                onCheckedChange={(v) => setVal({ required: v })}
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Minimum length</Label>
                <Input
                  type="number"
                  value={f.validation.minLength ?? ""}
                  onChange={(e) =>
                    setVal({ minLength: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Maximum length</Label>
                <Input
                  type="number"
                  value={f.validation.maxLength ?? ""}
                  onChange={(e) =>
                    setVal({ maxLength: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Min value</Label>
                <Input
                  type="number"
                  value={f.validation.min ?? ""}
                  onChange={(e) =>
                    setVal({ min: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max value</Label>
                <Input
                  type="number"
                  value={f.validation.max ?? ""}
                  onChange={(e) =>
                    setVal({ max: e.target.value ? Number(e.target.value) : undefined })
                  }
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Regular expression</Label>
                <Input
                  value={f.validation.regex ?? ""}
                  onChange={(e) => setVal({ regex: e.target.value })}
                  placeholder="^[A-Z0-9]+$"
                />
              </div>
              {(f.type === "file" || f.type === "image") && (
                <>
                  <div className="space-y-1.5">
                    <Label>Max file size (MB)</Label>
                    <Input
                      type="number"
                      value={f.validation.maxFileSizeMB ?? ""}
                      onChange={(e) =>
                        setVal({
                          maxFileSizeMB: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Allowed file types</Label>
                    <Input
                      value={f.validation.fileTypes ?? ""}
                      onChange={(e) => setVal({ fileTypes: e.target.value })}
                      placeholder="pdf,png,jpg"
                    />
                  </div>
                </>
              )}
            </div>
          </TabsContent>

          <TabsContent value="logic" className="space-y-3 mt-4">
            {(f.conditional ?? []).length === 0 && (
              <div className="text-xs text-muted-foreground p-4 border border-dashed rounded-xl text-center">
                No rules yet. Add a rule to show, hide, enable, disable or require this field based
                on another answer.
              </div>
            )}
            {(f.conditional ?? []).map((r, idx) => (
              <div key={r.id} className="grid grid-cols-12 gap-2 items-end p-3 rounded-xl border">
                <div className="col-span-12 md:col-span-3 space-y-1">
                  <Label className="text-[11px]">When field</Label>
                  <Select
                    value={r.sourceFieldId}
                    onValueChange={(v) => {
                      const next = [...(f.conditional ?? [])];
                      next[idx] = { ...r, sourceFieldId: v };
                      setV({ conditional: next });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select field" />
                    </SelectTrigger>
                    <SelectContent>
                      {otherFields.map((o) => (
                        <SelectItem key={o.id} value={o.fieldId}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-6 md:col-span-3 space-y-1">
                  <Label className="text-[11px]">Operator</Label>
                  <Select
                    value={r.operator}
                    onValueChange={(v) => {
                      const next = [...(f.conditional ?? [])];
                      next[idx] = { ...r, operator: v as ConditionalRule["operator"] };
                      setV({ conditional: next });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="equals">equals</SelectItem>
                      <SelectItem value="notEquals">not equals</SelectItem>
                      <SelectItem value="contains">contains</SelectItem>
                      <SelectItem value="empty">is empty</SelectItem>
                      <SelectItem value="notEmpty">is not empty</SelectItem>
                      <SelectItem value="gt">greater than</SelectItem>
                      <SelectItem value="lt">less than</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-6 md:col-span-3 space-y-1">
                  <Label className="text-[11px]">Value</Label>
                  <Input
                    value={r.value ?? ""}
                    onChange={(e) => {
                      const next = [...(f.conditional ?? [])];
                      next[idx] = { ...r, value: e.target.value };
                      setV({ conditional: next });
                    }}
                    disabled={r.operator === "empty" || r.operator === "notEmpty"}
                  />
                </div>
                <div className="col-span-10 md:col-span-2 space-y-1">
                  <Label className="text-[11px]">Then</Label>
                  <Select
                    value={r.action}
                    onValueChange={(v) => {
                      const next = [...(f.conditional ?? [])];
                      next[idx] = { ...r, action: v as ConditionalRule["action"] };
                      setV({ conditional: next });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="show">show</SelectItem>
                      <SelectItem value="hide">hide</SelectItem>
                      <SelectItem value="enable">enable</SelectItem>
                      <SelectItem value="disable">disable</SelectItem>
                      <SelectItem value="require">require</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 md:col-span-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      setV({ conditional: (f.conditional ?? []).filter((x) => x.id !== r.id) });
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
            <Button
              variant="outline"
              className="rounded-full gap-1.5"
              onClick={() => {
                const rule: ConditionalRule = {
                  id: uid(),
                  sourceFieldId: otherFields[0]?.fieldId ?? "",
                  operator: "equals",
                  value: "",
                  action: "show",
                };
                setV({ conditional: [...(f.conditional ?? []), rule] });
              }}
            >
              <Plus className="h-4 w-4" />
              Add Rule
            </Button>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="bg-gradient-primary text-primary-foreground"
            onClick={() => {
              if (!f.fieldId.trim()) {
                toast.error("Field ID is required");
                return;
              }
              onSave(f);
            }}
          >
            Save Field
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Preview ----------------
function PreviewDialog({
  open,
  onOpenChange,
  form,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  form: FormTemplate | null;
  onSubmit: (data: Record<string, string>) => void;
}) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    if (open) setValues({});
  }, [open, form?.id]);

  if (!form) return null;

  const allFields = form.sections.flatMap((s) => s.fields);
  const byFieldId: Record<string, Field> = Object.fromEntries(allFields.map((f) => [f.fieldId, f]));

  const evalRule = (r: ConditionalRule): boolean => {
    const v = values[r.sourceFieldId] ?? "";
    switch (r.operator) {
      case "equals":
        return v === (r.value ?? "");
      case "notEquals":
        return v !== (r.value ?? "");
      case "contains":
        return v.toLowerCase().includes((r.value ?? "").toLowerCase());
      case "empty":
        return !v;
      case "notEmpty":
        return !!v;
      case "gt":
        return Number(v) > Number(r.value);
      case "lt":
        return Number(v) < Number(r.value);
    }
  };

  const fieldState = (f: Field) => {
    let visible = true,
      enabled = true,
      required = !!f.validation.required;
    for (const r of f.conditional ?? []) {
      const ok = evalRule(r);
      if (r.action === "show") visible = ok;
      if (r.action === "hide" && ok) visible = false;
      if (r.action === "enable") enabled = ok;
      if (r.action === "disable" && ok) enabled = false;
      if (r.action === "require" && ok) required = true;
    }
    return { visible, enabled, required };
  };

  const evalFormula = (formula: string): string => {
    try {
      const expr = formula.replace(/\{(\w+)\}/g, (_, id) => String(Number(values[id] ?? 0) || 0));

      const r = Function(`"use strict";return (${expr})`)();
      return String(r ?? "");
    } catch {
      return "";
    }
  };

  const setVal = (id: string, v: string) => {
    setValues((prev) => {
      const next = { ...prev, [id]: v };
      for (const fd of allFields) {
        if (fd.formula)
          next[fd.fieldId] = evalFormula(
            fd.formula
              .replace(/\{(\w+)\}/g, (_, k) => `{${k}}`)
              .replace(/\{(\w+)\}/g, (_, k) => String(Number(next[k] ?? 0) || 0)),
          );
      }
      return next;
    });
  };

  const submit = () => {
    for (const f of allFields) {
      const st = fieldState(f);
      if (!st.visible) continue;
      const v = values[f.fieldId] ?? f.defaultValue ?? "";
      if (st.required && !v) {
        toast.error(`${f.label} is required`);
        return;
      }
      const val = f.validation;
      if (val.minLength && v.length < val.minLength) {
        toast.error(`${f.label} min length ${val.minLength}`);
        return;
      }
      if (val.maxLength && v.length > val.maxLength) {
        toast.error(`${f.label} max length ${val.maxLength}`);
        return;
      }
      if (val.regex && v && !new RegExp(val.regex).test(v)) {
        toast.error(`${f.label} format invalid`);
        return;
      }
      if (f.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        toast.error(`${f.label} invalid email`);
        return;
      }
      if (f.type === "mobile" && v && !/^[+\d][\d\s-]{6,}$/.test(v)) {
        toast.error(`${f.label} invalid mobile`);
        return;
      }
      if ((f.type === "number" || f.type === "currency") && v) {
        const n = Number(v);
        if (val.min != null && n < val.min) {
          toast.error(`${f.label} min ${val.min}`);
          return;
        }
        if (val.max != null && n > val.max) {
          toast.error(`${f.label} max ${val.max}`);
          return;
        }
      }
    }
    onSubmit(values);
    onOpenChange(false);
  };

  const widths = { desktop: "max-w-3xl", tablet: "max-w-lg", mobile: "max-w-sm" };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preview — {form.name}</DialogTitle>
          <DialogDescription>
            {form.description || "Test your form as your respondents will see it."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-center gap-2 mb-4">
          <Button
            size="sm"
            variant={device === "desktop" ? "default" : "outline"}
            className="rounded-full gap-1.5"
            onClick={() => setDevice("desktop")}
          >
            <Monitor className="h-4 w-4" />
            Desktop
          </Button>
          <Button
            size="sm"
            variant={device === "tablet" ? "default" : "outline"}
            className="rounded-full gap-1.5"
            onClick={() => setDevice("tablet")}
          >
            <Tablet className="h-4 w-4" />
            Tablet
          </Button>
          <Button
            size="sm"
            variant={device === "mobile" ? "default" : "outline"}
            className="rounded-full gap-1.5"
            onClick={() => setDevice("mobile")}
          >
            <Smartphone className="h-4 w-4" />
            Mobile
          </Button>
        </div>

        <div
          className={`mx-auto w-full ${widths[device]} border rounded-2xl p-5 bg-card space-y-5`}
        >
          {form.sections.map((sec) => (
            <div key={sec.id} className="space-y-3">
              <div>
                <div className="text-base font-semibold">{sec.title}</div>
                {sec.description && (
                  <div className="text-xs text-muted-foreground">{sec.description}</div>
                )}
              </div>
              {sec.fields.map((f) => {
                const st = fieldState(f);
                if (!st.visible || f.type === "hidden") return null;
                return (
                  <div key={f.id} className="space-y-1.5">
                    <Label>
                      {f.label}
                      {st.required && <span className="text-destructive"> *</span>}
                    </Label>
                    <PreviewInput
                      field={f}
                      value={values[f.fieldId] ?? f.defaultValue ?? ""}
                      disabled={!st.enabled}
                      onChange={(v) => setVal(f.fieldId, v)}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button className="bg-gradient-primary text-primary-foreground" onClick={submit}>
            Submit
          </Button>
        </DialogFooter>
        {/* Silence unused import warning for byFieldId */}
        <span className="hidden">{Object.keys(byFieldId).length}</span>
      </DialogContent>
    </Dialog>
  );
}

function PreviewInput({
  field,
  value,
  onChange,
  disabled,
}: {
  field: Field;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const common = {
    disabled,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
    placeholder: field.placeholder,
  };
  switch (field.type) {
    case "textarea":
      return <Textarea rows={3} {...common} />;
    case "dropdown":
      return (
        <Select value={value} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger>
            <SelectValue placeholder={field.placeholder ?? "Select..."} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "radio":
      return (
        <div className="space-y-1.5">
          {(field.options ?? []).map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                disabled={disabled}
                checked={value === o}
                onChange={() => onChange(o)}
              />
              {o}
            </label>
          ))}
        </div>
      );
    case "checkbox":
      return (
        <div className="space-y-1.5">
          {(field.options ?? []).map((o) => {
            const set = new Set((value || "").split(",").filter(Boolean));
            const checked = set.has(o);
            return (
              <label key={o} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={checked}
                  onChange={() => {
                    if (checked) set.delete(o);
                    else set.add(o);
                    onChange(Array.from(set).join(","));
                  }}
                />
                {o}
              </label>
            );
          })}
        </div>
      );
    case "toggle":
      return (
        <Switch
          checked={value === "true"}
          onCheckedChange={(v) => onChange(String(v))}
          disabled={disabled}
        />
      );
    case "rating":
      return (
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => onChange(String(n))}
              className={`h-8 w-8 rounded-full border ${Number(value) >= n ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              {n}
            </button>
          ))}
        </div>
      );
    case "file":
    case "image":
      return (
        <Input
          type="file"
          accept={field.type === "image" ? "image/*" : undefined}
          disabled={disabled}
          onChange={(e) => onChange(e.target.files?.[0]?.name ?? "")}
        />
      );
    case "signature":
      return (
        <div className="h-24 rounded-xl border border-dashed grid place-items-center text-xs text-muted-foreground">
          Signature pad (demo)
        </div>
      );
    case "barcode":
    case "qrcode":
      return (
        <Input
          {...common}
          placeholder={field.type === "qrcode" ? "Scan QR code..." : "Scan barcode..."}
        />
      );
    case "date":
      return <Input type="date" {...common} />;
    case "time":
      return <Input type="time" {...common} />;
    case "datetime":
      return <Input type="datetime-local" {...common} />;
    case "password":
      return <Input type="password" {...common} />;
    case "email":
      return <Input type="email" {...common} />;
    case "url":
      return <Input type="url" {...common} />;
    case "number":
    case "currency":
      return <Input type="number" {...common} />;
    case "mobile":
      return <Input type="tel" {...common} />;
    default:
      return <Input type="text" {...common} />;
  }
}

// ---------------- Responses View ----------------
function ResponsesView({
  forms,
  responses,
  focusFormId,
  onFocusChange,
}: {
  forms: FormTemplate[];
  responses: FormResponse[];
  focusFormId: string | null;
  onFocusChange: (id: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const formId = focusFormId ?? forms[0]?.id ?? "";
  const form = forms.find((f) => f.id === formId) ?? null;

  const rows = useMemo(() => {
    const list = responses.filter((r) => r.formId === formId);
    if (!q) return list;
    const ql = q.toLowerCase();
    return list.filter(
      (r) =>
        Object.values(r.data).some((v) => String(v).toLowerCase().includes(ql)) ||
        r.submittedBy.toLowerCase().includes(ql),
    );
  }, [responses, formId, q]);

  const columns = form
    ? form.sections.flatMap((s) => s.fields).filter((f) => f.type !== "hidden")
    : [];

  const exportCSV = () => {
    if (!form) return;
    const header = ["Submitted At", "By", ...columns.map((c) => c.label)];
    const csv = [
      header,
      ...rows.map((r) => [
        r.submittedAt,
        r.submittedBy,
        ...columns.map((c) => JSON.stringify(r.data[c.fieldId] ?? "")),
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");
    downloadFile(`${form.name}-responses.csv`, csv, "text/csv");
  };

  const exportExcel = () => {
    if (!form) return;
    // Minimal Excel-compatible SpreadsheetML
    const header = ["Submitted At", "By", ...columns.map((c) => c.label)];
    const escape = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const cells = (arr: string[]) =>
      arr.map((v) => `<Cell><Data ss:Type="String">${escape(v)}</Data></Cell>`).join("");
    const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="Responses"><Table>
<Row>${cells(header)}</Row>
${rows.map((r) => `<Row>${cells([r.submittedAt, r.submittedBy, ...columns.map((c) => String(r.data[c.fieldId] ?? ""))])}</Row>`).join("")}
</Table></Worksheet></Workbook>`;
    downloadFile(`${form.name}-responses.xls`, xml, "application/vnd.ms-excel");
  };

  const exportPDF = () => {
    if (!form) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><head><title>${form.name} — Responses</title>
      <style>body{font-family:system-ui,sans-serif;padding:24px}h1{font-size:18px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #ddd;padding:6px;text-align:left}th{background:#f4f4f5}</style>
    </head><body><h1>${form.name} — Responses (${rows.length})</h1>
    <table><thead><tr><th>Submitted</th><th>By</th>${columns.map((c) => `<th>${c.label}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${new Date(r.submittedAt).toLocaleString()}</td><td>${r.submittedBy}</td>${columns.map((c) => `<td>${r.data[c.fieldId] ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <script>window.print()</script></body></html>`);
    w.document.close();
  };

  return (
    <DataCard>
      <div className="p-4 flex flex-wrap items-center gap-2 border-b border-border/60">
        <Select value={formId} onValueChange={onFocusChange}>
          <SelectTrigger className="h-10 rounded-full w-64">
            <SelectValue placeholder="Select a form" />
          </SelectTrigger>
          <SelectContent>
            {forms.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search responses..."
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="rounded-full h-10 gap-1.5">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="rounded-2xl w-48">
            <DropdownMenuItem onClick={() => setQ("")}>Clear search</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onFocusChange(null)}>
              Reset form selection
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex-1" />
        <Button
          variant="outline"
          className="rounded-full h-10 gap-1.5"
          onClick={exportCSV}
          disabled={!form || rows.length === 0}
        >
          <Download className="h-4 w-4" />
          CSV
        </Button>
        <Button
          variant="outline"
          className="rounded-full h-10 gap-1.5"
          onClick={exportExcel}
          disabled={!form || rows.length === 0}
        >
          <Download className="h-4 w-4" />
          Excel
        </Button>
        <Button
          variant="outline"
          className="rounded-full h-10 gap-1.5"
          onClick={exportPDF}
          disabled={!form || rows.length === 0}
        >
          <Download className="h-4 w-4" />
          PDF
        </Button>
      </div>

      {!form ? (
        <div className="p-12 text-center text-sm text-muted-foreground">
          Create a form first to collect responses.
        </div>
      ) : rows.length === 0 ? (
        <div className="p-12 text-center text-sm text-muted-foreground">
          No responses yet for <span className="font-medium">{form.name}</span>.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Submitted</TableHead>
                <TableHead>By</TableHead>
                {columns.map((c) => (
                  <TableHead key={c.id}>{c.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs">
                    {new Date(r.submittedAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-xs">{r.submittedBy}</TableCell>
                  {columns.map((c) => (
                    <TableCell key={c.id} className="text-xs">
                      {r.data[c.fieldId] ?? "—"}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </DataCard>
  );
}

function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
