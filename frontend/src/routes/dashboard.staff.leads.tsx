import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { DataCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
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
  todayISO,
  useStaffActivities,
  useStaffLeads,
  useStaffTasks,
} from "@/lib/staff-store";
import {
  inr,
  LEAD_STAGES,
  staffProfile,
  type LeadStage,
  type StaffLead,
} from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff/leads")({
  head: () =>
    staffMeta("Leads & Customers", "Assigned leads, customer details and pipeline stages."),
  component: LeadsPage,
});

const fields: FieldDef[] = [
  { name: "name", label: "Contact name", type: "text", required: true },
  { name: "company", label: "Company", type: "text", required: true },
  { name: "mobile", label: "Mobile", type: "phone", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "source", label: "Source", type: "text" },
  {
    name: "stage",
    label: "Stage",
    type: "select",
    required: true,
    options: LEAD_STAGES.map((s) => ({ label: s, value: s })),
  },
  { name: "dealValue", label: "Deal value (₹)", type: "number" },
  { name: "nextFollowUp", label: "Next follow-up", type: "date" },
  { name: "remarks", label: "Remarks", type: "textarea" },
];

function LeadsPage() {
  const { rows, add, update } = useStaffLeads();
  const { rows: tasks } = useStaffTasks();
  const { rows: acts } = useStaffActivities();
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StaffLead | null>(null);
  const filtered = useFiltered(
    rows as unknown as Record<string, unknown>[],
    q,
    "stage",
    stage,
  ) as unknown as StaffLead[];

  const submit = (v: Record<string, unknown>) => {
    const name = String(v.name ?? "").trim();
    const mobile = String(v.mobile ?? "").trim();
    if (!name || !String(v.company ?? "").trim())
      return void toast.error("Name and company are required");
    if (!/^[+\d\s-]{8,}$/.test(mobile)) return void toast.error("Enter a valid mobile number");
    const data = {
      name,
      company: String(v.company),
      mobile,
      email: String(v.email ?? ""),
      source: String(v.source ?? "Direct"),
      stage: (v.stage as LeadStage) || "New Lead",
      dealValue: Number(v.dealValue ?? 0) || 0,
      nextFollowUp: String(v.nextFollowUp || "—"),
      remarks: String(v.remarks ?? ""),
      lastActivity: todayISO(),
    };
    if (editing) {
      update(editing.id, data);
      toast.success("Lead updated");
    } else {
      add({ ...data, id: staffId("LD"), assignedStaff: staffProfile.name, notes: [] });
      toast.success("Lead added");
    }
    setOpen(false);
  };

  const changeStage = (l: StaffLead, s: LeadStage) => {
    update(l.id, { stage: s, lastActivity: todayISO() });
    toast.success(`${l.company} moved to ${s}`);
  };

  return (
    <div>
      <PageHeader
        title="Leads & Customers"
        subtitle="Your assigned leads and pipeline"
        newLabel="New Lead"
        onNew={() => {
          setEditing(null);
          setOpen(true);
        }}
        exportRows={() =>
          filtered.map((l) => ({
            ID: l.id,
            Name: l.name,
            Company: l.company,
            Mobile: l.mobile,
            Stage: l.stage,
            Value: l.dealValue,
          }))
        }
      />
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {LEAD_STAGES.map((s) => (
          <button
            key={s}
            onClick={() => setStage(stage === s ? "all" : s)}
            className={`rounded-2xl border p-3 text-left transition ${stage === s ? "border-primary bg-primary/5" : "bg-card"}`}
          >
            <div className="text-xs text-muted-foreground">{s}</div>
            <div className="text-xl font-bold">{rows.filter((l) => l.stage === s).length}</div>
          </button>
        ))}
      </div>
      <TableToolbar
        placeholder="Search leads…"
        value={q}
        onChange={setQ}
        filterValue={stage}
        onFilterChange={setStage}
        filters={[
          { label: "All", value: "all" },
          ...LEAD_STAGES.map((s) => ({ label: s, value: s })),
        ]}
      />
      <DataCard>
        <StaffTable
          head={["Lead", "Contact", "Source", "Value", "Next follow-up", "Stage", ""]}
          empty={!filtered.length}
        >
          {filtered.map((l) => (
            <tr key={l.id}>
              <td className={td}>
                <div className="font-medium">{l.company}</div>
                <div className="text-xs text-muted-foreground">
                  {l.id} · {l.name}
                </div>
              </td>
              <td className={td}>
                <div>{l.mobile}</div>
                <div className="text-xs text-muted-foreground">{l.email}</div>
              </td>
              <td className={td}>{l.source}</td>
              <td className={td}>{inr(l.dealValue)}</td>
              <td className={td}>{l.nextFollowUp}</td>
              <td className={td}>
                <Select value={l.stage} onValueChange={(s) => changeStage(l, s as LeadStage)}>
                  <SelectTrigger className="h-8 w-36 rounded-full">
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
              </td>
              <td className={td}>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    setEditing(l);
                    setOpen(true);
                  }}
                >
                  View / Edit
                </Button>
              </td>
            </tr>
          ))}
        </StaffTable>
      </DataCard>
      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Lead ${editing.id}` : "New Lead"}
        fields={fields}
        initial={
          editing
            ? { ...editing, nextFollowUp: editing.nextFollowUp === "—" ? "" : editing.nextFollowUp }
            : { stage: "New Lead" }
        }
        onSubmit={(v) => {
          submit(v);
        }}
        extra={
          editing ? (
            <div className="space-y-3 text-xs">
              <div className="text-muted-foreground">
                Last activity {editing.lastActivity} · <StatusBadge status={editing.stage} />
              </div>
              <div>
                <div className="font-semibold mb-1">Follow-up tasks</div>
                {tasks
                  .filter((t) => t.related === editing.company)
                  .map((t) => (
                    <div key={t.id} className="flex justify-between gap-2 py-0.5">
                      <span className="truncate">{t.title}</span>
                      <span className="text-muted-foreground whitespace-nowrap">
                        {t.dueDate} · {effectiveStatus(t)}
                      </span>
                    </div>
                  ))}
                {!tasks.some((t) => t.related === editing.company) && (
                  <div className="text-muted-foreground">No tasks yet.</div>
                )}
              </div>
              <div>
                <div className="font-semibold mb-1">Calls & activity</div>
                {acts
                  .filter((a) => a.contactName === editing.name)
                  .map((a) => (
                    <div key={a.id} className="flex justify-between gap-2 py-0.5">
                      <span className="truncate">
                        {a.kind} · {a.notes}
                      </span>
                      <span className="text-muted-foreground whitespace-nowrap">
                        {a.date} · {a.outcome}
                      </span>
                    </div>
                  ))}
                {!acts.some((a) => a.contactName === editing.name) && (
                  <div className="text-muted-foreground">No activity yet.</div>
                )}
              </div>
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
