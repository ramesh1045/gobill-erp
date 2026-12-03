import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BadgeCheck,
  Bell,
  CalendarClock,
  CheckCheck,
  Copy,
  Eye,
  IndianRupee,
  Landmark,
  Link2,
  Percent,
  Plus,
  Search,
  Share2,
  Ticket,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  inr,
  referralBank,
  referralCommissions,
  referralCustomers,
  referralFollowUps,
  referralLedger,
  referralLink,
  referralMetrics,
  referralMonthly,
  referralNotifications,
  referralOffers,
  referralPayouts,
  referralPlanMix,
  referralProfile,
  type ReferralCustomer,
  type ReferralFollowUp,
} from "@/lib/referral-dashboard-data";

export const Route = createFileRoute("/app/referral-dashboard")({
  head: () => ({
    meta: [
      { title: "Referral Dashboard — GoBill ERP" },
      {
        name: "description",
        content:
          "Referral partner view of referred customers, commission, payouts, follow-ups, offers and performance.",
      },
      { property: "og:title", content: "Referral Dashboard — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Referral partner view of referred customers, commission, payouts, follow-ups, offers and performance.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReferralDashboard,
});

const uid = () => Math.random().toString(36).slice(2, 10);

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl border bg-muted/30 p-3">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="text-sm font-semibold mt-1 break-words">{v}</div>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  title,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div className="text-sm font-semibold flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        {title}
      </div>
      {action}
    </div>
  );
}

function ReferralDashboard() {
  const navigate = useNavigate();
  const m = useMemo(() => referralMetrics(), []);
  const planMix = useMemo(() => referralPlanMix(), []);

  const [customers] = useState<ReferralCustomer[]>(referralCustomers);
  const [followUps, setFollowUps] = useState<ReferralFollowUp[]>(referralFollowUps);
  const [notes, setNotes] = useState(referralNotifications);
  const [q, setQ] = useState("");

  const [viewCust, setViewCust] = useState<ReferralCustomer | null>(null);
  const [payoutDialog, setPayoutDialog] = useState(false);
  const [bankDialog, setBankDialog] = useState(false);
  const [fuDialog, setFuDialog] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    amount: String(m.availableBalance),
    method: "Bank Transfer",
  });
  const [fuForm, setFuForm] = useState({ customer: "", date: "", type: "Call", remarks: "" });

  const link = referralLink(referralProfile.code);
  const filtered = customers.filter(
    (c) =>
      !q.trim() ||
      `${c.name} ${c.id} ${c.plan} ${c.mobile}`.toLowerCase().includes(q.toLowerCase()),
  );

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Copy failed");
    }
  };

  const share = () => {
    const text = `Sign up on GoBill ERP using my referral code ${referralProfile.code}: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const unread = notes.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referral Dashboard"
        subtitle={`${referralProfile.name} · ${referralProfile.code} · ${referralProfile.branch}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => copy(referralProfile.code, "Referral code")}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Code
            </Button>
            <Button onClick={() => setPayoutDialog(true)}>
              <Wallet className="h-4 w-4 mr-2" />
              Request Payout
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="Total Referred Customers"
          value={String(m.totalCustomers)}
          delta={`${m.activeCustomers} active`}
        />
        <KpiCard
          i={1}
          label="Total Commission Earned"
          value={inr(m.totalCommission)}
          delta={`${referralProfile.commissionRate}% rate`}
        />
        <KpiCard
          i={2}
          label="Pending Commission"
          value={inr(m.pendingCommission)}
          delta="awaiting approval"
          trend="down"
        />
        <KpiCard
          i={3}
          label="Paid Commission"
          value={inr(m.paidCommission)}
          delta={`${inr(m.totalPaidOut)} paid out`}
        />
        <KpiCard
          i={4}
          label="Available Balance"
          value={inr(m.availableBalance)}
          delta={`${inr(m.pendingPayout)} in payout`}
        />
        <KpiCard
          i={5}
          label="This Month Referrals"
          value={String(m.monthReferrals)}
          delta="Aug 2026"
        />
        <KpiCard
          i={6}
          label="Conversion Rate"
          value={`${m.conversionRate}%`}
          delta={`${m.codeUses} code uses`}
        />
        <KpiCard
          i={7}
          label="Pending Follow-ups"
          value={String(followUps.filter((f) => f.status !== "Completed").length)}
          delta="action needed"
          trend="down"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <DataCard className="p-5 lg:col-span-2">
          <SectionTitle
            icon={Link2}
            title="Referral Code & Sharing"
            action={
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => copy(link, "Referral link")}>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Link
                </Button>
                <Button size="sm" onClick={share}>
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
              </div>
            }
          />
          <div className="rounded-2xl border bg-muted/30 p-4">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Your referral code
            </div>
            <div className="text-2xl font-extrabold tracking-tight mt-1">
              {referralProfile.code}
            </div>
            <div className="text-xs text-muted-foreground mt-2 break-all">{link}</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 mt-3">
            <Field k="Code Uses" v={String(m.codeUses)} />
            <Field k="Successful Conversions" v={String(m.activeCustomers)} />
            <Field k="Commission Rate" v={`${referralProfile.commissionRate}%`} />
          </div>
        </DataCard>

        <DataCard className="p-5">
          <SectionTitle icon={BadgeCheck} title="Partner Profile" />
          <div className="grid gap-3">
            <Field k="Name" v={referralProfile.name} />
            <Field k="Email" v={referralProfile.email} />
            <Field k="Mobile" v={referralProfile.mobile} />
            <Field k="Assigned Dealer" v={referralProfile.assignedDealer} />
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Status</span>
              <StatusBadge status={referralProfile.status} />
              <span className="text-muted-foreground ml-auto">Joined {referralProfile.joined}</span>
            </div>
          </div>
        </DataCard>
      </div>

      <DataCard className="p-5">
        <SectionTitle
          icon={Landmark}
          title="Bank & Payout Details"
          action={
            <Button size="sm" variant="outline" onClick={() => setBankDialog(true)}>
              View / Update
            </Button>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field k="Account Name" v={referralBank.accountName} />
          <Field k="Bank" v={`${referralBank.bankName} · ${referralBank.branch}`} />
          <Field k="Account No." v={referralBank.accountNumber} />
          <Field k="UPI / KYC" v={`${referralBank.upi} · ${referralBank.kycStatus}`} />
        </div>
      </DataCard>

      <Tabs defaultValue="customers">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="commission">Commission</TabsTrigger>
          <TabsTrigger value="payouts">Payouts</TabsTrigger>
          <TabsTrigger value="followups">Follow-ups</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="offers">Offers</TabsTrigger>
          <TabsTrigger value="notifications">
            Notifications{unread ? ` (${unread})` : ""}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={Users}
              title="Referred Customers"
              action={
                <div className="relative w-56">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="Search customers"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
              }
            />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Mobile</TableHead>
                    <TableHead>Registered</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>License</TableHead>
                    <TableHead>Subscription</TableHead>
                    <TableHead className="text-right">Txn Amount</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">
                        {c.name}
                        <div className="text-xs text-muted-foreground">{c.id}</div>
                      </TableCell>
                      <TableCell>{c.mobile}</TableCell>
                      <TableCell>{c.registered}</TableCell>
                      <TableCell>{c.plan}</TableCell>
                      <TableCell>
                        <StatusBadge status={c.licenseStatus} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={c.subscription} />
                      </TableCell>
                      <TableCell className="text-right">{inr(c.txnAmount)}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {inr(c.commission)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" onClick={() => setViewCust(c)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        <TabsContent value="commission" className="mt-4 space-y-4">
          <DataCard className="p-5">
            <SectionTitle icon={Percent} title="Commission Tracking" />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reference</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Txn Amount</TableHead>
                    <TableHead className="text-right">%</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referralCommissions.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.reference}</TableCell>
                      <TableCell>{c.customer}</TableCell>
                      <TableCell className="text-right">{inr(c.txnAmount)}</TableCell>
                      <TableCell className="text-right">{c.pct}%</TableCell>
                      <TableCell className="text-right font-semibold">{inr(c.amount)}</TableCell>
                      <TableCell>
                        <StatusBadge status={c.status} />
                      </TableCell>
                      <TableCell>{c.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>

          <DataCard className="p-5">
            <SectionTitle icon={IndianRupee} title="Commission Ledger" />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Particulars</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referralLedger.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.date}</TableCell>
                      <TableCell>{r.particulars}</TableCell>
                      <TableCell className="text-right text-success">
                        {r.credit ? inr(r.credit) : "—"}
                      </TableCell>
                      <TableCell className="text-right text-destructive">
                        {r.debit ? inr(r.debit) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">{inr(r.balance)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        <TabsContent value="payouts" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={Wallet}
              title="Payout History"
              action={
                <Button size="sm" onClick={() => setPayoutDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Request Payout
                </Button>
              }
            />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payout ID</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead>Processed</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referralPayouts.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.id}</TableCell>
                      <TableCell className="text-right font-semibold">{inr(p.amount)}</TableCell>
                      <TableCell>{p.requested}</TableCell>
                      <TableCell>{p.processed}</TableCell>
                      <TableCell>{p.method}</TableCell>
                      <TableCell>{p.reference}</TableCell>
                      <TableCell>
                        <StatusBadge status={p.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        <TabsContent value="followups" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={CalendarClock}
              title="Follow-up Management"
              action={
                <Button size="sm" onClick={() => setFuDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Schedule Follow-up
                </Button>
              }
            />
            <div className="grid gap-4 lg:grid-cols-2">
              {(["Today", "Upcoming", "Overdue", "Completed"] as const).map((bucket) => (
                <div key={bucket} className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-semibold">{bucket}</div>
                    <Badge variant="secondary">
                      {followUps.filter((f) => f.bucket === bucket).length}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {followUps
                      .filter((f) => f.bucket === bucket)
                      .map((f) => (
                        <div key={f.id} className="rounded-xl bg-muted/30 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-sm font-medium">{f.customer}</div>
                            <Badge variant="outline">{f.type}</Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {f.date} · {f.remarks}
                          </div>
                          {f.status !== "Completed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-2"
                              onClick={() => {
                                setFollowUps((prev) =>
                                  prev.map((x) =>
                                    x.id === f.id
                                      ? { ...x, status: "Completed", bucket: "Completed" }
                                      : x,
                                  ),
                                );
                                toast.success("Follow-up marked complete");
                              }}
                            >
                              <CheckCheck className="h-4 w-4 mr-2" />
                              Mark Complete
                            </Button>
                          )}
                        </div>
                      ))}
                    {!followUps.some((f) => f.bucket === bucket) && (
                      <div className="text-xs text-muted-foreground">No follow-ups.</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </DataCard>
        </TabsContent>

        <TabsContent value="analytics" className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <DataCard className="p-5">
              <SectionTitle icon={TrendingUp} title="Monthly Referrals & Commission" />
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={referralMonthly}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="commission"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="referrals"
                      stroke="hsl(var(--muted-foreground))"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </DataCard>

            <DataCard className="p-5">
              <SectionTitle icon={Ticket} title="Plan Distribution" />
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={planMix}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="plan" fontSize={11} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </DataCard>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field k="Conversion Rate" v={`${m.conversionRate}%`} />
            <Field k="Active Customers" v={`${m.activeCustomers} of ${m.totalCustomers}`} />
            <Field k="Total Paid Out" v={inr(m.totalPaidOut)} />
          </div>
        </TabsContent>

        <TabsContent value="offers" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {referralOffers.map((o, i) => (
              <motion.div
                key={o.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <DataCard className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold">{o.name}</div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{o.reward}</div>
                  <div className="mt-3">
                    <Progress value={Math.min(100, Math.round((o.achieved / o.target) * 100))} />
                    <div className="text-xs text-muted-foreground mt-2">
                      {o.unit === "amount"
                        ? `${inr(o.achieved)} of ${inr(o.target)}`
                        : `${o.achieved} of ${o.target} customers`}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-3">{o.validity}</div>
                </DataCard>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={Bell}
              title="Notifications"
              action={
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setNotes((p) => p.map((n) => ({ ...n, read: true })))}
                  >
                    <CheckCheck className="h-4 w-4 mr-2" />
                    Mark all read
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate({ to: "/app/notification-center" })}
                  >
                    View all
                  </Button>
                </div>
              }
            />
            <div className="space-y-2">
              {notes.map((n) => (
                <button
                  key={n.id}
                  onClick={() =>
                    setNotes((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
                  }
                  className={`w-full text-left rounded-2xl border p-3 transition hover:bg-muted/40 ${n.read ? "opacity-70" : "bg-muted/20"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-medium">{n.title}</div>
                    {!n.read && <Badge>New</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {n.category} · {n.time}
                  </div>
                </button>
              ))}
            </div>
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* Customer view */}
      <Dialog open={!!viewCust} onOpenChange={(o) => !o && setViewCust(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewCust?.name}</DialogTitle>
          </DialogHeader>
          {viewCust && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field k="Customer ID" v={viewCust.id} />
              <Field k="Mobile" v={viewCust.mobile} />
              <Field k="Registered" v={viewCust.registered} />
              <Field k="Plan" v={viewCust.plan} />
              <Field k="License" v={viewCust.licenseStatus} />
              <Field k="Subscription" v={viewCust.subscription} />
              <Field k="Transaction Amount" v={inr(viewCust.txnAmount)} />
              <Field k="Commission" v={inr(viewCust.commission)} />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payout request */}
      <Dialog open={payoutDialog} onOpenChange={setPayoutDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Payout</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="text-xs text-muted-foreground">
              Available balance: {inr(m.availableBalance)}
            </div>
            <div className="grid gap-1.5">
              <Label>Amount</Label>
              <Input
                value={payoutForm.amount}
                onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Method</Label>
              <Input
                value={payoutForm.method}
                onChange={(e) => setPayoutForm({ ...payoutForm, method: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayoutDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setPayoutDialog(false);
                toast.success(`Payout request ${uid().toUpperCase()} submitted for approval`);
              }}
            >
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bank details */}
      <Dialog open={bankDialog} onOpenChange={setBankDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bank & KYC Details</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field k="Account Name" v={referralBank.accountName} />
            <Field k="Bank Name" v={referralBank.bankName} />
            <Field k="Account Number" v={referralBank.accountNumber} />
            <Field k="IFSC" v={referralBank.ifsc} />
            <Field k="Branch" v={referralBank.branch} />
            <Field k="UPI ID" v={referralBank.upi} />
            <Field k="KYC Status" v={referralBank.kycStatus} />
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setBankDialog(false);
                toast.success("Bank update request sent to admin");
              }}
            >
              Request Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Follow-up */}
      <Dialog open={fuDialog} onOpenChange={setFuDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Follow-up</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>Customer</Label>
              <Input
                value={fuForm.customer}
                onChange={(e) => setFuForm({ ...fuForm, customer: e.target.value })}
                placeholder="Customer name"
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Date</Label>
              <Input
                value={fuForm.date}
                onChange={(e) => setFuForm({ ...fuForm, date: e.target.value })}
                placeholder="e.g. 28 Aug 2026"
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Type</Label>
              <Input
                value={fuForm.type}
                onChange={(e) => setFuForm({ ...fuForm, type: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Remarks</Label>
              <Input
                value={fuForm.remarks}
                onChange={(e) => setFuForm({ ...fuForm, remarks: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFuDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!fuForm.customer.trim()) {
                  toast.error("Customer is required");
                  return;
                }
                setFollowUps((p) => [
                  {
                    id: `RFU-${uid()}`,
                    customer: fuForm.customer,
                    date: fuForm.date || "Today",
                    type: (fuForm.type as ReferralFollowUp["type"]) || "Call",
                    status: "Pending",
                    bucket: "Upcoming",
                    remarks: fuForm.remarks,
                  },
                  ...p,
                ]);
                setFuForm({ customer: "", date: "", type: "Call", remarks: "" });
                setFuDialog(false);
                toast.success("Follow-up scheduled");
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
