/**
 * Referral → Backup & Tariff tracking (/dashboard/referral/backup-tariff)
 *
 * Referral-facing visibility only: backup health and plan validity of referred
 * customers. This is NOT an admin backup management console — no backup can be
 * configured, triggered or restored from here.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { DataCard, ExportMenu, KpiCard, PageHeader } from "@/components/app/parts";
import { EmptyState, Field, RefBadge } from "@/components/referral/parts";
import {
  referralBackupTariff,
  referralPortalMetrics,
  type ReferralBackupTariffRow,
} from "@/lib/referral-portal-data";

export const Route = createFileRoute("/dashboard/referral/backup-tariff")({
  head: () => ({
    meta: [
      { title: "Backup & Tariff Tracking — GoBill Referral" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReferralBackupTariffPage,
});

const VALIDITY = ["All", "Active", "Expiring Soon", "Expired"] as const;
const BACKUP = ["All", "Healthy", "Delayed", "Failed", "Not Configured"] as const;

function ReferralBackupTariffPage() {
  const [q, setQ] = useState("");
  const [validity, setValidity] = useState<string>("All");
  const [backup, setBackup] = useState<string>("All");
  const [view, setView] = useState<ReferralBackupTariffRow | null>(null);

  const m = referralPortalMetrics();

  const rows = useMemo(
    () =>
      referralBackupTariff.filter((r) => {
        const hit = `${r.customer} ${r.plan}`.toLowerCase().includes(q.trim().toLowerCase());
        return (
          hit &&
          (validity === "All" || r.validity === validity) &&
          (backup === "All" || r.backupStatus === backup)
        );
      }),
    [q, validity, backup],
  );

  return (
    <div>
      <PageHeader
        title="Backup & Tariff Tracking"
        subtitle="Plan validity and backup health for the customers you referred."
        actions={
          <ExportMenu
            name="Referral backup and tariff"
            rows={() =>
              rows.map((r) => ({
                Customer: r.customer,
                Plan: r.plan,
                Start: r.planStart,
                Expiry: r.planExpiry,
                Validity: r.validity,
                Backup: r.backupStatus,
                "Last Backup": r.lastBackup,
                Size: r.backupSize,
              }))
            }
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <KpiCard label="Tracked Customers" value={String(referralBackupTariff.length)} i={0} />
        <KpiCard label="Expiring Soon" value={String(m.expiringPlans)} i={1} />
        <KpiCard label="Expired Plans" value={String(m.expiredPlans)} i={2} />
        <KpiCard label="Backup Alerts" value={String(m.backupIssues)} i={3} />
      </div>

      <DataCard>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search customer or plan…"
            className="h-10 rounded-xl max-w-xs"
          />
          <Select value={validity} onValueChange={setValidity}>
            <SelectTrigger className="h-10 rounded-xl w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VALIDITY.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={backup} onValueChange={setBackup}>
            <SelectTrigger className="h-10 rounded-xl w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BACKUP.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No matching records" hint="Adjust the search or filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[840px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground border-b">
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Expiry</th>
                  <th className="py-2 pr-3">Validity</th>
                  <th className="py-2 pr-3">Backup Mode</th>
                  <th className="py-2 pr-3">Last Backup</th>
                  <th className="py-2 pr-3">Backup</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-2.5 pr-3 font-medium">{r.customer}</td>
                    <td className="py-2.5 pr-3">{r.plan}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{r.planExpiry}</td>
                    <td className="py-2.5 pr-3">
                      <RefBadge status={r.validity} />
                    </td>
                    <td className="py-2.5 pr-3">{r.backupMode}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{r.lastBackup}</td>
                    <td className="py-2.5 pr-3">
                      <RefBadge status={r.backupStatus} />
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setView(r)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataCard>

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>{view?.customer}</DialogTitle>
            <DialogDescription>Plan validity and backup status (view only).</DialogDescription>
          </DialogHeader>
          {view && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field k="Plan" v={view.plan} />
              <Field k="Validity" v={<RefBadge status={view.validity} />} />
              <Field k="Plan Start" v={view.planStart} />
              <Field k="Plan Expiry" v={view.planExpiry} />
              <Field k="Backup Mode" v={view.backupMode} />
              <Field k="Backup Status" v={<RefBadge status={view.backupStatus} />} />
              <Field k="Last Backup" v={view.lastBackup} />
              <Field k="Backup Size" v={view.backupSize} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setView(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
