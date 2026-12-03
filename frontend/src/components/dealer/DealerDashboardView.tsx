import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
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
  BadgeCheck,
  Bell,
  CalendarClock,
  CheckCheck,
  Eye,
  FileText,
  IndianRupee,
  KeyRound,
  Landmark,
  Pencil,
  Percent,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import { inr, type DealerCustomer, type DealerFollowUp } from "@/lib/dealer-dashboard-data";
import { useDealerData, useSaveDealerCustomer } from "@/lib/dealer-api";

/** For actions the dealer API does not offer yet: say so instead of pretending. */
const notConnected = (what: string) =>
  toast.info(`${what} is not available from the dealer console yet.`, {
    description: "Contact your GoBill account manager for now.",
  });

const pct = (part: number, whole: number) =>
  whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0;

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

export function DealerDashboardView() {
  const navigate = useNavigate();
  const data = useDealerData();
  const {
    dealerProfile,
    dealerBank,
    dealerCommissions,
    dealerLedger,
    dealerLicenses,
    dealerOffers,
    dealerPayouts,
    dealerSales,
    dealerInvoices,
    planDistribution,
    metrics: m,
    dealerCustomers: customers,
    dealerReferrals: referrals,
    dealerFollowUps: followUps,
  } = data;
  const saveCustomerMutation = useSaveDealerCustomer();

  // Read state is kept on this device until notifications have a read API.
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const notes = useMemo(
    () => data.dealerNotifications.map((n) => ({ ...n, read: n.read || readIds.has(n.id) })),
    [data.dealerNotifications, readIds],
  );
  const [q, setQ] = useState("");

  const [custDialog, setCustDialog] = useState<{
    open: boolean;
    row?: DealerCustomer;
    mode: "add" | "edit" | "view";
  }>({ open: false, mode: "add" });
  const [bankDialog, setBankDialog] = useState(false);
  const [profileDialog, setProfileDialog] = useState(false);

  const [custForm, setCustForm] = useState({ name: "", contact: "", email: "", plan: "" });

  const filteredCustomers = customers.filter(
    (c) =>
      !q.trim() ||
      `${c.name} ${c.id} ${c.plan} ${c.contact}`.toLowerCase().includes(q.toLowerCase()),
  );

  const unread = notes.filter((n) => !n.read).length;
  const creditPct = pct(dealerProfile.creditUsed, dealerProfile.creditLimit);
  const targetPct = pct(dealerSales.monthly, dealerSales.monthlyTarget);

  const kpis = [
    { label: "Total Customers", value: String(m.totalCustomers) },
    { label: "Active Customers", value: String(m.activeCustomers) },
    { label: "Total Commission", value: inr(m.totalCommission) },
    { label: "Pending Commission", value: inr(m.pendingCommission), trend: "down" as const },
    { label: "Paid Commission", value: inr(m.paidCommission) },
    { label: "Monthly Sales", value: inr(m.monthlySales) },
    { label: "Active Referrals", value: String(m.activeReferrals) },
    { label: "Active Licenses", value: String(m.activeLicenses) },
    { label: "Pending Follow-ups", value: String(m.pendingFollowUps), trend: "down" as const },
  ];

  const saveCustomer = () => {
    if (!custForm.name.trim()) {
      toast.error("Customer name is required");
      return;
    }
    if (!custForm.contact.trim() || custForm.contact === "—") {
      toast.error("Contact number is required");
      return;
    }
    const editing = custDialog.mode === "edit" && custDialog.row;
    const clean = (v: string) => (v.trim() && v !== "—" ? v.trim() : undefined);
    saveCustomerMutation.mutate(
      {
        id: editing ? custDialog.row!.id : undefined,
        customer_name: custForm.name.trim(),
        contact_number: custForm.contact.trim(),
        email: clean(custForm.email),
        tariff_plan: clean(custForm.plan),
      },
      {
        onSuccess: () => {
          toast.success(editing ? "Customer updated" : "Customer added");
          setCustDialog({ open: false, mode: "add" });
        },
        onError: (e) => toast.error(e.message || "Could not save customer"),
      },
    );
  };

  const bucket = (b: DealerFollowUp["bucket"]) => followUps.filter((f) => f.bucket === b);

  if (data.error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dealer Dashboard" subtitle="Could not load your dealer data" />
        <DataCard className="p-6 text-sm text-muted-foreground">{data.error}</DataCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {data.isLoading && (
        <div className="rounded-2xl border bg-muted/40 px-4 py-2 text-sm text-muted-foreground">
          Loading your dealer data…
        </div>
      )}
      <PageHeader
        title="Dealer Dashboard"
        subtitle={`${dealerProfile.companyName} · ${dealerProfile.dealerCode} · ${dealerProfile.branch}`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-full h-10 gap-1.5"
              onClick={() => setBankDialog(true)}
            >
              <Landmark className="h-4 w-4" />
              Bank Details
            </Button>
            <Button
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={() => notConnected("Invoicing")}
            >
              <Receipt className="h-4 w-4" />
              Create Invoice
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} label={k.label} value={k.value} trend={k.trend ?? "up"} i={i} />
        ))}
      </div>

      {/* Profile & account */}
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="lg:col-span-2 p-5 space-y-4">
          <SectionTitle
            icon={BadgeCheck}
            title="Dealer Profile & Account"
            action={
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full h-9 gap-1.5"
                  onClick={() => setProfileDialog(true)}
                >
                  <Eye className="h-4 w-4" />
                  View Profile
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full h-9 gap-1.5"
                  onClick={() => navigate({ to: "/dashboard/dealer/settings" })}
                >
                  <Pencil className="h-4 w-4" />
                  Edit Profile
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full h-9 gap-1.5"
                  onClick={() => setBankDialog(true)}
                >
                  <Landmark className="h-4 w-4" />
                  Bank Details
                </Button>
              </div>
            }
          />
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            <Field k="Dealer Name" v={dealerProfile.dealerName} />
            <Field k="Dealer Code" v={dealerProfile.dealerCode} />
            <Field k="Company Name" v={dealerProfile.companyName} />
            <Field k="Mobile" v={dealerProfile.mobile} />
            <Field k="Email" v={dealerProfile.email} />
            <Field k="Branch" v={`${dealerProfile.branch} · ${dealerProfile.territory}`} />
            <Field k="Commission Rate" v={`${dealerProfile.commissionRate}%`} />
            <Field k="Credit Limit" v={inr(dealerProfile.creditLimit)} />
            <div className="rounded-2xl border bg-muted/30 p-3">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                Account Status
              </div>
              <div className="mt-1.5">
                <StatusBadge status={dealerProfile.status} />
              </div>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-muted-foreground">Credit utilised</span>
              <span className="font-medium">
                {inr(dealerProfile.creditUsed)} of {inr(dealerProfile.creditLimit)}
              </span>
            </div>
            <Progress value={creditPct} className="h-2" />
          </div>
        </DataCard>

        <DataCard className="p-5 space-y-4">
          <SectionTitle icon={Wallet} title="Bank & Payout" />
          <div className="space-y-2 text-sm">
            {[
              ["Bank Account", `${dealerBank.bankName} · ${dealerBank.accountNumber}`],
              ["UPI", dealerBank.upi],
              ["Pending Payout", inr(dealerBank.pendingPayout)],
              ["Last Payout", `${inr(dealerBank.lastPayout)} · ${dealerBank.lastPayoutDate}`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground text-xs">{k}</span>
                <span className="font-medium truncate">{v}</span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground text-xs">KYC Status</span>
              <StatusBadge
                status={dealerBank.kycStatus === "Verified" ? "Approved" : dealerBank.kycStatus}
              />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full h-9 flex-1"
              onClick={() => setBankDialog(true)}
            >
              View Bank
            </Button>
            <Button
              size="sm"
              className="rounded-full h-9 flex-1 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={() => navigate({ to: "/dashboard/dealer/payouts" })}
            >
              Request Payout
            </Button>
          </div>
        </DataCard>
      </div>

      {/* Sales & billing overview */}
      <DataCard className="p-5">
        <SectionTitle
          icon={IndianRupee}
          title="Sales & Billing Overview"
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-9"
                onClick={() => notConnected("Invoicing")}
              >
                View Invoices
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-9"
                onClick={() => notConnected("Invoicing")}
              >
                View Estimates
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-9 gap-1.5"
                onClick={() => notConnected("Invoicing")}
              >
                <FileText className="h-4 w-4" />
                Create Estimate
              </Button>
              <Button
                size="sm"
                className="rounded-full h-9 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
                onClick={() => notConnected("Invoicing")}
              >
                <Plus className="h-4 w-4" />
                Create Invoice
              </Button>
            </div>
          }
        />
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <Field k="Today's Sales" v={inr(dealerSales.today)} />
          <Field k="Monthly Sales" v={inr(dealerSales.monthly)} />
          <Field k="Pending Payments" v={inr(dealerSales.pendingPayments)} />
          <Field k="Customer Outstanding" v={inr(m.outstanding)} />
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground">Monthly target</span>
            <span className="font-medium">
              {targetPct}% of {inr(dealerSales.monthlyTarget)}
            </span>
          </div>
          <Progress value={targetPct} className="h-2" />
        </div>
      </DataCard>

      <Tabs defaultValue="customers">
        <TabsList className="rounded-full flex-wrap h-auto">
          <TabsTrigger value="customers" className="rounded-full">
            Customers
          </TabsTrigger>
          <TabsTrigger value="commission" className="rounded-full">
            Commission
          </TabsTrigger>
          <TabsTrigger value="referrals" className="rounded-full">
            Referrals
          </TabsTrigger>
          <TabsTrigger value="followups" className="rounded-full">
            Follow-ups
          </TabsTrigger>
          <TabsTrigger value="licenses" className="rounded-full">
            Licenses
          </TabsTrigger>
          <TabsTrigger value="offers" className="rounded-full">
            Offers
          </TabsTrigger>
          <TabsTrigger value="payouts" className="rounded-full">
            Payouts
          </TabsTrigger>
          <TabsTrigger value="notifications" className="rounded-full">
            Notifications{unread ? ` (${unread})` : ""}
          </TabsTrigger>
        </TabsList>

        {/* Customers */}
        <TabsContent value="customers" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={Users}
              title="My Customers"
              action={
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Search customers…"
                      className="pl-9 h-9 rounded-full bg-muted/60 border-transparent w-56"
                    />
                  </div>
                  <Button
                    size="sm"
                    className="rounded-full h-9 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
                    onClick={() => {
                      setCustForm({ name: "", contact: "", email: "", plan: "GoBill Standard" });
                      setCustDialog({ open: true, mode: "add" });
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add Customer
                  </Button>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>License</TableHead>
                    <TableHead>Valid Till</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Follow-up</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomers.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">
                        {c.name}
                        <div className="text-xs text-muted-foreground">{c.id}</div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {c.contact}
                        <div className="text-muted-foreground">{c.email}</div>
                      </TableCell>
                      <TableCell>{c.plan}</TableCell>
                      <TableCell>
                        <StatusBadge status={c.licenseStatus} />
                      </TableCell>
                      <TableCell>{c.validTill}</TableCell>
                      <TableCell className="text-right">{inr(c.outstanding)}</TableCell>
                      <TableCell>
                        <StatusBadge status={c.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {c.lastFollowUp}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-8"
                          onClick={() => {
                            setCustForm({
                              name: c.name,
                              contact: c.contact,
                              email: c.email,
                              plan: c.plan,
                            });
                            setCustDialog({ open: true, mode: "view", row: c });
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-8"
                          onClick={() => {
                            setCustForm({
                              name: c.name,
                              contact: c.contact,
                              email: c.email,
                              plan: c.plan,
                            });
                            setCustDialog({ open: true, mode: "edit", row: c });
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-8"
                          onClick={() => notConnected("Scheduling follow-ups")}
                        >
                          <CalendarClock className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        {/* Commission */}
        <TabsContent value="commission" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Earned" value={inr(m.totalCommission)} i={0} />
            <KpiCard label="Pending" value={inr(m.pendingCommission)} trend="down" i={1} />
            <KpiCard label="Approved" value={inr(m.approvedCommission)} i={2} />
            <KpiCard label="Paid" value={inr(m.paidCommission)} i={3} />
          </div>
          <DataCard className="p-5">
            <SectionTitle
              icon={Percent}
              title="Commission Transactions"
              action={
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full h-9"
                    onClick={() =>
                      document
                        .getElementById("dealer-ledger")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    View Commission Ledger
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full h-9"
                    onClick={() =>
                      document
                        .getElementById("dealer-payout-history")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    View Payout History
                  </Button>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice / Subscription</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Txn Amount</TableHead>
                    <TableHead className="text-right">Commission %</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dealerCommissions.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.reference}</TableCell>
                      <TableCell>{c.customer}</TableCell>
                      <TableCell className="text-right">{inr(c.txnAmount)}</TableCell>
                      <TableCell className="text-right">{c.pct}%</TableCell>
                      <TableCell className="text-right font-semibold">{inr(c.amount)}</TableCell>
                      <TableCell>
                        <StatusBadge status={c.status === "Rejected" ? "Cancelled" : c.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{c.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
          <DataCard className="p-5">
            <div id="dealer-ledger" />
            <SectionTitle icon={FileText} title="Commission Ledger" />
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
                  {dealerLedger.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="text-xs text-muted-foreground">{l.date}</TableCell>
                      <TableCell>{l.particulars}</TableCell>
                      <TableCell className="text-right text-success">
                        {l.credit ? inr(l.credit) : "—"}
                      </TableCell>
                      <TableCell className="text-right text-destructive">
                        {l.debit ? inr(l.debit) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">{inr(l.balance)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        {/* Referrals */}
        <TabsContent value="referrals" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={Ticket}
              title="My Referrals"
              action={
                <Button
                  size="sm"
                  className="rounded-full h-9 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
                  onClick={() => notConnected("Adding referral partners")}
                >
                  <Plus className="h-4 w-4" />
                  Add Referral
                </Button>
              }
            />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Referral Name</TableHead>
                    <TableHead>Referral Code</TableHead>
                    <TableHead className="text-right">Joined Customers</TableHead>
                    <TableHead className="text-right">Commission Generated</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referrals.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">
                        {r.name}
                        <div className="text-xs text-muted-foreground">Joined {r.joined}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="rounded-full">
                          {r.code}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{r.customers}</TableCell>
                      <TableCell className="text-right">{inr(r.commission)}</TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-8"
                          onClick={() =>
                            toast.message(r.name, {
                              description: `${r.code} · ${r.customers} customers · ${inr(r.commission)} generated`,
                            })
                          }
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full h-8"
                          onClick={() =>
                            notConnected("Activating or deactivating referral partners")
                          }
                        >
                          {r.status === "Active" ? "Deactivate" : "Activate"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        {/* Follow-ups */}
        <TabsContent value="followups" className="mt-4 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <KpiCard label="Today's Follow-ups" value={String(bucket("Today").length)} i={0} />
            <KpiCard label="Upcoming" value={String(bucket("Upcoming").length)} i={1} />
            <KpiCard
              label="Overdue"
              value={String(bucket("Overdue").filter((f) => f.status !== "Completed").length)}
              trend="down"
              i={2}
            />
          </div>
          <DataCard className="p-5">
            <SectionTitle
              icon={CalendarClock}
              title="Customer Follow-ups"
              action={
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full h-9"
                    onClick={() => navigate({ to: "/dashboard/dealer/customers" })}
                  >
                    Follow-up Tracking
                  </Button>
                  <Button
                    size="sm"
                    className="rounded-full h-9 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
                    onClick={() => notConnected("Scheduling follow-ups")}
                  >
                    <Plus className="h-4 w-4" />
                    Add Follow-up
                  </Button>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Follow-up Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Bucket</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Remarks</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {followUps.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell className="font-medium">{f.customer}</TableCell>
                      <TableCell>{f.date}</TableCell>
                      <TableCell>{f.type}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="rounded-full">
                          {f.bucket}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={f.status === "Rescheduled" ? "Scheduled" : f.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[260px]">
                        {f.remarks}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-8 gap-1"
                          onClick={() => notConnected("Rescheduling follow-ups")}
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-8"
                          onClick={() => notConnected("Updating follow-ups")}
                        >
                          <CheckCheck className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        {/* Licenses */}
        <TabsContent value="licenses" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Active Licenses" value={String(m.activeLicenses)} i={0} />
            <KpiCard label="Expiring Soon" value={String(m.expiringLicenses)} trend="down" i={1} />
            <KpiCard label="Expired" value={String(m.expiredLicenses)} trend="down" i={2} />
            <KpiCard label="Plans in Use" value={String(planDistribution.length)} i={3} />
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            <DataCard className="lg:col-span-2 p-5">
              <SectionTitle
                icon={KeyRound}
                title="Customer Licenses"
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full h-9"
                    onClick={() => navigate({ to: "/dashboard/dealer/licenses" })}
                  >
                    License Keys
                  </Button>
                }
              />
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>License Key</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Activated</TableHead>
                      <TableHead>Expiry</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dealerLicenses.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium">{l.customer}</TableCell>
                        <TableCell className="text-xs">{l.key}</TableCell>
                        <TableCell>{l.plan}</TableCell>
                        <TableCell>
                          <StatusBadge status={l.status} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {l.activated}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{l.expiry}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </DataCard>
            <DataCard className="p-5">
              <SectionTitle icon={BadgeCheck} title="Plan Distribution" />
              <div className="space-y-3">
                {planDistribution.map((p) => (
                  <div key={p.plan}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">{p.plan}</span>
                      <span className="font-medium">{p.count}</span>
                    </div>
                    <Progress value={(p.count / dealerLicenses.length) * 100} className="h-2" />
                  </div>
                ))}
              </div>
            </DataCard>
          </div>
        </TabsContent>

        {/* Offers */}
        <TabsContent value="offers" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={Percent}
              title="Dealer Offers & Target Incentives"
              action={
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full h-9"
                  onClick={() => navigate({ to: "/dashboard/dealer/offers" })}
                >
                  Offer Management
                </Button>
              }
            />
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {dealerOffers.map((o, i) => {
                const pct = Math.min(100, Math.round((o.achieved / o.target) * 100));
                return (
                  <motion.div
                    key={o.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="rounded-3xl border p-4 bg-card space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm">{o.name}</div>
                        <div className="text-xs text-muted-foreground">{o.discount}</div>
                      </div>
                      <StatusBadge
                        status={
                          o.status === "Upcoming"
                            ? "Scheduled"
                            : o.status === "Expired"
                              ? "Inactive"
                              : "Active"
                        }
                      />
                    </div>
                    <div className="text-xs text-muted-foreground">Validity · {o.validity}</div>
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Target progress</span>
                        <span className="font-medium">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-2" />
                      <div className="text-[11px] text-muted-foreground mt-1">
                        {o.target > 1000
                          ? `${inr(o.achieved)} of ${inr(o.target)}`
                          : `${o.achieved} of ${o.target}`}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </DataCard>
        </TabsContent>

        {/* Payouts */}
        <TabsContent value="payouts" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Pending Payout"
              value={inr(dealerBank.pendingPayout)}
              trend="down"
              i={0}
            />
            <KpiCard label="Last Payout" value={inr(dealerBank.lastPayout)} i={1} />
            <KpiCard label="KYC Status" value={dealerBank.kycStatus} i={2} />
            <KpiCard label="Total Payouts" value={String(dealerPayouts.length)} i={3} />
          </div>
          <DataCard className="p-5">
            <div id="dealer-payout-history" />
            <SectionTitle
              icon={Landmark}
              title="Payout History"
              action={
                <Button
                  size="sm"
                  className="rounded-full h-9 bg-gradient-primary text-primary-foreground shadow-glow"
                  onClick={() => navigate({ to: "/dashboard/dealer/payouts" })}
                >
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
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Transfer Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dealerPayouts.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.id}</TableCell>
                      <TableCell className="text-right">{inr(p.amount)}</TableCell>
                      <TableCell>{p.method}</TableCell>
                      <TableCell className="text-xs">{p.reference}</TableCell>
                      <TableCell>
                        <StatusBadge status={p.status === "Rejected" ? "Cancelled" : p.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {p.transferStatus}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DataCard>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="mt-4">
          <DataCard className="p-5">
            <SectionTitle
              icon={Bell}
              title="Dealer Notifications"
              action={
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full h-9 gap-1.5"
                    onClick={() => setReadIds(new Set(notes.map((n) => n.id)))}
                  >
                    <CheckCheck className="h-4 w-4" />
                    Mark all read
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full h-9"
                    onClick={() => toast.info("All your notifications are shown here.")}
                  >
                    Notification Center
                  </Button>
                </div>
              }
            />
            <div className="divide-y">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className={`py-3 flex items-start gap-3 ${n.read ? "opacity-60" : ""}`}
                >
                  <div
                    className={`h-9 w-9 rounded-xl grid place-items-center ${n.tone === "success" ? "bg-success/15 text-success" : n.tone === "warning" ? "bg-warning/15 text-warning" : "bg-info/15 text-info"}`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{n.title}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {n.category} · {n.time}
                    </div>
                  </div>
                  {!n.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full h-8"
                      onClick={() => setReadIds((ids) => new Set(ids).add(n.id))}
                    >
                      Mark read
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* Recent invoices */}
      <DataCard className="p-5">
        <SectionTitle
          icon={Receipt}
          title="Recent Invoices"
          action={
            <Button
              variant="outline"
              size="sm"
              className="rounded-full h-9"
              onClick={() => notConnected("Invoicing")}
            >
              View All
            </Button>
          }
        />
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dealerInvoices.map((iv) => (
                <TableRow key={iv.id}>
                  <TableCell className="font-medium">{iv.id}</TableCell>
                  <TableCell>{iv.customer}</TableCell>
                  <TableCell className="text-right">{inr(iv.amount)}</TableCell>
                  <TableCell>
                    <StatusBadge
                      status={
                        iv.status === "Unpaid"
                          ? "Pending"
                          : iv.status === "Partial"
                            ? "Draft"
                            : iv.status
                      }
                    />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{iv.date}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </DataCard>

      {/* Customer dialog */}
      <Dialog
        open={custDialog.open}
        onOpenChange={(o) => setCustDialog((d) => ({ ...d, open: o }))}
      >
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {custDialog.mode === "add"
                ? "Add Customer"
                : custDialog.mode === "edit"
                  ? "Edit Customer"
                  : "Customer Details"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {(
              [
                ["Customer Name", "name"],
                ["Contact", "contact"],
                ["Email", "email"],
                ["Plan", "plan"],
              ] as const
            ).map(([label, key]) => (
              <div key={key} className="space-y-1.5">
                <Label>{label}</Label>
                <Input
                  value={custForm[key]}
                  disabled={custDialog.mode === "view"}
                  onChange={(e) => setCustForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
            {custDialog.mode === "view" && custDialog.row && (
              <div className="grid grid-cols-2 gap-3">
                <Field k="License Status" v={custDialog.row.licenseStatus} />
                <Field k="Valid Till" v={custDialog.row.validTill} />
                <Field k="Outstanding" v={inr(custDialog.row.outstanding)} />
                <Field k="Last Follow-up" v={custDialog.row.lastFollowUp} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setCustDialog({ open: false, mode: "add" })}
            >
              Close
            </Button>
            {custDialog.mode !== "view" && (
              <Button
                className="rounded-full bg-gradient-primary text-primary-foreground"
                onClick={saveCustomer}
              >
                Save
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bank dialog */}
      <Dialog open={bankDialog} onOpenChange={setBankDialog}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Bank & KYC Details</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field k="Account Name" v={dealerBank.accountName} />
            <Field k="Bank" v={dealerBank.bankName} />
            <Field k="Account Number" v={dealerBank.accountNumber} />
            <Field k="IFSC" v={dealerBank.ifsc} />
            <Field k="Branch" v={dealerBank.branch} />
            <Field k="UPI" v={dealerBank.upi} />
            <Field k="KYC Status" v={dealerBank.kycStatus} />
            <Field k="Pending Payout" v={inr(dealerBank.pendingPayout)} />
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setBankDialog(false)}>
              Close
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={() => {
                setBankDialog(false);
                navigate({ to: "/dashboard/dealer/payouts" });
              }}
            >
              Request Payout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Profile dialog */}
      <Dialog open={profileDialog} onOpenChange={setProfileDialog}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>Dealer Profile</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <Field k="Dealer Name" v={dealerProfile.dealerName} />
            <Field k="Dealer Code" v={dealerProfile.dealerCode} />
            <Field k="Company" v={dealerProfile.companyName} />
            <Field k="Contact Person" v={dealerProfile.contactPerson} />
            <Field k="Mobile" v={dealerProfile.mobile} />
            <Field k="Email" v={dealerProfile.email} />
            <Field k="Address" v={dealerProfile.address} />
            <Field k="Branch" v={dealerProfile.branch} />
            <Field k="Commission Rate" v={`${dealerProfile.commissionRate}%`} />
            <Field k="Credit Limit" v={inr(dealerProfile.creditLimit)} />
            <Field k="Account Status" v={dealerProfile.status} />
            <Field k="Member Since" v={dealerProfile.memberSince} />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setProfileDialog(false)}
            >
              Close
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={() => {
                setProfileDialog(false);
                navigate({ to: "/dashboard/dealer/settings" });
              }}
            >
              Edit Profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
