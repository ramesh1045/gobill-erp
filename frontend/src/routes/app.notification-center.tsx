import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DataCard, ExportMenu, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Bell,
  BellRing,
  Mail,
  MessageSquare,
  Send,
  Smartphone,
  Megaphone,
  FileText,
  CalendarClock,
  History,
  Search,
  Filter,
  Plus,
  Trash2,
  Pencil,
  CheckCheck,
  Eye,
  Copy,
} from "lucide-react";

export const Route = createFileRoute("/app/notification-center")({
  head: () => ({
    meta: [{ title: "Notification Center — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: NotificationCenter,
});

// ---------- Types ----------
type Channel = "in_app" | "email" | "sms" | "whatsapp" | "push";
type NModule =
  | "sales"
  | "purchase"
  | "inventory"
  | "accounts"
  | "warranty"
  | "service"
  | "production"
  | "retailer"
  | "vendor"
  | "system";
type NStatus = "queued" | "sent" | "delivered" | "read" | "failed";
type NType = "info" | "success" | "warning" | "error";

interface Notif {
  id: string;
  title: string;
  message: string;
  type: NType;
  module: NModule;
  channel: Channel;
  recipient: string;
  status: NStatus;
  is_read: boolean;
  created_at: string;
  sent_at?: string;
  delivered_at?: string;
  read_at?: string;
}

interface Template {
  id: string;
  name: string;
  module: NModule;
  channel: Channel;
  subject: string;
  body: string;
  updated_at: string;
}

interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: "all" | "admins" | "staff" | "managers";
  status: "draft" | "scheduled" | "published" | "expired";
  publish_at?: string;
  expire_at?: string;
  created_at: string;
}

type Repeat = "once" | "daily" | "weekly" | "monthly" | "custom";
interface Scheduled {
  id: string;
  name: string;
  template_id: string;
  channel: Channel;
  recipients: string; // comma separated
  repeat: Repeat;
  run_at: string;
  active: boolean;
  created_at: string;
}

// ---------- Storage ----------
const K = {
  notifs: "nc:notifications",
  tpl: "nc:templates",
  ann: "nc:announcements",
  sch: "nc:scheduled",
};

function useLocal<T>(key: string, initial: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* storage unavailable (private mode); keep in-memory state */
    }
  }, [key, state]);
  return [state, setState] as const;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

const MODULES: { value: NModule; label: string }[] = [
  { value: "sales", label: "Sales" },
  { value: "purchase", label: "Purchase" },
  { value: "inventory", label: "Inventory" },
  { value: "accounts", label: "Accounts" },
  { value: "warranty", label: "Warranty" },
  { value: "service", label: "Service" },
  { value: "production", label: "Production" },
  { value: "retailer", label: "Retailer" },
  { value: "vendor", label: "Vendor" },
  { value: "system", label: "System Alerts" },
];

const CHANNELS: {
  value: Channel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "in_app", label: "In-App", icon: Bell },
  { value: "email", label: "Email", icon: Mail },
  { value: "sms", label: "SMS", icon: MessageSquare },
  { value: "whatsapp", label: "WhatsApp", icon: Send },
  { value: "push", label: "Push", icon: Smartphone },
];

const channelLabel = (c: Channel) => CHANNELS.find((x) => x.value === c)?.label ?? c;
const moduleLabel = (m: NModule) => MODULES.find((x) => x.value === m)?.label ?? m;

// ---------- Seed helpers ----------
function seedIfEmpty<T>(current: T[], seed: T[]): T[] {
  return current.length ? current : seed;
}

// ---------- Component ----------
function NotificationCenter() {
  const [notifs, setNotifs] = useLocal<Notif[]>(K.notifs, []);
  const [templates, setTemplates] = useLocal<Template[]>(K.tpl, []);
  const [announcements, setAnnouncements] = useLocal<Announcement[]>(K.ann, []);
  const [scheduled, setScheduled] = useLocal<Scheduled[]>(K.sch, []);

  // one-time seed
  useEffect(() => {
    setNotifs((prev) =>
      seedIfEmpty(prev, [
        {
          id: uid(),
          title: "New sales invoice #INV-1043",
          message: "₹18,240 to Acme Traders",
          type: "success",
          module: "sales",
          channel: "in_app",
          recipient: "you@company.com",
          status: "read",
          is_read: true,
          created_at: now(),
        },
        {
          id: uid(),
          title: "Low stock: HDMI Cable 2m",
          message: "Only 4 units left in Warehouse A",
          type: "warning",
          module: "inventory",
          channel: "in_app",
          recipient: "you@company.com",
          status: "delivered",
          is_read: false,
          created_at: now(),
        },
        {
          id: uid(),
          title: "Vendor payment overdue",
          message: "ABC Supplies — ₹42,300 pending 12d",
          type: "error",
          module: "vendor",
          channel: "email",
          recipient: "accounts@company.com",
          status: "sent",
          is_read: false,
          created_at: now(),
        },
      ]),
    );
    setTemplates((prev) =>
      seedIfEmpty(prev, [
        {
          id: uid(),
          name: "Sales Invoice Created",
          module: "sales",
          channel: "email",
          subject: "Invoice {{invoice_no}} generated",
          body: "Hi {{customer}}, your invoice {{invoice_no}} for {{amount}} is ready.",
          updated_at: now(),
        },
        {
          id: uid(),
          name: "Low Stock Alert",
          module: "inventory",
          channel: "in_app",
          subject: "Low stock: {{product}}",
          body: "{{product}} has only {{qty}} units left at {{branch}}.",
          updated_at: now(),
        },
      ]),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unread = notifs.filter((n) => !n.is_read).length;
  const read = notifs.filter((n) => n.is_read).length;
  const failed = notifs.filter((n) => n.status === "failed").length;
  const delivered = notifs.filter((n) => n.status === "delivered" || n.status === "read").length;
  const scheduledCount = scheduled.filter((s) => s.active).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center"
        subtitle="Centralized notifications across every ERP module."
        actions={
          <Button
            variant="outline"
            className="rounded-full h-10 gap-1.5"
            onClick={() => {
              setNotifs((p) =>
                p.map((n) => ({
                  ...n,
                  is_read: true,
                  status: n.status === "queued" ? n.status : "read",
                  read_at: n.read_at ?? now(),
                })),
              );
              toast.success("All notifications marked as read");
            }}
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard label="Total" value={String(notifs.length)} i={0} />
        <KpiCard
          label="Unread"
          value={String(unread)}
          delta={unread ? `${unread} pending` : "0"}
          trend={unread ? "up" : "down"}
          i={1}
        />
        <KpiCard label="Read" value={String(read)} i={2} />
        <KpiCard label="Scheduled" value={String(scheduledCount)} i={3} />
        <KpiCard label="Delivered" value={String(delivered)} i={4} />
        <KpiCard label="Failed" value={String(failed)} trend="down" i={5} />
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="rounded-full h-11 p-1 bg-muted/60 flex-wrap">
          <TabsTrigger value="dashboard" className="rounded-full gap-1.5">
            <BellRing className="h-4 w-4" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="templates" className="rounded-full gap-1.5">
            <FileText className="h-4 w-4" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="announcements" className="rounded-full gap-1.5">
            <Megaphone className="h-4 w-4" />
            Announcements
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="rounded-full gap-1.5">
            <CalendarClock className="h-4 w-4" />
            Scheduled
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-full gap-1.5">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="mt-6">
          <DashboardTab notifs={notifs} setNotifs={setNotifs} templates={templates} />
        </TabsContent>
        <TabsContent value="templates" className="mt-6">
          <TemplatesTab templates={templates} setTemplates={setTemplates} />
        </TabsContent>
        <TabsContent value="announcements" className="mt-6">
          <AnnouncementsTab items={announcements} setItems={setAnnouncements} />
        </TabsContent>
        <TabsContent value="scheduled" className="mt-6">
          <ScheduledTab items={scheduled} setItems={setScheduled} templates={templates} />
        </TabsContent>
        <TabsContent value="history" className="mt-6">
          <HistoryTab notifs={notifs} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------- Dashboard ----------
function DashboardTab({
  notifs,
  setNotifs,
  templates,
}: {
  notifs: Notif[];
  setNotifs: React.Dispatch<React.SetStateAction<Notif[]>>;
  templates: Template[];
}) {
  const [q, setQ] = useState("");
  const [mod, setMod] = useState<string>("all");
  const [ch, setCh] = useState<string>("all");
  const [readState, setReadState] = useState<"all" | "unread" | "read">("all");
  const [composeOpen, setComposeOpen] = useState(false);

  const filtered = useMemo(() => {
    return notifs
      .slice()
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .filter((n) => (mod === "all" ? true : n.module === mod))
      .filter((n) => (ch === "all" ? true : n.channel === ch))
      .filter((n) => (readState === "all" ? true : readState === "unread" ? !n.is_read : n.is_read))
      .filter((n) =>
        q
          ? (n.title + " " + n.message + " " + n.recipient).toLowerCase().includes(q.toLowerCase())
          : true,
      );
  }, [notifs, q, mod, ch, readState]);

  const toggleRead = (id: string) =>
    setNotifs((p) =>
      p.map((n) =>
        n.id === id
          ? {
              ...n,
              is_read: !n.is_read,
              read_at: !n.is_read ? now() : undefined,
              status: !n.is_read ? "read" : n.status,
            }
          : n,
      ),
    );
  const del = (id: string) => {
    setNotifs((p) => p.filter((n) => n.id !== id));
    toast.success("Notification deleted");
  };

  return (
    <div className="space-y-4">
      <DataCard className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, message, recipient…"
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
            />
          </div>
          <Select value={mod} onValueChange={setMod}>
            <SelectTrigger className="h-10 rounded-full w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All modules</SelectItem>
              {MODULES.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={ch} onValueChange={setCh}>
            <SelectTrigger className="h-10 rounded-full w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All channels</SelectItem>
              {CHANNELS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={readState} onValueChange={(v) => setReadState(v as typeof readState)}>
            <SelectTrigger className="h-10 rounded-full w-[130px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
              <SelectItem value="read">Read</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex-1" />
          <Button
            className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
            onClick={() => setComposeOpen(true)}
          >
            <Plus className="h-4 w-4" /> Compose
          </Button>
        </div>
      </DataCard>

      <DataCard className="divide-y">
        {filtered.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No notifications match the current filters.
          </div>
        )}
        {filtered.map((n) => {
          const Icon = CHANNELS.find((c) => c.value === n.channel)?.icon ?? Bell;
          return (
            <div
              key={n.id}
              className={`p-4 flex items-start gap-3 hover:bg-accent/40 transition ${n.is_read ? "opacity-70" : ""}`}
            >
              <div
                className={`h-9 w-9 rounded-xl grid place-items-center ${n.type === "success" ? "bg-success/15 text-success" : n.type === "warning" ? "bg-warning/15 text-warning" : n.type === "error" ? "bg-destructive/15 text-destructive" : "bg-info/15 text-info"}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="text-sm font-medium truncate">{n.title}</div>
                  <Badge variant="secondary" className="text-[10px]">
                    {moduleLabel(n.module)}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    {channelLabel(n.channel)}
                  </Badge>
                  <StatusBadge status={n.status[0].toUpperCase() + n.status.slice(1)} />
                </div>
                {n.message && (
                  <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                )}
                <div className="text-[11px] text-muted-foreground mt-1">
                  {n.recipient} · {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => toggleRead(n.id)}
                  title={n.is_read ? "Mark as unread" : "Mark as read"}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive"
                  onClick={() => del(n.id)}
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </DataCard>

      <ComposeDialog
        open={composeOpen}
        onOpenChange={setComposeOpen}
        templates={templates}
        onSend={(n) => setNotifs((p) => [n, ...p])}
      />
    </div>
  );
}

function ComposeDialog({
  open,
  onOpenChange,
  templates,
  onSend,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  templates: Template[];
  onSend: (n: Notif) => void;
}) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [module, setModule] = useState<NModule>("system");
  const [channel, setChannel] = useState<Channel>("in_app");
  const [type, setType] = useState<NType>("info");
  const [recipient, setRecipient] = useState("");
  const [tpl, setTpl] = useState<string>("none");

  useEffect(() => {
    if (tpl === "none") return;
    const t = templates.find((x) => x.id === tpl);
    if (t) {
      setTitle(t.subject);
      setMessage(t.body);
      setModule(t.module);
      setChannel(t.channel);
    }
  }, [tpl, templates]);

  const reset = () => {
    setTitle("");
    setMessage("");
    setRecipient("");
    setTpl("none");
    setModule("system");
    setChannel("in_app");
    setType("info");
  };

  const validateRecipient = (r: string) => {
    if (!r.trim()) return false;
    if (channel === "email") return /.+@.+\..+/.test(r);
    if (channel === "sms" || channel === "whatsapp") return /^[+\d\s\-()]{7,}$/.test(r);
    return true;
  };

  const submit = () => {
    if (!title.trim()) return toast.error("Title is required");
    if (!validateRecipient(recipient)) return toast.error("Invalid recipient for selected channel");
    const t0 = now();
    onSend({
      id: uid(),
      title,
      message,
      type,
      module,
      channel,
      recipient,
      status: channel === "in_app" ? "delivered" : "sent",
      is_read: false,
      created_at: t0,
      sent_at: t0,
      delivered_at: channel === "in_app" ? t0 : undefined,
    });
    toast.success("Notification sent");
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>Compose notification</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Use template</Label>
            <Select value={tpl} onValueChange={setTpl}>
              <SelectTrigger className="h-10 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— None —</SelectItem>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Module</Label>
              <Select value={module} onValueChange={(v) => setModule(v as NModule)}>
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODULES.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Channel</Label>
              <Select value={channel} onValueChange={(v) => setChannel(v as Channel)}>
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as NType)}>
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Recipient</Label>
              <Input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder={
                  channel === "email"
                    ? "name@company.com"
                    : channel === "sms" || channel === "whatsapp"
                      ? "+91 90000 00000"
                      : "user or role"
                }
              />
            </div>
          </div>
          <div>
            <Label>Title / Subject</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label>Message</Label>
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} className="bg-gradient-primary text-primary-foreground">
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Templates ----------
function TemplatesTab({
  templates,
  setTemplates,
}: {
  templates: Template[];
  setTemplates: React.Dispatch<React.SetStateAction<Template[]>>;
}) {
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Template | null>(null);
  const [open, setOpen] = useState(false);

  const filtered = templates.filter((t) =>
    q ? (t.name + t.subject).toLowerCase().includes(q.toLowerCase()) : true,
  );

  const save = (t: Template) => {
    const dup = templates.some(
      (x) => x.id !== t.id && x.name.trim().toLowerCase() === t.name.trim().toLowerCase(),
    );
    if (dup) return toast.error("A template with this name already exists");
    if (!t.name.trim()) return toast.error("Template name is required");
    setTemplates((p) =>
      p.some((x) => x.id === t.id)
        ? p.map((x) => (x.id === t.id ? { ...t, updated_at: now() } : x))
        : [{ ...t, updated_at: now() }, ...p],
    );
    toast.success("Template saved");
    setOpen(false);
    setEditing(null);
  };
  const del = (id: string) => {
    setTemplates((p) => p.filter((x) => x.id !== id));
    toast.success("Template deleted");
  };
  const duplicate = (t: Template) => {
    let name = `${t.name} (Copy)`,
      i = 2;
    while (templates.some((x) => x.name.toLowerCase() === name.toLowerCase())) {
      name = `${t.name} (Copy ${i++})`;
    }
    setTemplates((p) => [{ ...t, id: uid(), name, updated_at: now() }, ...p]);
    toast.success("Template duplicated");
  };

  return (
    <div className="space-y-4">
      <DataCard className="p-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search templates…"
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
          />
        </div>
        <div className="flex-1" />
        <Button
          className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
          onClick={() => {
            setEditing({
              id: uid(),
              name: "",
              module: "system",
              channel: "in_app",
              subject: "",
              body: "",
              updated_at: now(),
            });
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New template
        </Button>
      </DataCard>

      <DataCard className="divide-y">
        {filtered.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">No templates yet.</div>
        )}
        {filtered.map((t) => (
          <div key={t.id} className="p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary grid place-items-center">
              <FileText className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="text-sm font-medium truncate">{t.name}</div>
                <Badge variant="secondary" className="text-[10px]">
                  {moduleLabel(t.module)}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {channelLabel(t.channel)}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground mt-0.5 truncate">{t.subject}</div>
              <div className="text-[11px] text-muted-foreground mt-1">
                Updated {new Date(t.updated_at).toLocaleString()}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => {
                  setEditing(t);
                  setOpen(true);
                }}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => duplicate(t)}
                title="Duplicate"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive"
                onClick={() => del(t.id)}
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </DataCard>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setEditing(null);
        }}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing && templates.some((x) => x.id === editing.id)
                ? "Edit template"
                : "New template"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Module</Label>
                  <Select
                    value={editing.module}
                    onValueChange={(v) => setEditing({ ...editing, module: v as NModule })}
                  >
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODULES.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Channel</Label>
                  <Select
                    value={editing.channel}
                    onValueChange={(v) => setEditing({ ...editing, channel: v as Channel })}
                  >
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHANNELS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Subject</Label>
                <Input
                  value={editing.subject}
                  onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                />
              </div>
              <div>
                <Label>Body</Label>
                <Textarea
                  rows={5}
                  value={editing.body}
                  onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                  placeholder="Use {{tokens}} for dynamic values"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-primary text-primary-foreground"
              onClick={() => editing && save(editing)}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- Announcements ----------
function AnnouncementsTab({
  items,
  setItems,
}: {
  items: Announcement[];
  setItems: React.Dispatch<React.SetStateAction<Announcement[]>>;
}) {
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [open, setOpen] = useState(false);

  const save = (a: Announcement) => {
    if (!a.title.trim()) return toast.error("Title is required");
    if (a.publish_at && a.expire_at && new Date(a.expire_at) <= new Date(a.publish_at))
      return toast.error("Expiry must be after publish date");
    setItems((p) =>
      p.some((x) => x.id === a.id) ? p.map((x) => (x.id === a.id ? a : x)) : [a, ...p],
    );
    toast.success("Announcement saved");
    setOpen(false);
    setEditing(null);
  };
  const del = (id: string) => {
    setItems((p) => p.filter((x) => x.id !== id));
    toast.success("Deleted");
  };
  const setStatus = (id: string, status: Announcement["status"]) => {
    setItems((p) => p.map((x) => (x.id === id ? { ...x, status } : x)));
    toast.success(`Marked ${status}`);
  };

  return (
    <div className="space-y-4">
      <DataCard className="p-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {items.length} announcement{items.length === 1 ? "" : "s"}
        </div>
        <Button
          className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
          onClick={() => {
            setEditing({
              id: uid(),
              title: "",
              body: "",
              audience: "all",
              status: "draft",
              created_at: now(),
            });
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New announcement
        </Button>
      </DataCard>

      <DataCard className="divide-y">
        {items.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No announcements yet.
          </div>
        )}
        {items.map((a) => (
          <div key={a.id} className="p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary grid place-items-center">
              <Megaphone className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="text-sm font-medium truncate">{a.title}</div>
                <Badge variant="secondary" className="text-[10px] capitalize">
                  {a.audience}
                </Badge>
                <StatusBadge status={a.status[0].toUpperCase() + a.status.slice(1)} />
              </div>
              <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{a.body}</div>
              <div className="text-[11px] text-muted-foreground mt-1">
                {a.publish_at
                  ? `Publish ${new Date(a.publish_at).toLocaleString()}`
                  : "No publish date"}
                {a.expire_at ? ` · Expires ${new Date(a.expire_at).toLocaleString()}` : ""}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {a.status !== "published" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-full"
                  onClick={() => setStatus(a.id, "published")}
                >
                  Publish
                </Button>
              )}
              {a.status !== "expired" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-full"
                  onClick={() => setStatus(a.id, "expired")}
                >
                  Expire
                </Button>
              )}
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => {
                  setEditing(a);
                  setOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive"
                onClick={() => del(a.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </DataCard>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setEditing(null);
        }}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing && items.some((x) => x.id === editing.id)
                ? "Edit announcement"
                : "New announcement"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <Label>Title</Label>
                <Input
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                />
              </div>
              <div>
                <Label>Body</Label>
                <Textarea
                  rows={4}
                  value={editing.body}
                  onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Audience</Label>
                  <Select
                    value={editing.audience}
                    onValueChange={(v) =>
                      setEditing({ ...editing, audience: v as Announcement["audience"] })
                    }
                  >
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Everyone</SelectItem>
                      <SelectItem value="admins">Admins</SelectItem>
                      <SelectItem value="managers">Managers</SelectItem>
                      <SelectItem value="staff">Staff</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select
                    value={editing.status}
                    onValueChange={(v) =>
                      setEditing({ ...editing, status: v as Announcement["status"] })
                    }
                  >
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Publish at</Label>
                  <Input
                    type="datetime-local"
                    value={editing.publish_at?.slice(0, 16) ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        publish_at: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : undefined,
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Expire at</Label>
                  <Input
                    type="datetime-local"
                    value={editing.expire_at?.slice(0, 16) ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        expire_at: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : undefined,
                      })
                    }
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-primary text-primary-foreground"
              onClick={() => editing && save(editing)}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- Scheduled ----------
function ScheduledTab({
  items,
  setItems,
  templates,
}: {
  items: Scheduled[];
  setItems: React.Dispatch<React.SetStateAction<Scheduled[]>>;
  templates: Template[];
}) {
  const [editing, setEditing] = useState<Scheduled | null>(null);
  const [open, setOpen] = useState(false);

  const save = (s: Scheduled) => {
    if (!s.name.trim()) return toast.error("Name is required");
    if (!s.template_id) return toast.error("Select a template");
    if (!s.run_at || Number.isNaN(new Date(s.run_at).getTime()))
      return toast.error("Enter a valid schedule date & time");
    if (!s.recipients.trim()) return toast.error("At least one recipient is required");
    setItems((p) =>
      p.some((x) => x.id === s.id) ? p.map((x) => (x.id === s.id ? s : x)) : [s, ...p],
    );
    toast.success("Schedule saved");
    setOpen(false);
    setEditing(null);
  };
  const del = (id: string) => {
    setItems((p) => p.filter((x) => x.id !== id));
    toast.success("Schedule deleted");
  };
  const toggle = (id: string) =>
    setItems((p) => p.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));

  return (
    <div className="space-y-4">
      <DataCard className="p-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {items.length} scheduled job{items.length === 1 ? "" : "s"}
        </div>
        <Button
          className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
          onClick={() => {
            setEditing({
              id: uid(),
              name: "",
              template_id: templates[0]?.id ?? "",
              channel: templates[0]?.channel ?? "in_app",
              recipients: "",
              repeat: "once",
              run_at: new Date(Date.now() + 3600e3).toISOString(),
              active: true,
              created_at: now(),
            });
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New schedule
        </Button>
      </DataCard>

      <DataCard className="divide-y">
        {items.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No scheduled notifications.
          </div>
        )}
        {items.map((s) => {
          const t = templates.find((x) => x.id === s.template_id);
          return (
            <div key={s.id} className="p-4 flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary grid place-items-center">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="text-sm font-medium truncate">{s.name}</div>
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {s.repeat}
                  </Badge>
                  <Badge variant="secondary" className="text-[10px]">
                    {channelLabel(s.channel)}
                  </Badge>
                  <StatusBadge status={s.active ? "Active" : "Inactive"} />
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">
                  Template: {t?.name ?? "—"}
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">
                  Next run {new Date(s.run_at).toLocaleString()} · To: {s.recipients}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Switch checked={s.active} onCheckedChange={() => toggle(s.id)} />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => {
                    setEditing(s);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive"
                  onClick={() => del(s.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </DataCard>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setEditing(null);
        }}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing && items.some((x) => x.id === editing.id) ? "Edit schedule" : "New schedule"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Template</Label>
                  <Select
                    value={editing.template_id}
                    onValueChange={(v) => {
                      const t = templates.find((x) => x.id === v);
                      setEditing({
                        ...editing,
                        template_id: v,
                        channel: t?.channel ?? editing.channel,
                      });
                    }}
                  >
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue placeholder="Select…" />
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
                <div>
                  <Label>Channel</Label>
                  <Select
                    value={editing.channel}
                    onValueChange={(v) => setEditing({ ...editing, channel: v as Channel })}
                  >
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHANNELS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Recipients (comma separated)</Label>
                <Input
                  value={editing.recipients}
                  onChange={(e) => setEditing({ ...editing, recipients: e.target.value })}
                  placeholder="alice@co.com, +9190000..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Repeat</Label>
                  <Select
                    value={editing.repeat}
                    onValueChange={(v) => setEditing({ ...editing, repeat: v as Repeat })}
                  >
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="once">One time</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Run at</Label>
                  <Input
                    type="datetime-local"
                    value={editing.run_at.slice(0, 16)}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        run_at: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : editing.run_at,
                      })
                    }
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={editing.active}
                  onCheckedChange={(v) => setEditing({ ...editing, active: !!v })}
                />{" "}
                Active
              </label>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-primary text-primary-foreground"
              onClick={() => editing && save(editing)}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- History ----------
function HistoryTab({ notifs }: { notifs: Notif[] }) {
  const [q, setQ] = useState("");
  const [ch, setCh] = useState<string>("all");
  const [mod, setMod] = useState<string>("all");
  const [st, setSt] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = notifs
    .slice()
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .filter((n) => (ch === "all" ? true : n.channel === ch))
    .filter((n) => (mod === "all" ? true : n.module === mod))
    .filter((n) => (st === "all" ? true : n.status === st))
    .filter((n) => (from ? n.created_at.slice(0, 10) >= from : true))
    .filter((n) => (to ? n.created_at.slice(0, 10) <= to : true))
    .filter((n) =>
      q ? (n.title + n.recipient + n.message).toLowerCase().includes(q.toLowerCase()) : true,
    );

  const exportRows = () =>
    rows.map((n) => ({
      Recipient: n.recipient,
      "Notification Type": n.type,
      Channel: channelLabel(n.channel),
      Module: moduleLabel(n.module),
      Title: n.title,
      "Sent Date": n.sent_at
        ? new Date(n.sent_at).toLocaleString()
        : new Date(n.created_at).toLocaleString(),
      "Delivery Status": n.status,
      "Read Status": n.is_read ? "Read" : "Unread",
    }));

  return (
    <div className="space-y-4">
      <DataCard className="p-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search history…"
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
          />
        </div>
        <Select value={mod} onValueChange={setMod}>
          <SelectTrigger className="h-10 rounded-full w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All modules</SelectItem>
            {MODULES.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={ch} onValueChange={setCh}>
          <SelectTrigger className="h-10 rounded-full w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All channels</SelectItem>
            {CHANNELS.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={st} onValueChange={setSt}>
          <SelectTrigger className="h-10 rounded-full w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="queued">Queued</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="delivered">Delivered</SelectItem>
            <SelectItem value="read">Read</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-10 rounded-full w-[150px]"
        />
        <Input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-10 rounded-full w-[150px]"
        />
        <ExportMenu name="notification-history" rows={exportRows} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="rounded-full h-10 gap-1.5">
              <Filter className="h-4 w-4" />
              More
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="rounded-2xl w-48">
            <DropdownMenuItem
              onClick={() => {
                setQ("");
                setCh("all");
                setMod("all");
                setSt("all");
                setFrom("");
                setTo("");
              }}
            >
              Clear all filters
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </DataCard>

      <DataCard className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr>
              <th className="text-left p-3">Recipient</th>
              <th className="text-left p-3">Module</th>
              <th className="text-left p-3">Channel</th>
              <th className="text-left p-3">Type</th>
              <th className="text-left p-3">Title</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Sent</th>
              <th className="text-left p-3">Delivered</th>
              <th className="text-left p-3">Read</th>
              <th className="text-left p-3">Read status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="p-8 text-center text-muted-foreground">
                  No history entries.
                </td>
              </tr>
            )}
            {rows.map((n) => (
              <tr key={n.id} className="hover:bg-accent/30">
                <td className="p-3 whitespace-nowrap">{n.recipient}</td>
                <td className="p-3">{moduleLabel(n.module)}</td>
                <td className="p-3">{channelLabel(n.channel)}</td>
                <td className="p-3 capitalize">{n.type}</td>
                <td className="p-3 max-w-[280px] truncate">{n.title}</td>
                <td className="p-3">
                  <StatusBadge status={n.status[0].toUpperCase() + n.status.slice(1)} />
                </td>
                <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                  {n.sent_at ? new Date(n.sent_at).toLocaleString() : "—"}
                </td>
                <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                  {n.delivered_at ? new Date(n.delivered_at).toLocaleString() : "—"}
                </td>
                <td className="p-3 text-xs text-muted-foreground whitespace-nowrap">
                  {n.read_at ? new Date(n.read_at).toLocaleString() : "—"}
                </td>
                <td className="p-3 text-xs">{n.is_read ? "Read" : "Unread"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataCard>
    </div>
  );
}
