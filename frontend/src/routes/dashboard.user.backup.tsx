import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { userBackup } from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/backup")({
  head: () => ({
    meta: [
      { title: "Backup Status — GoBill ERP" },
      {
        name: "description",
        content: "Backup health, schedule and restore points for your company data.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserBackupPage,
});

function UserBackupPage() {
  const details: Array<[string, string]> = [
    ["Destination", userBackup.destination],
    ["Schedule", userBackup.frequency],
    ["Retention", userBackup.retention],
    ["Next backup", userBackup.nextBackupAt],
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Backup Status" subtitle="Backups of your company data only." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="Backup Health"
          value={userBackup.status}
          delta="last 30 days"
          trend={userBackup.status === "Healthy" ? "up" : "down"}
        />
        <KpiCard
          i={1}
          label="Last Backup"
          value={userBackup.lastBackupAt}
          delta={userBackup.lastBackupSize}
        />
        <KpiCard
          i={2}
          label="Restore Points"
          value={String(userBackup.restorePoints)}
          delta={userBackup.retention}
        />
        <KpiCard
          i={3}
          label="Next Backup"
          value={userBackup.nextBackupAt}
          delta={userBackup.frequency}
        />
      </div>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-4">Backup configuration</div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {details.map(([label, value]) => (
            <div key={label}>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
              <div className="mt-0.5 text-sm font-medium">{value}</div>
            </div>
          ))}
        </div>
      </DataCard>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Recent backups</div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Result</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {userBackup.history.map((h) => (
              <TableRow key={h.date}>
                <TableCell className="font-medium">{h.date}</TableCell>
                <TableCell className="text-muted-foreground">{h.size}</TableCell>
                <TableCell>
                  <StatusBadge status={h.result} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}
