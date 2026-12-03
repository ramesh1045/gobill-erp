// Tariff Plans & Validity — local demo data + pure helpers.
// Shaped so a future backend/API can replace the seeds without UI changes.

export const PLAN_TYPES = ["Free", "Standard", "Premium", "Enterprise", "Custom"] as const;
export const BILLING_CYCLES = [
  "Monthly",
  "Quarterly",
  "Half-Yearly",
  "Yearly",
  "Lifetime",
  "Custom",
] as const;
export const PLAN_STATUSES = ["Active", "Inactive"] as const;
export const SUBSCRIPTION_STATUSES = [
  "Active",
  "Expiring Soon",
  "Expired",
  "Suspended",
  "Cancelled",
] as const;
export const PAYMENT_STATUSES = ["Paid", "Pending", "Failed", "Refunded"] as const;

export type PlanType = (typeof PLAN_TYPES)[number];
export type BillingCycle = (typeof BILLING_CYCLES)[number];
export type PlanStatus = (typeof PLAN_STATUSES)[number];
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const FEATURE_MODULES = [
  "Sales / Billing",
  "Inventory",
  "Purchase",
  "Accounts",
  "Reports",
  "Production",
  "Service Center",
  "Warranty",
  "Retailer",
  "Dealer",
  "Notifications",
  "Advanced Reports",
  "Custom Add-ons",
] as const;

export type FeatureConfig = {
  enabled: boolean;
  usageLimit: number; // 0 = unlimited
  userLimit: number;
  docLimit: number;
};

export type PlanEvent = { at: string; action: string; detail: string; actor: string };

export type TariffPlan = {
  id: string;
  name: string;
  code: string;
  description: string;
  type: PlanType;
  basePrice: number;
  discount: number; // percent
  dealerPrice: number; // absolute, 0 = derive from base
  promoPrice: number; // absolute, 0 = none
  customPrice: number; // absolute, 0 = none
  cycle: BillingCycle;
  validityDays: number;
  renewalDays: number;
  gracePeriodDays: number;
  reminderDays: number;
  autoRenew: boolean;
  startDate: string;
  expiryDate: string;
  status: PlanStatus;
  subscribers: number;
  features: Record<string, FeatureConfig>;
  history: PlanEvent[];
};

export type Subscription = {
  id: string;
  customer: string;
  dealer: string;
  planCode: string;
  planName: string;
  start: string;
  expiry: string;
  renewal: string;
  status: SubscriptionStatus;
  amount: number;
  payment: PaymentStatus;
};

export const DEALERS = [
  "Sri Balaji Systems",
  "Nova Retail Tech",
  "Metro Infotech",
  "Coastal Business Solutions",
  "Direct (No dealer)",
];

/* ------------------------------------------------------------------ helpers */

const iso = (d: Date) => d.toISOString().slice(0, 10);
export const shift = (days: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return iso(d);
};

export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

/** Final payable price after discount / dealer / promo / custom overrides. */
export function finalPrice(p: {
  basePrice: number;
  discount: number;
  dealerPrice: number;
  promoPrice: number;
  customPrice: number;
}) {
  if (p.customPrice > 0) return p.customPrice;
  if (p.promoPrice > 0) return p.promoPrice;
  const discounted = Math.max(0, Math.round(p.basePrice * (1 - (p.discount || 0) / 100)));
  return discounted;
}

/** Validity state derived from an expiry date. */
export function validityState(
  expiry: string,
  soonDays = 30,
): "Active" | "Expiring Soon" | "Expired" {
  if (!expiry) return "Active";
  const left = daysBetween(iso(new Date()), expiry);
  if (left < 0) return "Expired";
  if (left <= soonDays) return "Expiring Soon";
  return "Active";
}

export const CYCLE_DAYS: Record<BillingCycle, number> = {
  Monthly: 30,
  Quarterly: 90,
  "Half-Yearly": 180,
  Yearly: 365,
  Lifetime: 36500,
  Custom: 30,
};

/** Validation shared by the create / edit dialog. */
export function validatePlan(p: TariffPlan, others: TariffPlan[]): string | null {
  if (!p.name.trim()) return "Plan name is required.";
  if (!/^[A-Z0-9-]{3,20}$/.test(p.code.trim()))
    return "Plan code must be 3–20 characters (A–Z, 0–9, hyphen).";
  if (others.some((o) => o.id !== p.id && o.code.toUpperCase() === p.code.trim().toUpperCase()))
    return "This plan code already exists. Use a unique code.";
  if (p.type === "Free" && p.basePrice > 0) return "Free plans must have a price of 0.";
  if (p.type !== "Free" && p.basePrice <= 0) return "Price must be greater than 0 for paid plans.";
  if (p.basePrice < 0 || p.dealerPrice < 0 || p.promoPrice < 0 || p.customPrice < 0)
    return "Prices cannot be negative.";
  if (p.discount < 0 || p.discount > 100) return "Discount must be between 0 and 100%.";
  if (p.promoPrice > 0 && p.promoPrice > p.basePrice)
    return "Promotional price cannot exceed the base price.";
  if (p.validityDays <= 0 || p.validityDays > 36500)
    return "Validity must be between 1 and 36500 days.";
  if (p.gracePeriodDays < 0 || p.gracePeriodDays > 90)
    return "Grace period must be between 0 and 90 days.";
  if (p.startDate && p.expiryDate && p.expiryDate < p.startDate)
    return "Expiry date cannot be before the start date.";
  return null;
}

const feat = (enabled: boolean, usageLimit = 0, userLimit = 0, docLimit = 0): FeatureConfig => ({
  enabled,
  usageLimit,
  userLimit,
  docLimit,
});

function features(spec: Partial<Record<string, FeatureConfig>>, fallback: FeatureConfig) {
  const out: Record<string, FeatureConfig> = {};
  FEATURE_MODULES.forEach((m) => {
    out[m] = spec[m] ?? { ...fallback };
  });
  return out;
}

const ev = (at: string, action: string, detail: string): PlanEvent => ({
  at,
  action,
  detail,
  actor: "Admin",
});

/* -------------------------------------------------------------------- seeds */

export const TARIFF_PLANS: TariffPlan[] = [
  {
    id: "PLN-001",
    name: "Starter Free",
    code: "GB-FREE",
    type: "Free",
    description: "Entry plan for single-counter shops evaluating GoBill ERP.",
    basePrice: 0,
    discount: 0,
    dealerPrice: 0,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Monthly",
    validityDays: 30,
    renewalDays: 30,
    gracePeriodDays: 3,
    reminderDays: 7,
    autoRenew: false,
    startDate: shift(-210),
    expiryDate: shift(420),
    status: "Active",
    subscribers: 184,
    features: features(
      {
        "Sales / Billing": feat(true, 100, 1, 100),
        Inventory: feat(true, 200, 1, 0),
        Reports: feat(true, 10, 1, 10),
        Notifications: feat(true, 50, 1, 0),
      },
      feat(false),
    ),
    history: [
      ev(shift(-210), "Plan created", "Starter Free launched for trials"),
      ev(shift(-40), "Pricing reviewed", "Kept free with a 30 day validity"),
    ],
  },
  {
    id: "PLN-002",
    name: "Standard Retail",
    code: "GB-STD-M",
    type: "Standard",
    description: "Monthly plan for retail counters with billing, stock and GST reports.",
    basePrice: 1499,
    discount: 10,
    dealerPrice: 1199,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Monthly",
    validityDays: 30,
    renewalDays: 30,
    gracePeriodDays: 7,
    reminderDays: 7,
    autoRenew: true,
    startDate: shift(-330),
    expiryDate: shift(21),
    status: "Active",
    subscribers: 412,
    features: features(
      {
        "Sales / Billing": feat(true, 0, 5, 2000),
        Inventory: feat(true, 5000, 5, 0),
        Purchase: feat(true, 1000, 3, 500),
        Accounts: feat(true, 0, 3, 500),
        Reports: feat(true, 0, 5, 200),
        Retailer: feat(true, 100, 3, 0),
        Notifications: feat(true, 2000, 5, 0),
      },
      feat(false),
    ),
    history: [
      ev(shift(-330), "Plan created", "Standard Retail released"),
      ev(shift(-60), "Discount applied", "10% festive discount enabled"),
    ],
  },
  {
    id: "PLN-003",
    name: "Standard Annual",
    code: "GB-STD-Y",
    type: "Standard",
    description: "Yearly commitment of the Standard plan with two months free.",
    basePrice: 14990,
    discount: 15,
    dealerPrice: 11990,
    promoPrice: 11499,
    customPrice: 0,
    cycle: "Yearly",
    validityDays: 365,
    renewalDays: 365,
    gracePeriodDays: 15,
    reminderDays: 30,
    autoRenew: true,
    startDate: shift(-300),
    expiryDate: shift(65),
    status: "Active",
    subscribers: 268,
    features: features(
      {
        "Sales / Billing": feat(true, 0, 8, 0),
        Inventory: feat(true, 0, 8, 0),
        Purchase: feat(true, 5000, 5, 2000),
        Accounts: feat(true, 0, 5, 2000),
        Reports: feat(true, 0, 8, 1000),
        Warranty: feat(true, 500, 3, 500),
        Retailer: feat(true, 300, 5, 0),
        Notifications: feat(true, 0, 8, 0),
      },
      feat(false),
    ),
    history: [
      ev(shift(-300), "Plan created", "Annual variant of Standard"),
      ev(shift(-15), "Promo price set", "Introductory ₹11,499 promo"),
    ],
  },
  {
    id: "PLN-004",
    name: "Premium Business",
    code: "GB-PREM",
    type: "Premium",
    description: "Multi-branch plan with production, service centre and advanced reporting.",
    basePrice: 3499,
    discount: 5,
    dealerPrice: 2999,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Monthly",
    validityDays: 30,
    renewalDays: 30,
    gracePeriodDays: 10,
    reminderDays: 10,
    autoRenew: true,
    startDate: shift(-260),
    expiryDate: shift(12),
    status: "Active",
    subscribers: 137,
    features: features(
      {
        "Sales / Billing": feat(true, 0, 25, 0),
        Inventory: feat(true, 0, 25, 0),
        Purchase: feat(true, 0, 15, 0),
        Accounts: feat(true, 0, 15, 0),
        Reports: feat(true, 0, 25, 0),
        Production: feat(true, 5000, 10, 2000),
        "Service Center": feat(true, 3000, 10, 1500),
        Warranty: feat(true, 3000, 10, 1500),
        Retailer: feat(true, 1000, 15, 0),
        Dealer: feat(true, 250, 10, 0),
        Notifications: feat(true, 0, 25, 0),
        "Advanced Reports": feat(true, 0, 10, 500),
      },
      feat(false),
    ),
    history: [
      ev(shift(-260), "Plan created", "Premium Business launched"),
      ev(shift(-30), "Feature matrix updated", "Advanced Reports enabled"),
    ],
  },
  {
    id: "PLN-005",
    name: "Enterprise Cloud",
    code: "GB-ENT",
    type: "Enterprise",
    description: "Unlimited users, private cloud, dedicated onboarding and SLA support.",
    basePrice: 89000,
    discount: 0,
    dealerPrice: 79000,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Yearly",
    validityDays: 365,
    renewalDays: 365,
    gracePeriodDays: 30,
    reminderDays: 45,
    autoRenew: true,
    startDate: shift(-190),
    expiryDate: shift(175),
    status: "Active",
    subscribers: 26,
    features: features({}, feat(true, 0, 0, 0)),
    history: [ev(shift(-190), "Plan created", "Enterprise Cloud tier introduced")],
  },
  {
    id: "PLN-006",
    name: "Service Centre Pro",
    code: "GB-SVC",
    type: "Custom",
    description: "Custom bundle for service franchises — jobs, warranty and dealer payouts.",
    basePrice: 2599,
    discount: 0,
    dealerPrice: 2299,
    promoPrice: 0,
    customPrice: 2399,
    cycle: "Quarterly",
    validityDays: 90,
    renewalDays: 90,
    gracePeriodDays: 7,
    reminderDays: 14,
    autoRenew: false,
    startDate: shift(-120),
    expiryDate: shift(8),
    status: "Active",
    subscribers: 48,
    features: features(
      {
        "Sales / Billing": feat(true, 3000, 10, 3000),
        Inventory: feat(true, 4000, 10, 0),
        "Service Center": feat(true, 0, 12, 5000),
        Warranty: feat(true, 0, 12, 5000),
        Dealer: feat(true, 120, 6, 0),
        Reports: feat(true, 0, 10, 300),
        Notifications: feat(true, 5000, 10, 0),
        "Custom Add-ons": feat(true, 10, 5, 0),
      },
      feat(false),
    ),
    history: [ev(shift(-120), "Plan created", "Custom bundle for service franchises")],
  },
  {
    id: "PLN-007",
    name: "Distributor Half-Yearly",
    code: "GB-DIST-H",
    type: "Premium",
    description: "Half-yearly plan tuned for distributors with retailer and dealer networks.",
    basePrice: 18990,
    discount: 12,
    dealerPrice: 15990,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Half-Yearly",
    validityDays: 180,
    renewalDays: 180,
    gracePeriodDays: 15,
    reminderDays: 21,
    autoRenew: true,
    startDate: shift(-150),
    expiryDate: shift(30),
    status: "Active",
    subscribers: 61,
    features: features(
      {
        "Sales / Billing": feat(true, 0, 20, 0),
        Inventory: feat(true, 0, 20, 0),
        Purchase: feat(true, 0, 12, 0),
        Accounts: feat(true, 0, 12, 0),
        Reports: feat(true, 0, 20, 0),
        Retailer: feat(true, 0, 20, 0),
        Dealer: feat(true, 400, 12, 0),
        Notifications: feat(true, 0, 20, 0),
        "Advanced Reports": feat(true, 200, 8, 200),
      },
      feat(false),
    ),
    history: [ev(shift(-150), "Plan created", "Distributor tier added")],
  },
  {
    id: "PLN-008",
    name: "Legacy Lite",
    code: "GB-LITE",
    type: "Standard",
    description: "Retired plan retained for existing subscribers until migration completes.",
    basePrice: 899,
    discount: 0,
    dealerPrice: 799,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Monthly",
    validityDays: 30,
    renewalDays: 30,
    gracePeriodDays: 5,
    reminderDays: 5,
    autoRenew: false,
    startDate: shift(-720),
    expiryDate: shift(-20),
    status: "Inactive",
    subscribers: 33,
    features: features(
      {
        "Sales / Billing": feat(true, 500, 2, 500),
        Inventory: feat(true, 800, 2, 0),
        Reports: feat(true, 40, 2, 40),
      },
      feat(false),
    ),
    history: [
      ev(shift(-720), "Plan created", "Legacy Lite"),
      ev(shift(-45), "Plan deactivated", "Closed for new signups"),
    ],
  },
  {
    id: "PLN-009",
    name: "Lifetime Founder",
    code: "GB-LIFE",
    type: "Enterprise",
    description: "One-time lifetime licence sold to early founding customers.",
    basePrice: 149000,
    discount: 0,
    dealerPrice: 0,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Lifetime",
    validityDays: 36500,
    renewalDays: 0,
    gracePeriodDays: 0,
    reminderDays: 0,
    autoRenew: false,
    startDate: shift(-900),
    expiryDate: shift(35600),
    status: "Active",
    subscribers: 12,
    features: features({}, feat(true, 0, 0, 0)),
    history: [ev(shift(-900), "Plan created", "Founder lifetime licence")],
  },
  {
    id: "PLN-010",
    name: "Trial 14-Day",
    code: "GB-TRIAL",
    type: "Free",
    description: "Two week guided trial with full Standard features and no card required.",
    basePrice: 0,
    discount: 0,
    dealerPrice: 0,
    promoPrice: 0,
    customPrice: 0,
    cycle: "Custom",
    validityDays: 14,
    renewalDays: 0,
    gracePeriodDays: 2,
    reminderDays: 3,
    autoRenew: false,
    startDate: shift(-90),
    expiryDate: shift(25),
    status: "Active",
    subscribers: 96,
    features: features(
      {
        "Sales / Billing": feat(true, 300, 3, 300),
        Inventory: feat(true, 500, 3, 0),
        Purchase: feat(true, 200, 2, 100),
        Accounts: feat(true, 200, 2, 100),
        Reports: feat(true, 50, 3, 50),
        Notifications: feat(true, 300, 3, 0),
      },
      feat(false),
    ),
    history: [ev(shift(-90), "Plan created", "14 day guided trial")],
  },
];

const SUB_SEED: Array<
  [string, string, string, string, number, number, SubscriptionStatus, PaymentStatus]
> = [
  ["Anand Traders", "Sri Balaji Systems", "GB-STD-M", "Standard Retail", -18, 12, "Active", "Paid"],
  [
    "Kaveri Electronics",
    "Nova Retail Tech",
    "GB-PREM",
    "Premium Business",
    -25,
    5,
    "Expiring Soon",
    "Pending",
  ],
  ["Sundar Textiles", "Metro Infotech", "GB-STD-Y", "Standard Annual", -300, 65, "Active", "Paid"],
  ["Bright Hardware", "Direct (No dealer)", "GB-FREE", "Starter Free", -12, 18, "Active", "Paid"],
  [
    "Vasan Auto Parts",
    "Coastal Business Solutions",
    "GB-SVC",
    "Service Centre Pro",
    -84,
    6,
    "Expiring Soon",
    "Pending",
  ],
  [
    "Priya Super Market",
    "Sri Balaji Systems",
    "GB-STD-M",
    "Standard Retail",
    -40,
    -10,
    "Expired",
    "Failed",
  ],
  [
    "Metro Home Needs",
    "Metro Infotech",
    "GB-DIST-H",
    "Distributor Half-Yearly",
    -150,
    30,
    "Active",
    "Paid",
  ],
  [
    "Green Leaf Agro",
    "Nova Retail Tech",
    "GB-ENT",
    "Enterprise Cloud",
    -190,
    175,
    "Active",
    "Paid",
  ],
  [
    "Sagar Marine Foods",
    "Coastal Business Solutions",
    "GB-PREM",
    "Premium Business",
    -20,
    10,
    "Active",
    "Paid",
  ],
  [
    "Nithya Pharma",
    "Direct (No dealer)",
    "GB-TRIAL",
    "Trial 14-Day",
    -9,
    5,
    "Expiring Soon",
    "Pending",
  ],
  [
    "Royal Furniture",
    "Metro Infotech",
    "GB-STD-Y",
    "Standard Annual",
    -360,
    5,
    "Expiring Soon",
    "Pending",
  ],
  [
    "Sri Krishna Sweets",
    "Sri Balaji Systems",
    "GB-LITE",
    "Legacy Lite",
    -400,
    -20,
    "Expired",
    "Failed",
  ],
  [
    "Ocean Blue Traders",
    "Coastal Business Solutions",
    "GB-STD-M",
    "Standard Retail",
    -60,
    -2,
    "Suspended",
    "Refunded",
  ],
  ["Aruna Mobiles", "Nova Retail Tech", "GB-SVC", "Service Centre Pro", -30, 60, "Active", "Paid"],
  [
    "Hitech Engineering",
    "Direct (No dealer)",
    "GB-LIFE",
    "Lifetime Founder",
    -900,
    35600,
    "Active",
    "Paid",
  ],
  [
    "Lakshmi Stores",
    "Sri Balaji Systems",
    "GB-STD-M",
    "Standard Retail",
    -70,
    -35,
    "Cancelled",
    "Refunded",
  ],
  [
    "Vela Constructions",
    "Metro Infotech",
    "GB-PREM",
    "Premium Business",
    -14,
    16,
    "Active",
    "Paid",
  ],
  [
    "Pearl City Retail",
    "Coastal Business Solutions",
    "GB-DIST-H",
    "Distributor Half-Yearly",
    -95,
    85,
    "Active",
    "Paid",
  ],
  ["Arya Bakers", "Nova Retail Tech", "GB-FREE", "Starter Free", -5, 25, "Active", "Paid"],
  [
    "Suriya Steels",
    "Direct (No dealer)",
    "GB-ENT",
    "Enterprise Cloud",
    -120,
    245,
    "Active",
    "Paid",
  ],
];

const AMOUNTS: Record<string, number> = {
  "GB-FREE": 0,
  "GB-STD-M": 1349,
  "GB-STD-Y": 11499,
  "GB-PREM": 3324,
  "GB-ENT": 89000,
  "GB-SVC": 2399,
  "GB-DIST-H": 16711,
  "GB-LITE": 899,
  "GB-LIFE": 149000,
  "GB-TRIAL": 0,
};

export const SUBSCRIPTIONS: Subscription[] = SUB_SEED.map(
  ([customer, dealer, planCode, planName, start, expiry, status, payment], i) => ({
    id: `SUB-${String(1001 + i)}`,
    customer,
    dealer,
    planCode,
    planName,
    start: shift(start),
    expiry: shift(expiry),
    renewal: shift(expiry),
    status,
    amount: AMOUNTS[planCode] ?? 0,
    payment,
  }),
);

export const RENEWAL_HISTORY: Array<{
  planCode: string;
  at: string;
  customer: string;
  amount: number;
  note: string;
}> = [
  {
    planCode: "GB-STD-M",
    at: shift(-18),
    customer: "Anand Traders",
    amount: 1349,
    note: "Auto renewal · UPI",
  },
  {
    planCode: "GB-STD-M",
    at: shift(-48),
    customer: "Priya Super Market",
    amount: 1349,
    note: "Manual renewal · Card",
  },
  {
    planCode: "GB-PREM",
    at: shift(-25),
    customer: "Kaveri Electronics",
    amount: 3324,
    note: "Dealer assisted renewal",
  },
  {
    planCode: "GB-STD-Y",
    at: shift(-300),
    customer: "Sundar Textiles",
    amount: 11499,
    note: "Annual renewal · NEFT",
  },
  {
    planCode: "GB-SVC",
    at: shift(-84),
    customer: "Vasan Auto Parts",
    amount: 2399,
    note: "Quarterly renewal",
  },
  {
    planCode: "GB-DIST-H",
    at: shift(-150),
    customer: "Metro Home Needs",
    amount: 16711,
    note: "Half-yearly renewal",
  },
  {
    planCode: "GB-ENT",
    at: shift(-190),
    customer: "Green Leaf Agro",
    amount: 89000,
    note: "Enterprise agreement",
  },
];

export const emptyPlan = (): TariffPlan => ({
  id: "",
  name: "",
  code: "",
  description: "",
  type: "Standard",
  basePrice: 0,
  discount: 0,
  dealerPrice: 0,
  promoPrice: 0,
  customPrice: 0,
  cycle: "Monthly",
  validityDays: 30,
  renewalDays: 30,
  gracePeriodDays: 7,
  reminderDays: 7,
  autoRenew: true,
  startDate: shift(0),
  expiryDate: shift(365),
  status: "Active",
  subscribers: 0,
  features: features({}, feat(false)),
  history: [],
});
