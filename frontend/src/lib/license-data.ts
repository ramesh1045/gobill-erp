/* ---------------------------------------------------------------------------
 * Demo data + types for the License Key Management module.
 * Shapes mirror the future API payloads, so swapping this local seed for real
 * endpoints only means replacing the loaders below.
 * ------------------------------------------------------------------------ */

export type LicenseStatus = "Draft" | "Generated" | "Active" | "Suspended" | "Expired" | "Revoked";
export type LicenseType = "Trial" | "Subscription" | "Perpetual" | "Enterprise" | "OEM";

export type ActivationEntry = {
  id: string;
  date: string;
  device: string;
  reference: string;
  by: string;
};

export type RenewalEntry = {
  id: string;
  date: string;
  previousExpiry: string;
  newExpiry: string;
  months: number;
  amount: number;
  status: "Completed" | "Pending" | "Failed";
  by: string;
};

export type ActivityEntry = {
  id: string;
  date: string;
  /** Optional ISO date-time for history rows that need a timestamp. */
  at?: string;
  action: string;
  note: string;
  by: string;
};

/** Customer / dealer / product / plan / add-on mapping snapshot. */
export type AssignmentEntry = {
  id: string;
  date: string;
  at?: string;
  customer: string;
  dealer: string;
  product: string;
  plan: string;
  addons: string[];
  by: string;
  note: string;
};

/** Plan change (upgrade / downgrade) record. */
export type PlanChangeEntry = {
  id: string;
  date: string;
  previousPlan: string;
  newPlan: string;
  direction: "Upgrade" | "Downgrade";
  amount: number;
  newExpiry: string;
  by: string;
};

export type License = {
  id: string;
  key: string;
  customer: string;
  customerEmail: string;
  customerMobile: string;
  dealer: string;
  dealerCode: string;
  dealerContact: string;
  product: string;
  plan: string;
  type: LicenseType;
  branch: string;
  createdDate: string;
  startDate: string;
  activationDate: string | null;
  expiryDate: string;
  status: LicenseStatus;
  modules: string[];
  deviceLimit: number;
  devicesUsed: number;
  amount: number;
  notes: string;
  activations: ActivationEntry[];
  renewals: RenewalEntry[];
  timeline: ActivityEntry[];
  /* --- spec additions (optional so older persisted rows keep working) --- */
  addons?: string[];
  deviceId?: string;
  validityDays?: number;
  graceDays?: number;
  assignments?: AssignmentEntry[];
  planChanges?: PlanChangeEntry[];
};

export const LICENSE_STATUSES: LicenseStatus[] = [
  "Draft",
  "Generated",
  "Active",
  "Suspended",
  "Expired",
  "Revoked",
];

export const LICENSE_TYPES: LicenseType[] = [
  "Trial",
  "Subscription",
  "Perpetual",
  "Enterprise",
  "OEM",
];

export const LICENSE_PLANS = ["Starter", "Growth", "Professional", "Business", "Enterprise"];

export const LICENSE_PRODUCTS = [
  "GoBill ERP Cloud",
  "GoBill ERP Desktop",
  "GoBill POS",
  "GoBill Mobile",
];

export const LICENSE_MODULES = [
  "Sales & Billing",
  "Purchase",
  "Inventory",
  "Accounts",
  "GST",
  "Manufacturing",
  "CRM",
  "HR & Payroll",
  "Reports",
  "API Access",
];

export const LICENSE_BRANCHES = [
  "Chennai HQ",
  "Coimbatore",
  "Madurai",
  "Bengaluru",
  "Hyderabad",
  "Kochi",
];

export const LICENSE_DEALERS = [
  { name: "Sri Vinayaga Systems", code: "DLR-1042", contact: "Ganesh Murthy" },
  { name: "Nova InfoTech", code: "DLR-2087", contact: "Ritu Sharma" },
  { name: "Coastal Software Hub", code: "DLR-3311", contact: "Anand Pillai" },
  { name: "Deccan Business Solutions", code: "DLR-4520", contact: "Sagar Reddy" },
  { name: "Direct (No Dealer)", code: "—", contact: "GoBill Sales" },
];

/* ------------------------------ date helpers ----------------------------- */

export const todayIso = () => new Date().toISOString().slice(0, 10);

export const isoOffset = (days: number, from: Date = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const addMonthsIso = (iso: string, months: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
};

export const daysUntil = (iso: string) =>
  Math.ceil(
    (new Date(`${iso}T00:00:00`).getTime() - new Date(todayIso() + "T00:00:00").getTime()) /
      86_400_000,
  );

export const EXPIRING_SOON_DAYS = 30;

export const isExpiringSoon = (l: License) =>
  l.status === "Active" &&
  daysUntil(l.expiryDate) >= 0 &&
  daysUntil(l.expiryDate) <= EXPIRING_SOON_DAYS;

/* ------------------------------ key helpers ------------------------------ */

const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const block = () =>
  Array.from({ length: 4 }, () => KEY_CHARS[Math.floor(Math.random() * KEY_CHARS.length)]).join("");

/** Generates a GBL-XXXX-XXXX-XXXX key that is unique against the given list. */
export const generateLicenseKey = (existing: string[] = []) => {
  const taken = new Set(existing.map((k) => k.toUpperCase()));
  for (let i = 0; i < 50; i++) {
    const key = `GBL-${block()}-${block()}-${block()}`;
    if (!taken.has(key)) return key;
  }
  return `GBL-${block()}-${block()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
};

/** Masks all but the first and last block: GBL-XXXX-••••-9F2K */
export const maskKey = (key: string) => {
  const parts = key.split("-");
  if (parts.length < 4) return key;
  return [parts[0], parts[1], "••••", parts[parts.length - 1]].join("-");
};

/* --------------------------- lifecycle transitions ----------------------- */

export const ALLOWED_TRANSITIONS: Record<LicenseStatus, LicenseStatus[]> = {
  Draft: ["Generated", "Revoked"],
  Generated: ["Active", "Suspended", "Revoked", "Expired"],
  Active: ["Suspended", "Expired", "Revoked", "Generated"],
  Suspended: ["Active", "Revoked", "Expired"],
  Expired: ["Active", "Revoked"],
  Revoked: [],
};

export const canTransition = (from: LicenseStatus, to: LicenseStatus) =>
  ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;

export const STATUS_TONE: Record<LicenseStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  Generated: "bg-info/15 text-info",
  Active: "bg-success/15 text-success",
  Suspended: "bg-warning/15 text-warning",
  Expired: "bg-destructive/15 text-destructive",
  Revoked: "bg-destructive/20 text-destructive",
};

/* --------------------------------- seed ---------------------------------- */

type SeedInput = {
  customer: string;
  email: string;
  mobile: string;
  dealer: number;
  product: string;
  plan: string;
  type: LicenseType;
  branch: string;
  created: number;
  start: number;
  activated: number | null;
  expiry: number;
  status: LicenseStatus;
  modules: string[];
  deviceLimit: number;
  devicesUsed: number;
  amount: number;
  notes: string;
  renewals?: { ago: number; months: number; amount: number }[];
};

const SEED: SeedInput[] = [
  {
    customer: "Aravind Textiles Pvt Ltd",
    email: "accounts@aravindtex.in",
    mobile: "+91 98400 21145",
    dealer: 0,
    product: "GoBill ERP Cloud",
    plan: "Business",
    type: "Subscription",
    branch: "Chennai HQ",
    created: -410,
    start: -400,
    activated: -398,
    expiry: 18,
    status: "Active",
    modules: ["Sales & Billing", "Purchase", "Inventory", "Accounts", "GST", "Reports"],
    deviceLimit: 15,
    devicesUsed: 11,
    amount: 148000,
    notes: "Multi-godown setup, priority support.",
    renewals: [{ ago: -35, months: 12, amount: 148000 }],
  },
  {
    customer: "Kovai Steel Traders",
    email: "info@kovaisteel.com",
    mobile: "+91 99442 88120",
    dealer: 1,
    product: "GoBill ERP Desktop",
    plan: "Growth",
    type: "Subscription",
    branch: "Coimbatore",
    created: -220,
    start: -215,
    activated: -214,
    expiry: 150,
    status: "Active",
    modules: ["Sales & Billing", "Purchase", "Inventory", "GST"],
    deviceLimit: 8,
    devicesUsed: 5,
    amount: 62000,
    notes: "Migrated from legacy Tally exports.",
  },
  {
    customer: "Madurai Agro Foods",
    email: "it@maduraiagro.in",
    mobile: "+91 97890 45521",
    dealer: 2,
    product: "GoBill ERP Cloud",
    plan: "Professional",
    type: "Subscription",
    branch: "Madurai",
    created: -180,
    start: -175,
    activated: -170,
    expiry: 9,
    status: "Active",
    modules: ["Sales & Billing", "Manufacturing", "Inventory", "Accounts", "Reports"],
    deviceLimit: 12,
    devicesUsed: 12,
    amount: 96000,
    notes: "Device limit reached — upsell opportunity.",
  },
  {
    customer: "Nandi Electricals",
    email: "purchase@nandielec.com",
    mobile: "+91 90080 77410",
    dealer: 3,
    product: "GoBill POS",
    plan: "Starter",
    type: "Trial",
    branch: "Bengaluru",
    created: -22,
    start: -20,
    activated: -20,
    expiry: 10,
    status: "Active",
    modules: ["Sales & Billing", "Inventory"],
    deviceLimit: 2,
    devicesUsed: 2,
    amount: 0,
    notes: "30-day evaluation for 2 counters.",
  },
  {
    customer: "Hyderabad Pharma Distributors",
    email: "erp@hydpharma.in",
    mobile: "+91 91000 33218",
    dealer: 3,
    product: "GoBill ERP Cloud",
    plan: "Enterprise",
    type: "Enterprise",
    branch: "Hyderabad",
    created: -600,
    start: -595,
    activated: -590,
    expiry: 320,
    status: "Active",
    modules: LICENSE_MODULES,
    deviceLimit: 60,
    devicesUsed: 44,
    amount: 480000,
    notes: "Private cloud, dedicated CSM.",
    renewals: [
      { ago: -240, months: 12, amount: 460000 },
      { ago: -45, months: 12, amount: 480000 },
    ],
  },
  {
    customer: "Kochi Marine Exports",
    email: "finance@kochimarine.com",
    mobile: "+91 94470 66021",
    dealer: 2,
    product: "GoBill ERP Cloud",
    plan: "Business",
    type: "Subscription",
    branch: "Kochi",
    created: -520,
    start: -515,
    activated: -510,
    expiry: -14,
    status: "Expired",
    modules: ["Sales & Billing", "Purchase", "Accounts", "GST", "Reports"],
    deviceLimit: 10,
    devicesUsed: 0,
    amount: 132000,
    notes: "Renewal quotation shared, awaiting PO.",
  },
  {
    customer: "Salem Auto Components",
    email: "admin@salemauto.in",
    mobile: "+91 93450 11902",
    dealer: 0,
    product: "GoBill ERP Desktop",
    plan: "Growth",
    type: "Subscription",
    branch: "Coimbatore",
    created: -95,
    start: -90,
    activated: null,
    expiry: 275,
    status: "Generated",
    modules: ["Sales & Billing", "Purchase", "Inventory", "Manufacturing"],
    deviceLimit: 6,
    devicesUsed: 0,
    amount: 58000,
    notes: "Key issued to dealer, awaiting installation.",
  },
  {
    customer: "Trichy Hardware Mart",
    email: "owner@trichyhardware.in",
    mobile: "+91 96550 90312",
    dealer: 1,
    product: "GoBill POS",
    plan: "Starter",
    type: "Subscription",
    branch: "Madurai",
    created: -12,
    start: -10,
    activated: null,
    expiry: 355,
    status: "Generated",
    modules: ["Sales & Billing", "Inventory"],
    deviceLimit: 3,
    devicesUsed: 0,
    amount: 24000,
    notes: "Onboarding call scheduled.",
  },
  {
    customer: "Velan Packaging Industries",
    email: "erp@velanpack.com",
    mobile: "+91 98430 55817",
    dealer: 0,
    product: "GoBill ERP Cloud",
    plan: "Professional",
    type: "Subscription",
    branch: "Chennai HQ",
    created: -300,
    start: -295,
    activated: -290,
    expiry: 70,
    status: "Suspended",
    modules: ["Sales & Billing", "Purchase", "Inventory", "Accounts"],
    deviceLimit: 10,
    devicesUsed: 7,
    amount: 92000,
    notes: "Suspended for payment overdue 45 days.",
  },
  {
    customer: "Blue Orchid Hospitality",
    email: "tech@blueorchid.co.in",
    mobile: "+91 90030 71144",
    dealer: 4,
    product: "GoBill POS",
    plan: "Business",
    type: "Subscription",
    branch: "Bengaluru",
    created: -240,
    start: -235,
    activated: -230,
    expiry: 128,
    status: "Active",
    modules: ["Sales & Billing", "Inventory", "Reports", "API Access"],
    deviceLimit: 20,
    devicesUsed: 16,
    amount: 156000,
    notes: "5 outlets, central reporting.",
  },
  {
    customer: "Sathya Home Appliances",
    email: "billing@sathyahome.in",
    mobile: "+91 99620 44100",
    dealer: 1,
    product: "GoBill ERP Desktop",
    plan: "Growth",
    type: "Perpetual",
    branch: "Madurai",
    created: -730,
    start: -725,
    activated: -720,
    expiry: 1800,
    status: "Active",
    modules: ["Sales & Billing", "Purchase", "Inventory", "Accounts", "GST"],
    deviceLimit: 12,
    devicesUsed: 9,
    amount: 210000,
    notes: "Perpetual licence with AMC.",
  },
  {
    customer: "Green Valley Organics",
    email: "admin@greenvalleyorg.in",
    mobile: "+91 95000 88712",
    dealer: 2,
    product: "GoBill Mobile",
    plan: "Starter",
    type: "Trial",
    branch: "Kochi",
    created: -60,
    start: -58,
    activated: -58,
    expiry: -28,
    status: "Expired",
    modules: ["Sales & Billing"],
    deviceLimit: 4,
    devicesUsed: 0,
    amount: 0,
    notes: "Trial lapsed, follow-up pending.",
  },
  {
    customer: "Kumaran Silks",
    email: "it@kumaransilks.com",
    mobile: "+91 98410 12233",
    dealer: 0,
    product: "GoBill ERP Cloud",
    plan: "Business",
    type: "Subscription",
    branch: "Chennai HQ",
    created: -5,
    start: -2,
    activated: null,
    expiry: 363,
    status: "Draft",
    modules: ["Sales & Billing", "Inventory", "Accounts"],
    deviceLimit: 10,
    devicesUsed: 0,
    amount: 120000,
    notes: "Awaiting signed proposal before key issue.",
  },
  {
    customer: "Deccan Logistics",
    email: "ops@deccanlogistics.in",
    mobile: "+91 90100 65432",
    dealer: 3,
    product: "GoBill ERP Cloud",
    plan: "Professional",
    type: "Subscription",
    branch: "Hyderabad",
    created: -430,
    start: -425,
    activated: -420,
    expiry: -95,
    status: "Revoked",
    modules: ["Sales & Billing", "Accounts", "Reports"],
    deviceLimit: 8,
    devicesUsed: 0,
    amount: 88000,
    notes: "Revoked after contract termination.",
  },
  {
    customer: "Anand Motors",
    email: "accounts@anandmotors.in",
    mobile: "+91 94440 77123",
    dealer: 4,
    product: "GoBill ERP Desktop",
    plan: "Growth",
    type: "OEM",
    branch: "Coimbatore",
    created: -150,
    start: -145,
    activated: -140,
    expiry: 25,
    status: "Active",
    modules: ["Sales & Billing", "Purchase", "Inventory", "HR & Payroll"],
    deviceLimit: 9,
    devicesUsed: 6,
    amount: 74000,
    notes: "OEM bundle with workshop hardware.",
  },
  {
    customer: "Lakshmi Jewellers",
    email: "support@lakshmijewels.in",
    mobile: "+91 98844 20099",
    dealer: 1,
    product: "GoBill POS",
    plan: "Professional",
    type: "Subscription",
    branch: "Madurai",
    created: -365,
    start: -360,
    activated: -355,
    expiry: 5,
    status: "Active",
    modules: ["Sales & Billing", "Inventory", "Accounts", "GST"],
    deviceLimit: 6,
    devicesUsed: 4,
    amount: 84000,
    notes: "Renewal reminder already sent twice.",
    renewals: [{ ago: -360, months: 12, amount: 78000 }],
  },
  {
    customer: "Thanjavur Rice Mills",
    email: "mill@thanjavurrice.in",
    mobile: "+91 97900 31145",
    dealer: 2,
    product: "GoBill ERP Desktop",
    plan: "Starter",
    type: "Subscription",
    branch: "Madurai",
    created: -75,
    start: -70,
    activated: -68,
    expiry: 295,
    status: "Active",
    modules: ["Sales & Billing", "Manufacturing", "Inventory"],
    deviceLimit: 4,
    devicesUsed: 3,
    amount: 42000,
    notes: "Weighbridge integration planned.",
  },
  {
    customer: "Vizag Marine Supplies",
    email: "purchase@vizagmarine.in",
    mobile: "+91 91210 55003",
    dealer: 3,
    product: "GoBill ERP Cloud",
    plan: "Growth",
    type: "Subscription",
    branch: "Hyderabad",
    created: -47,
    start: -45,
    activated: -44,
    expiry: 320,
    status: "Suspended",
    modules: ["Sales & Billing", "Purchase", "Reports"],
    deviceLimit: 7,
    devicesUsed: 2,
    amount: 66000,
    notes: "Suspended pending KYC re-verification.",
  },
];

const DEVICES = [
  "DESKTOP-ACC01",
  "SRV-ERP-PRIME",
  "POS-COUNTER-02",
  "WIN11-FINANCE",
  "MAC-STUDIO-OPS",
  "POS-TERMINAL-07",
];

export function seedLicenses(): License[] {
  const keys: string[] = [];
  return SEED.map((s, i) => {
    const key = generateLicenseKey(keys);
    keys.push(key);
    const dealer = LICENSE_DEALERS[s.dealer];
    const created = isoOffset(s.created);
    const start = isoOffset(s.start);
    const activation = s.activated == null ? null : isoOffset(s.activated);
    const expiry = isoOffset(s.expiry);

    const activations: ActivationEntry[] = activation
      ? [
          {
            id: `ACT-${1000 + i}`,
            date: activation,
            device: DEVICES[i % DEVICES.length],
            reference: `INST-${(80231 + i * 47).toString()}`,
            by: dealer.contact,
          },
        ]
      : [];

    const renewals: RenewalEntry[] = (s.renewals ?? []).map((r, j) => {
      const date = isoOffset(r.ago);
      return {
        id: `RNW-${2000 + i * 10 + j}`,
        date,
        previousExpiry: addMonthsIso(date, 0),
        newExpiry: addMonthsIso(date, r.months),
        months: r.months,
        amount: r.amount,
        status: "Completed",
        by: "Renewals Desk",
      };
    });

    const timeline: ActivityEntry[] = [
      {
        id: `LOG-${i}-1`,
        date: created,
        action: "License created",
        note: `${s.plan} plan drafted for ${s.customer}.`,
        by: "Admin",
      },
      ...(s.status === "Draft"
        ? []
        : [
            {
              id: `LOG-${i}-2`,
              date: start,
              action: "Key generated",
              note: "Unique license key issued and shared with dealer.",
              by: "License Desk",
            },
          ]),
      ...(activation
        ? [
            {
              id: `LOG-${i}-3`,
              date: activation,
              action: "License activated",
              note: `Activated on ${DEVICES[i % DEVICES.length]}.`,
              by: dealer.contact,
            },
          ]
        : []),
      ...renewals.map((r, j) => ({
        id: `LOG-${i}-r${j}`,
        date: r.date,
        action: "License renewed",
        note: `Expiry extended to ${r.newExpiry}.`,
        by: r.by,
      })),
      ...(s.status === "Suspended"
        ? [
            {
              id: `LOG-${i}-4`,
              date: isoOffset(-6),
              action: "License suspended",
              note: s.notes,
              by: "Admin",
            },
          ]
        : []),
      ...(s.status === "Revoked"
        ? [
            {
              id: `LOG-${i}-5`,
              date: isoOffset(-90),
              action: "License revoked",
              note: s.notes,
              by: "Admin",
            },
          ]
        : []),
      ...(s.status === "Expired"
        ? [
            {
              id: `LOG-${i}-6`,
              date: expiry,
              action: "License expired",
              note: "Automatic expiry on end date.",
              by: "System",
            },
          ]
        : []),
    ].sort((a, b) => (a.date < b.date ? 1 : -1));

    return {
      id: `LIC-${(1001 + i).toString()}`,
      key,
      customer: s.customer,
      customerEmail: s.email,
      customerMobile: s.mobile,
      dealer: dealer.name,
      dealerCode: dealer.code,
      dealerContact: dealer.contact,
      product: s.product,
      plan: s.plan,
      type: s.type,
      branch: s.branch,
      createdDate: created,
      startDate: start,
      activationDate: activation,
      expiryDate: expiry,
      status: s.status,
      modules: s.modules,
      deviceLimit: s.deviceLimit,
      devicesUsed: s.devicesUsed,
      amount: s.amount,
      notes: s.notes,
      activations,
      renewals,
      timeline,
      addons: LICENSE_ADDONS.slice(i % 3, (i % 3) + (i % 2 === 0 ? 2 : 1)).map((a) => a.name),
      deviceId: activation
        ? `${DEVICES[i % DEVICES.length]}-${(4821 + i * 13).toString(36).toUpperCase()}`
        : "",
      validityDays: Math.max(
        1,
        Math.round((new Date(expiry).getTime() - new Date(start).getTime()) / 86_400_000),
      ),
      graceDays: 0,
      assignments: [
        {
          id: `ASG-${3000 + i}`,
          date: start,
          at: `${start}T10:15:00`,
          customer: s.customer,
          dealer: dealer.name,
          product: s.product,
          plan: s.plan,
          addons: LICENSE_ADDONS.slice(i % 3, (i % 3) + (i % 2 === 0 ? 2 : 1)).map((a) => a.name),
          by: "License Desk",
          note: "Initial assignment at issue time.",
        },
      ],
      planChanges: [],
    };
  });
}

/* ------------------------- add-ons & derived status ---------------------- */

export const LICENSE_ADDONS = [
  { name: "E-Invoice Connector", price: 12000 },
  { name: "E-Way Bill Automation", price: 9000 },
  { name: "WhatsApp Notifications", price: 6000 },
  { name: "Advanced Analytics", price: 18000 },
  { name: "Multi-Branch Sync", price: 15000 },
  { name: "Priority Support", price: 24000 },
];

/** Statuses shown to the admin (includes the two derived ones). */
export type DisplayStatus =
  | "Draft"
  | "Generated"
  | "Active"
  | "Expiring Soon"
  | "Expired"
  | "Suspended"
  | "Revoked"
  | "Trial";

export const DISPLAY_STATUSES: DisplayStatus[] = [
  "Generated",
  "Active",
  "Trial",
  "Expiring Soon",
  "Expired",
  "Suspended",
  "Revoked",
  "Draft",
];

export const DISPLAY_STATUS_TONE: Record<DisplayStatus, string> = {
  ...STATUS_TONE,
  "Expiring Soon": "bg-warning/15 text-warning",
  Trial: "bg-primary/15 text-primary",
};

/**
 * Stored lifecycle status enriched with the derived states the spec asks for.
 * Trial and Expiring Soon are presentation states — the stored status is
 * untouched so lifecycle transitions keep working.
 */
export const displayStatus = (l: License): DisplayStatus => {
  const days = daysUntil(l.expiryDate);
  if (l.status === "Active" && days < 0) return "Expired";
  if (l.status === "Active" && l.type === "Trial") return "Trial";
  if (l.status === "Active" && days <= EXPIRING_SOON_DAYS) return "Expiring Soon";
  return l.status;
};

export const remainingDays = (l: License) => daysUntil(l.expiryDate) + (l.graceDays ?? 0);

export const isActivatedToday = (l: License) => l.activationDate === todayIso();

/* ------------------------------ expiry alerts ---------------------------- */

export type AlertBucket = "today" | "7" | "15" | "30" | "expired";

export const ALERT_BUCKETS: { key: AlertBucket; label: string; description: string }[] = [
  { key: "today", label: "Expiring Today", description: "Licenses whose validity ends today" },
  { key: "7", label: "Expiring in 7 Days", description: "Renewal window closing this week" },
  { key: "15", label: "Expiring in 15 Days", description: "Renewal follow-up recommended" },
  { key: "30", label: "Expiring in 30 Days", description: "Early renewal reminder window" },
  { key: "expired", label: "Already Expired", description: "Validity lapsed — renewal required" },
];

export const inAlertBucket = (l: License, bucket: AlertBucket) => {
  if (l.status === "Revoked" || l.status === "Draft") return false;
  const d = daysUntil(l.expiryDate);
  switch (bucket) {
    case "today":
      return d === 0;
    case "7":
      return d > 0 && d <= 7;
    case "15":
      return d > 7 && d <= 15;
    case "30":
      return d > 15 && d <= 30;
    case "expired":
      return d < 0;
  }
};

/** Payload shape a future Notification API call will receive. */
export type NotificationTrigger = {
  channel: "email" | "sms" | "whatsapp" | "in-app";
  template: string;
  licenseId: string;
  licenseKey: string;
  customer: string;
  dealer: string;
  expiryDate: string;
  daysRemaining: number;
};

export const buildExpiryNotification = (
  l: License,
  channel: NotificationTrigger["channel"] = "email",
): NotificationTrigger => ({
  channel,
  template: daysUntil(l.expiryDate) < 0 ? "license.expired" : "license.expiring",
  licenseId: l.id,
  licenseKey: l.key,
  customer: l.customer,
  dealer: l.dealer,
  expiryDate: l.expiryDate,
  daysRemaining: daysUntil(l.expiryDate),
});
