import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import {
  BadgeCheck,
  Bell,
  BellRing,
  CheckCheck,
  Clock,
  CreditCard,
  Eye,
  FileText,
  IndianRupee,
  KeyRound,
  LifeBuoy,
  Puzzle,
  Receipt,
  RefreshCw,
  Rocket,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  FileBarChart2,
  Mail,
  Lock,
} from "lucide-react";
import {
  MEMBERSHIP_ROLE_MAP,
  ROLE_ACTIONS,
  USER_ROLES,
  account,
  dashboardDataFor,
  subscription,
  userActivities,
  userAddons,
  userNotifications,
  type QuickActionKey,
  type UserRole,
} from "@/lib/user-dashboard-data";

export const Route = createFileRoute("/app/my-dashboard")({
  head: () => ({
    meta: [
      { title: "My Dashboard — GoBill ERP" },
      {
        name: "description",
        content:
          "Your subscription, license, invoices, payments, add-ons and notifications in one place.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UserDashboard,
});

const ACTIONS: Record<
  QuickActionKey,
  { label: string; hint: string; icon: React.ComponentType<{ className?: string }>; to?: string }
> = {
  "create-invoice": {
    label: "Create Invoice",
    hint: "GST / Non-GST",
    icon: Receipt,
    to: "/app/sales",
  },
  "create-estimate": {
    label: "Create Estimate",
    hint: "Quotation",
    icon: FileText,
    to: "/app/sales",
  },
  "add-customer": {
    label: "Add Customer",
    hint: "B2B / Retail",
    icon: UserPlus,
    to: "/app/customers",
  },
  "view-reports": {
    label: "View Reports",
    hint: "Sales / GST",
    icon: FileBarChart2,
    to: "/app/reports",
  },
  "make-payment": { label: "Make Payment", hint: "Settle dues", icon: Wallet, to: "/app/accounts" },
  "request-addon": { label: "Request Add-on", hint: "Extra modules", icon: Puzzle },
  "contact-support": { label: "Contact Support", hint: "24×7 helpdesk", icon: LifeBuoy },
};

const activityIcon = {
  invoice: Receipt,
  estimate: FileText,
  payment: IndianRupee,
  license: KeyRound,
  addon: Puzzle,
  subscription: Rocket,
} as const;

function UserDashboard() {
  const { profile, company, memberships } = useAuth();
  const navigate = useNavigate();

  const authRole = MEMBERSHIP_ROLE_MAP[memberships[0]?.role ?? "owner"] ?? "Admin";
  const [role, setRole] = useState<UserRole>(authRole);
  const [notifs, setNotifs] = useState(userNotifications);
  const [addons, setAddons] = useState(userAddons);

  const { invoices, payments, summary } = useMemo(() => dashboardDataFor(role), [role]);
  const allowed = ROLE_ACTIONS[role];
  const unread = notifs.filter((n) => !n.read).length;
  const isAdmin = role === "Admin";

  const user = {
    ...account,
    userName: profile?.full_name ?? account.userName,
    email: profile?.email ?? account.email,
    mobile: profile?.phone ?? account.mobile,
    companyName: company?.name ?? account.companyName,
    role,
  };

  const validityPct = Math.max(
    0,
    Math.min(
      100,
      ((subscription.totalDays - subscription.daysRemaining) / subscription.totalDays) * 100,
    ),
  );

  const runAction = (key: QuickActionKey) => {
    const a = ACTIONS[key];
    if (a.to) {
      navigate({ to: a.to });
      return;
    }
    if (key === "request-addon") {
      toast.success("Add-on request submitted for review (demo)");
      return;
    }
    toast.success("Support request raised — our team will call you back (demo)");
  };

  const requestAddon = (name: string) => {
    setAddons((prev) =>
      prev.map((a) =>
        a.name === name ? { ...a, state: "Requested", requestStatus: "Pending" } : a,
      ),
    );
    toast.success(`Requested “${name}” — status: Pending`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Dashboard"
        subtitle={`${user.companyName} · ${role} account overview`}
        actions={
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="rounded-full h-10 gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  Viewing as {role}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-2xl w-52">
                <DropdownMenuLabel>Role preview (demo)</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {USER_ROLES.map((r) => (
                  <DropdownMenuItem key={r} onClick={() => setRole(r)}>
                    {r}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              onClick={() => navigate({ to: "/app/license" })}
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
            >
              <KeyRound className="h-4 w-4" />
              View License
            </Button>
          </div>
        }
      />

      {/* Overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active Subscription", value: subscription.plan },
          { label: "License Status", value: subscription.licenseStatus },
          { label: "Plan Validity", value: subscription.expiryDate },
          {
            label: "Remaining Validity",
            value: `${subscription.daysRemaining} days`,
            trend: "down" as const,
          },
          { label: "Recent Invoices", value: String(invoices.length) },
          { label: "Pending Payments", value: summary.pending, trend: "down" as const },
          { label: "Total Transactions", value: String(summary.totalTransactions) },
          {
            label: "Active Add-ons",
            value: String(addons.filter((a) => a.state === "Active").length),
          },
        ].map((c, i) => (
          <KpiCard key={c.label} label={c.label} value={c.value} trend={c.trend ?? "up"} i={i} />
        ))}
      </div>

      {/* Subscription & license */}
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="lg:col-span-2 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-primary" />
                Subscription & License
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {subscription.amount} · {subscription.seatsUsed}/{subscription.seats} seats used
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-9 gap-1.5"
                onClick={() => navigate({ to: "/app/license" })}
              >
                <Eye className="h-4 w-4" />
                View License
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-9 gap-1.5"
                onClick={() => toast.success("Renewal request sent (demo)")}
              >
                <RefreshCw className="h-4 w-4" />
                Renew
              </Button>
              <Button
                size="sm"
                className="rounded-full h-9 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
                onClick={() => toast.success("Upgrade enquiry raised (demo)")}
              >
                <Rocket className="h-4 w-4" />
                Upgrade Plan
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full h-9"
                onClick={() => navigate({ to: "/app/admin/tariffs" })}
              >
                Plan Details
              </Button>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {[
              ["Current Plan", subscription.plan],
              ["License Key", subscription.licenseKey],
              ["License Status", subscription.licenseStatus],
              ["Activation Date", subscription.activationDate],
              ["Expiry Date", subscription.expiryDate],
              ["Renewal Status", subscription.renewalStatus],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl border bg-muted/30 p-3">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
                <div className="text-sm font-semibold mt-1 break-words">{v}</div>
              </div>
            ))}
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-muted-foreground">Validity used</span>
              <span className="font-medium">{subscription.daysRemaining} days remaining</span>
            </div>
            <Progress value={validityPct} className="h-2" />
          </div>
        </DataCard>

        {/* Profile & account */}
        <DataCard className="p-5 space-y-4">
          <div className="text-sm font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Profile & Account
          </div>
          <div className="space-y-2 text-sm">
            {[
              ["User Name", user.userName],
              ["Company", user.companyName],
              ["Email", user.email],
              ["Mobile", user.mobile],
              ["Role", user.role],
              ["Branch", user.branch],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground text-xs">{k}</span>
                <span className="font-medium truncate">{v}</span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground text-xs">Account Status</span>
              <StatusBadge status={user.status} />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full h-9 flex-1 gap-1.5"
              onClick={() => navigate({ to: "/app/profile" })}
            >
              <Mail className="h-4 w-4" />
              Edit Profile
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full h-9 flex-1 gap-1.5"
              onClick={() => navigate({ to: "/app/profile" })}
            >
              <Lock className="h-4 w-4" />
              Password
            </Button>
          </div>
        </DataCard>
      </div>

      {/* Quick actions */}
      <div>
        <div className="text-sm font-semibold mb-2">Quick Actions</div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {allowed.map((key, i) => {
            const a = ACTIONS[key];
            return (
              <motion.button
                key={key}
                onClick={() => runAction(key)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="text-left rounded-3xl border p-4 bg-card hover:shadow-glow hover:-translate-y-0.5 transition group"
              >
                <div className="h-10 w-10 rounded-xl bg-gradient-primary text-primary-foreground grid place-items-center shadow-glow group-hover:scale-105 transition">
                  <a.icon className="h-5 w-5" />
                </div>
                <div className="mt-3 font-semibold text-sm">{a.label}</div>
                <div className="text-xs text-muted-foreground">{a.hint}</div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Payment summary */}
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                Payments & Outstanding
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Next payment due on {summary.nextDueDate}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full h-9"
              onClick={() => navigate({ to: "/app/accounts" })}
            >
              View All
            </Button>
          </div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-4">
            {[
              ["Total Paid", summary.totalPaid, "text-success"],
              ["Pending", summary.pending, "text-warning"],
              ["Overdue", summary.overdue, "text-destructive"],
              ["Next Due", summary.nextDueDate, "text-foreground"],
            ].map(([k, v, tone]) => (
              <div key={k} className="rounded-2xl border bg-muted/30 p-3">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
                <div className={`text-lg font-extrabold mt-1 ${tone}`}>{v}</div>
              </div>
            ))}
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment</TableHead>
                <TableHead>Against</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.id}</TableCell>
                  <TableCell className="text-muted-foreground">{p.against}</TableCell>
                  <TableCell>{p.mode}</TableCell>
                  <TableCell className="text-muted-foreground">{p.date}</TableCell>
                  <TableCell className="text-right font-semibold">{p.amount}</TableCell>
                  <TableCell>
                    <StatusBadge
                      status={
                        p.status === "Success"
                          ? "Paid"
                          : p.status === "Failed"
                            ? "Overdue"
                            : "Pending"
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        {/* Notifications */}
        <DataCard className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold flex items-center gap-2">
              <BellRing className="h-4 w-4 text-primary" />
              Notifications
              {unread > 0 && (
                <Badge className="rounded-full bg-primary/15 text-primary">{unread}</Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full h-8 gap-1.5"
              onClick={() => {
                setNotifs((p) => p.map((n) => ({ ...n, read: true })));
                toast.success("All notifications marked as read");
              }}
            >
              <CheckCheck className="h-4 w-4" />
              All read
            </Button>
          </div>
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {notifs.map((n) => (
              <button
                key={n.id}
                onClick={() =>
                  setNotifs((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
                }
                className={`w-full text-left rounded-2xl border p-3 hover:bg-accent/40 transition ${n.read ? "opacity-60" : ""}`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`h-8 w-8 rounded-xl grid place-items-center shrink-0 ${n.tone === "warning" ? "bg-warning/15 text-warning" : n.tone === "success" ? "bg-success/15 text-success" : "bg-primary/15 text-primary"}`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      {n.category}
                    </div>
                    <div className="text-sm font-medium leading-snug">{n.title}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{n.time}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            className="rounded-full h-9 w-full mt-3"
            onClick={() => navigate({ to: "/app/notifications" })}
          >
            View All Notifications
          </Button>
        </DataCard>
      </div>

      {/* Invoices + activity */}
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <Receipt className="h-4 w-4 text-primary" />
                Recent Invoices
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Latest billing activity for your account
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full h-9"
              onClick={() => navigate({ to: "/app/sales" })}
            >
              View All
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice No.</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => (
                <TableRow
                  key={inv.id}
                  className="cursor-pointer"
                  onClick={() => navigate({ to: "/app/sales" })}
                >
                  <TableCell className="font-medium">{inv.id}</TableCell>
                  <TableCell className="truncate max-w-[220px]">{inv.customer}</TableCell>
                  <TableCell className="text-right font-semibold">{inv.amount}</TableCell>
                  <TableCell>
                    <StatusBadge
                      status={
                        inv.status === "Unpaid"
                          ? "Pending"
                          : inv.status === "Partial"
                            ? "Scheduled"
                            : inv.status
                      }
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{inv.date}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        <DataCard className="p-5">
          <div className="text-sm font-semibold flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-primary" />
            Recent Activity
          </div>
          <ul className="space-y-3">
            {userActivities.map((a, i) => {
              const Icon = activityIcon[a.kind];
              return (
                <li key={i} className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded-xl bg-muted grid place-items-center shrink-0">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm leading-snug">{a.text}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{a.time}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </DataCard>
      </div>

      {/* Add-ons */}
      <DataCard className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-sm font-semibold flex items-center gap-2">
              <Puzzle className="h-4 w-4 text-primary" />
              Add-on Overview
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {addons.filter((a) => a.state === "Active").length} active ·{" "}
              {addons.filter((a) => a.state === "Available").length} available ·{" "}
              {addons.filter((a) => a.state === "Requested").length} requested
            </div>
          </div>
          {isAdmin && (
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full h-9"
              onClick={() => navigate({ to: "/app/admin/addons" })}
            >
              Manage Add-ons
            </Button>
          )}
        </div>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {addons.map((a) => (
            <div key={a.name} className="rounded-2xl border p-4 bg-card space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-sm">{a.name}</div>
                <StatusBadge
                  status={
                    a.state === "Requested" ? "Pending" : a.state === "Active" ? "Active" : "Draft"
                  }
                />
              </div>
              <div className="text-xs text-muted-foreground">{a.detail}</div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{a.category}</span>
                <span className="font-medium">{a.price}</span>
              </div>
              {a.state === "Requested" && (
                <div className="text-[11px] text-muted-foreground">
                  Request status:{" "}
                  <span className="font-medium text-foreground">{a.requestStatus}</span>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full h-8 flex-1"
                  onClick={() => toast.info(`${a.name} — ${a.detail}`)}
                >
                  View
                </Button>
                {a.state === "Available" && allowed.includes("request-addon") && (
                  <Button
                    size="sm"
                    className="rounded-full h-8 flex-1 bg-gradient-primary text-primary-foreground"
                    onClick={() => requestAddon(a.name)}
                  >
                    Request
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </DataCard>
    </div>
  );
}
