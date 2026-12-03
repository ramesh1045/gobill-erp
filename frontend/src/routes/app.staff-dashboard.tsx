import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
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
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarClock,
  CheckCheck,
  ClipboardList,
  Eye,
  Gauge,
  IndianRupee,
  LogIn,
  LogOut,
  Phone,
  Plus,
  Search,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  CALL_OUTCOMES,
  LEAD_STAGES,
  inr,
  leadStageMix,
  staffAttendance,
  staffCallLogs,
  staffDeals,
  staffFollowUps,
  staffLeads,
  staffMetrics,
  staffMonthly,
  staffMonthlyAttendance,
  staffProfile,
  staffTasks,
  type CallOutcome,
  type LeadStage,
  type StaffCallLog,
  type StaffDeal,
  type StaffFollowUp,
  type StaffLead,
  type StaffTask,
} from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/app/staff-dashboard")({
  head: () => ({
    meta: [
      { title: "Staff Dashboard — GoBill ERP" },
      {
        name: "description",
        content:
          "Staff view of assigned leads, follow-ups, call logs, tasks, deal closures, attendance and performance.",
      },
      { property: "og:title", content: "Staff Dashboard — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Staff view of assigned leads, follow-ups, call logs, tasks, deal closures, attendance and performance.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StaffDashboard,
});

const uid = () => Math.random().toString(36).slice(2, 10);
const PAGE = 5;

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl border bg-muted/30 p-3">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="text-sm font-semibold mt-1 break-words">{v}</div>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  title,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div className="text-sm font-semibold flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        {title}
      </div>
      {action}
    </div>
  );
}

function Pager({
  page,
  setPage,
  total,
}: {
  page: number;
  setPage: (n: number) => void;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  return (
    <div className="flex items-center justify-between gap-3 p-4 text-xs text-muted-foreground">
      <span>
        {total} record{total === 1 ? "" : "s"} · page {Math.min(page, pages)} of {pages}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          className="rounded-full h-8"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Prev
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full h-8"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function StaffDashboard() {
  const [leads, setLeads] = useState<StaffLead[]>(staffLeads);
  const [followUps, setFollowUps] = useState<StaffFollowUp[]>(staffFollowUps);
  const [calls, setCalls] = useState<StaffCallLog[]>(staffCallLogs);
  const [tasks, setTasks] = useState<StaffTask[]>(staffTasks);
  const [deals, setDeals] = useState<StaffDeal[]>(staffDeals);
  const [attendance, setAttendance] = useState(staffAttendance);

  const m = useMemo(
    () => staffMetrics(leads, followUps, tasks, calls, deals),
    [leads, followUps, tasks, calls, deals],
  );
  const stageMix = useMemo(() => leadStageMix(leads), [leads]);

  // filters
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sortDesc, setSortDesc] = useState(true);

  const [leadPage, setLeadPage] = useState(1);
  const [fuPage, setFuPage] = useState(1);
  const [callPage, setCallPage] = useState(1);

  const inRange = (d: string) => (!from || d >= from) && (!to || d <= to);
  const match = (s: string) => !q.trim() || s.toLowerCase().includes(q.trim().toLowerCase());

  const filteredLeads = useMemo(() => {
    const rows = leads.filter(
      (l) =>
        match(`${l.name} ${l.company} ${l.mobile} ${l.email} ${l.id} ${l.source}`) &&
        (stage === "all" || l.stage === stage) &&
        inRange(l.lastActivity),
    );
    return [...rows].sort((a, b) =>
      sortDesc ? b.dealValue - a.dealValue : a.dealValue - b.dealValue,
    );
  }, [leads, q, stage, from, to, sortDesc]);

  const filteredFollowUps = useMemo(
    () =>
      followUps.filter(
        (f) =>
          match(`${f.customer} ${f.type} ${f.assignedStaff}`) &&
          (status === "all" || f.status === status) &&
          (priority === "all" || f.priority === priority) &&
          inRange(f.date),
      ),
    [followUps, q, status, priority, from, to],
  );

  const filteredCalls = useMemo(
    () =>
      calls.filter(
        (c) => match(`${c.contactName} ${c.mobile} ${c.outcome} ${c.callType}`) && inRange(c.date),
      ),
    [calls, q, from, to],
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          match(`${t.title} ${t.related}`) &&
          (status === "all" || t.status === status) &&
          (priority === "all" || t.priority === priority) &&
          inRange(t.dueDate),
      ),
    [tasks, q, status, priority, from, to],
  );

  const pageOf = <T,>(rows: T[], page: number) => rows.slice((page - 1) * PAGE, page * PAGE);

  // dialogs
  const [viewLead, setViewLead] = useState<StaffLead | null>(null);
  const [editLead, setEditLead] = useState<StaffLead | null>(null);
  const [noteLead, setNoteLead] = useState<StaffLead | null>(null);
  const [noteText, setNoteText] = useState("");
  const [fuDialog, setFuDialog] = useState<StaffFollowUp | "new" | null>(null);
  const [fuForm, setFuForm] = useState({
    customer: "",
    type: "Call",
    date: "",
    time: "",
    priority: "Medium",
    notes: "",
  });
  const [callDialog, setCallDialog] = useState<StaffCallLog | "new" | null>(null);
  const [callForm, setCallForm] = useState({
    contactName: "",
    mobile: "",
    date: "",
    time: "",
    callType: "Outgoing",
    duration: "",
    outcome: "Connected",
    notes: "",
    nextFollowUp: "",
  });
  const [closeDeal, setCloseDeal] = useState<StaffDeal | null>(null);
  const [closeForm, setCloseForm] = useState({ status: "Closed Won", remarks: "", lossReason: "" });

  const openFu = (f: StaffFollowUp | "new") => {
    setFuDialog(f);
    setFuForm(
      f === "new"
        ? {
            customer: "",
            type: "Call",
            date: m.today,
            time: "10:00",
            priority: "Medium",
            notes: "",
          }
        : {
            customer: f.customer,
            type: f.type,
            date: f.date,
            time: f.time,
            priority: f.priority,
            notes: f.notes,
          },
    );
  };
  const saveFu = () => {
    if (!fuForm.customer.trim() || !fuForm.date)
      return toast.error("Customer and date are required");
    if (fuDialog === "new") {
      setFollowUps((p) => [
        {
          id: `FU-${uid().toUpperCase().slice(0, 4)}`,
          customer: fuForm.customer,
          type: fuForm.type as StaffFollowUp["type"],
          date: fuForm.date,
          time: fuForm.time,
          status: "Pending",
          priority: fuForm.priority as StaffFollowUp["priority"],
          assignedStaff: staffProfile.name,
          notes: fuForm.notes,
        },
        ...p,
      ]);
      toast.success("Follow-up scheduled");
    } else if (fuDialog) {
      setFollowUps((p) =>
        p.map((x) =>
          x.id === fuDialog.id
            ? {
                ...x,
                customer: fuForm.customer,
                type: fuForm.type as StaffFollowUp["type"],
                date: fuForm.date,
                time: fuForm.time,
                priority: fuForm.priority as StaffFollowUp["priority"],
                notes: fuForm.notes,
                status: x.status === "Completed" ? x.status : "Rescheduled",
              }
            : x,
        ),
      );
      toast.success("Follow-up updated");
    }
    setFuDialog(null);
  };

  const openCall = (c: StaffCallLog | "new") => {
    setCallDialog(c);
    setCallForm(
      c === "new"
        ? {
            contactName: "",
            mobile: "",
            date: m.today,
            time: "10:00",
            callType: "Outgoing",
            duration: "00:00",
            outcome: "Connected",
            notes: "",
            nextFollowUp: "",
          }
        : { ...c },
    );
  };
  const saveCall = () => {
    if (!callForm.contactName.trim() || !callForm.mobile.trim())
      return toast.error("Name and contact number are required");
    if (callDialog === "new") {
      setCalls((p) => [
        {
          id: `CL-${uid().toUpperCase().slice(0, 4)}`,
          ...callForm,
          callType: callForm.callType as StaffCallLog["callType"],
          outcome: callForm.outcome as CallOutcome,
          nextFollowUp: callForm.nextFollowUp || "—",
        },
        ...p,
      ]);
      toast.success("Call log added");
    } else if (callDialog) {
      setCalls((p) =>
        p.map((x) =>
          x.id === callDialog.id
            ? {
                ...x,
                ...callForm,
                callType: callForm.callType as StaffCallLog["callType"],
                outcome: callForm.outcome as CallOutcome,
              }
            : x,
        ),
      );
      toast.success("Call log updated");
    }
    setCallDialog(null);
  };

  const changeStage = (id: string, next: LeadStage) => {
    setLeads((p) => p.map((l) => (l.id === id ? { ...l, stage: next, lastActivity: m.today } : l)));
    toast.success(`Stage changed to ${next}`);
  };

  const setTaskStatus = (id: string, next: StaffTask["status"]) => {
    setTasks((p) => p.map((t) => (t.id === id ? { ...t, status: next } : t)));
    toast.success(`Task marked ${next}`);
  };

  const saveClosure = () => {
    if (!closeDeal) return;
    if (closeForm.status === "Closed Lost" && !closeForm.lossReason.trim())
      return toast.error("Loss reason is required");
    setDeals((p) =>
      p.map((d) =>
        d.id === closeDeal.id
          ? {
              ...d,
              status: closeForm.status as StaffDeal["status"],
              closingDate: m.today,
              remarks: closeForm.remarks || d.remarks,
              lossReason: closeForm.status === "Closed Lost" ? closeForm.lossReason : undefined,
            }
          : d,
      ),
    );
    setLeads((p) =>
      p.map((l) =>
        l.company === closeDeal.lead || l.name === closeDeal.lead
          ? { ...l, stage: closeForm.status as LeadStage, lastActivity: m.today }
          : l,
      ),
    );
    toast.success(`Deal ${closeForm.status}`);
    setCloseDeal(null);
  };

  const today = attendance[0];
  const punch = (kind: "in" | "out") => {
    const now = new Date().toTimeString().slice(0, 5);
    setAttendance((p) =>
      p.map((r, i) =>
        i === 0
          ? kind === "in"
            ? { ...r, checkIn: now, status: "Present" as const }
            : { ...r, checkOut: now, hours: Number((8 + Math.random()).toFixed(1)) }
          : r,
      ),
    );
    toast.success(kind === "in" ? `Checked in at ${now}` : `Checked out at ${now}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Dashboard"
        subtitle={`${staffProfile.name} · ${staffProfile.role} · ${staffProfile.branch}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-full" onClick={() => openCall("new")}>
              <Phone className="h-4 w-4 mr-1.5" />
              Log Call
            </Button>
            <Button className="rounded-full" onClick={() => openFu("new")}>
              <Plus className="h-4 w-4 mr-1.5" />
              Schedule Follow-up
            </Button>
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Assigned Leads"
          value={String(m.assignedLeads)}
          delta={`${m.convertedLeads} converted`}
          i={0}
        />
        <KpiCard
          label="Today's Follow-ups"
          value={String(m.todayFollowUps)}
          delta={`${m.followUpsCompleted} completed`}
          i={1}
        />
        <KpiCard
          label="Pending Tasks"
          value={String(m.pendingTasks)}
          delta={`${m.completedTasks} done`}
          trend="down"
          i={2}
        />
        <KpiCard
          label="Completed Tasks"
          value={String(m.completedTasks)}
          delta={`${m.taskCompletionRate}% rate`}
          i={3}
        />
        <KpiCard
          label="Deals Closed (Aug)"
          value={String(m.dealsClosed)}
          delta={inr(m.dealValue)}
          i={4}
        />
        <KpiCard
          label="Attendance Today"
          value={m.attendanceStatus}
          delta={`In ${m.checkIn}`}
          i={5}
        />
        <KpiCard
          label="Performance Score"
          value={`${m.performanceScore}/100`}
          delta={`${m.conversionRate}% conversion`}
          i={6}
        />
        <KpiCard
          label="Calls Completed"
          value={String(m.callsCompleted)}
          delta={`${m.totalCalls} total`}
          i={7}
        />
      </div>

      {/* Profile + pipeline */}
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="p-5 lg:col-span-2">
          <SectionTitle icon={Target} title="My Lead Pipeline" />
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {stageMix.map((s) => (
              <div key={s.stage} className="rounded-2xl border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground">{s.stage}</div>
                <div className="text-xl font-bold mt-1">{s.count}</div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Performance score</span>
              <span>{m.performanceScore}%</span>
            </div>
            <Progress value={m.performanceScore} />
          </div>
        </DataCard>
        <DataCard className="p-5">
          <SectionTitle icon={UserCheck} title="My Profile" />
          <div className="grid grid-cols-2 gap-3">
            <Field k="Staff ID" v={staffProfile.code} />
            <Field k="Status" v={staffProfile.status} />
            <Field k="Mobile" v={staffProfile.mobile} />
            <Field k="Email" v={staffProfile.email} />
            <Field k="Branch" v={staffProfile.branch} />
            <Field k="Reporting To" v={staffProfile.reportingTo} />
          </div>
          <p className="text-[11px] text-muted-foreground mt-3">
            You only see your own leads, customers, calls, tasks, attendance and reports.
          </p>
        </DataCard>
      </div>

      {/* Filters */}
      <DataCard className="p-4">
        <div className="grid md:grid-cols-2 xl:grid-cols-6 gap-3">
          <div className="relative xl:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLeadPage(1);
                setFuPage(1);
                setCallPage(1);
              }}
              placeholder="Search leads, customers, calls, tasks…"
              className="pl-9 rounded-full"
            />
          </div>
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger className="rounded-full">
              <SelectValue placeholder="Lead stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {LEAD_STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="rounded-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {["Pending", "Completed", "Rescheduled", "Overdue", "To Do", "In Progress"].map(
                (s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="rounded-full">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {["High", "Medium", "Low"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-full"
            />
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-full"
            />
          </div>
        </div>
      </DataCard>

      <Tabs defaultValue="leads">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="followups">Follow-ups</TabsTrigger>
          <TabsTrigger value="calls">Call Logs</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="deals">Deal Closure</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        {/* LEADS */}
        <TabsContent value="leads" className="mt-4">
          <DataCard>
            <div className="p-5 pb-0">
              <SectionTitle
                icon={Users}
                title="Assigned Leads"
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => setSortDesc((v) => !v)}
                  >
                    Sort by value {sortDesc ? "↓" : "↑"}
                  </Button>
                }
              />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Next Follow-up</TableHead>
                  <TableHead className="text-right">Deal Value</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageOf(filteredLeads, leadPage).map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">
                      {l.name}
                      <div className="text-[11px] text-muted-foreground font-mono">{l.id}</div>
                    </TableCell>
                    <TableCell>{l.company}</TableCell>
                    <TableCell className="text-xs">
                      {l.mobile}
                      <div className="text-muted-foreground">{l.email}</div>
                    </TableCell>
                    <TableCell>{l.source}</TableCell>
                    <TableCell>
                      <Select
                        value={l.stage}
                        onValueChange={(v) => changeStage(l.id, v as LeadStage)}
                      >
                        <SelectTrigger className="h-8 rounded-full w-[150px] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {LEAD_STAGES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs">{l.nextFollowUp}</TableCell>
                    <TableCell className="text-right font-semibold">{inr(l.dealValue)}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => setViewLead(l)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => setEditLead(l)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => {
                          setNoteLead(l);
                          setNoteText("");
                        }}
                      >
                        Note
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => openFu("new")}
                      >
                        Follow-up
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredLeads.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-10 text-sm text-muted-foreground"
                    >
                      No leads match your filters
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <Pager page={leadPage} setPage={setLeadPage} total={filteredLeads.length} />
          </DataCard>
        </TabsContent>

        {/* FOLLOW-UPS */}
        <TabsContent value="followups" className="mt-4">
          <DataCard>
            <div className="p-5 pb-0">
              <SectionTitle
                icon={CalendarClock}
                title="Customer Follow-ups"
                action={
                  <Button size="sm" className="rounded-full" onClick={() => openFu("new")}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add Follow-up
                  </Button>
                }
              />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Assigned Staff</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageOf(filteredFollowUps, fuPage).map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">
                      {f.customer}
                      <div className="text-[11px] text-muted-foreground">{f.notes}</div>
                    </TableCell>
                    <TableCell>{f.type}</TableCell>
                    <TableCell className="text-xs">
                      {f.date} · {f.time}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={f.status} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{f.priority}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">{f.assignedStaff}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => openFu(f)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        disabled={f.status === "Completed"}
                        onClick={() => {
                          setFollowUps((p) =>
                            p.map((x) => (x.id === f.id ? { ...x, status: "Completed" } : x)),
                          );
                          toast.success("Follow-up completed");
                        }}
                      >
                        <CheckCheck className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredFollowUps.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-10 text-sm text-muted-foreground"
                    >
                      No follow-ups match your filters
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <Pager page={fuPage} setPage={setFuPage} total={filteredFollowUps.length} />
          </DataCard>
        </TabsContent>

        {/* CALLS */}
        <TabsContent value="calls" className="mt-4">
          <DataCard>
            <div className="p-5 pb-0">
              <SectionTitle
                icon={Phone}
                title="My Call Logs"
                action={
                  <Button size="sm" className="rounded-full" onClick={() => openCall("new")}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add Call Log
                  </Button>
                }
              />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contact</TableHead>
                  <TableHead>Number</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead>Next Follow-up</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageOf(filteredCalls, callPage).map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      {c.contactName}
                      <div className="text-[11px] text-muted-foreground">{c.notes}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{c.mobile}</TableCell>
                    <TableCell className="text-xs">
                      {c.date} · {c.time}
                    </TableCell>
                    <TableCell>{c.callType}</TableCell>
                    <TableCell className="font-mono text-xs">{c.duration}</TableCell>
                    <TableCell>
                      <StatusBadge status={c.outcome} />
                    </TableCell>
                    <TableCell className="text-xs">{c.nextFollowUp}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => openCall(c)}
                      >
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredCalls.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-10 text-sm text-muted-foreground"
                    >
                      No call logs match your filters
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <Pager page={callPage} setPage={setCallPage} total={filteredCalls.length} />
          </DataCard>
        </TabsContent>

        {/* TASKS */}
        <TabsContent value="tasks" className="mt-4">
          <DataCard>
            <div className="p-5 pb-0">
              <SectionTitle icon={ClipboardList} title="My Tasks" />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Task</TableHead>
                  <TableHead>Assigned</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Related</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">
                      {t.title}
                      <div className="text-[11px] text-muted-foreground font-mono">{t.id}</div>
                    </TableCell>
                    <TableCell className="text-xs">{t.assignedDate}</TableCell>
                    <TableCell className="text-xs">{t.dueDate}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{t.priority}</Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell>{t.related}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Select
                        value={t.status}
                        onValueChange={(v) => setTaskStatus(t.id, v as StaffTask["status"])}
                      >
                        <SelectTrigger className="h-8 rounded-full w-[140px] text-xs inline-flex">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["To Do", "In Progress", "Completed", "Overdue"].map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredTasks.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-10 text-sm text-muted-foreground"
                    >
                      No tasks match your filters
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* DEALS */}
        <TabsContent value="deals" className="mt-4">
          <DataCard>
            <div className="p-5 pb-0">
              <SectionTitle icon={IndianRupee} title="Deal Closure" />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead / Customer</TableHead>
                  <TableHead className="text-right">Deal Value</TableHead>
                  <TableHead>Final Status</TableHead>
                  <TableHead>Closing Date</TableHead>
                  <TableHead>Assigned Staff</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deals.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.lead}</TableCell>
                    <TableCell className="text-right font-semibold">{inr(d.dealValue)}</TableCell>
                    <TableCell>
                      <StatusBadge status={d.status} />
                    </TableCell>
                    <TableCell className="text-xs">{d.closingDate}</TableCell>
                    <TableCell className="text-xs">{d.assignedStaff}</TableCell>
                    <TableCell className="text-xs">
                      {d.remarks}
                      {d.lossReason ? ` · Reason: ${d.lossReason}` : ""}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        disabled={d.status !== "Open"}
                        onClick={() => {
                          setCloseDeal(d);
                          setCloseForm({ status: "Closed Won", remarks: "", lossReason: "" });
                        }}
                      >
                        Close Deal
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* ATTENDANCE */}
        <TabsContent value="attendance" className="mt-4 space-y-4">
          <div className="grid lg:grid-cols-3 gap-4">
            <DataCard className="p-5">
              <SectionTitle icon={CalendarClock} title="Today's Attendance" />
              <div className="grid grid-cols-2 gap-3">
                <Field k="Status" v={today?.status ?? "—"} />
                <Field k="Working Hours" v={today?.hours ? `${today.hours} h` : "—"} />
                <Field k="Check-in" v={today?.checkIn ?? "—"} />
                <Field k="Check-out" v={today?.checkOut ?? "—"} />
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  className="rounded-full flex-1"
                  disabled={today?.checkIn !== "—"}
                  onClick={() => punch("in")}
                >
                  <LogIn className="h-4 w-4 mr-1.5" />
                  Check in
                </Button>
                <Button
                  variant="outline"
                  className="rounded-full flex-1"
                  disabled={today?.checkOut !== "—"}
                  onClick={() => punch("out")}
                >
                  <LogOut className="h-4 w-4 mr-1.5" />
                  Check out
                </Button>
              </div>
            </DataCard>
            <DataCard className="p-5 lg:col-span-2">
              <SectionTitle
                icon={Gauge}
                title={`Monthly Summary — ${staffMonthlyAttendance.month}`}
              />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Field k="Working Days" v={String(staffMonthlyAttendance.workingDays)} />
                <Field k="Present" v={String(staffMonthlyAttendance.present)} />
                <Field k="Half Days" v={String(staffMonthlyAttendance.halfDays)} />
                <Field k="Leaves" v={String(staffMonthlyAttendance.leaves)} />
                <Field k="Absent" v={String(staffMonthlyAttendance.absent)} />
                <Field k="Total Hours" v={`${staffMonthlyAttendance.totalHours} h`} />
              </div>
            </DataCard>
          </div>
          <DataCard>
            <div className="p-5 pb-0">
              <SectionTitle icon={ClipboardList} title="Attendance History" />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead>Working Hours</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendance.map((a) => (
                  <TableRow key={a.date}>
                    <TableCell className="font-medium">{a.date}</TableCell>
                    <TableCell>{a.checkIn}</TableCell>
                    <TableCell>{a.checkOut}</TableCell>
                    <TableCell>{a.hours ? `${a.hours} h` : "—"}</TableCell>
                    <TableCell>
                      <StatusBadge status={a.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataCard>
        </TabsContent>

        {/* PERFORMANCE */}
        <TabsContent value="performance" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Leads" value={String(m.assignedLeads)} i={0} />
            <KpiCard
              label="Converted Leads"
              value={String(m.convertedLeads)}
              delta={`${m.conversionRate}%`}
              i={1}
            />
            <KpiCard label="Follow-ups Completed" value={String(m.followUpsCompleted)} i={2} />
            <KpiCard label="Calls Completed" value={String(m.callsCompleted)} i={3} />
            <KpiCard label="Deals Closed" value={String(m.dealsClosed)} i={4} />
            <KpiCard label="Total Deal Value" value={inr(m.dealValue)} i={5} />
            <KpiCard label="Task Completion" value={`${m.taskCompletionRate}%`} i={6} />
            <KpiCard label="Performance Score" value={`${m.performanceScore}/100`} i={7} />
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <DataCard className="p-5">
              <SectionTitle icon={TrendingUp} title="Lead Conversion Trend" />
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={staffMonthly}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="leads"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="converted"
                      stroke="hsl(var(--success))"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </DataCard>
            <DataCard className="p-5">
              <SectionTitle icon={Phone} title="Follow-up & Call Activity" />
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={staffMonthly}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="followUps" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="calls" fill="hsl(var(--info))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </DataCard>
          </div>
          <DataCard className="p-5">
            <SectionTitle
              icon={Gauge}
              title="Monthly Performance (Deal Value)"
              action={
                <Button asChild size="sm" variant="outline" className="rounded-full">
                  <Link to="/app/reports">Open Reports</Link>
                </Button>
              }
            />
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={staffMonthly}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v: number) => inr(v)} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* View lead */}
      <Dialog open={!!viewLead} onOpenChange={(o) => !o && setViewLead(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lead details</DialogTitle>
          </DialogHeader>
          {viewLead && (
            <div className="grid sm:grid-cols-2 gap-3">
              <Field k="Lead Name" v={viewLead.name} />
              <Field k="Company" v={viewLead.company} />
              <Field k="Contact Number" v={viewLead.mobile} />
              <Field k="Email" v={viewLead.email} />
              <Field k="Source" v={viewLead.source} />
              <Field k="Assigned Staff" v={viewLead.assignedStaff} />
              <Field k="Current Stage" v={viewLead.stage} />
              <Field k="Last Activity" v={viewLead.lastActivity} />
              <Field k="Next Follow-up" v={viewLead.nextFollowUp} />
              <Field k="Expected Deal Value" v={inr(viewLead.dealValue)} />
              <div className="sm:col-span-2">
                <Field k="Remarks" v={viewLead.remarks} />
              </div>
              <div className="sm:col-span-2 text-xs text-muted-foreground">
                {viewLead.notes.length === 0
                  ? "No notes yet."
                  : viewLead.notes.map((n, i) => (
                      <div key={i}>
                        • {n.at} — {n.text}
                      </div>
                    ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit lead */}
      <Dialog open={!!editLead} onOpenChange={(o) => !o && setEditLead(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Update lead</DialogTitle>
          </DialogHeader>
          {editLead && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Next follow-up</Label>
                <Input
                  type="date"
                  value={editLead.nextFollowUp === "—" ? "" : editLead.nextFollowUp}
                  onChange={(e) => setEditLead({ ...editLead, nextFollowUp: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expected deal value</Label>
                <Input
                  type="number"
                  value={editLead.dealValue}
                  onChange={(e) => setEditLead({ ...editLead, dealValue: Number(e.target.value) })}
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <Label>Remarks</Label>
                <Textarea
                  value={editLead.remarks}
                  onChange={(e) => setEditLead({ ...editLead, remarks: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setEditLead(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full"
              onClick={() => {
                if (!editLead) return;
                setLeads((p) =>
                  p.map((l) =>
                    l.id === editLead.id
                      ? {
                          ...editLead,
                          nextFollowUp: editLead.nextFollowUp || "—",
                          lastActivity: m.today,
                        }
                      : l,
                  ),
                );
                setEditLead(null);
                toast.success("Lead updated");
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add note */}
      <Dialog open={!!noteLead} onOpenChange={(o) => !o && setNoteLead(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add note — {noteLead?.name}</DialogTitle>
          </DialogHeader>
          <Textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Conversation summary, requirement, objection…"
          />
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setNoteLead(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full"
              onClick={() => {
                if (!noteLead || !noteText.trim()) return toast.error("Note cannot be empty");
                setLeads((p) =>
                  p.map((l) =>
                    l.id === noteLead.id
                      ? {
                          ...l,
                          notes: [{ at: m.today, text: noteText.trim() }, ...l.notes],
                          lastActivity: m.today,
                        }
                      : l,
                  ),
                );
                setNoteLead(null);
                toast.success("Note added");
              }}
            >
              Add note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Follow-up dialog */}
      <Dialog open={!!fuDialog} onOpenChange={(o) => !o && setFuDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {fuDialog === "new" ? "Schedule follow-up" : "Edit follow-up"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Customer</Label>
              <Input
                value={fuForm.customer}
                onChange={(e) => setFuForm({ ...fuForm, customer: e.target.value })}
                placeholder="Customer / lead name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={fuForm.type} onValueChange={(v) => setFuForm({ ...fuForm, type: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Call", "Visit", "Email", "WhatsApp", "Demo"].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={fuForm.priority}
                onValueChange={(v) => setFuForm({ ...fuForm, priority: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["High", "Medium", "Low"].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={fuForm.date}
                onChange={(e) => setFuForm({ ...fuForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Time</Label>
              <Input
                type="time"
                value={fuForm.time}
                onChange={(e) => setFuForm({ ...fuForm, time: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                value={fuForm.notes}
                onChange={(e) => setFuForm({ ...fuForm, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setFuDialog(null)}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={saveFu}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Call dialog */}
      <Dialog open={!!callDialog} onOpenChange={(o) => !o && setCallDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{callDialog === "new" ? "Add call log" : "Edit call log"}</DialogTitle>
          </DialogHeader>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Customer / Lead</Label>
              <Input
                value={callForm.contactName}
                onChange={(e) => setCallForm({ ...callForm, contactName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Contact number</Label>
              <Input
                value={callForm.mobile}
                onChange={(e) => setCallForm({ ...callForm, mobile: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={callForm.date}
                onChange={(e) => setCallForm({ ...callForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Time</Label>
              <Input
                type="time"
                value={callForm.time}
                onChange={(e) => setCallForm({ ...callForm, time: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Call type</Label>
              <Select
                value={callForm.callType}
                onValueChange={(v) => setCallForm({ ...callForm, callType: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Outgoing", "Incoming", "Missed"].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Duration (mm:ss)</Label>
              <Input
                value={callForm.duration}
                onChange={(e) => setCallForm({ ...callForm, duration: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Outcome</Label>
              <Select
                value={callForm.outcome}
                onValueChange={(v) => setCallForm({ ...callForm, outcome: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CALL_OUTCOMES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Next follow-up</Label>
              <Input
                type="date"
                value={callForm.nextFollowUp === "—" ? "" : callForm.nextFollowUp}
                onChange={(e) => setCallForm({ ...callForm, nextFollowUp: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                value={callForm.notes}
                onChange={(e) => setCallForm({ ...callForm, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setCallDialog(null)}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={saveCall}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deal closure */}
      <Dialog open={!!closeDeal} onOpenChange={(o) => !o && setCloseDeal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Close deal — {closeDeal?.lead}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Final status</Label>
              <Select
                value={closeForm.status}
                onValueChange={(v) => setCloseForm({ ...closeForm, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Closed Won", "Closed Lost"].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {closeForm.status === "Closed Lost" && (
              <div className="space-y-1.5">
                <Label>Loss reason</Label>
                <Input
                  value={closeForm.lossReason}
                  onChange={(e) => setCloseForm({ ...closeForm, lossReason: e.target.value })}
                  placeholder="Budget, competitor, timing…"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Closure remarks</Label>
              <Textarea
                value={closeForm.remarks}
                onChange={(e) => setCloseForm({ ...closeForm, remarks: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setCloseDeal(null)}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={saveClosure}>
              Save closure
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
