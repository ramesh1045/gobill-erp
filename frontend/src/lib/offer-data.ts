/* ---------------------------------------------------------------------------
 * Demo data + types for the Offer Management module.
 * Shapes mirror the future API payloads, so swapping this local seed for real
 * endpoints only means replacing the loaders below.
 * ------------------------------------------------------------------------ */

export type OfferStatus = "Draft" | "Scheduled" | "Active" | "Paused" | "Expired" | "Exhausted";

export type OfferType =
  | "Percentage Discount"
  | "Fixed Amount Discount"
  | "Special Pricing"
  | "Dealer Offer"
  | "Promotional Offer";

export type DiscountType = "Percentage" | "Fixed Amount" | "Flat Price";

export type CustomerType =
  "All Customers" | "Selected Customers" | "Dealers" | "Retailers" | "Referral Partners";

export type RedemptionEntry = {
  id: string;
  date: string;
  customer: string;
  invoice: string;
  orderValue: number;
  discount: number;
};

export type OfferActivity = {
  id: string;
  date: string;
  action: string;
  note: string;
  by: string;
};

export type Offer = {
  id: string;
  name: string;
  code: string;
  description: string;
  type: OfferType;
  discountType: DiscountType;
  discountValue: number;
  plan: string;
  customerType: CustomerType;
  dealer: string;
  products: string[];
  targets: string[];
  minPurchase: number;
  maxDiscount: number;
  startDate: string;
  endDate: string;
  usageLimit: number;
  usedCount: number;
  perCustomerLimit: number;
  perDealerLimit: number;
  status: OfferStatus;
  branch: string;
  createdDate: string;
  totalDiscountGiven: number;
  redemptions: RedemptionEntry[];
  activity: OfferActivity[];
};

/* ------------------------------- constants -------------------------------- */

export const OFFER_STATUSES: OfferStatus[] = [
  "Draft",
  "Scheduled",
  "Active",
  "Paused",
  "Expired",
  "Exhausted",
];

export const OFFER_TYPES: OfferType[] = [
  "Percentage Discount",
  "Fixed Amount Discount",
  "Special Pricing",
  "Dealer Offer",
  "Promotional Offer",
];

export const DISCOUNT_TYPES: DiscountType[] = ["Percentage", "Fixed Amount", "Flat Price"];

export const CUSTOMER_TYPES: CustomerType[] = [
  "All Customers",
  "Selected Customers",
  "Dealers",
  "Retailers",
  "Referral Partners",
];

export const OFFER_PLANS = [
  "All Plans",
  "Starter",
  "Growth",
  "Professional",
  "Enterprise",
  "GST Filing Add-on",
];

export const OFFER_DEALERS = [
  "All Dealers",
  "Shakti Enterprises",
  "Vertex Solutions",
  "Nova Retail Systems",
  "Sunrise Technologies",
  "Meridian Distributors",
];

export const OFFER_BRANCHES = ["Head Office", "Coimbatore", "Chennai", "Bengaluru", "Hyderabad"];

export const OFFER_PRODUCTS = [
  "GoBill Billing",
  "GoBill Inventory",
  "GoBill GST Suite",
  "GoBill POS Terminal",
  "GoBill Payroll",
  "GoBill Mobile App",
];

export const OFFER_TARGETS = [
  "All Customers",
  "Selected Customers",
  "Dealers",
  "Retailers",
  "Referral Partners",
  "Specific Plans",
  "Specific Products",
];

export const STATUS_TONE: Record<OfferStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  Scheduled: "bg-info/15 text-info",
  Active: "bg-success/15 text-success",
  Paused: "bg-warning/15 text-warning",
  Expired: "bg-destructive/15 text-destructive",
  Exhausted: "bg-destructive/20 text-destructive",
};

/** Usage % above which an offer counts as "reaching its limit". */
export const LIMIT_WARNING_PCT = 80;
/** Offers ending within this many days are flagged as nearing expiry. */
export const NEAR_EXPIRY_DAYS = 15;

/* -------------------------------- helpers --------------------------------- */

export const todayIso = () => new Date().toISOString().slice(0, 10);

export const addDaysIso = (days: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const daysUntil = (iso: string) =>
  Math.ceil(
    (new Date(iso + "T00:00:00").getTime() - new Date(todayIso() + "T00:00:00").getTime()) /
      86400000,
  );

export const generateOfferCode = (existing: string[] = []) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 50; attempt++) {
    const block = Array.from(
      { length: 6 },
      () => chars[Math.floor(Math.random() * chars.length)],
    ).join("");
    const code = `GB${block}`;
    if (!existing.includes(code)) return code;
  }
  return `GB${Date.now().toString(36).toUpperCase().slice(-6)}`;
};

export const usagePct = (o: Offer) =>
  o.usageLimit > 0 ? Math.min(100, Math.round((o.usedCount / o.usageLimit) * 100)) : 0;

export const remainingUsage = (o: Offer) => Math.max(0, o.usageLimit - o.usedCount);

export const isReachingLimit = (o: Offer) =>
  o.usageLimit > 0 && usagePct(o) >= LIMIT_WARNING_PCT && o.usedCount < o.usageLimit;

export const isNearExpiry = (o: Offer) => {
  const d = daysUntil(o.endDate);
  return d >= 0 && d <= NEAR_EXPIRY_DAYS;
};

/**
 * Derives the effective status. Manual states (Draft / Paused) are respected;
 * expiry and exhaustion always win for live offers.
 */
export function effectiveStatus(o: Offer): OfferStatus {
  if (o.status === "Draft" || o.status === "Paused") return o.status;
  if (daysUntil(o.endDate) < 0) return "Expired";
  if (o.usageLimit > 0 && o.usedCount >= o.usageLimit) return "Exhausted";
  if (daysUntil(o.startDate) > 0) return "Scheduled";
  if (o.status === "Expired" || o.status === "Exhausted" || o.status === "Scheduled")
    return "Active";
  return o.status;
}

export const discountLabel = (o: Offer) =>
  o.discountType === "Percentage"
    ? `${o.discountValue}%`
    : o.discountType === "Flat Price"
      ? `Flat ₹${o.discountValue.toLocaleString("en-IN")}`
      : `₹${o.discountValue.toLocaleString("en-IN")} off`;

/* --------------------------------- seed ----------------------------------- */

type SeedInput = {
  name: string;
  code: string;
  type: OfferType;
  discountType: DiscountType;
  discountValue: number;
  plan: string;
  customerType: CustomerType;
  dealer: string;
  minPurchase: number;
  maxDiscount: number;
  start: number;
  end: number;
  usageLimit: number;
  usedCount: number;
  perCustomerLimit: number;
  perDealerLimit: number;
  status: OfferStatus;
  branch: string;
  targets: string[];
  products: string[];
  description: string;
};

const SEED: SeedInput[] = [
  {
    name: "New Year Launch Offer",
    code: "GBNY2026",
    type: "Percentage Discount",
    discountType: "Percentage",
    discountValue: 20,
    plan: "Growth",
    customerType: "All Customers",
    dealer: "All Dealers",
    minPurchase: 10000,
    maxDiscount: 8000,
    start: -40,
    end: 25,
    usageLimit: 200,
    usedCount: 128,
    perCustomerLimit: 1,
    perDealerLimit: 25,
    status: "Active",
    branch: "Head Office",
    targets: ["All Customers", "Specific Plans"],
    products: ["GoBill Billing"],
    description: "Flagship new-year discount for the Growth plan across every branch.",
  },
  {
    name: "Dealer Volume Bonus",
    code: "GBDLR15",
    type: "Dealer Offer",
    discountType: "Percentage",
    discountValue: 15,
    plan: "Professional",
    customerType: "Dealers",
    dealer: "Shakti Enterprises",
    minPurchase: 50000,
    maxDiscount: 20000,
    start: -18,
    end: 42,
    usageLimit: 60,
    usedCount: 51,
    perCustomerLimit: 3,
    perDealerLimit: 20,
    status: "Active",
    branch: "Coimbatore",
    targets: ["Dealers", "Specific Plans"],
    products: ["GoBill Billing", "GoBill Inventory"],
    description: "Volume-linked bonus for dealers crossing ₹50k per order.",
  },
  {
    name: "GST Suite Festive Deal",
    code: "GBGST25",
    type: "Promotional Offer",
    discountType: "Fixed Amount",
    discountValue: 2500,
    plan: "GST Filing Add-on",
    customerType: "All Customers",
    dealer: "All Dealers",
    minPurchase: 7500,
    maxDiscount: 2500,
    start: -6,
    end: 9,
    usageLimit: 150,
    usedCount: 142,
    perCustomerLimit: 1,
    perDealerLimit: 15,
    status: "Active",
    branch: "Chennai",
    targets: ["All Customers", "Specific Products"],
    products: ["GoBill GST Suite"],
    description: "Flat ₹2,500 off on the GST filing add-on during the festive window.",
  },
  {
    name: "Retailer Starter Pack",
    code: "GBRET10",
    type: "Percentage Discount",
    discountType: "Percentage",
    discountValue: 10,
    plan: "Starter",
    customerType: "Retailers",
    dealer: "Nova Retail Systems",
    minPurchase: 5000,
    maxDiscount: 3000,
    start: -70,
    end: -5,
    usageLimit: 120,
    usedCount: 87,
    perCustomerLimit: 2,
    perDealerLimit: 30,
    status: "Active",
    branch: "Bengaluru",
    targets: ["Retailers"],
    products: ["GoBill POS Terminal"],
    description: "Entry discount for retailers onboarding on the Starter plan.",
  },
  {
    name: "Enterprise Annual Special",
    code: "GBENT50",
    type: "Special Pricing",
    discountType: "Flat Price",
    discountValue: 149000,
    plan: "Enterprise",
    customerType: "Selected Customers",
    dealer: "Vertex Solutions",
    minPurchase: 150000,
    maxDiscount: 60000,
    start: 8,
    end: 98,
    usageLimit: 25,
    usedCount: 0,
    perCustomerLimit: 1,
    perDealerLimit: 5,
    status: "Scheduled",
    branch: "Head Office",
    targets: ["Selected Customers", "Specific Plans"],
    products: ["GoBill Billing", "GoBill Payroll"],
    description: "Negotiated flat annual price for enterprise accounts.",
  },
  {
    name: "Referral Partner Boost",
    code: "GBREF12",
    type: "Promotional Offer",
    discountType: "Percentage",
    discountValue: 12,
    plan: "All Plans",
    customerType: "Referral Partners",
    dealer: "All Dealers",
    minPurchase: 8000,
    maxDiscount: 6000,
    start: 14,
    end: 74,
    usageLimit: 80,
    usedCount: 0,
    perCustomerLimit: 2,
    perDealerLimit: 10,
    status: "Scheduled",
    branch: "Hyderabad",
    targets: ["Referral Partners"],
    products: ["GoBill Mobile App"],
    description: "Boost campaign for referral partners bringing in new subscriptions.",
  },
  {
    name: "Monsoon Clearance",
    code: "GBMON30",
    type: "Percentage Discount",
    discountType: "Percentage",
    discountValue: 30,
    plan: "Starter",
    customerType: "All Customers",
    dealer: "All Dealers",
    minPurchase: 4000,
    maxDiscount: 4000,
    start: -120,
    end: -46,
    usageLimit: 100,
    usedCount: 94,
    perCustomerLimit: 1,
    perDealerLimit: 20,
    status: "Active",
    branch: "Chennai",
    targets: ["All Customers"],
    products: ["GoBill Billing"],
    description: "Seasonal clearance discount for the Starter plan.",
  },
  {
    name: "POS Terminal Bundle",
    code: "GBPOS20",
    type: "Special Pricing",
    discountType: "Fixed Amount",
    discountValue: 5000,
    plan: "Professional",
    customerType: "Dealers",
    dealer: "Sunrise Technologies",
    minPurchase: 40000,
    maxDiscount: 5000,
    start: -30,
    end: 60,
    usageLimit: 40,
    usedCount: 40,
    perCustomerLimit: 2,
    perDealerLimit: 12,
    status: "Active",
    branch: "Coimbatore",
    targets: ["Dealers", "Specific Products"],
    products: ["GoBill POS Terminal", "GoBill Inventory"],
    description: "Hardware bundle discount when purchased with the Professional plan.",
  },
  {
    name: "Payroll Add-on Trial Offer",
    code: "GBPAY18",
    type: "Fixed Amount Discount",
    discountType: "Fixed Amount",
    discountValue: 1800,
    plan: "Growth",
    customerType: "All Customers",
    dealer: "All Dealers",
    minPurchase: 6000,
    maxDiscount: 1800,
    start: -12,
    end: 33,
    usageLimit: 250,
    usedCount: 61,
    perCustomerLimit: 1,
    perDealerLimit: 40,
    status: "Active",
    branch: "Bengaluru",
    targets: ["All Customers", "Specific Products"],
    products: ["GoBill Payroll"],
    description: "Introductory discount for customers adding the payroll module.",
  },
  {
    name: "Meridian Distributor Deal",
    code: "GBMER22",
    type: "Dealer Offer",
    discountType: "Percentage",
    discountValue: 22,
    plan: "Enterprise",
    customerType: "Dealers",
    dealer: "Meridian Distributors",
    minPurchase: 90000,
    maxDiscount: 35000,
    start: -25,
    end: 15,
    usageLimit: 30,
    usedCount: 12,
    perCustomerLimit: 2,
    perDealerLimit: 30,
    status: "Paused",
    branch: "Hyderabad",
    targets: ["Dealers"],
    products: ["GoBill Billing", "GoBill GST Suite"],
    description: "Paused pending revised margin approval from finance.",
  },
  {
    name: "Mobile App Early Access",
    code: "GBAPP08",
    type: "Promotional Offer",
    discountType: "Percentage",
    discountValue: 8,
    plan: "All Plans",
    customerType: "All Customers",
    dealer: "All Dealers",
    minPurchase: 3000,
    maxDiscount: 2000,
    start: 3,
    end: 63,
    usageLimit: 400,
    usedCount: 0,
    perCustomerLimit: 1,
    perDealerLimit: 50,
    status: "Draft",
    branch: "Head Office",
    targets: ["All Customers", "Specific Products"],
    products: ["GoBill Mobile App"],
    description: "Draft campaign for the mobile app early-access programme.",
  },
  {
    name: "Chennai Branch Anniversary",
    code: "GBCHN14",
    type: "Percentage Discount",
    discountType: "Percentage",
    discountValue: 14,
    plan: "Growth",
    customerType: "Selected Customers",
    dealer: "All Dealers",
    minPurchase: 9000,
    maxDiscount: 5000,
    start: -9,
    end: 6,
    usageLimit: 90,
    usedCount: 78,
    perCustomerLimit: 1,
    perDealerLimit: 18,
    status: "Active",
    branch: "Chennai",
    targets: ["Selected Customers"],
    products: ["GoBill Billing"],
    description: "Branch anniversary campaign for existing Chennai customers.",
  },
  {
    name: "Inventory Upgrade Offer",
    code: "GBINV11",
    type: "Fixed Amount Discount",
    discountType: "Fixed Amount",
    discountValue: 3200,
    plan: "Professional",
    customerType: "Retailers",
    dealer: "Nova Retail Systems",
    minPurchase: 15000,
    maxDiscount: 3200,
    start: -55,
    end: -12,
    usageLimit: 70,
    usedCount: 44,
    perCustomerLimit: 1,
    perDealerLimit: 14,
    status: "Active",
    branch: "Bengaluru",
    targets: ["Retailers", "Specific Products"],
    products: ["GoBill Inventory"],
    description: "Upgrade incentive for retailers moving to the inventory module.",
  },
  {
    name: "Vertex Enterprise Renewal",
    code: "GBVTX18",
    type: "Dealer Offer",
    discountType: "Percentage",
    discountValue: 18,
    plan: "Enterprise",
    customerType: "Dealers",
    dealer: "Vertex Solutions",
    minPurchase: 120000,
    maxDiscount: 45000,
    start: -3,
    end: 87,
    usageLimit: 20,
    usedCount: 4,
    perCustomerLimit: 2,
    perDealerLimit: 20,
    status: "Active",
    branch: "Head Office",
    targets: ["Dealers", "Specific Plans"],
    products: ["GoBill Billing", "GoBill Payroll"],
    description: "Renewal margin uplift for Vertex enterprise accounts.",
  },
  {
    name: "Weekend Flash Sale",
    code: "GBFLS25",
    type: "Percentage Discount",
    discountType: "Percentage",
    discountValue: 25,
    plan: "Starter",
    customerType: "All Customers",
    dealer: "All Dealers",
    minPurchase: 3500,
    maxDiscount: 2500,
    start: -2,
    end: 2,
    usageLimit: 50,
    usedCount: 47,
    perCustomerLimit: 1,
    perDealerLimit: 10,
    status: "Active",
    branch: "Coimbatore",
    targets: ["All Customers"],
    products: ["GoBill Billing"],
    description: "Short-window flash sale running over the weekend.",
  },
  {
    name: "Referral Diwali Campaign",
    code: "GBDIW16",
    type: "Promotional Offer",
    discountType: "Percentage",
    discountValue: 16,
    plan: "Growth",
    customerType: "Referral Partners",
    dealer: "All Dealers",
    minPurchase: 11000,
    maxDiscount: 7000,
    start: -150,
    end: -95,
    usageLimit: 130,
    usedCount: 121,
    perCustomerLimit: 2,
    perDealerLimit: 25,
    status: "Active",
    branch: "Hyderabad",
    targets: ["Referral Partners", "Specific Plans"],
    products: ["GoBill Billing", "GoBill Mobile App"],
    description: "Festive referral campaign that closed last quarter.",
  },
];

const CUSTOMERS = [
  "Anitha Traders",
  "Kumar Electricals",
  "Sri Balaji Stores",
  "Nexa Retail",
  "Green Leaf Foods",
  "Prime Hardware",
  "Vishal Agencies",
  "Sunrise Bakers",
];

function buildRedemptions(prefix: string, count: number, avgDiscount: number): RedemptionEntry[] {
  return Array.from({ length: Math.min(count, 8) }, (_, i) => {
    const orderValue = 8000 + ((i * 4731) % 62000);
    const discount = Math.round(avgDiscount * (0.7 + ((i * 13) % 7) / 10));
    return {
      id: `${prefix}-RDM-${String(i + 1).padStart(3, "0")}`,
      date: addDaysIso(-(3 + i * 4)),
      customer: CUSTOMERS[(i * 3) % CUSTOMERS.length],
      invoice: `INV-2026-${String(1200 + i * 37).padStart(5, "0")}`,
      orderValue,
      discount,
    };
  });
}

export const seedOffers: Offer[] = SEED.map((s, idx) => {
  const id = `OFR-${String(1001 + idx)}`;
  const avgDiscount =
    s.discountType === "Percentage"
      ? Math.min(s.maxDiscount, Math.round((s.minPurchase * s.discountValue) / 100))
      : Math.min(s.maxDiscount || s.discountValue, s.discountValue);
  const redemptions = buildRedemptions(id, s.usedCount, avgDiscount || 1200);
  return {
    id,
    name: s.name,
    code: s.code,
    description: s.description,
    type: s.type,
    discountType: s.discountType,
    discountValue: s.discountValue,
    plan: s.plan,
    customerType: s.customerType,
    dealer: s.dealer,
    products: s.products,
    targets: s.targets,
    minPurchase: s.minPurchase,
    maxDiscount: s.maxDiscount,
    startDate: addDaysIso(s.start),
    endDate: addDaysIso(s.end),
    usageLimit: s.usageLimit,
    usedCount: s.usedCount,
    perCustomerLimit: s.perCustomerLimit,
    perDealerLimit: s.perDealerLimit,
    status: s.status,
    branch: s.branch,
    createdDate: addDaysIso(s.start - 7),
    totalDiscountGiven: s.usedCount * (avgDiscount || 1200),
    redemptions,
    activity: [
      {
        id: `${id}-ACT-1`,
        date: addDaysIso(s.start - 7),
        action: "Created",
        note: `Offer drafted for ${s.plan}.`,
        by: "Admin",
      },
      {
        id: `${id}-ACT-2`,
        date: addDaysIso(s.start),
        action: "Published",
        note: `Validity set to ${addDaysIso(s.start)} → ${addDaysIso(s.end)}.`,
        by: "Admin",
      },
      ...(s.usedCount > 0
        ? [
            {
              id: `${id}-ACT-3`,
              date: addDaysIso(Math.min(-1, s.start + 2)),
              action: "Redeemed",
              note: `${s.usedCount} redemptions recorded so far.`,
              by: "System",
            },
          ]
        : []),
      ...(s.status === "Paused"
        ? [
            {
              id: `${id}-ACT-4`,
              date: addDaysIso(-4),
              action: "Paused",
              note: "Paused by admin pending approval.",
              by: "Admin",
            },
          ]
        : []),
    ],
  };
});
