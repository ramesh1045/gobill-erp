import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { StaffTable, td, staffMeta } from "@/components/staff/parts";
import { useStaffActivities, useStaffLeads, useStaffTasks } from "@/lib/staff-store";
import { inr, staffMonthly } from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff/performance")({
  head: () => staffMeta("Performance", "Your conversion, task completion and monthly performance."),
  component: PerformancePage,
});

function PerformancePage() {
  const { rows: leads } = useStaffLeads();
  const { rows: tasks } = useStaffTasks();
  const { rows: acts } = useStaffActivities();
  const won = leads.filter((l) => l.stage === "Closed Won").length;
  const conv = leads.length ? Math.round((won / leads.length) * 100) : 0;
  const done = tasks.length
    ? Math.round((tasks.filter((t) => t.status === "Completed").length / tasks.length) * 100)
    : 0;
  const max = Math.max(...staffMonthly.map((x) => x.value));
  return (
    <div>
      <PageHeader
        title="Performance"
        subtitle="Your own sales and activity performance"
        actions={<span />}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard i={0} label="Conversion rate" value={`${conv}%`} />
        <KpiCard i={1} label="Task completion" value={`${done}%`} />
        <KpiCard i={2} label="Activities logged" value={String(acts.length)} />
        <KpiCard i={3} label="Deals won" value={String(won)} />
      </div>
      <DataCard>
        <div className="px-5 pt-4 text-xs text-muted-foreground">
          Monthly history below is sample data; the cards above are calculated from your saved
          leads, tasks and activity.
        </div>
        <StaffTable head={["Month", "Leads", "Converted", "Calls", "Follow-ups", "Value", ""]}>
          {staffMonthly.map((x) => (
            <tr key={x.month}>
              <td className={td}>{x.month}</td>
              <td className={td}>{x.leads}</td>
              <td className={td}>{x.converted}</td>
              <td className={td}>{x.calls}</td>
              <td className={td}>{x.followUps}</td>
              <td className={td}>{inr(x.value)}</td>
              <td className="px-4 py-3 w-48">
                <div className="h-2 rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-gradient-primary"
                    style={{ width: `${(x.value / max) * 100}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </StaffTable>
      </DataCard>
    </div>
  );
}
