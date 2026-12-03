/**
 * Customer Portal — /customer/dashboard (USER role only).
 * Reuses the existing customer licence, add-on and ticket data/stores.
 */
import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, Cpu, LifeBuoy, Paperclip, Search, ShieldCheck, X } from "lucide-react";
import { DataCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import {
  Dialog,
  DialogContent,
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
import { userLicense } from "@/lib/user-portal-data";
import { todayLabel, useUserAddons, useUserTickets, type StoredTicket } from "@/lib/user-store";
import { submitHardwareChangeRequest, submitPlanRequest } from "@/lib/customer-portal-service";

export const Route = createFileRoute("/customer/dashboard")({
  head: () => ({
    meta: [
      { title: "Customer Portal — GoBill ERP" },
      { name: "description", content: "Your GoBill licence, plan, add-ons and support tickets." },
      { property: "og:title", content: "Customer Portal — GoBill ERP" },
      { property: "og:description", content: "Manage your GoBill licence, add-ons and support." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: () => (
    <RoleGuard allow="USER">
      <CustomerDashboard />
      <Toaster position="top-right" richColors />
    </RoleGuard>
  ),
});

const PLANS = ["GoBill Standard", "GoBill Premium", "GoBill Enterprise"];
const DURATIONS = [
  { m: 3, label: "3 months" },
  { m: 6, label: "6 months" },
  { m: 12, label: "12 months" },
  { m: 24, label: "24 months" },
];
const CATEGORIES = [
  "Technical",
  "Billing",
  "Licensing",
  "Reports",
  "Customisation",
  "Backup",
  "Other",
];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const statusLabel = (s: string) => (s === "In Progress" ? "In-Progress" : s);

function CustomerDashboard() {
  const lic = userLicense;
  const state =
    lic.daysRemaining <= 0 ? "Expired" : lic.daysRemaining <= 30 ? "Expiring Soon" : "Active";
  const pct = Math.max(0, Math.round((lic.daysRemaining / lic.totalDays) * 100));
  const [autoRenew, setAutoRenew] = useState(lic.autoRenew);

  const [plan, setPlan] = useState(PLANS.find((p) => p !== lic.plan) ?? PLANS[0]!);
  const [months, setMonths] = useState(12);
  const [hwOpen, setHwOpen] = useState(false);
  const [hw, setHw] = useState({
    reason: "",
    currentDevice: `Registered device · ${lic.devices} of ${lic.deviceLimit} in use`,
    newDevice: "",
    remarks: "",
  });

  const [addons, setAddons] = useUserAddons();
  const [tickets, setTickets] = useUserTickets();
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("all");
  const [tOpen, setTOpen] = useState(false);
  const [t, setT] = useState({ subject: "", category: "", priority: "", description: "" });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const rows = useMemo(
    () =>
      tickets.filter(
        (x) =>
          (fStatus === "all" || x.status === fStatus) &&
          `${x.id} ${x.subject} ${x.category}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [tickets, q, fStatus],
  );

  const planAction = (action: "Upgrade" | "Renew") => {
    const res = submitPlanRequest({ action, plan: action === "Renew" ? lic.plan : plan, months });
    if (!res.ok) return toast.error(res.error);
    toast.success(
      `${action} request ${res.id} sent for ${action === "Renew" ? lic.plan : plan} (${months} months)`,
    );
  };

  const submitHw = () => {
    const res = submitHardwareChangeRequest(hw);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Hardware change request ${res.id} submitted`);
    setHwOpen(false);
    setHw((h) => ({ ...h, reason: "", newDevice: "", remarks: "" }));
  };

  const requestAddon = (name: string) => {
    setAddons((p) =>
      p.map((a) =>
        a.name === name
          ? {
              ...a,
              state: "Requested",
              requestStatus: "Pending",
              requestedOn: todayLabel(),
              timeline: [...(a.timeline ?? []), { label: "Requested", at: todayLabel() }],
            }
          : a,
      ),
    );
    toast.success(`Activation requested for ${name}`);
  };

  const submitTicket = () => {
    const e: Record<string, string> = {};
    if (t.subject.trim().length < 5) e.subject = "Subject must be at least 5 characters";
    if (!t.category) e.category = "Choose a category";
    if (!t.priority) e.priority = "Choose a priority";
    if (t.description.trim().length < 10) e.description = "Describe the issue (10+ characters)";
    if (files.some((f) => f.size > 5 * 1024 * 1024)) e.files = "Each attachment must be under 5 MB";
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Please fix the highlighted fields");
    const max = tickets.reduce((m, x) => Math.max(m, Number(x.id.replace(/\D/g, "")) || 0), 4800);
    const note = files.length ? `\n\nAttachments: ${files.map((f) => f.name).join(", ")}` : "";
    const row: StoredTicket = {
      id: `TKT-${max + 1}`,
      subject: t.subject.trim(),
      description: t.description.trim(),
      category: t.category,
      priority: t.priority as StoredTicket["priority"],
      status: "Open",
      createdOn: todayLabel(),
      lastUpdate: "Just now",
      messages: [{ from: "You", text: t.description.trim() + note, at: todayLabel() }],
    };
    setTickets((p) => [row, ...p]);
    toast.success(`Ticket ${row.id} submitted`);
    setTOpen(false);
    setT({ subject: "", category: "", priority: "", description: "" });
    setFiles([]);
  };

  const err = (k: string) => errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="h-16 sticky top-0 z-30 border-b bg-background/85 backdrop-blur flex items-center gap-3 px-4 sm:px-6">
        <Logo />
        <Button asChild variant="ghost" size="sm" className="ml-auto rounded-xl gap-1.5">
          <Link to="/dashboard/user">
            <ArrowLeft className="h-4 w-4" />
            My Account
          </Link>
        </Button>
      </header>
      <main className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
        <PageHeader
          title="Customer Dashboard"
          subtitle="Licence, plan, add-ons and support for your company."
          actions={
            <Button
              className="rounded-full h-10 gap-2"
              onClick={() => {
                setErrors({});
                setTOpen(true);
              }}
            >
              <LifeBuoy className="h-4 w-4" />
              Open New Ticket
            </Button>
          }
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <DataCard className="p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <div className="text-sm font-semibold">Active License Status</div>
              <div className="ml-auto">
                <StatusBadge status={state} />
              </div>
            </div>
            <div className="text-2xl font-bold mt-3">{lic.plan}</div>
            <div className="text-sm text-muted-foreground">
              {lic.billingCycle} · {lic.amount}
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                <span>{lic.daysRemaining} days remaining</span>
                <span>Expires {lic.expiryDate}</span>
              </div>
              <Progress
                value={pct}
                className={`h-2 ${state === "Active" ? "" : "[&>div]:bg-destructive"}`}
              />
            </div>
            {state !== "Active" && (
              <p className="mt-3 text-sm text-destructive font-medium">
                {state === "Expired"
                  ? "Your licence has expired — renew to restore access."
                  : "Your licence expires soon — renew to avoid interruption."}
              </p>
            )}
            <div className="mt-4 flex items-center justify-between rounded-xl border bg-muted/30 p-3">
              <Label htmlFor="auto-renew" className="text-sm">
                Auto-renewal
              </Label>
              <Switch
                id="auto-renew"
                checked={autoRenew}
                onCheckedChange={(v) => {
                  setAutoRenew(v);
                  toast.success(`Auto-renewal ${v ? "enabled" : "disabled"}`);
                }}
              />
            </div>
          </DataCard>

          <DataCard className="p-5 space-y-4">
            <div className="text-sm font-semibold">Plan Upgrade & Renew</div>
            <div className="text-sm">
              Current plan: <span className="font-semibold">{lic.plan}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Upgrade to</Label>
                <Select value={plan} onValueChange={setPlan}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLANS.filter((p) => p !== lic.plan).map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Duration extension</Label>
                <Select value={String(months)} onValueChange={(v) => setMonths(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DURATIONS.map((d) => (
                      <SelectItem key={d.m} value={String(d.m)}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                className="rounded-xl bg-gradient-primary text-primary-foreground"
                onClick={() => planAction("Upgrade")}
              >
                Upgrade Plan
              </Button>
              <Button variant="outline" className="rounded-xl" onClick={() => planAction("Renew")}>
                Renew {lic.plan}
              </Button>
              <Button
                variant="ghost"
                className="rounded-xl gap-1.5"
                onClick={() => setHwOpen(true)}
              >
                <Cpu className="h-4 w-4" />
                Hardware Change Request
              </Button>
            </div>
          </DataCard>
        </div>

        <div>
          <div className="text-sm font-semibold mb-3">Add-ons Activation Hub</div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {addons.map((a) => (
              <DataCard key={a.name} className="p-5 flex flex-col">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{a.name}</div>
                    <div className="text-xs text-muted-foreground">{a.category}</div>
                  </div>
                  <StatusBadge status={a.requestStatus ?? a.state} />
                </div>
                <p className="text-sm text-muted-foreground mt-3 flex-1">{a.detail}</p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-sm font-medium">{a.price}</span>
                  <Button
                    size="sm"
                    variant={a.state === "Available" ? "default" : "outline"}
                    className="ml-auto rounded-xl"
                    disabled={a.state !== "Available"}
                    onClick={() => requestAddon(a.name)}
                  >
                    {a.state === "Active"
                      ? "Active"
                      : a.state === "Requested"
                        ? "Requested"
                        : "Activate"}
                  </Button>
                </div>
              </DataCard>
            ))}
          </div>
        </div>

        <DataCard className="p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-sm font-semibold mr-auto">Ticket History</div>
            <Button
              className="rounded-full gap-2"
              onClick={() => {
                setErrors({});
                setTOpen(true);
              }}
            >
              <LifeBuoy className="h-4 w-4" />
              Open New Ticket
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 rounded-xl"
                placeholder="Search tickets"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Select value={fStatus} onValueChange={setFStatus}>
              <SelectTrigger className="w-44 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {["Open", "In Progress", "Waiting on You", "Resolved", "Closed"].map((s) => (
                  <SelectItem key={s} value={s}>
                    {statusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last updated</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      {tickets.length ? "No tickets match your filters." : "No tickets yet."}
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((x) => (
                  <TableRow key={x.id}>
                    <TableCell className="font-medium">{x.id}</TableCell>
                    <TableCell>{x.subject}</TableCell>
                    <TableCell className="text-muted-foreground">{x.category}</TableCell>
                    <TableCell className="text-muted-foreground">{x.priority}</TableCell>
                    <TableCell className="text-muted-foreground">{x.createdOn}</TableCell>
                    <TableCell className="text-muted-foreground">{x.lastUpdate}</TableCell>
                    <TableCell>
                      <StatusBadge status={statusLabel(x.status)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DataCard>
      </main>

      <Dialog open={hwOpen} onOpenChange={setHwOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Hardware Change Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="hw-reason">Request reason *</Label>
              <Input
                id="hw-reason"
                value={hw.reason}
                onChange={(e) => setHw({ ...hw, reason: e.target.value })}
                placeholder="e.g. Replaced billing PC"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hw-cur">Current device / machine *</Label>
              <Input
                id="hw-cur"
                value={hw.currentDevice}
                onChange={(e) => setHw({ ...hw, currentDevice: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hw-new">New hardware / device *</Label>
              <Input
                id="hw-new"
                value={hw.newDevice}
                onChange={(e) => setHw({ ...hw, newDevice: e.target.value })}
                placeholder="Machine name, model, OS"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hw-rem">Remarks (optional)</Label>
              <Textarea
                id="hw-rem"
                value={hw.remarks}
                onChange={(e) => setHw({ ...hw, remarks: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setHwOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-gradient-primary text-primary-foreground" onClick={submitHw}>
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={tOpen} onOpenChange={setTOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Open New Ticket</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-subject">Subject *</Label>
              <Input
                id="t-subject"
                value={t.subject}
                onChange={(e) => setT({ ...t, subject: e.target.value })}
              />
              {err("subject")}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select value={t.category} onValueChange={(v) => setT({ ...t, category: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {err("category")}
              </div>
              <div className="space-y-1.5">
                <Label>Priority *</Label>
                <Select value={t.priority} onValueChange={(v) => setT({ ...t, priority: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {err("priority")}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-desc">Description *</Label>
              <Textarea
                id="t-desc"
                value={t.description}
                onChange={(e) => setT({ ...t, description: e.target.value })}
              />
              {err("description")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-files" className="flex items-center gap-1.5">
                <Paperclip className="h-4 w-4" />
                Attachments (max 5 MB each)
              </Label>
              <Input
                id="t-files"
                type="file"
                multiple
                onChange={(e) => setFiles((p) => [...p, ...Array.from(e.target.files ?? [])])}
              />
              {files.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="truncate flex-1">
                    {f.name} · {(f.size / 1024).toFixed(0)} KB
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {err("files")}
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setTOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-gradient-primary text-primary-foreground" onClick={submitTicket}>
              Submit Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
