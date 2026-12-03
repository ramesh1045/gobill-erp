import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, TableToolbar } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StaffTable, td, staffMeta } from "@/components/staff/parts";
import { useFiltered } from "@/lib/admin-store";
import {
  effectiveStatus,
  staffId,
  TASK_KINDS,
  todayISO,
  useStaffLeads,
  useStaffTasks,
  type StaffWorkTask,
  type TaskKind,
} from "@/lib/staff-store";

export const Route = createFileRoute("/dashboard/staff/follow-ups")({
  head: () =>
    staffMeta("Follow-up Tasks", "Follow-ups, customer check-ins and support ticket reminders."),
  component: FollowUpsPage,
});

const STATUSES: StaffWorkTask["status"][] = ["To Do", "In Progress", "Completed", "Overdue"];

function FollowUpsPage() {
  const { rows, add, update } = useStaffTasks();
  const { rows: leads } = useStaffLeads();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StaffWorkTask | null>(null);
  const view = useMemo(() => rows.map((t) => ({ ...t, status: effectiveStatus(t) })), [rows]);
  const filtered = useFiltered(
    view as unknown as Record<string, unknown>[],
    q,
    "status",
    status,
  ) as unknown as StaffWorkTask[];

  const fields: FieldDef[] = [
    {
      name: "kind",
      label: "Task type",
      type: "select",
      required: true,
      options: TASK_KINDS.map((k) => ({ label: k, value: k })),
    },
    { name: "title", label: "Title", type: "text", required: true },
    {
      name: "related",
      label: "Customer",
      type: "select",
      required: true,
      options: leads.map((l) => ({ label: l.company, value: l.company })),
    },
    {
      name: "priority",
      label: "Priority",
      type: "select",
      required: true,
      options: ["High", "Medium", "Low"].map((p) => ({ label: p, value: p })),
    },
    { name: "dueDate", label: "Due date", type: "date", required: true },
    {
      name: "dueTime",
      label: "Due time (HH:MM)",
      type: "text",
      required: true,
      placeholder: "10:00",
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: STATUSES.map((s) => ({ label: s, value: s })),
    },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  const submit = (v: Record<string, unknown>) => {
    if (!String(v.title ?? "").trim() || !v.related)
      return void toast.error("Title and customer are required");
    if (
      !v.dueDate ||
      Number.isNaN(new Date(`${v.dueDate}T${v.dueTime}`).getTime()) ||
      !/^\d{2}:\d{2}$/.test(String(v.dueTime ?? ""))
    )
      return void toast.error("Enter a valid due date and time (HH:MM)");
    const data = {
      kind: (v.kind as TaskKind) || "Follow-up",
      title: String(v.title),
      related: String(v.related),
      priority: (v.priority as StaffWorkTask["priority"]) || "Medium",
      dueDate: String(v.dueDate),
      dueTime: String(v.dueTime),
      status: (v.status as StaffWorkTask["status"]) || "To Do",
      notes: String(v.notes ?? ""),
    };
    if (editing) {
      update(editing.id, data);
      toast.success("Task updated");
    } else {
      add({ ...data, id: staffId("TSK"), assignedDate: todayISO() });
      toast.success("Task created");
    }
    setOpen(false);
  };

  const pending = rows.filter((t) => t.status !== "Completed").length;
  return (
    <div>
      <PageHeader
        title="Follow-up Tasks"
        subtitle="Follow-ups, check-ins and support reminders"
        newLabel="New Task"
        onNew={() => {
          setEditing(null);
          setOpen(true);
        }}
        exportRows={() =>
          filtered.map((t) => ({
            ID: t.id,
            Type: t.kind,
            Title: t.title,
            Customer: t.related,
            Due: `${t.dueDate} ${t.dueTime}`,
            Status: t.status,
          }))
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard i={0} label="Pending" value={String(pending)} />
        <KpiCard i={1} label="Completed" value={String(rows.length - pending)} />
        <KpiCard
          i={2}
          label="Overdue"
          value={String(view.filter((t) => t.status === "Overdue").length)}
          trend="down"
        />
        <KpiCard
          i={3}
          label="Support tickets"
          value={String(rows.filter((t) => t.kind === "Support Ticket").length)}
        />
      </div>
      <TableToolbar
        placeholder="Search tasks…"
        value={q}
        onChange={setQ}
        filterValue={status}
        onFilterChange={setStatus}
        filters={[{ label: "All", value: "all" }, ...STATUSES.map((s) => ({ label: s, value: s }))]}
      />
      <DataCard>
        <StaffTable
          head={["Task", "Type", "Customer", "Priority", "Due", "Status", ""]}
          empty={!filtered.length}
        >
          {filtered.map((t) => (
            <tr key={t.id}>
              <td className={td}>
                <div className="font-medium">{t.title}</div>
                <div className="text-xs text-muted-foreground">{t.id}</div>
              </td>
              <td className={td}>{t.kind}</td>
              <td className={td}>{t.related}</td>
              <td className={td}>{t.priority}</td>
              <td className={td}>
                {t.dueDate} {t.dueTime}
              </td>
              <td className={td}>
                <Select
                  value={t.status}
                  onValueChange={(s) => {
                    update(t.id, { status: s as StaffWorkTask["status"] });
                    toast.success(`Marked ${s}`);
                  }}
                >
                  <SelectTrigger className="h-8 w-32 rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </td>
              <td className={td}>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    setEditing(t);
                    setOpen(true);
                  }}
                >
                  Edit
                </Button>
              </td>
            </tr>
          ))}
        </StaffTable>
      </DataCard>
      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Task" : "New Task"}
        fields={fields}
        initial={
          editing ?? {
            kind: "Follow-up",
            priority: "Medium",
            status: "To Do",
            dueDate: todayISO(),
            dueTime: "10:00",
          }
        }
        onSubmit={(v) => {
          submit(v);
        }}
      />
    </div>
  );
}
