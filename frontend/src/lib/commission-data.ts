/* ---------------------------------------------------------------------------
 * Demo dataset for the Admin › Commission Management module.
 * Local-only seed data — shaped so it can be swapped for API responses later.
 * ------------------------------------------------------------------------ */

export type CommissionStatus = "Pending" | "Approved" | "Paid" | "Rejected";
export type BeneficiaryType = "Dealer" | "Referral" | "Staff";

export type RuleType =
  | "Dealer %"
  | "Referral %"
  | "Staff %"
  | "Product-wise"
  | "Category-wise"
  | "Slab-based"
  | "Target-based";

export type CommissionRule = {
  id: string;
  name: string;
  type: RuleType;
  applies: string;
  rate: number;
  fromValue: number;
  toValue: number;
  branch: string;
  status: "Active" | "Inactive";
  updated: string;
};

export type CommissionTxn = {
  id: string;
  customer: string;
  dealer: string;
  referral: string;
  staff: string;
  invoice: string;
  value: number;
  pct: number;
  amount: number;
  status: CommissionStatus;
  created: string;
  branch: string;
};

export type LedgerEntry = {
  id: string;
  beneficiary: string;
  type: BeneficiaryType;
  credit: number;
  debit: number;
  balance: number;
  remarks: string;
  date: string;
  branch: string;
};

export type Payout = {
  id: string;
  beneficiary: string;
  type: BeneficiaryType;
  amount: number;
  status: CommissionStatus;
  method: "Bank Transfer" | "UPI";
  reference: string;
  upi: string;
  bankStatus: "Not Initiated" | "In Transit" | "Settled" | "Failed";
  txnDate: string;
  branch: string;
};

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
};

export const COMMISSION_BRANCHES = ["Mumbai HQ", "Pune", "Ahmedabad", "Bengaluru", "Delhi NCR"];
export const DEALER_NAMES = [
  "Shree Balaji Distributors",
  "Nova Agencies",
  "Sai Electricals",
  "Kohli Traders",
  "Deccan Supplies",
];
export const REFERRAL_NAMES = [
  "Anup Desai",
  "Farah Khan",
  "Gaurav Malhotra",
  "Meera Pillai",
  "Lakshmi Rao",
];
export const STAFF_NAMES = [
  "Rohit Kulkarni",
  "Priya Menon",
  "Amit Sethi",
  "Divya Rane",
  "Karan Bhatt",
];

export const COMMISSION_RULES: CommissionRule[] = [
  {
    id: "CR-1001",
    name: "Standard dealer payout",
    type: "Dealer %",
    applies: "All dealers",
    rate: 7.5,
    fromValue: 0,
    toValue: 0,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-28",
  },
  {
    id: "CR-1002",
    name: "Referral partner payout",
    type: "Referral %",
    applies: "All referrals",
    rate: 3,
    fromValue: 0,
    toValue: 0,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-28",
  },
  {
    id: "CR-1003",
    name: "Sales staff incentive",
    type: "Staff %",
    applies: "Sales executives",
    rate: 2.5,
    fromValue: 0,
    toValue: 0,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-20",
  },
  {
    id: "CR-1004",
    name: "GoBill Premium licence",
    type: "Product-wise",
    applies: "GoBill Premium (SKU-PRM01)",
    rate: 9,
    fromValue: 0,
    toValue: 0,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-15",
  },
  {
    id: "CR-1005",
    name: "Accounting suite category",
    type: "Category-wise",
    applies: "Accounting & GST",
    rate: 6,
    fromValue: 0,
    toValue: 0,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-11",
  },
  {
    id: "CR-1006",
    name: "Slab 1 — up to ₹2L",
    type: "Slab-based",
    applies: "Dealer monthly billing",
    rate: 5,
    fromValue: 0,
    toValue: 200000,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-02",
  },
  {
    id: "CR-1007",
    name: "Slab 2 — ₹2L to ₹8L",
    type: "Slab-based",
    applies: "Dealer monthly billing",
    rate: 8,
    fromValue: 200000,
    toValue: 800000,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-02",
  },
  {
    id: "CR-1008",
    name: "Slab 3 — above ₹8L",
    type: "Slab-based",
    applies: "Dealer monthly billing",
    rate: 11,
    fromValue: 800000,
    toValue: 0,
    branch: "All branches",
    status: "Active",
    updated: "2026-07-02",
  },
  {
    id: "CR-1009",
    name: "Quarterly target bonus",
    type: "Target-based",
    applies: "₹15L quarterly target",
    rate: 2,
    fromValue: 1500000,
    toValue: 0,
    branch: "Mumbai HQ",
    status: "Active",
    updated: "2026-06-30",
  },
  {
    id: "CR-1010",
    name: "Legacy referral scheme",
    type: "Referral %",
    applies: "Pre-2025 referrals",
    rate: 4.5,
    fromValue: 0,
    toValue: 0,
    branch: "Pune",
    status: "Inactive",
    updated: "2026-05-18",
  },
];

const CUSTOMERS = [
  "Aarvi Traders",
  "SNS Retail",
  "Zenith Tech",
  "Royal Steel",
  "Vertex Labs",
  "Patel Agro",
  "RK Enterprise",
  "Sunrise Trade",
  "Greenleaf Foods",
  "Vista Parts",
  "Orbit Systems",
  "Nakoda Prints",
  "Bluewave Marine",
  "Trident Tools",
  "Sahyadri Mills",
];

const STATUSES: CommissionStatus[] = ["Pending", "Approved", "Paid", "Rejected"];

function buildTxns(): CommissionTxn[] {
  const rows: CommissionTxn[] = [];
  for (let i = 0; i < 28; i++) {
    const value = 45000 + ((i * 37619) % 780000);
    const pct = [2.5, 3, 5, 6, 7.5, 8, 9, 11][i % 8];
    const status = STATUSES[i % 4 === 3 && i % 7 === 3 ? 3 : i % 3];
    const day = 28 - i;
    const date = day > 0 ? `2026-08-${String(Math.min(day, 5)).padStart(2, "0")}` : "2026-07-30";
    rows.push({
      id: `CT-${7300 - i}`,
      customer: CUSTOMERS[i % CUSTOMERS.length],
      dealer: DEALER_NAMES[i % DEALER_NAMES.length],
      referral: i % 3 === 0 ? REFERRAL_NAMES[i % REFERRAL_NAMES.length] : "—",
      staff: STAFF_NAMES[i % STAFF_NAMES.length],
      invoice: `INV-2026-${String(4120 - i).padStart(4, "0")}`,
      value,
      pct,
      amount: Math.round((value * pct) / 100),
      status,
      created: i < 6 ? "2026-08-05" : date,
      branch: COMMISSION_BRANCHES[i % COMMISSION_BRANCHES.length],
    });
  }
  return rows;
}

export const COMMISSION_TXNS: CommissionTxn[] = buildTxns();

function buildLedger(): LedgerEntry[] {
  const people: { name: string; type: BeneficiaryType }[] = [
    ...DEALER_NAMES.map((n) => ({ name: n, type: "Dealer" as const })),
    ...REFERRAL_NAMES.map((n) => ({ name: n, type: "Referral" as const })),
    ...STAFF_NAMES.map((n) => ({ name: n, type: "Staff" as const })),
  ];
  const rows: LedgerEntry[] = [];
  people.forEach((p, pi) => {
    let balance = 0;
    for (let i = 0; i < 2; i++) {
      const credit = 12000 + ((pi * 9173 + i * 5411) % 88000);
      const debit = i === 1 ? Math.round(credit * 0.6) : 0;
      balance += credit - debit;
      rows.push({
        id: `CL-${9100 + pi * 2 + i}`,
        beneficiary: p.name,
        type: p.type,
        credit,
        debit,
        balance,
        remarks: debit
          ? "Payout settled against earned commission"
          : "Commission credited on invoice settlement",
        date: `2026-0${i === 0 ? 7 : 8}-${String(10 + pi).padStart(2, "0")}`,
        branch: COMMISSION_BRANCHES[pi % COMMISSION_BRANCHES.length],
      });
    }
  });
  return rows.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export const COMMISSION_LEDGER: LedgerEntry[] = buildLedger();

function buildPayouts(): Payout[] {
  const people: { name: string; type: BeneficiaryType }[] = [
    ...DEALER_NAMES.map((n) => ({ name: n, type: "Dealer" as const })),
    ...REFERRAL_NAMES.map((n) => ({ name: n, type: "Referral" as const })),
    ...STAFF_NAMES.map((n) => ({ name: n, type: "Staff" as const })),
  ];
  return people.map((p, i) => {
    const status = STATUSES[i % 4];
    const method = i % 2 === 0 ? "Bank Transfer" : "UPI";
    return {
      id: `PO-${5200 + i}`,
      beneficiary: p.name,
      type: p.type,
      amount: 18000 + ((i * 15473) % 142000),
      status,
      method: method as Payout["method"],
      reference: status === "Paid" ? `NEFT${880012 + i}` : "—",
      upi: method === "UPI" ? `${p.name.split(" ")[0].toLowerCase()}@okhdfcbank` : "—",
      bankStatus:
        status === "Paid"
          ? "Settled"
          : status === "Approved"
            ? "In Transit"
            : status === "Rejected"
              ? "Failed"
              : "Not Initiated",
      txnDate: status === "Paid" ? `2026-08-0${(i % 4) + 1}` : "—",
      branch: COMMISSION_BRANCHES[i % COMMISSION_BRANCHES.length],
    };
  });
}

export const COMMISSION_PAYOUTS: Payout[] = buildPayouts();

export const COMMISSION_AUDIT: AuditEntry[] = [
  {
    id: "CA-4401",
    at: "2026-08-05 09:42",
    actor: "Admin User",
    action: "Rule updated",
    detail: "CR-1001 dealer rate changed from 7% to 7.5%",
  },
  {
    id: "CA-4400",
    at: "2026-08-04 18:10",
    actor: "Admin User",
    action: "Payout paid",
    detail: "PO-5203 marked paid · NEFT880015",
  },
  {
    id: "CA-4399",
    at: "2026-08-04 16:55",
    actor: "Finance Ops",
    action: "Payout approved",
    detail: "PO-5206 approved for ₹64,200",
  },
  {
    id: "CA-4398",
    at: "2026-08-03 12:31",
    actor: "Admin User",
    action: "Rule created",
    detail: "CR-1009 quarterly target bonus added",
  },
  {
    id: "CA-4397",
    at: "2026-08-02 10:07",
    actor: "Finance Ops",
    action: "Payout rejected",
    detail: "PO-5209 rejected · bank details incomplete",
  },
];

export const COMMISSION_MONTHLY = [
  { month: "Mar", dealer: 412000, referral: 128000, staff: 96000 },
  { month: "Apr", dealer: 468000, referral: 141000, staff: 102000 },
  { month: "May", dealer: 521000, referral: 155000, staff: 118000 },
  { month: "Jun", dealer: 498000, referral: 149000, staff: 111000 },
  { month: "Jul", dealer: 574000, referral: 172000, staff: 129000 },
  { month: "Aug", dealer: 318000, referral: 94000, staff: 71000 },
];
