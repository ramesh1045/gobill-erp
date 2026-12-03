import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  DataCard,
  ExportMenu,
  KpiCard,
  PageHeader,
  StatusBadge,
  TableToolbar,
  triggerPrimaryCreate,
} from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Activity,
  AlertTriangle,
  Book,
  CheckCircle2,
  Copy,
  FileCode,
  Gauge,
  Key,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Webhook,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/api")({
  head: () => ({
    meta: [
      { title: "API Center — GoBill ERP" },
      {
        name: "description",
        content: "Manage API keys, tokens, webhooks, docs, logs and testing.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ApiCenter,
});

type ApiKey = {
  id: string;
  name: string;
  key: string;
  scope: "read" | "write" | "read/write";
  status: "Active" | "Inactive";
  created: string;
};
type Token = {
  id: string;
  name: string;
  token: string;
  expires: string;
  status: "Active" | "Expired" | "Revoked";
};
type Hook = {
  id: string;
  url: string;
  event: string;
  enabled: boolean;
  lastStatus: "Success" | "Failed" | "Pending";
};
type LogRow = {
  endpoint: string;
  method: string;
  time: string;
  ms: number;
  status: number;
  user: string;
  ip: string;
};

const seedKeys: ApiKey[] = [
  {
    id: "k1",
    name: "Production key",
    key: "pk_live_a91b_c032f7de",
    scope: "read/write",
    status: "Active",
    created: "2025-11-02",
  },
  {
    id: "k2",
    name: "Warehouse app",
    key: "pk_live_44f2_e731a8b1",
    scope: "read",
    status: "Active",
    created: "2025-12-14",
  },
  {
    id: "k3",
    name: "Sales portal",
    key: "pk_live_902c_a11498dd",
    scope: "write",
    status: "Inactive",
    created: "2026-02-01",
  },
];

const seedTokens: Token[] = [
  {
    id: "t1",
    name: "Mobile POS",
    token: "at_9f2b_ab13cd",
    expires: "2026-08-30",
    status: "Active",
  },
  {
    id: "t2",
    name: "Partner sync",
    token: "at_1c4a_9ab214",
    expires: "2026-05-11",
    status: "Active",
  },
  {
    id: "t3",
    name: "Legacy import",
    token: "at_ff01_2213aa",
    expires: "2026-03-01",
    status: "Expired",
  },
];

const seedHooks: Hook[] = [
  {
    id: "h1",
    url: "https://sales.aurora.co/hooks/invoices",
    event: "invoice.paid",
    enabled: true,
    lastStatus: "Success",
  },
  {
    id: "h2",
    url: "https://ops.aurora.co/hooks/stock",
    event: "stock.low",
    enabled: true,
    lastStatus: "Failed",
  },
  {
    id: "h3",
    url: "https://crm.aurora.co/hooks/leads",
    event: "lead.created",
    enabled: false,
    lastStatus: "Pending",
  },
];

const seedLogs: LogRow[] = [
  {
    endpoint: "/v1/invoices",
    method: "POST",
    time: "10:22:15",
    ms: 148,
    status: 201,
    user: "admin@aurora.co",
    ip: "203.0.113.14",
  },
  {
    endpoint: "/v1/products",
    method: "GET",
    time: "10:22:04",
    ms: 62,
    status: 200,
    user: "warehouse@aurora.co",
    ip: "198.51.100.22",
  },
  {
    endpoint: "/v1/customers/942",
    method: "PATCH",
    time: "10:21:58",
    ms: 204,
    status: 200,
    user: "sales@aurora.co",
    ip: "203.0.113.14",
  },
  {
    endpoint: "/v1/orders/8811",
    method: "GET",
    time: "10:21:41",
    ms: 91,
    status: 404,
    user: "admin@aurora.co",
    ip: "203.0.113.14",
  },
  {
    endpoint: "/v1/webhooks/test",
    method: "POST",
    time: "10:21:12",
    ms: 512,
    status: 500,
    user: "system",
    ip: "10.0.0.5",
  },
];

const endpoints = [
  { method: "GET", path: "/v1/invoices", desc: "List invoices" },
  { method: "POST", path: "/v1/invoices", desc: "Create invoice" },
  { method: "GET", path: "/v1/customers", desc: "List customers" },
  { method: "POST", path: "/v1/customers", desc: "Create customer" },
  { method: "GET", path: "/v1/products", desc: "List products" },
  { method: "POST", path: "/v1/webhooks", desc: "Create webhook" },
];

const errorCodes = [
  { code: 400, msg: "Bad Request — malformed payload" },
  { code: 401, msg: "Unauthorized — invalid API key or token" },
  { code: 403, msg: "Forbidden — permission denied" },
  { code: 404, msg: "Not Found — resource does not exist" },
  { code: 429, msg: "Too Many Requests — rate limit exceeded" },
  { code: 500, msg: "Server Error — please retry" },
];

function randKey(prefix: string) {
  const rnd = () => Math.random().toString(16).slice(2, 8);
  return `${prefix}_${rnd()}_${rnd()}${rnd()}`;
}

function copy(value: string) {
  navigator.clipboard?.writeText(value).then(
    () => toast.success("Copied to clipboard"),
    () => toast.error("Failed to copy"),
  );
}

function ApiCenter() {
  const [tab, setTab] = useState("dashboard");

  const newKey = () => {
    setTab("keys");
    setTimeout(() => {
      if (!triggerPrimaryCreate()) toast.error("Open the API Keys tab to generate a key");
    }, 250);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Center"
        subtitle="REST APIs, tokens, webhooks, docs, logs and testing for developers."
        actions={
          <>
            <ExportMenu name="API Center" />
            <Button
              onClick={newKey}
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
            >
              <Plus className="h-4 w-4" />
              New key
            </Button>
          </>
        }
      />

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList className="rounded-full h-auto flex-wrap gap-1 bg-muted/60 p-1">
          <TabsTrigger value="dashboard" className="rounded-full">
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="keys" className="rounded-full">
            API Keys
          </TabsTrigger>
          <TabsTrigger value="tokens" className="rounded-full">
            Access Tokens
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="rounded-full">
            Webhooks
          </TabsTrigger>
          <TabsTrigger value="docs" className="rounded-full">
            Documentation
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-full">
            Logs
          </TabsTrigger>
          <TabsTrigger value="ratelimit" className="rounded-full">
            Rate Limiting
          </TabsTrigger>
          <TabsTrigger value="perms" className="rounded-full">
            Permissions
          </TabsTrigger>
          <TabsTrigger value="testing" className="rounded-full">
            Testing
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <DashboardTab />
        </TabsContent>
        <TabsContent value="keys">
          <KeysTab />
        </TabsContent>
        <TabsContent value="tokens">
          <TokensTab />
        </TabsContent>
        <TabsContent value="webhooks">
          <WebhooksTab />
        </TabsContent>
        <TabsContent value="docs">
          <DocsTab />
        </TabsContent>
        <TabsContent value="logs">
          <LogsTab />
        </TabsContent>
        <TabsContent value="ratelimit">
          <RateLimitTab />
        </TabsContent>
        <TabsContent value="perms">
          <PermissionsTab />
        </TabsContent>
        <TabsContent value="testing">
          <TestingTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------------- Dashboard ---------------- */

function DashboardTab() {
  const kpis = [
    { label: "Total APIs", value: "42" },
    { label: "Active APIs", value: "38", delta: "+3", trend: "up" as const },
    { label: "Failed Requests (24h)", value: "17", delta: "-22%", trend: "up" as const },
    { label: "Avg Response", value: "128 ms", delta: "-6%", trend: "up" as const },
  ];
  const health = [
    { name: "Billing API", status: "Operational", tone: "text-success", icon: CheckCircle2 },
    { name: "Inventory API", status: "Degraded", tone: "text-warning", icon: AlertTriangle },
    {
      name: "Webhooks Dispatcher",
      status: "Operational",
      tone: "text-success",
      icon: CheckCircle2,
    },
    { name: "Reports API", status: "Down", tone: "text-destructive", icon: XCircle },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} {...k} i={i} />
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="p-5 lg:col-span-2">
          <div className="flex items-center gap-2 font-semibold">
            <Activity className="h-4 w-4 text-primary" />
            Request Analytics (last 24h)
          </div>
          <div className="mt-5 h-40 flex items-end gap-2">
            {[42, 58, 30, 65, 74, 48, 90, 82, 60, 95, 70, 88].map((v, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-xl bg-gradient-primary/80"
                style={{ height: `${v}%` }}
              />
            ))}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2 text-[11px] text-muted-foreground">
            <div>2xx · 94.1%</div>
            <div>4xx · 4.6%</div>
            <div>5xx · 1.3%</div>
            <div>Peak · 1,204/min</div>
          </div>
        </DataCard>
        <DataCard className="p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Gauge className="h-4 w-4 text-primary" />
            API Health
          </div>
          <ul className="mt-4 space-y-2">
            {health.map((h) => (
              <li key={h.name} className="p-3 rounded-2xl border flex items-center gap-3">
                <h.icon className={`h-4 w-4 ${h.tone}`} />
                <div className="text-sm font-medium flex-1">{h.name}</div>
                <span className={`text-xs ${h.tone}`}>{h.status}</span>
              </li>
            ))}
          </ul>
        </DataCard>
      </div>
    </div>
  );
}

/* ---------------- API Keys ---------------- */

function KeysTab() {
  const [keys, setKeys] = useState<ApiKey[]>(seedKeys);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<ApiKey["scope"]>("read/write");

  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) return toast.error("Name is required");
    if (keys.some((k) => k.name.toLowerCase() === trimmed.toLowerCase()))
      return toast.error("A key with this name exists");
    const k: ApiKey = {
      id: crypto.randomUUID(),
      name: trimmed,
      key: randKey("pk_live"),
      scope,
      status: "Active",
      created: new Date().toISOString().slice(0, 10),
    };
    setKeys((prev) => [k, ...prev]);
    setName("");
    setScope("read/write");
    setOpen(false);
    toast.success("API key generated");
  };

  const regen = (id: string) => {
    setKeys((prev) => prev.map((k) => (k.id === id ? { ...k, key: randKey("pk_live") } : k)));
    toast.success("API key regenerated");
  };
  const revoke = (id: string) => {
    setKeys((prev) => prev.map((k) => (k.id === id ? { ...k, status: "Inactive" } : k)));
    toast.success("API key revoked");
  };
  const remove = (id: string) => {
    setKeys((prev) => prev.filter((k) => k.id !== id));
    toast.success("API key deleted");
  };

  return (
    <DataCard className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 font-semibold">
          <Key className="h-4 w-4 text-primary" />
          API Keys
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full h-9 gap-1.5">
              <Plus className="h-4 w-4" />
              Generate key
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl">
            <DialogHeader>
              <DialogTitle>Generate API Key</DialogTitle>
              <DialogDescription>Create a new key for server-side integrations.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Mobile POS"
                />
              </div>
              <div>
                <Label>Scope</Label>
                <Select value={scope} onValueChange={(v) => setScope(v as ApiKey["scope"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="read">Read only</SelectItem>
                    <SelectItem value="write">Write only</SelectItem>
                    <SelectItem value="read/write">Read / Write</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={create}>Generate</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Key</TableHead>
            <TableHead>Scope</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {keys.map((k) => (
            <TableRow key={k.id}>
              <TableCell className="font-medium">{k.name}</TableCell>
              <TableCell>
                <span className="font-mono text-xs">{k.key}</span>
              </TableCell>
              <TableCell>
                <Badge variant="secondary" className="rounded-full">
                  {k.scope}
                </Badge>
              </TableCell>
              <TableCell>
                <StatusBadge status={k.status} />
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">{k.created}</TableCell>
              <TableCell className="text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => copy(k.key)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => regen(k.id)}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => revoke(k.id)}
                  >
                    <ShieldCheck className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full text-destructive"
                    onClick={() => remove(k.id)}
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
  );
}

/* ---------------- Access Tokens ---------------- */

function TokensTab() {
  const [tokens, setTokens] = useState<Token[]>(seedTokens);
  const [name, setName] = useState("");
  const [expires, setExpires] = useState("");

  const generate = () => {
    if (!name.trim()) return toast.error("Name is required");
    if (!expires) return toast.error("Expiry date is required");
    if (new Date(expires) <= new Date()) return toast.error("Expiry must be in the future");
    setTokens((prev) => [
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        token: randKey("at"),
        expires,
        status: "Active",
      },
      ...prev,
    ]);
    setName("");
    setExpires("");
    toast.success("Access token generated");
  };
  const refresh = (id: string) => {
    setTokens((prev) =>
      prev.map((t) => (t.id === id ? { ...t, token: randKey("at"), status: "Active" } : t)),
    );
    toast.success("Token refreshed");
  };
  const revoke = (id: string) => {
    setTokens((prev) => prev.map((t) => (t.id === id ? { ...t, status: "Revoked" } : t)));
    toast.success("Token revoked");
  };

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <DataCard className="p-5">
        <div className="flex items-center gap-2 font-semibold">
          <KeyRound className="h-4 w-4 text-primary" />
          Generate Token
        </div>
        <div className="space-y-3 mt-4">
          <div>
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Partner sync"
            />
          </div>
          <div>
            <Label>Expires on</Label>
            <Input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          </div>
          <Button className="w-full rounded-full" onClick={generate}>
            Generate
          </Button>
        </div>
      </DataCard>
      <DataCard className="p-5 lg:col-span-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 font-semibold">Token History</div>
          <Badge variant="secondary" className="rounded-full">
            {tokens.length} total
          </Badge>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Token</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tokens.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-medium">{t.name}</TableCell>
                <TableCell>
                  <span className="font-mono text-xs">{t.token}</span>
                </TableCell>
                <TableCell className="text-xs">{t.expires}</TableCell>
                <TableCell>
                  <StatusBadge
                    status={
                      t.status === "Active"
                        ? "Active"
                        : t.status === "Revoked"
                          ? "Overdue"
                          : "Draft"
                    }
                  />
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => copy(t.token)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => refresh(t.id)}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="rounded-full text-destructive"
                      onClick={() => revoke(t.id)}
                    >
                      <XCircle className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

/* ---------------- Webhooks ---------------- */

function WebhooksTab() {
  const [hooks, setHooks] = useState<Hook[]>(seedHooks);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Hook | null>(null);
  const [url, setUrl] = useState("");
  const [event, setEvent] = useState("invoice.paid");

  const startCreate = () => {
    setEditing(null);
    setUrl("");
    setEvent("invoice.paid");
    setOpen(true);
  };
  const startEdit = (h: Hook) => {
    setEditing(h);
    setUrl(h.url);
    setEvent(h.event);
    setOpen(true);
  };

  const save = () => {
    try {
      const u = new URL(url);
      if (!/^https?:$/.test(u.protocol)) throw new Error();
    } catch {
      return toast.error("Webhook URL must be a valid http(s) URL");
    }
    if (editing) {
      setHooks((prev) => prev.map((h) => (h.id === editing.id ? { ...h, url, event } : h)));
      toast.success("Webhook updated");
    } else {
      setHooks((prev) => [
        { id: crypto.randomUUID(), url, event, enabled: true, lastStatus: "Pending" },
        ...prev,
      ]);
      toast.success("Webhook created");
    }
    setOpen(false);
  };
  const toggle = (id: string) =>
    setHooks((prev) => prev.map((h) => (h.id === id ? { ...h, enabled: !h.enabled } : h)));
  const remove = (id: string) => {
    setHooks((prev) => prev.filter((h) => h.id !== id));
    toast.success("Webhook deleted");
  };
  const retry = (id: string) => {
    setHooks((prev) => prev.map((h) => (h.id === id ? { ...h, lastStatus: "Success" } : h)));
    toast.success("Retry queued");
  };

  return (
    <div className="space-y-4">
      <DataCard className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 font-semibold">
            <Webhook className="h-4 w-4 text-primary" />
            Webhooks
          </div>
          <Button className="rounded-full h-9 gap-1.5" onClick={startCreate}>
            <Plus className="h-4 w-4" />
            New webhook
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>URL</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Enabled</TableHead>
              <TableHead>Last delivery</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {hooks.map((h) => (
              <TableRow key={h.id}>
                <TableCell>
                  <span className="font-mono text-xs">{h.url}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="rounded-full">
                    {h.event}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Switch checked={h.enabled} onCheckedChange={() => toggle(h.id)} />
                </TableCell>
                <TableCell>
                  <StatusBadge
                    status={
                      h.lastStatus === "Success"
                        ? "Paid"
                        : h.lastStatus === "Failed"
                          ? "Overdue"
                          : "Pending"
                    }
                  />
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => retry(h.id)}
                    >
                      <RefreshCw className="h-4 w-4 mr-1" />
                      Retry
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      onClick={() => startEdit(h)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="rounded-full text-destructive"
                      onClick={() => remove(h.id)}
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

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Delivery History</div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>URL</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Attempts</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[
              { t: "10:22:11", e: "invoice.paid", u: hooks[0]?.url ?? "-", s: "Paid", a: "1" },
              { t: "10:18:02", e: "stock.low", u: hooks[1]?.url ?? "-", s: "Overdue", a: "3" },
              { t: "09:55:47", e: "lead.created", u: hooks[2]?.url ?? "-", s: "Pending", a: "0" },
            ].map((r, i) => (
              <TableRow key={i}>
                <TableCell className="text-xs">{r.t}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="rounded-full">
                    {r.e}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className="font-mono text-xs truncate">{r.u}</span>
                </TableCell>
                <TableCell>
                  <StatusBadge status={r.s} />
                </TableCell>
                <TableCell>{r.a}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit webhook" : "Create webhook"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>URL</Label>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/hook"
              />
            </div>
            <div>
              <Label>Event</Label>
              <Select value={event} onValueChange={setEvent}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    "invoice.paid",
                    "invoice.created",
                    "stock.low",
                    "lead.created",
                    "order.updated",
                  ].map((e) => (
                    <SelectItem key={e} value={e}>
                      {e}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>{editing ? "Save" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------------- Docs ---------------- */

function DocsTab() {
  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <DataCard className="p-5 lg:col-span-2">
        <div className="flex items-center gap-2 font-semibold mb-3">
          <Book className="h-4 w-4 text-primary" />
          Endpoints
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Method</TableHead>
              <TableHead>Path</TableHead>
              <TableHead>Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {endpoints.map((e) => (
              <TableRow key={e.method + e.path}>
                <TableCell>
                  <Badge variant="secondary" className="rounded-full font-mono">
                    {e.method}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className="font-mono text-xs">{e.path}</span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{e.desc}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
      <DataCard className="p-5">
        <div className="flex items-center gap-2 font-semibold mb-3">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Authentication
        </div>
        <p className="text-sm text-muted-foreground">
          Send your API key in the <code className="font-mono">Authorization</code> header:
        </p>
        <pre className="mt-3 text-xs bg-muted/60 rounded-2xl p-4 overflow-x-auto">
          <code>Authorization: Bearer pk_live_XXXX</code>
        </pre>
      </DataCard>
      <DataCard className="p-5">
        <div className="font-semibold mb-2">Request example</div>
        <pre className="text-xs bg-muted/60 rounded-2xl p-4 overflow-x-auto">
          <code>{`curl https://api.gobill.app/v1/invoices \\
  -H "Authorization: Bearer pk_live_XXXX" \\
  -H "Content-Type: application/json" \\
  -d '{"customer":"cus_a91b","amount":124500,"currency":"INR"}'`}</code>
        </pre>
      </DataCard>
      <DataCard className="p-5">
        <div className="font-semibold mb-2">Response example</div>
        <pre className="text-xs bg-muted/60 rounded-2xl p-4 overflow-x-auto">
          <code>{`{
  "id": "inv_9f2b",
  "status": "created",
  "amount": 124500,
  "currency": "INR"
}`}</code>
        </pre>
      </DataCard>
      <DataCard className="p-5">
        <div className="font-semibold mb-2">Error codes</div>
        <ul className="text-sm space-y-1.5">
          {errorCodes.map((e) => (
            <li key={e.code} className="flex gap-2">
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-muted">{e.code}</span>
              <span className="text-muted-foreground">{e.msg}</span>
            </li>
          ))}
        </ul>
      </DataCard>
    </div>
  );
}

/* ---------------- Logs ---------------- */

function LogsTab() {
  return (
    <DataCard>
      <div className="p-5">
        <TableToolbar placeholder="Search endpoint, user, IP…" />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Endpoint</TableHead>
            <TableHead>Method</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Response</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>User</TableHead>
            <TableHead>IP</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {seedLogs.map((r, i) => (
            <TableRow key={i}>
              <TableCell>
                <span className="font-mono text-xs">{r.endpoint}</span>
              </TableCell>
              <TableCell>
                <Badge variant="secondary" className="rounded-full font-mono">
                  {r.method}
                </Badge>
              </TableCell>
              <TableCell className="text-xs">{r.time}</TableCell>
              <TableCell className="text-xs">{r.ms} ms</TableCell>
              <TableCell>
                <StatusBadge
                  status={r.status < 300 ? "Paid" : r.status < 500 ? "Pending" : "Overdue"}
                />
              </TableCell>
              <TableCell className="text-xs">{r.user}</TableCell>
              <TableCell className="font-mono text-xs">{r.ip}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataCard>
  );
}

/* ---------------- Rate limiting ---------------- */

function RateLimitTab() {
  const [rpm, setRpm] = useState("120");
  const [rph, setRph] = useState("4000");
  const [rpd, setRpd] = useState("60000");
  const [ips, setIps] = useState("203.0.113.0/24\n198.51.100.22");

  const save = () => {
    if ([rpm, rph, rpd].some((v) => !/^\d+$/.test(v)))
      return toast.error("Limits must be positive integers");
    toast.success("Rate limits saved");
  };

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <DataCard className="p-5">
        <div className="flex items-center gap-2 font-semibold mb-3">
          <Zap className="h-4 w-4 text-primary" />
          Limits
        </div>
        <div className="space-y-3">
          <div>
            <Label>Requests per minute</Label>
            <Input value={rpm} onChange={(e) => setRpm(e.target.value)} />
          </div>
          <div>
            <Label>Requests per hour</Label>
            <Input value={rph} onChange={(e) => setRph(e.target.value)} />
          </div>
          <div>
            <Label>Requests per day</Label>
            <Input value={rpd} onChange={(e) => setRpd(e.target.value)} />
          </div>
          <Button className="w-full rounded-full" onClick={save}>
            Save limits
          </Button>
        </div>
      </DataCard>
      <DataCard className="p-5">
        <div className="flex items-center gap-2 font-semibold mb-3">IP Restrictions</div>
        <Textarea
          value={ips}
          onChange={(e) => setIps(e.target.value)}
          rows={8}
          className="font-mono text-xs"
        />
        <Button
          className="w-full rounded-full mt-3"
          variant="outline"
          onClick={() => toast.success("IP list updated")}
        >
          Update
        </Button>
      </DataCard>
      <DataCard className="p-5">
        <div className="flex items-center gap-2 font-semibold mb-3">Usage Monitoring</div>
        <div className="space-y-3 text-sm">
          <UsageRow label="This minute" value={87} max={Number(rpm) || 1} />
          <UsageRow label="This hour" value={2140} max={Number(rph) || 1} />
          <UsageRow label="Today" value={31820} max={Number(rpd) || 1} />
        </div>
      </DataCard>
    </div>
  );
}

function UsageRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span>
          {value.toLocaleString()} / {max.toLocaleString()}
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-gradient-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ---------------- Permissions ---------------- */

function PermissionsTab() {
  const modules = ["Invoices", "Customers", "Products", "Inventory", "Reports", "Webhooks"];
  const roles = ["Admin", "Developer", "Read-only"];
  const [matrix, setMatrix] = useState<
    Record<string, Record<string, { read: boolean; write: boolean }>>
  >(() => {
    const m: Record<string, Record<string, { read: boolean; write: boolean }>> = {};
    for (const r of roles) {
      m[r] = {};
      for (const mod of modules) m[r][mod] = { read: true, write: r !== "Read-only" };
    }
    return m;
  });
  const toggle = (role: string, mod: string, kind: "read" | "write") => {
    setMatrix((prev) => ({
      ...prev,
      [role]: { ...prev[role], [mod]: { ...prev[role][mod], [kind]: !prev[role][mod][kind] } },
    }));
  };
  return (
    <DataCard className="p-5">
      <div className="flex items-center gap-2 font-semibold mb-4">
        <ShieldCheck className="h-4 w-4 text-primary" />
        Role-based API access
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Module</TableHead>
            {roles.map((r) => (
              <TableHead key={r}>{r}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {modules.map((mod) => (
            <TableRow key={mod}>
              <TableCell className="font-medium">{mod}</TableCell>
              {roles.map((r) => (
                <TableCell key={r}>
                  <div className="flex gap-3 items-center">
                    <label className="flex items-center gap-1.5 text-xs">
                      <Switch
                        checked={matrix[r][mod].read}
                        onCheckedChange={() => toggle(r, mod, "read")}
                      />
                      Read
                    </label>
                    <label className="flex items-center gap-1.5 text-xs">
                      <Switch
                        checked={matrix[r][mod].write}
                        onCheckedChange={() => toggle(r, mod, "write")}
                      />
                      Write
                    </label>
                  </div>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-4 text-right">
        <Button className="rounded-full" onClick={() => toast.success("Permissions saved")}>
          Save permissions
        </Button>
      </div>
    </DataCard>
  );
}

/* ---------------- Testing ---------------- */

function TestingTab() {
  const [method, setMethod] = useState("GET");
  const [url, setUrl] = useState("https://api.gobill.app/v1/invoices");
  const [body, setBody] = useState(`{\n  "customer": "cus_a91b",\n  "amount": 124500\n}`);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<{ status: number; ms: number; body: string } | null>(
    null,
  );

  const send = () => {
    try {
      new URL(url);
    } catch {
      return toast.error("Invalid URL");
    }
    setLoading(true);
    const start = performance.now();
    window.setTimeout(
      () => {
        const ms = Math.round(performance.now() - start + 80 + Math.random() * 200);
        const status = method === "GET" ? 200 : 201;
        setResponse({
          status,
          ms,
          body: JSON.stringify({ id: "inv_9f2b", status: "ok", method, url }, null, 2),
        });
        setLoading(false);
        toast.success(`Request completed (${status})`);
      },
      500 + Math.random() * 500,
    );
  };

  const exportResults = () => {
    if (!response) return toast.error("Run a request first");
    const blob = new Blob([JSON.stringify({ request: { method, url, body }, response }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "api-test.json";
    a.click();
    toast.success("Test results exported");
  };

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <DataCard className="p-5">
        <div className="flex items-center gap-2 font-semibold mb-3">
          <FileCode className="h-4 w-4 text-primary" />
          Request Builder
        </div>
        <div className="space-y-3">
          <div className="flex gap-2">
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["GET", "POST", "PATCH", "PUT", "DELETE"].map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div>
            <Label>Body (JSON)</Label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={8}
              className="font-mono text-xs"
            />
          </div>
          <div className="flex gap-2">
            <Button className="rounded-full gap-1.5" onClick={send} disabled={loading}>
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {loading ? "Sending…" : "Send request"}
            </Button>
            <Button variant="outline" className="rounded-full" onClick={exportResults}>
              Export
            </Button>
          </div>
        </div>
      </DataCard>
      <DataCard className="p-5">
        <div className="flex items-center gap-2 font-semibold mb-3">Response</div>
        {!response && !loading && (
          <div className="text-sm text-muted-foreground">Send a request to see the response.</div>
        )}
        {loading && (
          <div className="text-sm text-muted-foreground flex items-center gap-2">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Waiting…
          </div>
        )}
        {response && (
          <>
            <div className="flex items-center gap-3 mb-3">
              <StatusBadge
                status={
                  response.status < 300 ? "Paid" : response.status < 500 ? "Pending" : "Overdue"
                }
              />
              <Badge variant="secondary" className="rounded-full">
                {response.status}
              </Badge>
              <span className="text-xs text-muted-foreground">{response.ms} ms</span>
            </div>
            <pre className="text-xs bg-muted/60 rounded-2xl p-4 overflow-x-auto max-h-80">
              <code>{response.body}</code>
            </pre>
          </>
        )}
      </DataCard>
    </div>
  );
}
