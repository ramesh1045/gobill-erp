// Demo dataset powering the Referral Dashboard (/app/referral-dashboard).
// All values are local demo data scoped to a single signed-in referral partner.
// Swap each getter for a referral-scoped API call (referral, referral code,
// customer, commission, payout, follow-up, notification) without touching the UI.

export type ReferralProfile = {
  name: string;
  code: string;
  email: string;
  mobile: string;
  address: string;
  assignedDealer: string;
  branch: string;
  status: "Active" | "Inactive" | "Suspended";
  commissionRate: number;
  joined: string;
};

export type ReferralCustomer = {
  id: string;
  name: string;
  mobile: string;
  registered: string;
  plan: string;
  licenseStatus: "Active" | "Expiring Soon" | "Expired";
  subscription: "Active" | "Trial" | "Lapsed";
  txnAmount: number;
  commission: number;
};

export type ReferralCommissionRow = {
  id: string;
  reference: string;
  customer: string;
  txnAmount: number;
  pct: number;
  amount: number;
  status: "Pending" | "Approved" | "Paid" | "Rejected";
  date: string;
};

export type ReferralLedgerRow = {
  id: string;
  date: string;
  particulars: string;
  credit: number;
  debit: number;
  balance: number;
};

export type ReferralPayout = {
  id: string;
  amount: number;
  requested: string;
  processed: string;
  method: "Bank Transfer" | "UPI";
  reference: string;
  status: "Pending" | "Approved" | "Paid" | "Rejected";
};

export type ReferralFollowUp = {
  id: string;
  customer: string;
  date: string;
  type: "Call" | "Visit" | "Email" | "WhatsApp" | "Renewal";
  status: "Pending" | "Completed" | "Rescheduled";
  bucket: "Today" | "Upcoming" | "Overdue" | "Completed";
  remarks: string;
};

export type ReferralOffer = {
  id: string;
  name: string;
  reward: string;
  target: number;
  achieved: number;
  unit: "customers" | "amount";
  validity: string;
  status: "Active" | "Upcoming" | "Expired";
};

export type ReferralNotification = {
  id: string;
  category:
    | "New Customer Registration"
    | "Commission Update"
    | "Payout Update"
    | "Target Achievement"
    | "Follow-up Reminder"
    | "System Announcement";
  title: string;
  time: string;
  read: boolean;
  tone: "info" | "warning" | "success";
};

export const referralProfile: ReferralProfile = {
  name: "Anup Desai",
  code: "REF-2026-AND21",
  email: "anup.desai@example.com",
  mobile: "+91 98204 55219",
  address: "12 Shivaji Park, Mumbai 400028",
  assignedDealer: "Anand Enterprises Pvt Ltd (DL-1001)",
  branch: "Mumbai HQ",
  status: "Active",
  commissionRate: 5,
  joined: "14 Jan 2026",
};

export const referralBank = {
  accountName: "Anup Desai",
  bankName: "ICICI Bank",
  accountNumber: "XXXX XXXX 8820",
  ifsc: "ICIC0000341",
  branch: "Dadar West, Mumbai",
  upi: "anupdesai@okicici",
  kycStatus: "Verified" as "Verified" | "Pending" | "Rejected",
};

export const referralCustomers: ReferralCustomer[] = [
  {
    id: "RC-4101",
    name: "Shree Ganesh Traders",
    mobile: "+91 91000 11223",
    registered: "18 Jan 2026",
    plan: "GoBill Premium",
    licenseStatus: "Active",
    subscription: "Active",
    txnAmount: 148000,
    commission: 7400,
  },
  {
    id: "RC-4102",
    name: "Mahalaxmi Stores",
    mobile: "+91 91000 22334",
    registered: "02 Feb 2026",
    plan: "GoBill Standard",
    licenseStatus: "Expiring Soon",
    subscription: "Active",
    txnAmount: 62000,
    commission: 3100,
  },
  {
    id: "RC-4103",
    name: "Ocean Blue Exports",
    mobile: "+91 91000 33445",
    registered: "27 Feb 2026",
    plan: "GoBill Enterprise",
    licenseStatus: "Active",
    subscription: "Active",
    txnAmount: 268000,
    commission: 13400,
  },
  {
    id: "RC-4104",
    name: "Dev Mobiles",
    mobile: "+91 91000 44556",
    registered: "12 Mar 2026",
    plan: "GoBill Standard",
    licenseStatus: "Expired",
    subscription: "Lapsed",
    txnAmount: 41000,
    commission: 2050,
  },
  {
    id: "RC-4105",
    name: "Sai Hardware Mart",
    mobile: "+91 91000 55667",
    registered: "04 Apr 2026",
    plan: "GoBill Premium",
    licenseStatus: "Active",
    subscription: "Active",
    txnAmount: 132500,
    commission: 6625,
  },
  {
    id: "RC-4106",
    name: "Pearl Garments",
    mobile: "+91 91000 66778",
    registered: "21 Apr 2026",
    plan: "GoBill Free",
    licenseStatus: "Expiring Soon",
    subscription: "Trial",
    txnAmount: 0,
    commission: 0,
  },
  {
    id: "RC-4107",
    name: "Nakoda Agencies",
    mobile: "+91 91000 77889",
    registered: "09 May 2026",
    plan: "GoBill Premium",
    licenseStatus: "Active",
    subscription: "Active",
    txnAmount: 156000,
    commission: 7800,
  },
  {
    id: "RC-4108",
    name: "Vibrant Interiors",
    mobile: "+91 91000 88990",
    registered: "30 Jun 2026",
    plan: "GoBill Standard",
    licenseStatus: "Active",
    subscription: "Active",
    txnAmount: 74000,
    commission: 3700,
  },
  {
    id: "RC-4109",
    name: "Trishul Auto Parts",
    mobile: "+91 91000 99001",
    registered: "08 Aug 2026",
    plan: "GoBill Standard",
    licenseStatus: "Active",
    subscription: "Active",
    txnAmount: 68500,
    commission: 3425,
  },
  {
    id: "RC-4110",
    name: "Anmol Kirana",
    mobile: "+91 91000 10112",
    registered: "16 Aug 2026",
    plan: "GoBill Premium",
    licenseStatus: "Active",
    subscription: "Active",
    txnAmount: 122000,
    commission: 6100,
  },
];

export const referralCommissions: ReferralCommissionRow[] = [
  {
    id: "RCM-9101",
    reference: "INV-2026-1088",
    customer: "Anmol Kirana",
    txnAmount: 122000,
    pct: 5,
    amount: 6100,
    status: "Pending",
    date: "16 Aug 2026",
  },
  {
    id: "RCM-9102",
    reference: "SUB-2026-0402",
    customer: "Trishul Auto Parts",
    txnAmount: 68500,
    pct: 5,
    amount: 3425,
    status: "Approved",
    date: "08 Aug 2026",
  },
  {
    id: "RCM-9103",
    reference: "INV-2026-1064",
    customer: "Nakoda Agencies",
    txnAmount: 156000,
    pct: 5,
    amount: 7800,
    status: "Paid",
    date: "22 Jul 2026",
  },
  {
    id: "RCM-9104",
    reference: "SUB-2026-0377",
    customer: "Vibrant Interiors",
    txnAmount: 74000,
    pct: 5,
    amount: 3700,
    status: "Paid",
    date: "01 Jul 2026",
  },
  {
    id: "RCM-9105",
    reference: "INV-2026-1021",
    customer: "Sai Hardware Mart",
    txnAmount: 132500,
    pct: 5,
    amount: 6625,
    status: "Paid",
    date: "06 Apr 2026",
  },
  {
    id: "RCM-9106",
    reference: "SUB-2026-0288",
    customer: "Ocean Blue Exports",
    txnAmount: 268000,
    pct: 5,
    amount: 13400,
    status: "Paid",
    date: "28 Feb 2026",
  },
  {
    id: "RCM-9107",
    reference: "INV-2026-0994",
    customer: "Mahalaxmi Stores",
    txnAmount: 62000,
    pct: 5,
    amount: 3100,
    status: "Approved",
    date: "03 Feb 2026",
  },
  {
    id: "RCM-9108",
    reference: "INV-2026-0981",
    customer: "Shree Ganesh Traders",
    txnAmount: 148000,
    pct: 5,
    amount: 7400,
    status: "Paid",
    date: "19 Jan 2026",
  },
  {
    id: "RCM-9109",
    reference: "INV-2026-1009",
    customer: "Dev Mobiles",
    txnAmount: 41000,
    pct: 5,
    amount: 2050,
    status: "Rejected",
    date: "13 Mar 2026",
  },
  {
    id: "RCM-9110",
    reference: "SUB-2026-0410",
    customer: "Sai Hardware Mart",
    txnAmount: 48000,
    pct: 5,
    amount: 2400,
    status: "Pending",
    date: "18 Aug 2026",
  },
];

export const referralLedger: ReferralLedgerRow[] = (() => {
  const rows: ReferralLedgerRow[] = [];
  let balance = 0;
  const src = [...referralCommissions].reverse();
  src.forEach((c, i) => {
    if (c.status === "Rejected") return;
    balance += c.amount;
    rows.push({
      id: `RL-${7100 + i}`,
      date: c.date,
      particulars: `Commission credited · ${c.reference}`,
      credit: c.amount,
      debit: 0,
      balance,
    });
    if (c.status === "Paid") {
      balance -= c.amount;
      rows.push({
        id: `RL-${7100 + i}-P`,
        date: c.date,
        particulars: `Payout settled · ${c.reference}`,
        credit: 0,
        debit: c.amount,
        balance,
      });
    }
  });
  return rows.reverse();
})();

export const referralPayouts: ReferralPayout[] = [
  {
    id: "RPO-3201",
    amount: 7800,
    requested: "24 Jul 2026",
    processed: "26 Jul 2026",
    method: "Bank Transfer",
    reference: "NEFT771204",
    status: "Paid",
  },
  {
    id: "RPO-3202",
    amount: 3700,
    requested: "02 Jul 2026",
    processed: "04 Jul 2026",
    method: "UPI",
    reference: "UPI448120",
    status: "Paid",
  },
  {
    id: "RPO-3203",
    amount: 6625,
    requested: "08 Apr 2026",
    processed: "10 Apr 2026",
    method: "Bank Transfer",
    reference: "NEFT740918",
    status: "Paid",
  },
  {
    id: "RPO-3204",
    amount: 13400,
    requested: "01 Mar 2026",
    processed: "03 Mar 2026",
    method: "Bank Transfer",
    reference: "NEFT731145",
    status: "Paid",
  },
  {
    id: "RPO-3205",
    amount: 6525,
    requested: "19 Aug 2026",
    processed: "—",
    method: "Bank Transfer",
    reference: "—",
    status: "Pending",
  },
];

export const referralFollowUps: ReferralFollowUp[] = [
  {
    id: "RFU-5501",
    customer: "Mahalaxmi Stores",
    date: "24 Aug 2026",
    type: "Renewal",
    status: "Pending",
    bucket: "Today",
    remarks: "License expires soon — share renewal link.",
  },
  {
    id: "RFU-5502",
    customer: "Pearl Garments",
    date: "24 Aug 2026",
    type: "Call",
    status: "Pending",
    bucket: "Today",
    remarks: "Trial ends this week, pitch Standard plan.",
  },
  {
    id: "RFU-5503",
    customer: "Anmol Kirana",
    date: "27 Aug 2026",
    type: "WhatsApp",
    status: "Pending",
    bucket: "Upcoming",
    remarks: "Send onboarding checklist.",
  },
  {
    id: "RFU-5504",
    customer: "Trishul Auto Parts",
    date: "29 Aug 2026",
    type: "Email",
    status: "Pending",
    bucket: "Upcoming",
    remarks: "Share add-on pricing.",
  },
  {
    id: "RFU-5505",
    customer: "Dev Mobiles",
    date: "14 Aug 2026",
    type: "Call",
    status: "Pending",
    bucket: "Overdue",
    remarks: "Lapsed subscription — reactivation offer.",
  },
  {
    id: "RFU-5506",
    customer: "Ocean Blue Exports",
    date: "10 Aug 2026",
    type: "Visit",
    status: "Completed",
    bucket: "Completed",
    remarks: "Enterprise renewal confirmed.",
  },
  {
    id: "RFU-5507",
    customer: "Nakoda Agencies",
    date: "02 Aug 2026",
    type: "Call",
    status: "Completed",
    bucket: "Completed",
    remarks: "Upgrade to Premium closed.",
  },
];

export const referralOffers: ReferralOffer[] = [
  {
    id: "ROF-2201",
    name: "Monsoon Referral Bonus",
    reward: "₹1,000 per new activation",
    target: 10,
    achieved: 7,
    unit: "customers",
    validity: "01 Aug – 30 Sep 2026",
    status: "Active",
  },
  {
    id: "ROF-2202",
    name: "Premium Plan Push",
    reward: "+1.5% commission",
    target: 500000,
    achieved: 278000,
    unit: "amount",
    validity: "01 Aug – 31 Aug 2026",
    status: "Active",
  },
  {
    id: "ROF-2203",
    name: "Quarterly Star Referral",
    reward: "₹15,000 cash reward",
    target: 25,
    achieved: 18,
    unit: "customers",
    validity: "01 Jul – 30 Sep 2026",
    status: "Active",
  },
  {
    id: "ROF-2204",
    name: "Festive Referral Carnival",
    reward: "2x commission on Premium",
    target: 15,
    achieved: 0,
    unit: "customers",
    validity: "01 Oct – 15 Nov 2026",
    status: "Upcoming",
  },
  {
    id: "ROF-2205",
    name: "Q1 Kickstart Incentive",
    reward: "₹8,000 bonus",
    target: 8,
    achieved: 9,
    unit: "customers",
    validity: "01 Apr – 30 Jun 2026",
    status: "Expired",
  },
];

export const referralNotifications: ReferralNotification[] = [
  {
    id: "rn1",
    category: "New Customer Registration",
    title: "Anmol Kirana registered using your referral code",
    time: "35 min ago",
    read: false,
    tone: "success",
  },
  {
    id: "rn2",
    category: "Commission Update",
    title: "₹3,425 commission approved for SUB-2026-0402",
    time: "3 hours ago",
    read: false,
    tone: "success",
  },
  {
    id: "rn3",
    category: "Payout Update",
    title: "Payout RPO-3205 of ₹6,525 is awaiting approval",
    time: "Yesterday",
    read: false,
    tone: "info",
  },
  {
    id: "rn4",
    category: "Target Achievement",
    title: "Monsoon Referral Bonus — 7 of 10 activations achieved",
    time: "Yesterday",
    read: true,
    tone: "success",
  },
  {
    id: "rn5",
    category: "Follow-up Reminder",
    title: "2 follow-ups scheduled for today",
    time: "Today, 08:30 AM",
    read: true,
    tone: "warning",
  },
  {
    id: "rn6",
    category: "System Announcement",
    title: "Referral commission payouts now processed twice a month",
    time: "3 days ago",
    read: true,
    tone: "info",
  },
];

export const referralMonthly = [
  { month: "Jan", referrals: 1, commission: 7400 },
  { month: "Feb", referrals: 2, commission: 16500 },
  { month: "Mar", referrals: 1, commission: 2050 },
  { month: "Apr", referrals: 2, commission: 6625 },
  { month: "May", referrals: 1, commission: 4200 },
  { month: "Jun", referrals: 1, commission: 3700 },
  { month: "Jul", referrals: 0, commission: 7800 },
  { month: "Aug", referrals: 2, commission: 12000 },
];

/** Referral-scoped KPI roll-up. Replace with a referral summary API later. */
export function referralMetrics() {
  const sum = (s: ReferralCommissionRow["status"]) =>
    referralCommissions.filter((c) => c.status === s).reduce((a, c) => a + c.amount, 0);
  const paid = sum("Paid");
  const pending = sum("Pending");
  const approved = sum("Approved");
  const active = referralCustomers.filter((c) => c.subscription === "Active").length;
  return {
    totalCustomers: referralCustomers.length,
    activeCustomers: active,
    totalCommission: paid + pending + approved,
    pendingCommission: pending,
    approvedCommission: approved,
    paidCommission: paid,
    availableBalance: approved + pending,
    monthReferrals: referralCustomers.filter((c) => c.registered.includes("Aug 2026")).length,
    pendingFollowUps: referralFollowUps.filter((f) => f.status !== "Completed").length,
    codeUses: referralCustomers.length,
    conversionRate: Math.round((active / referralCustomers.length) * 100),
    lastPayout: referralPayouts.find((p) => p.status === "Paid"),
    totalPaidOut: referralPayouts
      .filter((p) => p.status === "Paid")
      .reduce((a, p) => a + p.amount, 0),
    pendingPayout: referralPayouts
      .filter((p) => p.status === "Pending")
      .reduce((a, p) => a + p.amount, 0),
  };
}

export function referralPlanMix() {
  const map = new Map<string, number>();
  referralCustomers.forEach((c) => map.set(c.plan, (map.get(c.plan) ?? 0) + 1));
  return [...map.entries()].map(([plan, count]) => ({ plan, count }));
}

export const referralLink = (code: string) =>
  `https://gobillerp.com/signup?ref=${encodeURIComponent(code)}`;

export const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
