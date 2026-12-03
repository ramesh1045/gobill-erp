// Custom Add-on Management — local demo data + pure helpers.
// Shaped so a future backend/plugin registry can replace the seeds without UI
// changes. Nothing here installs, downloads or executes a plugin.

export const ADDON_CATEGORIES = [
  "Billing",
  "Inventory",
  "Accounts",
  "Reports",
  "CRM",
  "Production",
  "Integration",
  "Automation",
  "Communication",
  "Compliance",
] as const;

export const BILLING_TYPES = ["One Time", "Monthly", "Quarterly", "Yearly"] as const;

export const ADDON_STATUSES = [
  "Draft",
  "Active",
  "Inactive",
  "Requested",
  "Approved",
  "Installed",
  "Expired",
] as const;

export const PLAN_NAMES = ["Free", "Standard", "Premium", "Enterprise", "Custom"] as const;

export const ASSIGNEE_TYPES = ["Customer", "Dealer", "Retailer", "Referral Partner"] as const;

export const REQUEST_STATUSES = [
  "Pending",
  "Reviewing",
  "Approved",
  "Rejected",
  "Completed",
] as const;

export const MODULE_CATEGORIES = [
  "Sales / Billing",
  "Inventory",
  "Purchase",
  "Accounts",
  "Reports",
  "Production",
  "Service Center",
  "Notifications",
  "Integration",
] as const;

export type AddonCategory = (typeof ADDON_CATEGORIES)[number];
export type BillingType = (typeof BILLING_TYPES)[number];
export type AddonStatus = (typeof ADDON_STATUSES)[number];
export type PlanName = (typeof PLAN_NAMES)[number];
export type AssigneeType = (typeof ASSIGNEE_TYPES)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type AddonFeature = {
  name: string;
  description: string;
  moduleCategory: string;
  included: string; // comma separated included features
  usageLimit: number; // 0 = unlimited
  userLimit: number;
  docLimit: number;
  enabled: boolean;
};

export type PlanMapping = { plan: PlanName; assigned: boolean; price: number };

export type AddonAssignment = {
  id: string;
  addonCode: string;
  party: string;
  partyType: AssigneeType;
  assignedDate: string;
  activationDate: string;
  expiryDate: string;
  status: "Active" | "Pending" | "Expired" | "Suspended";
};

export type AddonRequest = {
  id: string;
  requestedBy: string;
  party: string;
  partyType: AssigneeType;
  addonName: string;
  addonCode: string;
  description: string;
  requestedDate: string;
  status: RequestStatus;
};

export type AddonEvent = { at: string; action: string; detail: string; actor: string };

/** Future plugin binding — persisted now, executed never (at this stage). */
export type PluginBinding = {
  pluginIdentifier: string;
  version: string;
  moduleKey: string;
  activationStatus: "Not Installed" | "Pending" | "Installed" | "Failed";
  configJson: string;
};

export type Addon = {
  id: string;
  name: string;
  code: string;
  description: string;
  category: AddonCategory | string;
  version: string;
  price: number;
  billingType: BillingType;
  validityDays: number;
  startDate: string;
  expiryDate: string;
  status: AddonStatus;
  activeCustomers: number;
  revenue: number;
  features: AddonFeature[];
  plans: PlanMapping[];
  plugin: PluginBinding;
  history: AddonEvent[];
};

/* ------------------------------------------------------------------ helpers */

const iso = (d: Date) => d.toISOString().slice(0, 10);
export const shift = (days: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return iso(d);
};

export const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export const VERSION_RE = /^\d+\.\d+(\.\d+)?$/;
export const CODE_RE = /^ADD-[A-Z0-9-]{3,}$/;

export function nextRequestId(existing: AddonRequest[]) {
  const nums = existing
    .map((r) => Number(r.id.replace(/\D/g, "")))
    .filter((n) => Number.isFinite(n));
  const next = (nums.length ? Math.max(...nums) : 1000) + 1;
  return `REQ-2026-${String(next).slice(-4)}`;
}

export function emptyFeature(): AddonFeature {
  return {
    name: "",
    description: "",
    moduleCategory: MODULE_CATEGORIES[0],
    included: "",
    usageLimit: 0,
    userLimit: 0,
    docLimit: 0,
    enabled: true,
  };
}

export function emptyAddon(): Addon {
  return {
    id: uid("addon"),
    name: "",
    code: "",
    description: "",
    category: "Billing",
    version: "1.0.0",
    price: 0,
    billingType: "Monthly",
    validityDays: 365,
    startDate: shift(0),
    expiryDate: shift(365),
    status: "Draft",
    activeCustomers: 0,
    revenue: 0,
    features: [],
    plans: PLAN_NAMES.map((p) => ({ plan: p, assigned: false, price: 0 })),
    plugin: {
      pluginIdentifier: "",
      version: "1.0.0",
      moduleKey: "",
      activationStatus: "Not Installed",
      configJson: "{}",
    },
    history: [],
  };
}

/** Field-level validation shared by create + edit. */
export function validateAddon(a: Addon, all: Addon[]): string | null {
  if (!a.name.trim()) return "Add-on name is required";
  if (!a.code.trim()) return "Add-on code is required";
  if (!CODE_RE.test(a.code.trim().toUpperCase())) return "Code must look like ADD-GST-EINV";
  if (all.some((x) => x.id !== a.id && x.code.toUpperCase() === a.code.trim().toUpperCase()))
    return `Add-on code ${a.code.toUpperCase()} already exists`;
  if (!VERSION_RE.test(a.version.trim())) return "Version must be numeric, e.g. 1.4.2";
  if (!Number.isFinite(a.price) || a.price < 0) return "Price must be zero or greater";
  if (a.billingType !== "One Time" && a.price === 0 && a.status === "Active")
    return "A recurring add-on needs a price greater than zero";
  if (!a.startDate || !a.expiryDate) return "Validity start and expiry dates are required";
  if (new Date(a.expiryDate) <= new Date(a.startDate))
    return "Expiry date must be after the start date";
  if (a.validityDays <= 0) return "Validity must be at least 1 day";
  if (a.plugin.configJson.trim()) {
    try {
      JSON.parse(a.plugin.configJson);
    } catch {
      return "Configuration JSON is not valid JSON";
    }
  }
  return null;
}

const feat = (
  name: string,
  description: string,
  moduleCategory: string,
  included: string,
  usageLimit = 0,
  userLimit = 0,
  docLimit = 0,
  enabled = true,
): AddonFeature => ({
  name,
  description,
  moduleCategory,
  included,
  usageLimit,
  userLimit,
  docLimit,
  enabled,
});

const plans = (map: Partial<Record<PlanName, number>>): PlanMapping[] =>
  PLAN_NAMES.map((p) => ({ plan: p, assigned: map[p] !== undefined, price: map[p] ?? 0 }));

/* -------------------------------------------------------------------- seeds */

export const ADDONS: Addon[] = [
  {
    id: "addon-einvoice",
    name: "GST E-Invoice & IRN",
    code: "ADD-GST-EINV",
    description: "Generates IRN and signed QR for B2B invoices directly from the billing screen.",
    category: "Compliance",
    version: "2.4.1",
    price: 1499,
    billingType: "Monthly",
    validityDays: 365,
    startDate: shift(-210),
    expiryDate: shift(155),
    status: "Active",
    activeCustomers: 148,
    revenue: 221852,
    features: [
      feat(
        "IRN generation",
        "Auto push invoices to the IRP and store the IRN.",
        "Sales / Billing",
        "IRN, Signed QR, Cancel IRN",
        5000,
        10,
        5000,
      ),
      feat(
        "E-Way bill link",
        "Attach e-way bill numbers to dispatched invoices.",
        "Sales / Billing",
        "EWB create, EWB cancel",
        2000,
        10,
        2000,
      ),
      feat(
        "Compliance reports",
        "GSTR-1 ready export of all IRN documents.",
        "Reports",
        "GSTR-1 export, Audit log",
        0,
        0,
        0,
        false,
      ),
    ],
    plans: plans({ Standard: 1499, Premium: 999, Enterprise: 0 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.gst-einvoice",
      version: "2.4.1",
      moduleKey: "sales.einvoice",
      activationStatus: "Installed",
      configJson: '{"irpEndpoint":"sandbox","autoGenerate":true,"retry":3}',
    },
    history: [
      {
        at: shift(-210),
        action: "Created",
        detail: "Add-on drafted by compliance team",
        actor: "Admin",
      },
      {
        at: shift(-180),
        action: "Activated",
        detail: "Published to Standard and Premium plans",
        actor: "Admin",
      },
      { at: shift(-24), action: "Version bump", detail: "Upgraded 2.3.0 → 2.4.1", actor: "Admin" },
    ],
  },
  {
    id: "addon-whatsapp",
    name: "WhatsApp Invoice Delivery",
    code: "ADD-WA-SEND",
    description: "Sends invoices, payment reminders and statements over WhatsApp Business API.",
    category: "Communication",
    version: "1.9.0",
    price: 799,
    billingType: "Monthly",
    validityDays: 365,
    startDate: shift(-160),
    expiryDate: shift(205),
    status: "Active",
    activeCustomers: 236,
    revenue: 188564,
    features: [
      feat(
        "Invoice send",
        "Deliver invoice PDF to the customer's WhatsApp.",
        "Sales / Billing",
        "PDF send, Delivery status",
        10000,
        25,
        10000,
      ),
      feat(
        "Payment reminders",
        "Scheduled reminders for overdue invoices.",
        "Accounts",
        "Reminder schedule, Templates",
        5000,
        25,
        5000,
      ),
    ],
    plans: plans({ Standard: 799, Premium: 599, Enterprise: 0, Custom: 899 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.whatsapp",
      version: "1.9.0",
      moduleKey: "notifications.whatsapp",
      activationStatus: "Installed",
      configJson: '{"provider":"meta-cloud","templateNamespace":"gobill","rateLimit":80}',
    },
    history: [
      {
        at: shift(-160),
        action: "Created",
        detail: "Communication add-on drafted",
        actor: "Admin",
      },
      { at: shift(-150), action: "Activated", detail: "Rolled out to 4 plans", actor: "Admin" },
    ],
  },
  {
    id: "addon-barcode",
    name: "Barcode & Label Printing",
    code: "ADD-INV-BARC",
    description: "Design, batch print and scan barcodes / QR labels for inventory items.",
    category: "Inventory",
    version: "3.1.2",
    price: 4999,
    billingType: "One Time",
    validityDays: 730,
    startDate: shift(-320),
    expiryDate: shift(410),
    status: "Installed",
    activeCustomers: 92,
    revenue: 459908,
    features: [
      feat(
        "Label designer",
        "Drag-and-drop label templates with company branding.",
        "Inventory",
        "Templates, Custom sizes",
        0,
        15,
        0,
      ),
      feat(
        "Batch printing",
        "Print labels for a whole GRN in one go.",
        "Purchase",
        "Batch print, Reprint log",
        20000,
        15,
        20000,
      ),
      feat(
        "Scanner input",
        "USB / camera scanner input on billing screens.",
        "Sales / Billing",
        "USB scan, Camera scan",
        0,
        15,
        0,
      ),
    ],
    plans: plans({ Premium: 4999, Enterprise: 3999 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.barcode",
      version: "3.1.2",
      moduleKey: "inventory.barcode",
      activationStatus: "Installed",
      configJson: '{"dpi":300,"defaultTemplate":"50x25","symbology":"CODE128"}',
    },
    history: [
      {
        at: shift(-320),
        action: "Created",
        detail: "Imported from legacy catalogue",
        actor: "Admin",
      },
      {
        at: shift(-90),
        action: "Installed",
        detail: "Marked installed for 92 customers",
        actor: "Admin",
      },
    ],
  },
  {
    id: "addon-tally",
    name: "Tally Sync Bridge",
    code: "ADD-ACC-TALLY",
    description: "Two-way sync of ledgers, vouchers and masters with Tally Prime.",
    category: "Integration",
    version: "2.0.5",
    price: 2499,
    billingType: "Quarterly",
    validityDays: 365,
    startDate: shift(-120),
    expiryDate: shift(245),
    status: "Active",
    activeCustomers: 64,
    revenue: 159936,
    features: [
      feat(
        "Ledger sync",
        "Push and pull ledger masters on a schedule.",
        "Accounts",
        "Ledger push, Ledger pull",
        4000,
        8,
        4000,
      ),
      feat(
        "Voucher export",
        "Export sales / purchase vouchers as XML.",
        "Accounts",
        "XML export, Error queue",
        4000,
        8,
        4000,
      ),
      feat(
        "Conflict resolver",
        "Manual review queue for sync conflicts.",
        "Accounts",
        "Conflict queue",
        0,
        0,
        0,
        false,
      ),
    ],
    plans: plans({ Premium: 2499, Enterprise: 1999, Custom: 2799 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.tally-bridge",
      version: "2.0.5",
      moduleKey: "accounts.tally",
      activationStatus: "Pending",
      configJson: '{"port":9000,"company":"DEFAULT","syncEvery":"15m"}',
    },
    history: [
      { at: shift(-120), action: "Created", detail: "Integration add-on drafted", actor: "Admin" },
      {
        at: shift(-40),
        action: "Activated",
        detail: "Enabled for Premium & Enterprise",
        actor: "Admin",
      },
    ],
  },
  {
    id: "addon-analytics",
    name: "Advanced Analytics Pack",
    code: "ADD-RPT-ADV",
    description: "Cohort, margin and salesperson analytics with scheduled email digests.",
    category: "Reports",
    version: "1.3.0",
    price: 11999,
    billingType: "Yearly",
    validityDays: 365,
    startDate: shift(-60),
    expiryDate: shift(305),
    status: "Active",
    activeCustomers: 38,
    revenue: 455962,
    features: [
      feat(
        "Margin analytics",
        "Item and category level margin breakdown.",
        "Reports",
        "Margin report, Drilldown",
        0,
        20,
        0,
      ),
      feat(
        "Scheduled digests",
        "Daily / weekly KPI emails to stakeholders.",
        "Notifications",
        "Email digest, Slack digest",
        1000,
        20,
        1000,
      ),
    ],
    plans: plans({ Enterprise: 11999, Custom: 13999 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.analytics-pro",
      version: "1.3.0",
      moduleKey: "reports.advanced",
      activationStatus: "Installed",
      configJson: '{"warehouse":"internal","refresh":"hourly"}',
    },
    history: [
      { at: shift(-60), action: "Created", detail: "Analytics pack drafted", actor: "Admin" },
      {
        at: shift(-52),
        action: "Activated",
        detail: "Launched for Enterprise tier",
        actor: "Admin",
      },
    ],
  },
  {
    id: "addon-loyalty",
    name: "Retail Loyalty Points",
    code: "ADD-CRM-LOYAL",
    description: "Points accrual, tier rewards and redemption at the billing counter.",
    category: "CRM",
    version: "0.9.4",
    price: 1299,
    billingType: "Monthly",
    validityDays: 365,
    startDate: shift(-15),
    expiryDate: shift(350),
    status: "Draft",
    activeCustomers: 0,
    revenue: 0,
    features: [
      feat(
        "Points engine",
        "Configurable accrual rules per category.",
        "Sales / Billing",
        "Accrual rules, Tiers",
        0,
        10,
        0,
      ),
      feat(
        "Redemption",
        "Redeem points against invoice value.",
        "Sales / Billing",
        "Redeem, Reversal",
        0,
        10,
        0,
        false,
      ),
    ],
    plans: plans({ Standard: 1299 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.loyalty",
      version: "0.9.4",
      moduleKey: "crm.loyalty",
      activationStatus: "Not Installed",
      configJson: '{"pointsPerRupee":0.01,"expiryMonths":12}',
    },
    history: [
      {
        at: shift(-15),
        action: "Created",
        detail: "Draft pending pricing approval",
        actor: "Admin",
      },
    ],
  },
  {
    id: "addon-jobcard",
    name: "Service Job Card Pro",
    code: "ADD-SRV-JOBC",
    description: "Technician assignment, spare consumption and warranty-aware job cards.",
    category: "Production",
    version: "1.6.1",
    price: 1899,
    billingType: "Monthly",
    validityDays: 365,
    startDate: shift(-400),
    expiryDate: shift(-20),
    status: "Expired",
    activeCustomers: 12,
    revenue: 273456,
    features: [
      feat(
        "Technician queue",
        "Assign and track job cards by technician.",
        "Service Center",
        "Assign, Reassign, SLA",
        3000,
        12,
        3000,
      ),
      feat(
        "Spare consumption",
        "Auto deduct spares from inventory.",
        "Inventory",
        "Auto deduct, Return",
        3000,
        12,
        3000,
      ),
    ],
    plans: plans({ Premium: 1899 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.jobcard",
      version: "1.6.1",
      moduleKey: "service.jobcard",
      activationStatus: "Installed",
      configJson: '{"slaHours":48,"autoAssign":false}',
    },
    history: [
      { at: shift(-400), action: "Created", detail: "Service add-on published", actor: "Admin" },
      {
        at: shift(-20),
        action: "Expired",
        detail: "Validity lapsed, renewal pending",
        actor: "System",
      },
    ],
  },
  {
    id: "addon-multicurrency",
    name: "Multi-Currency Billing",
    code: "ADD-BIL-MCUR",
    description: "Invoice in foreign currency with daily FX rates and realised gain/loss.",
    category: "Billing",
    version: "1.1.0",
    price: 3499,
    billingType: "Yearly",
    validityDays: 365,
    startDate: shift(-45),
    expiryDate: shift(320),
    status: "Inactive",
    activeCustomers: 6,
    revenue: 20994,
    features: [
      feat(
        "FX rates",
        "Daily rate pull with manual override.",
        "Accounts",
        "Auto rates, Manual override",
        0,
        5,
        0,
      ),
      feat(
        "Gain / loss",
        "Realised and unrealised FX postings.",
        "Accounts",
        "Realised, Unrealised",
        0,
        5,
        0,
        false,
      ),
    ],
    plans: plans({ Enterprise: 3499 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.multicurrency",
      version: "1.1.0",
      moduleKey: "billing.multicurrency",
      activationStatus: "Not Installed",
      configJson: '{"baseCurrency":"INR","provider":"rbi"}',
    },
    history: [
      { at: shift(-45), action: "Created", detail: "Drafted for export customers", actor: "Admin" },
      {
        at: shift(-10),
        action: "Deactivated",
        detail: "Paused pending FX provider contract",
        actor: "Admin",
      },
    ],
  },
  {
    id: "addon-eway",
    name: "Auto E-Way Bill",
    code: "ADD-CMP-EWAY",
    description: "Bulk e-way bill generation, extension and cancellation from dispatch.",
    category: "Compliance",
    version: "1.2.3",
    price: 999,
    billingType: "Monthly",
    validityDays: 365,
    startDate: shift(-30),
    expiryDate: shift(335),
    status: "Approved",
    activeCustomers: 21,
    revenue: 62937,
    features: [
      feat(
        "Bulk generation",
        "Generate e-way bills for a dispatch batch.",
        "Sales / Billing",
        "Bulk create, Part-B update",
        4000,
        8,
        4000,
      ),
    ],
    plans: plans({ Standard: 999, Premium: 799 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.eway",
      version: "1.2.3",
      moduleKey: "compliance.eway",
      activationStatus: "Pending",
      configJson: '{"transporterDefault":"","autoExtend":false}',
    },
    history: [
      { at: shift(-30), action: "Created", detail: "Requested by dealer network", actor: "Admin" },
      {
        at: shift(-6),
        action: "Approved",
        detail: "Approved for rollout next cycle",
        actor: "Admin",
      },
    ],
  },
  {
    id: "addon-approvals",
    name: "Approval Workflow Engine",
    code: "ADD-AUT-APPR",
    description: "Multi-level approvals for discounts, purchase orders and credit notes.",
    category: "Automation",
    version: "2.2.0",
    price: 2199,
    billingType: "Quarterly",
    validityDays: 365,
    startDate: shift(-5),
    expiryDate: shift(360),
    status: "Requested",
    activeCustomers: 0,
    revenue: 0,
    features: [
      feat(
        "Approval chains",
        "Configure sequential or parallel approvers.",
        "Sales / Billing",
        "Chains, Escalation",
        0,
        30,
        0,
      ),
      feat(
        "Audit trail",
        "Immutable log of every approval decision.",
        "Reports",
        "Trail export",
        0,
        30,
        0,
      ),
    ],
    plans: plans({ Enterprise: 2199, Custom: 2499 }),
    plugin: {
      pluginIdentifier: "gobill.plugin.approvals",
      version: "2.2.0",
      moduleKey: "automation.approvals",
      activationStatus: "Not Installed",
      configJson: '{"maxLevels":4,"escalationHours":24}',
    },
    history: [
      { at: shift(-5), action: "Requested", detail: "Raised by Metro Infotech", actor: "Dealer" },
    ],
  },
];

export const ASSIGNMENTS: AddonAssignment[] = [
  {
    id: "asg-01",
    addonCode: "ADD-GST-EINV",
    party: "Sunrise Traders",
    partyType: "Customer",
    assignedDate: shift(-180),
    activationDate: shift(-179),
    expiryDate: shift(185),
    status: "Active",
  },
  {
    id: "asg-02",
    addonCode: "ADD-GST-EINV",
    party: "Sri Balaji Systems",
    partyType: "Dealer",
    assignedDate: shift(-150),
    activationDate: shift(-149),
    expiryDate: shift(215),
    status: "Active",
  },
  {
    id: "asg-03",
    addonCode: "ADD-WA-SEND",
    party: "Nova Retail Tech",
    partyType: "Dealer",
    assignedDate: shift(-140),
    activationDate: shift(-138),
    expiryDate: shift(225),
    status: "Active",
  },
  {
    id: "asg-04",
    addonCode: "ADD-WA-SEND",
    party: "Anand Electronics",
    partyType: "Retailer",
    assignedDate: shift(-95),
    activationDate: shift(-95),
    expiryDate: shift(270),
    status: "Active",
  },
  {
    id: "asg-05",
    addonCode: "ADD-INV-BARC",
    party: "Kumar Hardware",
    partyType: "Retailer",
    assignedDate: shift(-88),
    activationDate: shift(-86),
    expiryDate: shift(640),
    status: "Active",
  },
  {
    id: "asg-06",
    addonCode: "ADD-ACC-TALLY",
    party: "Coastal Business Solutions",
    partyType: "Dealer",
    assignedDate: shift(-60),
    activationDate: shift(-58),
    expiryDate: shift(305),
    status: "Active",
  },
  {
    id: "asg-07",
    addonCode: "ADD-RPT-ADV",
    party: "Vertex Industries",
    partyType: "Customer",
    assignedDate: shift(-52),
    activationDate: shift(-50),
    expiryDate: shift(315),
    status: "Active",
  },
  {
    id: "asg-08",
    addonCode: "ADD-CMP-EWAY",
    party: "R. Karthik",
    partyType: "Referral Partner",
    assignedDate: shift(-28),
    activationDate: "",
    expiryDate: shift(337),
    status: "Pending",
  },
  {
    id: "asg-09",
    addonCode: "ADD-SRV-JOBC",
    party: "Prime Service Hub",
    partyType: "Customer",
    assignedDate: shift(-380),
    activationDate: shift(-378),
    expiryDate: shift(-20),
    status: "Expired",
  },
  {
    id: "asg-10",
    addonCode: "ADD-BIL-MCUR",
    party: "Global Exim LLP",
    partyType: "Customer",
    assignedDate: shift(-40),
    activationDate: shift(-38),
    expiryDate: shift(325),
    status: "Suspended",
  },
  {
    id: "asg-11",
    addonCode: "ADD-INV-BARC",
    party: "Metro Infotech",
    partyType: "Dealer",
    assignedDate: shift(-70),
    activationDate: shift(-70),
    expiryDate: shift(660),
    status: "Active",
  },
  {
    id: "asg-12",
    addonCode: "ADD-GST-EINV",
    party: "Lakshmi Enterprises",
    partyType: "Customer",
    assignedDate: shift(-12),
    activationDate: shift(-11),
    expiryDate: shift(353),
    status: "Active",
  },
];

export const REQUESTS: AddonRequest[] = [
  {
    id: "REQ-2026-1001",
    requestedBy: "Priya Menon",
    party: "Sunrise Traders",
    partyType: "Customer",
    addonName: "Approval Workflow Engine",
    addonCode: "ADD-AUT-APPR",
    description: "Need two-level discount approval for the branch managers.",
    requestedDate: shift(-5),
    status: "Pending",
  },
  {
    id: "REQ-2026-1002",
    requestedBy: "Metro Infotech",
    party: "Metro Infotech",
    partyType: "Dealer",
    addonName: "Auto E-Way Bill",
    addonCode: "ADD-CMP-EWAY",
    description: "Bulk e-way bills for 40+ dispatches per day.",
    requestedDate: shift(-14),
    status: "Approved",
  },
  {
    id: "REQ-2026-1003",
    requestedBy: "Anand Electronics",
    party: "Anand Electronics",
    partyType: "Retailer",
    addonName: "Retail Loyalty Points",
    addonCode: "ADD-CRM-LOYAL",
    description: "Festival loyalty scheme for walk-in customers.",
    requestedDate: shift(-9),
    status: "Reviewing",
  },
  {
    id: "REQ-2026-1004",
    requestedBy: "R. Karthik",
    party: "R. Karthik",
    partyType: "Referral Partner",
    addonName: "Advanced Analytics Pack",
    addonCode: "ADD-RPT-ADV",
    description: "Referral performance dashboards for partner payouts.",
    requestedDate: shift(-21),
    status: "Completed",
  },
  {
    id: "REQ-2026-1005",
    requestedBy: "Global Exim LLP",
    party: "Global Exim LLP",
    partyType: "Customer",
    addonName: "Multi-Currency Billing",
    addonCode: "ADD-BIL-MCUR",
    description: "USD and AED invoicing with monthly FX revaluation.",
    requestedDate: shift(-33),
    status: "Rejected",
  },
  {
    id: "REQ-2026-1006",
    requestedBy: "Coastal Business Solutions",
    party: "Coastal Business Solutions",
    partyType: "Dealer",
    addonName: "Tally Sync Bridge",
    addonCode: "ADD-ACC-TALLY",
    description: "Client migration from Tally needs nightly voucher sync.",
    requestedDate: shift(-3),
    status: "Pending",
  },
  {
    id: "REQ-2026-1007",
    requestedBy: "Vertex Industries",
    party: "Vertex Industries",
    partyType: "Customer",
    addonName: "Barcode & Label Printing",
    addonCode: "ADD-INV-BARC",
    description: "Warehouse labelling for 3 new godowns.",
    requestedDate: shift(-7),
    status: "Reviewing",
  },
];
