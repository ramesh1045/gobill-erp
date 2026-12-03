/**
 * Staff-scoped persisted collections for /dashboard/staff/*.
 * Reuses the existing `useCollection` localStorage store and the existing
 * staff demo datasets as seeds. Keys are prefixed with the staff code and every
 * seed is filtered to the signed-in staff member's own assignments.
 */
import { useCollection } from "@/lib/admin-store";
import {
  staffCallLogs,
  staffFollowUps,
  staffLeads,
  staffProfile,
  staffTasks,
  type StaffCallLog,
  type StaffLead,
  type StaffTask,
} from "@/lib/staff-dashboard-data";

const P = `staff.${staffProfile.code}`;
const mine = <T extends { assignedStaff?: string }>(rows: T[]) =>
  rows.filter((r) => !r.assignedStaff || r.assignedStaff === staffProfile.name);

export const ACTIVITY_KINDS = [
  "Call",
  "Follow-up",
  "Meeting",
  "Deal Closure",
  "Feature Request",
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];
export type StaffActivity = StaffCallLog & { kind: ActivityKind };

export const TASK_KINDS = ["Follow-up", "Customer Check-in", "Support Ticket"] as const;
export type TaskKind = (typeof TASK_KINDS)[number];
export type StaffWorkTask = StaffTask & { kind: TaskKind; dueTime: string; notes?: string };

const activitySeed: StaffActivity[] = staffCallLogs.map((c) => ({ ...c, kind: "Call" }));
const taskSeed: StaffWorkTask[] = [
  ...staffTasks.map((t) => ({ ...t, kind: "Follow-up" as TaskKind, dueTime: "10:00" })),
  ...mine(staffFollowUps).map((f) => ({
    id: `TSK-${f.id}`,
    title: `${f.type} — ${f.notes}`,
    assignedDate: f.date,
    dueDate: f.date,
    dueTime: f.time,
    priority: f.priority,
    status: (f.status === "Completed"
      ? "Completed"
      : f.status === "Overdue"
        ? "Overdue"
        : "To Do") as StaffTask["status"],
    related: f.customer,
    kind: "Customer Check-in" as TaskKind,
  })),
];

export const useStaffLeads = () => useCollection<StaffLead>(`${P}.leads`, mine(staffLeads));
export const useStaffActivities = () =>
  useCollection<StaffActivity>(`${P}.activities`, activitySeed);
export const useStaffTasks = () => useCollection<StaffWorkTask>(`${P}.tasks`, taskSeed);

export const staffId = (prefix: string) => `${prefix}-${Date.now().toString().slice(-6)}`;
export const todayISO = () => new Date().toISOString().slice(0, 10);

/** A task is overdue when it is not completed and its due date/time has passed. */
export const isOverdue = (
  t: Pick<StaffWorkTask, "status" | "dueDate" | "dueTime">,
  now = new Date(),
) =>
  t.status !== "Completed" && !!t.dueDate && new Date(`${t.dueDate}T${t.dueTime || "23:59"}`) < now;
export const effectiveStatus = (t: StaffWorkTask): StaffWorkTask["status"] =>
  isOverdue(t) ? "Overdue" : t.status;
