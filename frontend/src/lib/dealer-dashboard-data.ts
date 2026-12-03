// Demo dataset powering the Dealer Dashboard (/app/dealer-dashboard).
// All values are local demo data scoped to a single signed-in dealer.
// Swap each getter for a dealer-scoped API call (dealer, customer, commission,
// referral, license, payout, notification) without touching the dashboard UI.

export type DealerProfile = {
  dealerName: string;
  dealerCode: string;
  companyName: string;
  contactPerson: string;
  email: string;
  mobile: string;
  address: string;
  branch: string;
  territory: string;
  status: "Active" | "Inactive" | "Suspended";
  commissionRate: number;
  creditLimit: number;
  creditUsed: number;
  memberSince: string;
};

export type DealerCustomer = {
  id: string;
  name: string;
  contact: string;
  email: string;
  plan: string;
  licenseStatus: "Active" | "Expiring Soon" | "Expired";
  validTill: string;
  outstanding: number;
  status: "Active" | "Inactive";
  lastFollowUp: string;
};

export type DealerCommissionRow = {
  id: string;
  reference: string;
  customer: string;
  txnAmount: number;
  pct: number;
  amount: number;
  status: "Pending" | "Approved" | "Paid" | "Rejected";
  date: string;
};

export type DealerLedgerRow = {
  id: string;
  date: string;
  particulars: string;
  credit: number;
  debit: number;
  balance: number;
};

export type DealerPayout = {
  id: string;
  amount: number;
  method: "Bank Transfer" | "UPI";
  reference: string;
  status: "Pending" | "Approved" | "Paid" | "Rejected";
  transferStatus: "Not Initiated" | "In Transit" | "Settled" | "Failed";
  date: string;
};

export type DealerReferral = {
  id: string;
  name: string;
  code: string;
  customers: number;
  commission: number;
  status: "Active" | "Inactive";
  joined: string;
};

export type DealerInvoice = {
  id: string;
  customer: string;
  amount: number;
  status: "Paid" | "Partial" | "Unpaid" | "Overdue";
  date: string;
};

export type DealerFollowUp = {
  id: string;
  customer: string;
  date: string;
  type: "Call" | "Visit" | "Email" | "WhatsApp" | "Renewal";
  status: "Pending" | "Completed" | "Rescheduled";
  bucket: "Today" | "Upcoming" | "Overdue";
  remarks: string;
};

export type DealerLicense = {
  id: string;
  customer: string;
  key: string;
  plan: string;
  status: "Active" | "Expiring Soon" | "Expired";
  activated: string;
  expiry: string;
};

export type DealerOffer = {
  id: string;
  name: string;
  discount: string;
  validity: string;
  target: number;
  achieved: number;
  status: "Active" | "Upcoming" | "Expired";
  /** Dealer has opted into / applied this offer. */
  applied?: boolean;
};

export type DealerNotification = {
  id: string;
  category:
    | "Commission Update"
    | "Payout Update"
    | "License Expiry"
    | "Follow-up Reminder"
    | "Offer Notification"
    | "System Announcement";
  title: string;
  time: string;
  read: boolean;
  tone: "info" | "warning" | "success";
};

export const dealerProfile: DealerProfile = {
  dealerName: "Anand Rao",
  dealerCode: "DL-1001",
  companyName: "Anand Enterprises Pvt Ltd",
  contactPerson: "Anand Rao",
  email: "anand@anandenterprises.in",
  mobile: "+91 98765 01234",
  address: "45 Industrial Layout, Bengaluru 560001",
  branch: "Bengaluru HQ",
  territory: "South Zone",
  status: "Active",
  commissionRate: 7.5,
  creditLimit: 500000,
  creditUsed: 182400,
  memberSince: "02 Jun 2025",
};

export const dealerBank = {
  accountName: "Anand Enterprises Pvt Ltd",
  bankName: "HDFC Bank",
  accountNumber: "XXXX XXXX 4471",
  ifsc: "HDFC0001284",
  branch: "Indiranagar, Bengaluru",
  upi: "anand@okhdfcbank",
  kycStatus: "Verified" as "Verified" | "Pending" | "Rejected",
  pendingPayout: 128400,
  lastPayout: 96500,
  lastPayoutDate: "04 Aug 2026",
};

export const dealerCustomers: DealerCustomer[] = [
  {
    id: "DC-2101",
    name: "Sri Venkateswara Traders",
    contact: "+91 90000 11223",
    email: "svt@example.com",
    plan: "GoBill Premium",
    licenseStatus: "Active",
    validTill: "11 Mar 2027",
    outstanding: 0,
    status: "Active",
    lastFollowUp: "18 Aug 2026",
  },
  {
    id: "DC-2102",
    name: "Ravi Electronics",
    contact: "+91 90000 22334",
    email: "ravi@example.com",
    plan: "GoBill Standard",
    licenseStatus: "Expiring Soon",
    validTill: "09 Sep 2026",
    outstanding: 62300,
    status: "Active",
    lastFollowUp: "20 Aug 2026",
  },
  {
    id: "DC-2103",
    name: "Nova Retail Pvt Ltd",
    contact: "+91 90000 33445",
    email: "nova@example.com",
    plan: "GoBill Enterprise",
    licenseStatus: "Active",
    validTill: "28 Jan 2027",
    outstanding: 0,
    status: "Active",
    lastFollowUp: "12 Aug 2026",
  },
  {
    id: "DC-2104",
    name: "Kumar Mobiles",
    contact: "+91 90000 44556",
    email: "kumar@example.com",
    plan: "GoBill Standard",
    licenseStatus: "Expired",
    validTill: "30 Jul 2026",
    outstanding: 38750,
    status: "Inactive",
    lastFollowUp: "05 Aug 2026",
  },
  {
    id: "DC-2105",
    name: "Sunrise Distributors",
    contact: "+91 90000 55667",
    email: "sunrise@example.com",
    plan: "GoBill Premium",
    licenseStatus: "Active",
    validTill: "14 Dec 2026",
    outstanding: 56000,
    status: "Active",
    lastFollowUp: "21 Aug 2026",
  },
  {
    id: "DC-2106",
    name: "Meera Enterprises",
    contact: "+91 90000 66778",
    email: "meera@example.com",
    plan: "GoBill Free",
    licenseStatus: "Expiring Soon",
    validTill: "02 Sep 2026",
    outstanding: 74600,
    status: "Active",
    lastFollowUp: "19 Aug 2026",
  },
  {
    id: "DC-2107",
    name: "Zenith Systems",
    contact: "+91 90000 77889",
    email: "zenith@example.com",
    plan: "GoBill Premium",
    licenseStatus: "Active",
    validTill: "06 Jun 2027",
    outstanding: 0,
    status: "Active",
    lastFollowUp: "10 Aug 2026",
  },
  {
    id: "DC-2108",
    name: "Patel Agro",
    contact: "+91 90000 88990",
    email: "patel@example.com",
    plan: "GoBill Standard",
    licenseStatus: "Active",
    validTill: "22 Nov 2026",
    outstanding: 12400,
    status: "Inactive",
    lastFollowUp: "01 Aug 2026",
  },
];

export const dealerCommissions: DealerCommissionRow[] = [
  {
    id: "DCM-7401",
    reference: "INV-2026-1042",
    customer: "Sri Venkateswara Traders",
    txnAmount: 184500,
    pct: 7.5,
    amount: 13838,
    status: "Paid",
    date: "03 Aug 2026",
  },
  {
    id: "DCM-7402",
    reference: "SUB-2026-0318",
    customer: "Nova Retail Pvt Ltd",
    txnAmount: 241900,
    pct: 7.5,
    amount: 18143,
    status: "Approved",
    date: "02 Aug 2026",
  },
  {
    id: "DCM-7403",
    reference: "INV-2026-1041",
    customer: "Ravi Electronics",
    txnAmount: 62300,
    pct: 6,
    amount: 3738,
    status: "Pending",
    date: "03 Aug 2026",
  },
  {
    id: "DCM-7404",
    reference: "SUB-2026-0311",
    customer: "Sunrise Distributors",
    txnAmount: 112000,
    pct: 7.5,
    amount: 8400,
    status: "Paid",
    date: "31 Jul 2026",
  },
  {
    id: "DCM-7405",
    reference: "INV-2026-1039",
    customer: "Kumar Mobiles",
    txnAmount: 38750,
    pct: 5,
    amount: 1938,
    status: "Rejected",
    date: "01 Aug 2026",
  },
  {
    id: "DCM-7406",
    reference: "SUB-2026-0305",
    customer: "Zenith Systems",
    txnAmount: 298000,
    pct: 9,
    amount: 26820,
    status: "Approved",
    date: "28 Jul 2026",
  },
  {
    id: "DCM-7407",
    reference: "INV-2026-1031",
    customer: "Meera Enterprises",
    txnAmount: 74600,
    pct: 6,
    amount: 4476,
    status: "Pending",
    date: "26 Jul 2026",
  },
  {
    id: "DCM-7408",
    reference: "SUB-2026-0298",
    customer: "Patel Agro",
    txnAmount: 96400,
    pct: 7.5,
    amount: 7230,
    status: "Paid",
    date: "18 Jul 2026",
  },
  {
    id: "DCM-7409",
    reference: "INV-2026-1024",
    customer: "Sri Venkateswara Traders",
    txnAmount: 152000,
    pct: 7.5,
    amount: 11400,
    status: "Paid",
    date: "12 Jul 2026",
  },
  {
    id: "DCM-7410",
    reference: "SUB-2026-0284",
    customer: "Nova Retail Pvt Ltd",
    txnAmount: 188000,
    pct: 7.5,
    amount: 14100,
    status: "Pending",
    date: "08 Jul 2026",
  },
];

/** Builds the commission ledger from any commission list (same rules as before). */
export function buildDealerLedger(commissions: DealerCommissionRow[]): DealerLedgerRow[] {
  const rows: DealerLedgerRow[] = [];
  let balance = 0;
  const src = [...commissions].reverse();
  src.forEach((c, i) => {
    if (c.status === "Rejected") return;
    balance += c.amount;
    rows.push({
      id: `DL-${9200 + i}`,
      date: c.date,
      particulars: `Commission credited · ${c.reference}`,
      credit: c.amount,
      debit: 0,
      balance,
    });
    if (c.status === "Paid") {
      balance -= c.amount;
      rows.push({
        id: `DL-${9200 + i}-P`,
        date: c.date,
        particulars: `Payout settled · ${c.reference}`,
        credit: 0,
        debit: c.amount,
        balance,
      });
    }
  });
  return rows.reverse();
}

export const dealerLedger: DealerLedgerRow[] = buildDealerLedger(dealerCommissions);

export const dealerPayouts: DealerPayout[] = [
  {
    id: "PO-6101",
    amount: 96500,
    method: "Bank Transfer",
    reference: "NEFT880231",
    status: "Paid",
    transferStatus: "Settled",
    date: "04 Aug 2026",
  },
  {
    id: "PO-6102",
    amount: 42300,
    method: "UPI",
    reference: "UPI552198",
    status: "Approved",
    transferStatus: "In Transit",
    date: "01 Aug 2026",
  },
  {
    id: "PO-6103",
    amount: 128400,
    method: "Bank Transfer",
    reference: "—",
    status: "Pending",
    transferStatus: "Not Initiated",
    date: "—",
  },
  {
    id: "PO-6104",
    amount: 78900,
    method: "Bank Transfer",
    reference: "NEFT879914",
    status: "Paid",
    transferStatus: "Settled",
    date: "12 Jul 2026",
  },
  {
    id: "PO-6105",
    amount: 21400,
    method: "UPI",
    reference: "—",
    status: "Rejected",
    transferStatus: "Failed",
    date: "02 Jul 2026",
  },
];

export const dealerReferrals: DealerReferral[] = [
  {
    id: "RF-3301",
    name: "Anup Desai",
    code: "REF-AND21",
    customers: 6,
    commission: 48200,
    status: "Active",
    joined: "14 Jan 2026",
  },
  {
    id: "RF-3302",
    name: "Farah Khan",
    code: "REF-FKH08",
    customers: 4,
    commission: 31600,
    status: "Active",
    joined: "02 Mar 2026",
  },
  {
    id: "RF-3303",
    name: "Gaurav Malhotra",
    code: "REF-GMA14",
    customers: 3,
    commission: 22400,
    status: "Active",
    joined: "19 Apr 2026",
  },
  {
    id: "RF-3304",
    name: "Meera Pillai",
    code: "REF-MPI33",
    customers: 2,
    commission: 12800,
    status: "Inactive",
    joined: "08 May 2026",
  },
  {
    id: "RF-3305",
    name: "Lakshmi Rao",
    code: "REF-LRA07",
    customers: 5,
    commission: 39750,
    status: "Active",
    joined: "27 May 2026",
  },
];

export const dealerInvoices: DealerInvoice[] = [
  {
    id: "INV-2026-1042",
    customer: "Sri Venkateswara Traders",
    amount: 184500,
    status: "Paid",
    date: "03 Aug 2026",
  },
  {
    id: "INV-2026-1041",
    customer: "Ravi Electronics",
    amount: 62300,
    status: "Unpaid",
    date: "03 Aug 2026",
  },
  {
    id: "INV-2026-1040",
    customer: "Nova Retail Pvt Ltd",
    amount: 241900,
    status: "Paid",
    date: "02 Aug 2026",
  },
  {
    id: "INV-2026-1039",
    customer: "Kumar Mobiles",
    amount: 38750,
    status: "Overdue",
    date: "01 Aug 2026",
  },
  {
    id: "INV-2026-1038",
    customer: "Sunrise Distributors",
    amount: 112000,
    status: "Partial",
    date: "31 Jul 2026",
  },
  {
    id: "INV-2026-1037",
    customer: "Meera Enterprises",
    amount: 74600,
    status: "Unpaid",
    date: "30 Jul 2026",
  },
];

export const dealerSales = {
  today: 246800,
  monthly: 1874500,
  pendingPayments: 175650,
  monthlyTarget: 2500000,
};

export const dealerFollowUps: DealerFollowUp[] = [
  {
    id: "FU-8801",
    customer: "Ravi Electronics",
    date: "22 Aug 2026",
    type: "Renewal",
    status: "Pending",
    bucket: "Today",
    remarks: "License expires in 18 days — share renewal quote.",
  },
  {
    id: "FU-8802",
    customer: "Sunrise Distributors",
    date: "22 Aug 2026",
    type: "Call",
    status: "Pending",
    bucket: "Today",
    remarks: "Confirm partial payment balance of ₹56,000.",
  },
  {
    id: "FU-8803",
    customer: "Meera Enterprises",
    date: "24 Aug 2026",
    type: "Visit",
    status: "Pending",
    bucket: "Upcoming",
    remarks: "On-site demo of GoBill Standard upgrade.",
  },
  {
    id: "FU-8804",
    customer: "Zenith Systems",
    date: "26 Aug 2026",
    type: "Email",
    status: "Pending",
    bucket: "Upcoming",
    remarks: "Send add-on pricing sheet.",
  },
  {
    id: "FU-8805",
    customer: "Patel Agro",
    date: "28 Aug 2026",
    type: "WhatsApp",
    status: "Pending",
    bucket: "Upcoming",
    remarks: "Reactivation offer follow-up.",
  },
  {
    id: "FU-8806",
    customer: "Kumar Mobiles",
    date: "18 Aug 2026",
    type: "Call",
    status: "Pending",
    bucket: "Overdue",
    remarks: "Overdue ₹38,750 — escalate to branch manager.",
  },
  {
    id: "FU-8807",
    customer: "Nova Retail Pvt Ltd",
    date: "15 Aug 2026",
    type: "Visit",
    status: "Completed",
    bucket: "Overdue",
    remarks: "Enterprise renewal closed.",
  },
];

export const dealerLicenses: DealerLicense[] = [
  {
    id: "LC-5501",
    customer: "Sri Venkateswara Traders",
    key: "GB-PRE-2026-8842-XQ71",
    plan: "GoBill Premium",
    status: "Active",
    activated: "12 Mar 2026",
    expiry: "11 Mar 2027",
  },
  {
    id: "LC-5502",
    customer: "Ravi Electronics",
    key: "GB-STD-2025-4410-KM19",
    plan: "GoBill Standard",
    status: "Expiring Soon",
    activated: "10 Sep 2025",
    expiry: "09 Sep 2026",
  },
  {
    id: "LC-5503",
    customer: "Nova Retail Pvt Ltd",
    key: "GB-ENT-2026-1188-ZR04",
    plan: "GoBill Enterprise",
    status: "Active",
    activated: "29 Jan 2026",
    expiry: "28 Jan 2027",
  },
  {
    id: "LC-5504",
    customer: "Kumar Mobiles",
    key: "GB-STD-2025-7723-PL62",
    plan: "GoBill Standard",
    status: "Expired",
    activated: "31 Jul 2025",
    expiry: "30 Jul 2026",
  },
  {
    id: "LC-5505",
    customer: "Sunrise Distributors",
    key: "GB-PRE-2025-9931-TT48",
    plan: "GoBill Premium",
    status: "Active",
    activated: "15 Dec 2025",
    expiry: "14 Dec 2026",
  },
  {
    id: "LC-5506",
    customer: "Meera Enterprises",
    key: "GB-FRE-2026-2210-BC55",
    plan: "GoBill Free",
    status: "Expiring Soon",
    activated: "03 Sep 2025",
    expiry: "02 Sep 2026",
  },
  {
    id: "LC-5507",
    customer: "Zenith Systems",
    key: "GB-PRE-2026-6674-HN12",
    plan: "GoBill Premium",
    status: "Active",
    activated: "07 Jun 2026",
    expiry: "06 Jun 2027",
  },
  {
    id: "LC-5508",
    customer: "Patel Agro",
    key: "GB-STD-2025-3390-DV77",
    plan: "GoBill Standard",
    status: "Active",
    activated: "23 Nov 2025",
    expiry: "22 Nov 2026",
  },
];

export const dealerOffers: DealerOffer[] = [
  {
    id: "OF-4401",
    name: "Monsoon Premium Push",
    discount: "12% on Premium plans",
    validity: "01 Aug – 30 Sep 2026",
    target: 1200000,
    achieved: 874500,
    status: "Active",
  },
  {
    id: "OF-4402",
    name: "Enterprise Upgrade Incentive",
    discount: "₹5,000 per upgrade",
    validity: "15 Jul – 15 Sep 2026",
    target: 8,
    achieved: 5,
    status: "Active",
  },
  {
    id: "OF-4403",
    name: "Referral Booster",
    discount: "+1.5% commission",
    validity: "01 Aug – 31 Aug 2026",
    target: 10,
    achieved: 7,
    status: "Active",
  },
  {
    id: "OF-4404",
    name: "Festive Season Bonanza",
    discount: "18% on annual billing",
    validity: "01 Oct – 15 Nov 2026",
    target: 2000000,
    achieved: 0,
    status: "Upcoming",
  },
  {
    id: "OF-4405",
    name: "Q1 Target Incentive",
    discount: "2% target bonus",
    validity: "01 Apr – 30 Jun 2026",
    target: 1500000,
    achieved: 1620000,
    status: "Expired",
  },
];

export const dealerNotifications: DealerNotification[] = [
  {
    id: "dn1",
    category: "Commission Update",
    title: "₹18,143 commission approved for SUB-2026-0318",
    time: "20 min ago",
    read: false,
    tone: "success",
  },
  {
    id: "dn2",
    category: "Payout Update",
    title: "Payout PO-6102 of ₹42,300 is in transit",
    time: "2 hours ago",
    read: false,
    tone: "info",
  },
  {
    id: "dn3",
    category: "License Expiry",
    title: "Ravi Electronics license expires on 09 Sep 2026",
    time: "5 hours ago",
    read: false,
    tone: "warning",
  },
  {
    id: "dn4",
    category: "Follow-up Reminder",
    title: "2 follow-ups scheduled for today",
    time: "Today, 08:30 AM",
    read: true,
    tone: "info",
  },
  {
    id: "dn5",
    category: "Offer Notification",
    title: "Monsoon Premium Push — 73% of target achieved",
    time: "Yesterday",
    read: true,
    tone: "success",
  },
  {
    id: "dn6",
    category: "System Announcement",
    title: "Scheduled maintenance on 24 Aug 2026, 02:00–03:00 IST",
    time: "2 days ago",
    read: true,
    tone: "info",
  },
];

/** Dealer-scoped KPI roll-up. Replace with a dealer summary API later. */
export function dealerMetrics() {
  const paid = dealerCommissions
    .filter((c) => c.status === "Paid")
    .reduce((s, c) => s + c.amount, 0);
  const pending = dealerCommissions
    .filter((c) => c.status === "Pending")
    .reduce((s, c) => s + c.amount, 0);
  const approved = dealerCommissions
    .filter((c) => c.status === "Approved")
    .reduce((s, c) => s + c.amount, 0);
  return {
    totalCustomers: dealerCustomers.length,
    activeCustomers: dealerCustomers.filter((c) => c.status === "Active").length,
    totalCommission: paid + pending + approved,
    pendingCommission: pending,
    approvedCommission: approved,
    paidCommission: paid,
    monthlySales: dealerSales.monthly,
    activeReferrals: dealerReferrals.filter((r) => r.status === "Active").length,
    activeLicenses: dealerLicenses.filter((l) => l.status === "Active").length,
    expiringLicenses: dealerLicenses.filter((l) => l.status === "Expiring Soon").length,
    expiredLicenses: dealerLicenses.filter((l) => l.status === "Expired").length,
    pendingFollowUps: dealerFollowUps.filter((f) => f.status !== "Completed").length,
    outstanding: dealerCustomers.reduce((s, c) => s + c.outstanding, 0),
  };
}

export function planDistribution() {
  const map = new Map<string, number>();
  dealerLicenses.forEach((l) => map.set(l.plan, (map.get(l.plan) ?? 0) + 1));
  return [...map.entries()].map(([plan, count]) => ({ plan, count }));
}

export const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
