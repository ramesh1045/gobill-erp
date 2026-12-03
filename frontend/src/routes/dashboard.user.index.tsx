/**
 * Customer dashboard home — /dashboard/user
 *
 * Tenant-scoped only: license, invoices, add-ons, tickets, backup and notices
 * for the signed-in customer's own company. No admin-wide, dealer, referral or
 * staff data is read here.
 */
import { useMemo } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Blocks,
  CreditCard,
  DatabaseBackup,
  Download,
  KeyRound,
  LifeBuoy,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  userAddonList,
  userBackup,
  userCompany,
  userDashboardMetrics,
  userInvoiceHistory,
  userLicense,
  userNotices,
  userTickets,
} from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/")({
  head: () => ({
    meta: [
      { title: "Customer Dashboard — GoBill ERP" },
      {
        name: "description",
        content:
          "Your GoBill licence, invoices, add-ons, support tickets and backup status in one place.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserHome,
});

const quickActions = [
  { to: "/dashboard/user/license", label: "View License", icon: KeyRound },
  { to: "/dashboard/user/subscription", label: "View Invoices", icon: ReceiptText },
  { to: "/dashboard/user/software", label: "Download Software", icon: Download },
  { to: "/dashboard/user/addons", label: "Browse Add-ons", icon: Blocks },
  { to: "/dashboard/user/support", label: "Raise Support Ticket", icon: LifeBuoy },
  { to: "/dashboard/user/backup", label: "View Backup Status", icon: DatabaseBackup },
] as const;

function UserHome() {
  const m = useMemo(() => userDashboardMetrics(), []);
  const recentInvoices = userInvoiceHistory.slice(0, 4);
  const activeAddons = userAddonList.filter((a) => a.state === "Active");
  const openTickets = userTickets.filter((t) => t.status !== "Resolved" && t.status !== "Closed");
  const usedDays = userLicense.totalDays - userLicense.daysRemaining;
  const usedPct = Math.round((usedDays / userLicense.totalDays) * 100);
  const expiringSoon = userLicense.daysRemaining <= 30;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${userCompany.owner.split(" ")[0]}`}
        subtitle={`${userCompany.name} · ${userCompany.code} · ${userLicense.plan}`}
        actions={
          <Button asChild className="rounded-full h-10">
            <Link to="/dashboard/user/license">
              View License <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
        }
      />

      {expiringSoon && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center rounded-2xl border border-destructive/30 bg-destructive/10 p-4">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          <div className="text-sm flex-1">
            <span className="font-semibold">License expiring soon.</span> Your {userLicense.plan}{" "}
            license expires on {userLicense.expiryDate} ({userLicense.daysRemaining} days left).
          </div>
          <Button asChild size="sm" className="rounded-xl">
            <Link to="/dashboard/user/subscription">Renew now</Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard i={0} label="License Status" value={m.licenseStatus} delta={userLicense.plan} />
        <KpiCard
          i={1}
          label="Days Until Expiry"
          value={`${m.daysRemaining} days`}
          delta={`Expires ${userLicense.expiryDate}`}
          trend={expiringSoon ? "down" : "up"}
        />
        <KpiCard
          i={2}
          label="Active Add-ons"
          value={String(m.activeAddons)}
          delta={`${m.requestedAddons} requested`}
        />
        <KpiCard
          i={3}
          label="Recent Invoices"
          value={String(userInvoiceHistory.length)}
          delta={`${m.pendingInvoices} unpaid`}
          trend={m.overdueInvoices > 0 ? "down" : "up"}
        />
        <KpiCard
          i={4}
          label="Open Support Tickets"
          value={String(m.openTickets)}
          delta={`${m.totalTickets} total`}
          trend={m.openTickets > 0 ? "down" : "up"}
        />
        <KpiCard i={5} label="Latest Backup" value={m.backupStatus} delta={m.lastBackupAt} />
      </div>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Quick actions</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((q) => (
            <Link
              key={q.label}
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

      <div className="grid gap-4 lg:grid-cols-3">
        <DataCard className="p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">Current license / plan overview</div>
            <div className="ml-auto">
              <StatusBadge status={userLicense.status} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <Field label="Plan" value={userLicense.plan} />
            <Field label="License key" value={userLicense.key} mono />
            <Field label="Billing" value={`${userLicense.billingCycle} · ${userLicense.amount}`} />
            <Field label="Auto-renew" value={userLicense.autoRenew ? "On" : "Off"} />
            <Field label="Activated" value={userLicense.activationDate} />
            <Field label="Expires" value={userLicense.expiryDate} />
            <Field label="Users" value={`${userLicense.seatsUsed} of ${userLicense.seats} seats`} />
            <Field label="Devices" value={`${userLicense.devices} of ${userLicense.deviceLimit}`} />
          </div>
          <div className="mt-5">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Licence period used</span>
              <span>
                {usedDays} of {userLicense.totalDays} days
              </span>
            </div>
            <Progress value={usedPct} className="h-2" />
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <DatabaseBackup className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">Latest backup</div>
            <div className="ml-auto">
              <StatusBadge status={userBackup.status} />
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <Field label="Last backup" value={userBackup.lastBackupAt} />
            <Field label="Size" value={userBackup.lastBackupSize} />
            <Field label="Destination" value={userBackup.destination} />
            <Field label="Next run" value={userBackup.nextBackupAt} />
          </div>
          <Button asChild variant="outline" className="w-full rounded-xl mt-4">
            <Link to="/dashboard/user/backup">View backup status</Link>
          </Button>
        </DataCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <DataCard className="p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <ReceiptText className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">Recent invoices</div>
            <Button asChild variant="ghost" size="sm" className="ml-auto rounded-xl">
              <Link to="/dashboard/user/subscription">View all</Link>
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentInvoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-medium">{inv.id}</TableCell>
                  <TableCell className="text-muted-foreground">{inv.description}</TableCell>
                  <TableCell className="text-muted-foreground">{inv.date}</TableCell>
                  <TableCell className="text-right">{inv.amount}</TableCell>
                  <TableCell>
                    <StatusBadge status={inv.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        <DataCard className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Blocks className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">Active add-ons</div>
            <Button asChild variant="ghost" size="sm" className="ml-auto rounded-xl">
              <Link to="/dashboard/user/addons">Browse</Link>
            </Button>
          </div>
          <ul className="space-y-3">
            {activeAddons.map((a) => (
              <li key={a.name} className="rounded-2xl border bg-muted/30 p-3">
                <div className="text-sm font-medium truncate">{a.name}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {a.category} · {a.price}
                </div>
              </li>
            ))}
          </ul>
        </DataCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DataCard className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <LifeBuoy className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">Open support tickets</div>
            <Button asChild variant="ghost" size="sm" className="ml-auto rounded-xl">
              <Link to="/dashboard/user/support">All tickets</Link>
            </Button>
          </div>
          <ul className="space-y-3">
            {openTickets.map((t) => (
              <li key={t.id} className="rounded-2xl border bg-muted/30 p-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate flex-1">{t.subject}</span>
                  <StatusBadge status={t.status} />
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {t.id} · {t.category} · {t.priority} priority · updated {t.lastUpdate}
                </div>
              </li>
            ))}
          </ul>
        </DataCard>

        <DataCard className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">Important notifications</div>
          </div>
          <ul className="space-y-3">
            {userNotices.map((n) => (
              <li key={n.id} className="flex gap-3 rounded-2xl border bg-muted/30 p-3">
                <span
                  className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                    n.tone === "warning"
                      ? "bg-destructive"
                      : n.tone === "success"
                        ? "bg-primary"
                        : "bg-muted-foreground"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm">{n.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {n.category} · {n.time}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </DataCard>
      </div>
    </div>
  );
}

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`mt-0.5 text-sm font-medium truncate ${mono ? "font-mono" : ""}`}>
        {value}
      </div>
    </div>
  );
}
