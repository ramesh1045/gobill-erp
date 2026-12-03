import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { StaffTable, td, staffMeta } from "@/components/staff/parts";
import {
  effectiveStatus,
  useStaffActivities,
  useStaffLeads,
  useStaffTasks,
} from "@/lib/staff-store";
import { inr, staffProfile } from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff/")({
  head: () => staffMeta("Dashboard", "Your assigned leads, follow-ups, tasks and deals."),
  component: StaffHome,
});

function StaffHome() {
  const { rows: leads } = useStaffLeads();
  const { rows: tasks } = useStaffTasks();
  const { rows: acts } = useStaffActivities();

  const k = useMemo(() => {
    const open = tasks
      .map((t) => ({ ...t, status: effectiveStatus(t) }))
      .filter((t) => t.status !== "Completed");
    return {
      leads: leads.length,
      followUps: open.filter((t) => t.kind !== "Support Ticket").length,
      open: open.length,
      deals: leads.filter((l) => l.stage === "Negotiation"),
      pending: open
        .filter((t) => t.status === "Overdue" || t.priority === "High")
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 6),
      recent: [...acts]
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
        .slice(0, 6),
    };
  }, [leads, tasks, acts]);

  return (
    <div>
      <PageHeader
        title={`Welcome, ${staffProfile.name.split(" ")[0]}`}
        subtitle={`${staffProfile.role} · ${staffProfile.branch}`}
        actions={
          <Button asChild className="rounded-full bg-gradient-primary text-primary-foreground">
            <Link to="/dashboard/staff/call-logs">Log activity</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Link
          to="/dashboard/staff/leads"
          className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <KpiCard i={0} label="Assigned Leads" value={String(k.leads)} />
        </Link>
        <Link
          to="/dashboard/staff/follow-ups"
          className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <KpiCard i={1} label="Active Follow-ups" value={String(k.followUps)} />
        </Link>
        <Link
          to="/dashboard/staff/follow-ups"
          className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <KpiCard i={2} label="Open Tasks" value={String(k.open)} />
        </Link>
        <Link
          to="/dashboard/staff/deals"
          className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <KpiCard
            i={3}
            label="Deals in Progress"
            value={`${k.deals.length} · ${inr(k.deals.reduce((s, d) => s + d.dealValue, 0))}`}
          />
        </Link>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <DataCard>
          <div className="p-5 font-semibold">Pending Actions</div>
          <StaffTable head={["Task", "Customer", "Due", "Status"]} empty={!k.pending.length}>
            {k.pending.map((t) => (
              <tr key={t.id}>
                <td className={td}>{t.title}</td>
                <td className={td}>{t.related}</td>
                <td className={td}>
                  {t.dueDate} {t.dueTime}
                </td>
                <td className={td}>
                  <StatusBadge status={t.status} />
                </td>
              </tr>
            ))}
          </StaffTable>
        </DataCard>
        <DataCard>
          <div className="p-5 font-semibold">Recent Activity</div>
          <StaffTable head={["Type", "Contact", "When", "Outcome"]} empty={!k.recent.length}>
            {k.recent.map((a) => (
              <tr key={a.id}>
                <td className={td}>{a.kind}</td>
                <td className={td}>{a.contactName}</td>
                <td className={td}>
                  {a.date} {a.time}
                </td>
                <td className={td}>
                  <StatusBadge status={a.outcome} />
                </td>
              </tr>
            ))}
          </StaffTable>
        </DataCard>
      </div>
    </div>
  );
}
