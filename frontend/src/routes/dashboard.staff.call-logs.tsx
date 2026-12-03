import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { DataCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { StaffTable, td, staffMeta } from "@/components/staff/parts";
import { useFiltered } from "@/lib/admin-store";
import {
  ACTIVITY_KINDS,
  staffId,
  todayISO,
  useStaffActivities,
  useStaffLeads,
  useStaffTasks,
  type ActivityKind,
  type StaffActivity,
} from "@/lib/staff-store";
import { CALL_OUTCOMES, type CallOutcome } from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff/call-logs")({
  head: () => staffMeta("Calls & Activity", "Call logs, meetings, follow-ups and deal activity."),
  component: CallLogsPage,
});

function CallLogsPage() {
  const { rows, add, update } = useStaffActivities();
  const { rows: tasks, add: addTask } = useStaffTasks();
  const [editing, setEditing] = useState<StaffActivity | null>(null);
  const { rows: leads } = useStaffLeads();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [open, setOpen] = useState(false);
  const filtered = useFiltered(
    rows as unknown as Record<string, unknown>[],
    q,
    "kind",
    kind,
  ) as unknown as StaffActivity[];

  const fields: FieldDef[] = [
    {
      name: "kind",
      label: "Activity type",
      type: "select",
      required: true,
      options: ACTIVITY_KINDS.map((k) => ({ label: k, value: k })),
    },
    {
      name: "lead",
      label: "Customer / lead",
      type: "select",
      required: true,
      options: leads.map((l) => ({ label: `${l.name} — ${l.company}`, value: l.id })),
    },
    { name: "date", label: "Date", type: "date", required: true },
    { name: "time", label: "Time (HH:MM)", type: "text", required: true, placeholder: "10:30" },
    {
      name: "callType",
      label: "Call type",
      type: "select",
      options: ["Outgoing", "Incoming", "Missed"].map((v) => ({ label: v, value: v })),
    },
    { name: "duration", label: "Duration (mm:ss)", type: "text", placeholder: "05:00" },
    {
      name: "outcome",
      label: "Outcome",
      type: "select",
      required: true,
      options: CALL_OUTCOMES.map((o) => ({ label: o, value: o })),
    },
    { name: "nextFollowUp", label: "Next follow-up", type: "date" },
    { name: "notes", label: "Notes", type: "textarea", required: true },
  ];

  const submit = (v: Record<string, unknown>) => {
    const lead = leads.find((l) => l.id === v.lead);
    if (!lead) return void toast.error("Select a customer / lead");
    if (!v.date || !/^\d{2}:\d{2}$/.test(String(v.time ?? "")))
      return void toast.error("Enter a valid date and time (HH:MM)");
    if (!String(v.notes ?? "").trim()) return void toast.error("Notes are required");
    const data = {
      kind: (v.kind as ActivityKind) || "Call",
      contactName: lead.name,
      mobile: lead.mobile,
      date: String(v.date),
      time: String(v.time),
      callType: (v.callType as StaffActivity["callType"]) || "Outgoing",
      duration: String(v.duration || "00:00"),
      outcome: (v.outcome as CallOutcome) || "Connected",
      notes: String(v.notes),
      nextFollowUp: String(v.nextFollowUp || "—"),
    };
    if (editing) {
      update(editing.id, data);
      toast.success("Activity updated");
    } else {
      add({ ...data, id: staffId("CL") });
      toast.success("Activity recorded");
    }
    // Link a follow-up task when one is required, without duplicating an existing one.
    if (
      v.nextFollowUp &&
      !tasks.some(
        (t) =>
          t.related === lead.company && t.dueDate === v.nextFollowUp && t.status !== "Completed",
      )
    ) {
      addTask({
        id: staffId("TSK"),
        kind: "Follow-up",
        title: `Follow up: ${lead.name}`,
        related: lead.company,
        priority: "Medium",
        assignedDate: todayISO(),
        dueDate: String(v.nextFollowUp),
        dueTime: "10:00",
        status: "To Do",
        notes: String(v.notes),
      });
      toast.success("Follow-up task added");
    }
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Calls & Activity"
        subtitle="Log calls, meetings, follow-ups and deal activity"
        newLabel="Log Activity"
        onNew={() => {
          setEditing(null);
          setOpen(true);
        }}
        exportRows={() =>
          filtered.map((a) => ({
            ID: a.id,
            Type: a.kind,
            Contact: a.contactName,
            Date: a.date,
            Time: a.time,
            Outcome: a.outcome,
            Notes: a.notes,
          }))
        }
      />
      <TableToolbar
        placeholder="Search activity…"
        value={q}
        onChange={setQ}
        filterValue={kind}
        onFilterChange={setKind}
        filters={[
          { label: "All", value: "all" },
          ...ACTIVITY_KINDS.map((k) => ({ label: k, value: k })),
        ]}
      />
      <DataCard>
        <StaffTable
          head={[
            "Type",
            "Contact",
            "Date / time",
            "Call",
            "Outcome",
            "Notes",
            "Next follow-up",
            "",
          ]}
          empty={!filtered.length}
        >
          {filtered.map((a) => (
            <tr key={a.id}>
              <td className={td}>{a.kind}</td>
              <td className={td}>
                <div className="font-medium">{a.contactName}</div>
                <div className="text-xs text-muted-foreground">{a.mobile}</div>
              </td>
              <td className={td}>
                {a.date} {a.time}
              </td>
              <td className={td}>
                {a.callType} · {a.duration}
              </td>
              <td className={td}>
                <StatusBadge status={a.outcome} />
              </td>
              <td className="px-4 py-3 max-w-xs">{a.notes}</td>
              <td className={td}>{a.nextFollowUp}</td>
              <td className={td}>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    setEditing(a);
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
        title={editing ? `Edit ${editing.id}` : "Log Activity"}
        fields={fields}
        initial={
          editing
            ? {
                ...editing,
                lead: leads.find((l) => l.name === editing.contactName)?.id,
                nextFollowUp: editing.nextFollowUp === "—" ? "" : editing.nextFollowUp,
              }
            : { kind: "Call", date: todayISO(), callType: "Outgoing", outcome: "Connected" }
        }
        onSubmit={(v) => {
          submit(v);
        }}
      />
    </div>
  );
}
