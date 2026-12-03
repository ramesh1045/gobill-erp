import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { StaffTable, td, staffMeta } from "@/components/staff/parts";
import { staffAttendance, staffMonthlyAttendance as m } from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff/attendance")({
  head: () => staffMeta("Attendance", "Your check-in, check-out and monthly attendance."),
  component: AttendancePage,
});

function AttendancePage() {
  return (
    <div>
      <PageHeader
        title="Attendance"
        subtitle={`${m.month} · sample records — check-in/out is not connected to an attendance system yet`}
        exportRows={() =>
          staffAttendance.map((a) => ({
            Date: a.date,
            In: a.checkIn,
            Out: a.checkOut,
            Hours: a.hours,
            Status: a.status,
          }))
        }
        actions={<span />}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard i={0} label="Present" value={`${m.present} / ${m.workingDays}`} />
        <KpiCard i={1} label="Half days" value={String(m.halfDays)} />
        <KpiCard i={2} label="Leaves" value={String(m.leaves)} />
        <KpiCard i={3} label="Total hours" value={String(m.totalHours)} />
      </div>
      <DataCard>
        <StaffTable head={["Date", "Check-in", "Check-out", "Hours", "Status"]}>
          {staffAttendance.map((a) => (
            <tr key={a.date}>
              <td className={td}>{a.date}</td>
              <td className={td}>{a.checkIn}</td>
              <td className={td}>{a.checkOut}</td>
              <td className={td}>{a.hours || "—"}</td>
              <td className={td}>
                <StatusBadge status={a.status} />
              </td>
            </tr>
          ))}
        </StaffTable>
      </DataCard>
    </div>
  );
}
