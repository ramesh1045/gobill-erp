import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlarmClock,
  BellRing,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  ListChecks,
  Mail,
  MessageCircle,
  MapPin,
  Phone,
  Users2,
} from "lucide-react";
import { AdminPage, AdminTabs, Mono, Pill, SectionCard, Field } from "@/components/admin/parts";
import {
  CommissionTable,
  DateRange,
  FilterSelect,
  type CommissionColumn,
} from "@/components/admin/commission-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataCard } from "@/components/app/parts";
import { inr, uid, useCollection } from "@/lib/admin-store";
import {
  FOLLOWUP_BRANCHES,
  FOLLOWUP_STATUSES,
  FOLLOWUP_TYPES,
  PRIORITIES,
  STAFF,
  isPast,
  isToday,
  isUpcoming,
  seedFollowUps,
  todayIso,
  type FollowUp,
  type FollowUpStatus,
  type FollowUpType,
  type Priority,
  type TimelineEntry,
} from "@/lib/followup-data";

export const Route = createFileRoute("/app/admin/followups")({
  head: () => ({
    meta: [
      { title: "Customer Follow-up Tracking — GoBill ERP" },
      {
        name: "description",
        content:
          "Track customer follow-ups, reminders, staff assignment and timelines across every branch.",
      },
      { property: "og:title", content: "Customer Follow-up Tracking — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Track customer follow-ups, reminders, staff assignment and timelines across every branch.",
      },
    ],
  }),
  component: FollowUpPage,
});

const TYPE_ICON: Record<string, typeof Phone> = {
  "Phone Call": Phone,
  WhatsApp: MessageCircle,
  Email: Mail,
  Meeting: Users2,
  "Site Visit": MapPin,
  Other: ClipboardList,
  Note: ClipboardList,
};

function TypeTag({ type }: { type: string }) {
  const Icon = TYPE_ICON[type] ?? ClipboardList;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      {type}
    </span>
  );
}

const PRIORITY_TONE: Record<Priority, string> = {
  High: "bg-destructive/15 text-destructive",
  Medium: "bg-warning/15 text-warning",
  Low: "bg-info/15 text-info",
};

function PriorityTag({ value }: { value: Priority }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${PRIORITY_TONE[value]}`}
    >
      {value}
    </span>
  );
}

/* ------------------------------ confirmation ----------------------------- */

function useConfirm() {
  const [state, setState] = useState<{ title: string; body: string; action: () => void } | null>(
    null,
  );
  const node = (
    <AlertDialog open={!!state} onOpenChange={(o) => !o && setState(null)}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{state?.title}</AlertDialogTitle>
          <AlertDialogDescription>{state?.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              state?.action();
              setState(null);
            }}
          >
            Confirm
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return {
    confirm: (title: string, body: string, action: () => void) => setState({ title, body, action }),
    node,
  };
}

/* -------------------------------- form ---------------------------------- */

type FormState = {
  customer: string;
  company: string;
  mobile: string;
  email: string;
  city: string;
  branch: string;
  staff: string;
  type: FollowUpType;
  lastContact: string;
  nextDate: string;
  nextTime: string;
  status: FollowUpStatus;
  priority: Priority;
  remarks: string;
  value: string;
};

const emptyForm = (): FormState => ({
  customer: "",
  company: "",
  mobile: "",
  email: "",
  city: "",
  branch: FOLLOWUP_BRANCHES[0],
  staff: STAFF[0],
  type: "Phone Call",
  lastContact: todayIso(),
  nextDate: todayIso(),
  nextTime: "10:00",
  status: "Scheduled",
  priority: "Medium",
  remarks: "",
  value: "",
});

function FollowUpDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: FollowUp | null;
  onSave: (values: FormState, editing: FollowUp | null) => void;
}) {
  const [f, setF] = useState<FormState>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));

  // Re-seed the form whenever the dialog is opened for a new target.
  const [lastKey, setLastKey] = useState("");
  const key = `${open}-${editing?.id ?? "new"}`;
  if (key !== lastKey) {
    setLastKey(key);
    if (open) {
      setErrors({});
      setF(
        editing
          ? {
              customer: editing.customer,
              company: editing.company,
              mobile: editing.mobile,
              email: editing.email,
              city: editing.city,
              branch: editing.branch,
              staff: editing.staff,
              type: editing.type,
              lastContact: editing.lastContact,
              nextDate: editing.nextDate,
              nextTime: editing.nextTime,
              status: editing.status,
              priority: editing.priority,
              remarks: editing.remarks,
              value: String(editing.value || ""),
            }
          : emptyForm(),
      );
    }
  }

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.customer.trim()) e.customer = "Customer name is required";
    if (!/^[0-9 +-]{8,15}$/.test(f.mobile.trim())) e.mobile = "Enter a valid contact number";
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email";
    if (!f.nextDate) e.nextDate = "Next follow-up date is required";
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    onSave(f, editing);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl max-w-3xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Edit follow-up · ${editing.ticket}` : "New customer follow-up"}
          </DialogTitle>
        </DialogHeader>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Customer name *">
            <Input
              value={f.customer}
              onChange={(e) => set("customer", e.target.value)}
              placeholder="Ravi Shankar"
              className="rounded-xl"
            />
            {errors.customer && <span className="text-xs text-destructive">{errors.customer}</span>}
          </Field>
          <Field label="Company">
            <Input
              value={f.company}
              onChange={(e) => set("company", e.target.value)}
              placeholder="Shankar Traders"
              className="rounded-xl"
            />
          </Field>
          <Field label="Contact number *">
            <Input
              value={f.mobile}
              onChange={(e) => set("mobile", e.target.value)}
              placeholder="98400 21134"
              className="rounded-xl"
            />
            {errors.mobile && <span className="text-xs text-destructive">{errors.mobile}</span>}
          </Field>
          <Field label="Email">
            <Input
              value={f.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="name@company.in"
              className="rounded-xl"
            />
            {errors.email && <span className="text-xs text-destructive">{errors.email}</span>}
          </Field>
          <Field label="City">
            <Input
              value={f.city}
              onChange={(e) => set("city", e.target.value)}
              className="rounded-xl"
            />
          </Field>
          <Field label="Branch">
            <Select value={f.branch} onValueChange={(v) => set("branch", v)}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOLLOWUP_BRANCHES.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Assigned staff">
            <Select value={f.staff} onValueChange={(v) => set("staff", v)}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAFF.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Follow-up type">
            <Select value={f.type} onValueChange={(v) => set("type", v as FollowUpType)}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOLLOWUP_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Last contact date">
            <Input
              type="date"
              value={f.lastContact}
              onChange={(e) => set("lastContact", e.target.value)}
              className="rounded-xl"
            />
          </Field>
          <Field label="Next follow-up date *">
            <Input
              type="date"
              value={f.nextDate}
              onChange={(e) => set("nextDate", e.target.value)}
              className="rounded-xl"
            />
            {errors.nextDate && <span className="text-xs text-destructive">{errors.nextDate}</span>}
          </Field>
          <Field label="Next follow-up time">
            <Input
              type="time"
              value={f.nextTime}
              onChange={(e) => set("nextTime", e.target.value)}
              className="rounded-xl"
            />
          </Field>
          <Field label="Status">
            <Select value={f.status} onValueChange={(v) => set("status", v as FollowUpStatus)}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOLLOWUP_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={f.priority} onValueChange={(v) => set("priority", v as Priority)}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Deal value (₹)">
            <Input
              value={f.value}
              onChange={(e) => set("value", e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="50000"
              className="rounded-xl"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Remarks / notes">
              <Textarea
                value={f.remarks}
                onChange={(e) => set("remarks", e.target.value)}
                rows={3}
                className="rounded-xl"
                placeholder="Discussion summary, next steps…"
              />
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground shadow-glow"
            onClick={submit}
          >
            {editing ? "Save changes" : "Create follow-up"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ small dialogs ---------------------------- */

function RescheduleDialog({
  row,
  onClose,
  onSave,
}: {
  row: FollowUp | null;
  onClose: () => void;
  onSave: (id: string, date: string, time: string, note: string) => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState("10:00");
  const [note, setNote] = useState("");
  const [key, setKey] = useState("");
  if (row && key !== row.id) {
    setKey(row.id);
    setDate(row.nextDate);
    setTime(row.nextTime);
    setNote("");
  }
  return (
    <Dialog open={!!row} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule follow-up</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="New date">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl"
            />
          </Field>
          <Field label="New time">
            <Input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="rounded-xl"
            />
          </Field>
          <Field label="Reason / note">
            <Textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-xl"
              placeholder="Customer requested a later slot"
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => row && onSave(row.id, date, time, note)}
          >
            Reschedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssignDialog({
  row,
  onClose,
  onSave,
}: {
  row: FollowUp | null;
  onClose: () => void;
  onSave: (id: string, staff: string, branch: string) => void;
}) {
  const [staff, setStaff] = useState(STAFF[0]);
  const [branch, setBranch] = useState(FOLLOWUP_BRANCHES[0]);
  const [key, setKey] = useState("");
  if (row && key !== row.id) {
    setKey(row.id);
    setStaff(row.staff);
    setBranch(row.branch);
  }
  return (
    <Dialog open={!!row} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle>Assign / reassign staff</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Field label="Assigned staff">
            <Select value={staff} onValueChange={setStaff}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAFF.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Branch">
            <Select value={branch} onValueChange={setBranch}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOLLOWUP_BRANCHES.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => row && onSave(row.id, staff, branch)}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NoteDialog({
  row,
  onClose,
  onSave,
}: {
  row: FollowUp | null;
  onClose: () => void;
  onSave: (id: string, note: string) => void;
}) {
  const [note, setNote] = useState("");
  const [key, setKey] = useState("");
  if (row && key !== row.id) {
    setKey(row.id);
    setNote("");
  }
  return (
    <Dialog open={!!row} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle>Add note / remark</DialogTitle>
        </DialogHeader>
        <Field label="Note">
          <Textarea
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-xl"
            placeholder="Call summary, commitments, next steps…"
          />
        </Field>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              if (!note.trim()) {
                toast.error("Note cannot be empty");
                return;
              }
              if (row) onSave(row.id, note.trim());
            }}
          >
            Save note
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------- customer timeline --------------------------- */

function CustomerSheet({ row, onClose }: { row: FollowUp | null; onClose: () => void }) {
  return (
    <Sheet open={!!row} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        {row && (
          <>
            <SheetHeader>
              <SheetTitle>{row.customer}</SheetTitle>
              <SheetDescription>
                {row.company} · {row.city} · {row.branch}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-5 space-y-5">
              <DataCard className="p-4 grid grid-cols-2 gap-3 text-sm">
                <Detail label="Ticket" value={row.ticket} mono />
                <Detail label="Contact" value={row.mobile} mono />
                <Detail label="Email" value={row.email} />
                <Detail label="Assigned staff" value={row.staff} />
                <Detail label="Follow-up type" value={row.type} />
                <Detail label="Deal value" value={inr(row.value)} />
                <Detail label="Last contact" value={row.lastContact} />
                <Detail label="Next follow-up" value={`${row.nextDate} · ${row.nextTime}`} />
              </DataCard>

              <div className="flex items-center gap-2">
                <Pill value={row.status} />
                <PriorityTag value={row.priority} />
              </div>

              <div>
                <div className="text-sm font-semibold mb-1">Next scheduled follow-up</div>
                <DataCard className="p-4 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl grid place-items-center bg-primary/10 text-primary">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-medium">
                      {row.type} · {row.nextDate} at {row.nextTime}
                    </div>
                    <div className="text-xs text-muted-foreground">Owner: {row.staff}</div>
                  </div>
                </DataCard>
              </div>

              <div>
                <div className="text-sm font-semibold mb-2">Follow-up timeline</div>
                <ol className="relative border-l border-border/70 pl-4 space-y-4">
                  {[...row.timeline].reverse().map((t) => (
                    <li key={t.id} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                      <div className="text-xs text-muted-foreground">
                        {t.date} · {t.by}
                      </div>
                      <div className="text-sm font-medium flex items-center gap-1.5">
                        <TypeTag type={t.type} />
                      </div>
                      <div className="text-sm">{t.title}</div>
                      <div className="text-sm text-muted-foreground">{t.note}</div>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <div className="text-sm font-semibold mb-1">Latest remarks</div>
                <div className="text-sm text-muted-foreground">{row.remarks || "—"}</div>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="font-medium">{mono ? <Mono>{value}</Mono> : value}</div>
    </div>
  );
}

/* --------------------------------- page ---------------------------------- */

function FollowUpPage() {
  const seed = useMemo(() => seedFollowUps(), []);
  const { rows, update, add } = useCollection<FollowUp>("followups", seed);
  const { confirm, node: confirmNode } = useConfirm();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FollowUp | null>(null);
  const [viewing, setViewing] = useState<FollowUp | null>(null);
  const [rescheduling, setRescheduling] = useState<FollowUp | null>(null);
  const [assigning, setAssigning] = useState<FollowUp | null>(null);
  const [noting, setNoting] = useState<FollowUp | null>(null);

  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [priority, setPriority] = useState("all");
  const [branch, setBranch] = useState("all");
  const [staff, setStaff] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (status !== "all" && r.status !== status) return false;
        if (type !== "all" && r.type !== type) return false;
        if (priority !== "all" && r.priority !== priority) return false;
        if (branch !== "all" && r.branch !== branch) return false;
        if (staff !== "all" && r.staff !== staff) return false;
        if (from && r.nextDate < from) return false;
        if (to && r.nextDate > to) return false;
        return true;
      }),
    [rows, status, type, priority, branch, staff, from, to],
  );

  const open = (r: FollowUp) => r.status !== "Completed" && r.status !== "Cancelled";
  const todays = rows.filter((r) => isToday(r.nextDate) && open(r));
  const upcoming = rows.filter((r) => isUpcoming(r.nextDate) && open(r));
  const overdue = rows.filter((r) => r.status === "Overdue" || (isPast(r.nextDate) && open(r)));
  const completed = rows.filter((r) => r.status === "Completed");
  const pending = rows.filter(
    (r) => r.status === "Pending" || r.status === "In Progress" || r.status === "Scheduled",
  );

  const kpis = [
    { label: "Total Follow-ups", value: String(rows.length) },
    {
      label: "Today's Follow-ups",
      value: String(todays.length),
      delta: "due today",
      trend: "up" as const,
    },
    { label: "Upcoming Follow-ups", value: String(upcoming.length) },
    {
      label: "Overdue Follow-ups",
      value: String(overdue.length),
      delta: "needs action",
      trend: "down" as const,
    },
    {
      label: "Completed Follow-ups",
      value: String(completed.length),
      delta: "closed",
      trend: "up" as const,
    },
    { label: "Pending Follow-ups", value: String(pending.length) },
  ];

  const pushTimeline = (row: FollowUp, entry: Omit<TimelineEntry, "id">) => ({
    timeline: [...row.timeline, { id: uid("TL"), ...entry }],
  });

  const markComplete = (row: FollowUp) =>
    confirm(
      "Mark as completed?",
      `${row.customer}'s ${row.type.toLowerCase()} follow-up will be closed.`,
      () => {
        update(row.id, {
          status: "Completed",
          lastContact: todayIso(),
          ...pushTimeline(row, {
            date: todayIso(),
            type: row.type,
            title: `${row.type} completed`,
            note: row.remarks || "Follow-up closed by admin.",
            by: row.staff,
          }),
        });
        toast.success(`Follow-up for ${row.customer} marked completed`);
      },
    );

  const cancelRow = (row: FollowUp) =>
    confirm(
      "Cancel this follow-up?",
      `${row.customer}'s follow-up will be marked cancelled.`,
      () => {
        update(row.id, {
          status: "Cancelled",
          ...pushTimeline(row, {
            date: todayIso(),
            type: "Note",
            title: "Follow-up cancelled",
            note: "Cancelled by admin.",
            by: row.staff,
          }),
        });
        toast.success("Follow-up cancelled");
      },
    );

  const saveForm = (
    v: Parameters<Exclude<Parameters<typeof FollowUpDialog>[0]["onSave"], undefined>>[0],
    target: FollowUp | null,
  ) => {
    const base = {
      customer: v.customer.trim(),
      company: v.company.trim(),
      mobile: v.mobile.trim(),
      email: v.email.trim(),
      city: v.city.trim(),
      branch: v.branch,
      staff: v.staff,
      type: v.type,
      lastContact: v.lastContact,
      nextDate: v.nextDate,
      nextTime: v.nextTime,
      status: v.status,
      priority: v.priority,
      remarks: v.remarks.trim(),
      value: Number(v.value || 0),
    };
    if (target) {
      update(target.id, {
        ...base,
        ...pushTimeline(target, {
          date: todayIso(),
          type: "Note",
          title: "Follow-up updated",
          note: v.remarks.trim() || "Details updated by admin.",
          by: v.staff,
        }),
      });
      toast.success("Follow-up updated");
    } else {
      const id = uid("FU");
      add({
        id,
        ticket: `FUP-${Math.floor(3000 + Math.random() * 900)}`,
        ...base,
        timeline: [
          {
            id: uid("TL"),
            date: todayIso(),
            type: "Note",
            title: "Follow-up created",
            note: base.remarks || "Created from Admin console.",
            by: base.staff,
          },
        ],
      });
      toast.success(`Follow-up created for ${base.customer}`);
    }
  };

  const columns: CommissionColumn<FollowUp>[] = [
    {
      key: "customer",
      label: "Customer",
      render: (r) => (
        <div>
          <div className="font-medium">{r.customer}</div>
          <div className="text-xs text-muted-foreground">{r.company || r.city}</div>
        </div>
      ),
    },
    { key: "mobile", label: "Contact", render: (r) => <Mono>{r.mobile}</Mono> },
    { key: "staff", label: "Assigned staff" },
    { key: "type", label: "Type", render: (r) => <TypeTag type={r.type} /> },
    { key: "lastContact", label: "Last contact" },
    {
      key: "nextDate",
      label: "Next follow-up",
      render: (r) => (
        <div>
          <div>{r.nextDate}</div>
          <div className="text-xs text-muted-foreground">{r.nextTime}</div>
        </div>
      ),
    },
    { key: "status", label: "Status", render: (r) => <Pill value={r.status} /> },
    { key: "priority", label: "Priority", render: (r) => <PriorityTag value={r.priority} /> },
    {
      key: "remarks",
      label: "Remarks",
      className: "max-w-[220px]",
      render: (r) => (
        <span className="text-sm text-muted-foreground line-clamp-2">{r.remarks || "—"}</span>
      ),
    },
  ];

  const exportRow = (r: FollowUp) => ({
    Ticket: r.ticket,
    Customer: r.customer,
    Company: r.company,
    Contact: r.mobile,
    Staff: r.staff,
    Branch: r.branch,
    Type: r.type,
    "Last Contact": r.lastContact,
    "Next Follow-up": `${r.nextDate} ${r.nextTime}`,
    Status: r.status,
    Priority: r.priority,
    Value: r.value,
    Remarks: r.remarks,
  });

  const actions = (r: FollowUp) => (
    <>
      <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setViewing(r)}>
        View
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="rounded-full"
        onClick={() => {
          setEditing(r);
          setFormOpen(true);
        }}
      >
        Edit
      </Button>
      <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setRescheduling(r)}>
        Reschedule
      </Button>
      <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setAssigning(r)}>
        Assign
      </Button>
      <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setNoting(r)}>
        Note
      </Button>
      {r.status !== "Completed" && (
        <Button
          size="sm"
          variant="outline"
          className="rounded-full"
          onClick={() => markComplete(r)}
        >
          Complete
        </Button>
      )}
      {r.status !== "Cancelled" && r.status !== "Completed" && (
        <Button
          size="sm"
          variant="ghost"
          className="rounded-full text-destructive"
          onClick={() => cancelRow(r)}
        >
          Cancel
        </Button>
      )}
    </>
  );

  const filters = (
    <>
      <FilterSelect
        label="All statuses"
        value={status}
        options={[...FOLLOWUP_STATUSES]}
        onChange={setStatus}
      />
      <FilterSelect
        label="All types"
        value={type}
        options={[...FOLLOWUP_TYPES]}
        onChange={setType}
      />
      <FilterSelect
        label="All priorities"
        value={priority}
        options={[...PRIORITIES]}
        onChange={setPriority}
      />
      <FilterSelect
        label="All branches"
        value={branch}
        options={FOLLOWUP_BRANCHES}
        onChange={setBranch}
      />
      <FilterSelect label="All staff" value={staff} options={STAFF} onChange={setStaff} />
      <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} label="Next follow-up" />
      <Button
        variant="ghost"
        className="rounded-full h-10"
        onClick={() => {
          setStatus("all");
          setType("all");
          setPriority("all");
          setBranch("all");
          setStaff("all");
          setFrom("");
          setTo("");
        }}
      >
        Reset
      </Button>
    </>
  );

  const table = (data: FollowUp[], name: string, empty: string) => (
    <CommissionTable
      columns={columns}
      rows={data}
      exportName={name}
      exportRow={exportRow}
      filters={filters}
      actions={actions}
      searchPlaceholder="Search by customer, staff, ticket, remarks…"
      empty={empty}
      pageSize={8}
    />
  );

  const withinFilter = (list: FollowUp[]) =>
    list.filter((r) => filtered.some((f) => f.id === r.id));

  return (
    <AdminPage
      title="Customer Follow-up Tracking"
      subtitle="Plan, assign and close every customer touchpoint — calls, visits, meetings and reminders."
      kpis={kpis}
      actions={
        <Button
          className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <CalendarDays className="h-4 w-4" /> New Follow-up
        </Button>
      }
    >
      <AdminTabs
        tabs={[
          {
            value: "all",
            label: "All Follow-ups",
            icon: ListChecks,
            content: table(filtered, "Customer follow-ups", "No follow-ups match these filters"),
          },
          {
            value: "today",
            label: "Today",
            icon: Clock,
            content: table(withinFilter(todays), "Today's follow-ups", "Nothing due today"),
          },
          {
            value: "upcoming",
            label: "Upcoming",
            icon: CalendarClock,
            content: table(withinFilter(upcoming), "Upcoming follow-ups", "No upcoming follow-ups"),
          },
          {
            value: "overdue",
            label: "Overdue",
            icon: AlarmClock,
            content: table(
              withinFilter(overdue),
              "Overdue follow-ups",
              "Nothing overdue — great work",
            ),
          },
          {
            value: "completed",
            label: "Completed",
            icon: CheckCircle2,
            content: table(
              withinFilter(completed),
              "Completed follow-ups",
              "No completed follow-ups yet",
            ),
          },
          {
            value: "reminders",
            label: "Reminders",
            icon: BellRing,
            content: (
              <div className="grid lg:grid-cols-3 gap-4">
                <ReminderList
                  title="Due today"
                  tone="bg-primary/10 text-primary"
                  rows={todays}
                  onOpen={setViewing}
                  empty="Nothing scheduled for today"
                />
                <ReminderList
                  title="Upcoming"
                  tone="bg-info/10 text-info"
                  rows={upcoming.slice(0, 8)}
                  onOpen={setViewing}
                  empty="No upcoming reminders"
                />
                <ReminderList
                  title="Overdue"
                  tone="bg-destructive/10 text-destructive"
                  rows={overdue}
                  onOpen={setViewing}
                  empty="No overdue reminders"
                />
              </div>
            ),
          },
        ]}
      />

      <FollowUpDialog
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditing(null);
        }}
        editing={editing}
        onSave={saveForm}
      />
      <CustomerSheet row={viewing} onClose={() => setViewing(null)} />
      <RescheduleDialog
        row={rescheduling}
        onClose={() => setRescheduling(null)}
        onSave={(id, date, time, note) => {
          const row = rows.find((r) => r.id === id);
          if (!row) return;
          update(id, {
            nextDate: date,
            nextTime: time,
            status: "Scheduled",
            ...pushTimeline(row, {
              date: todayIso(),
              type: "Note",
              title: "Follow-up rescheduled",
              note: note || `Moved to ${date} at ${time}.`,
              by: row.staff,
            }),
          });
          setRescheduling(null);
          toast.success(`Rescheduled to ${date} at ${time}`);
        }}
      />
      <AssignDialog
        row={assigning}
        onClose={() => setAssigning(null)}
        onSave={(id, s, b) => {
          const row = rows.find((r) => r.id === id);
          if (!row) return;
          update(id, {
            staff: s,
            branch: b,
            ...pushTimeline(row, {
              date: todayIso(),
              type: "Note",
              title: "Staff reassigned",
              note: `Reassigned from ${row.staff} to ${s}.`,
              by: s,
            }),
          });
          setAssigning(null);
          toast.success(`Assigned to ${s}`);
        }}
      />
      <NoteDialog
        row={noting}
        onClose={() => setNoting(null)}
        onSave={(id, note) => {
          const row = rows.find((r) => r.id === id);
          if (!row) return;
          update(id, {
            remarks: note,
            ...pushTimeline(row, {
              date: todayIso(),
              type: "Note",
              title: "Note added",
              note,
              by: row.staff,
            }),
          });
          setNoting(null);
          toast.success("Note added");
        }}
      />
      {confirmNode}
    </AdminPage>
  );
}

function ReminderList({
  title,
  rows,
  tone,
  empty,
  onOpen,
}: {
  title: string;
  rows: FollowUp[];
  tone: string;
  empty: string;
  onOpen: (r: FollowUp) => void;
}) {
  return (
    <SectionCard
      title={title}
      description={`${rows.length} reminder${rows.length === 1 ? "" : "s"}`}
    >
      <div className="space-y-2">
        {rows.length === 0 && (
          <div className="text-sm text-muted-foreground py-6 text-center">{empty}</div>
        )}
        {rows.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onOpen(r)}
            className="w-full text-left flex items-start gap-3 rounded-2xl border border-border/60 p-3 hover:bg-accent/40 transition"
          >
            <div className={`h-9 w-9 rounded-xl grid place-items-center ${tone}`}>
              <BellRing className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{r.customer}</div>
              <div className="text-xs text-muted-foreground truncate">
                {r.type} · {r.nextDate} at {r.nextTime} · {r.staff}
              </div>
            </div>
            <PriorityTag value={r.priority} />
          </button>
        ))}
      </div>
    </SectionCard>
  );
}
