import { useMemo } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { RefBadge } from "@/components/referral/parts";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Landmark,
  Lightbulb,
  PackagePlus,
  DatabaseBackup,
  Percent,
  UserCircle2,
  ArrowRight,
} from "lucide-react";
import {
  inr,
  referralCommissions,
  referralCustomers,
  referralMetrics,
  referralProfile,
} from "@/lib/referral-dashboard-data";
import { referralPortalMetrics } from "@/lib/referral-portal-data";

export const Route = createFileRoute("/dashboard/referral/")({
  head: () => ({
    meta: [
      { title: "Referral Dashboard — GoBill ERP" },
      {
        name: "description",
        content: "Referral partner summary of referred customers, commission status and requests.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReferralHome,
});

const quickLinks = [
  { to: "/dashboard/referral/profile", label: "Profile & Link", icon: UserCircle2 },
  { to: "/dashboard/referral/bank-details", label: "Bank Details", icon: Landmark },
  { to: "/dashboard/referral/commissions", label: "Commission Status", icon: Percent },
  { to: "/dashboard/referral/feature-requests", label: "Feature Requests", icon: Lightbulb },
  { to: "/dashboard/referral/addon-requests", label: "Add-on Requests", icon: PackagePlus },
  { to: "/dashboard/referral/backup-tariff", label: "Backup & Tariff", icon: DatabaseBackup },
];

function ReferralHome() {
  const m = useMemo(() => referralMetrics(), []);
  const p = useMemo(() => referralPortalMetrics(), []);
  const recentCustomers = referralCustomers.slice(-5).reverse();
  const recentCommissions = referralCommissions.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referral Dashboard"
        subtitle={`${referralProfile.name} · ${referralProfile.code} · ${referralProfile.commissionRate}% commission`}
        actions={
          <Button asChild className="rounded-full h-10">
            <Link to="/dashboard/referral/profile">
              Referral Link <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          i={0}
          label="Customers Referred"
          value={String(m.totalCustomers)}
          delta={`${m.activeCustomers} active`}
        />
        <KpiCard
          i={1}
          label="Pending Commission"
          value={inr(m.pendingCommission)}
          delta="awaiting approval"
          trend="down"
        />
        <KpiCard
          i={2}
          label="Approved Commission"
          value={inr(m.approvedCommission)}
          delta="ready for payout"
        />
        <KpiCard
          i={3}
          label="Paid Commission"
          value={inr(m.paidCommission)}
          delta={`${inr(m.totalPaidOut)} settled`}
        />
        <KpiCard
          i={4}
          label="Current Earnings"
          value={inr(m.availableBalance)}
          delta="approved + pending"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="Open Feature Requests"
          value={String(p.featurePending)}
          delta={`${p.featureTotal} total`}
        />
        <KpiCard
          i={1}
          label="Open Add-on Requests"
          value={String(p.addonPending)}
          delta={`${p.addonTotal} total`}
        />
        <KpiCard
          i={2}
          label="Expiring Plans"
          value={String(p.expiringPlans)}
          delta={`${p.expiredPlans} expired`}
          trend="down"
        />
        <KpiCard
          i={3}
          label="Backup Alerts"
          value={String(p.backupIssues)}
          delta="needs attention"
          trend="down"
        />
      </div>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Quick access</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((q) => (
            <Link
              key={q.to}
              to={q.to}
              className="flex items-center gap-3 rounded-2xl border bg-muted/30 p-3 hover:bg-muted/60 transition-colors"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
                <q.icon className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium flex-1 truncate">{q.label}</span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </DataCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <DataCard className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold">Recent referral activity</div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard/referral/backup-tariff">View all</Link>
            </Button>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead>License</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentCustomers.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      {c.name}
                      <div className="text-xs text-muted-foreground">{c.id}</div>
                    </TableCell>
                    <TableCell className="text-sm">{c.plan}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{c.registered}</TableCell>
                    <TableCell>
                      <RefBadge status={c.licenseStatus} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold">Recent commission activity</div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard/referral/commissions">View all</Link>
            </Button>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentCommissions.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs">{c.reference}</TableCell>
                    <TableCell className="text-sm">{c.customer}</TableCell>
                    <TableCell className="text-right font-medium">{inr(c.amount)}</TableCell>
                    <TableCell>
                      <RefBadge status={c.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DataCard>
      </div>
    </div>
  );
}
