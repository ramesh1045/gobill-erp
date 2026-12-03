/**
 * Dealer portal demo dataset — extends the existing dealer dashboard data with
 * onboarding, provisioning, software distribution, upgrade offers and tax data.
 *
 * Everything here is local demo data scoped to the signed-in dealer. Each
 * exported collection maps 1:1 to a future dealer-scoped API:
 *   dealerCustomerRecords -> Customer API / License API
 *   provisioningUploads   -> Add-on Provisioning API
 *   softwarePackages      -> Software Distribution API
 *   upgradeOffers         -> Offer API (reuses Tariff / License structures)
 *   dealerTaxSettings     -> Bank / GST API
 */
import { dealerCustomers, dealerLicenses, dealerCommissions } from "@/lib/dealer-dashboard-data";

export type SubscriptionStatus = "Active" | "Trial" | "Expiring Soon" | "Expired" | "Cancelled";

export type DealerCustomerRecord = {
  id: string;
  name: string;
  businessName: string;
  contact: string;
  email: string;
  address: string;
  gstin: string;
  regNumber: string;
  plan: string;
  licenseKey: string;
  licenseStatus: "Active" | "Expiring Soon" | "Expired";
  subscriptionStart: string;
  subscriptionExpiry: string;
  subscriptionStatus: SubscriptionStatus;
  commissionStructure: string;
  commissionPct: number;
  outstanding: number;
  creditLimit: number;
  parentMapping: string;
  status: "Active" | "Inactive";
};

export const tariffPlans = [
  { name: "GoBill Free", price: 0, commissionPct: 0 },
  { name: "GoBill Standard", price: 24000, commissionPct: 6 },
  { name: "GoBill Premium", price: 48000, commissionPct: 7.5 },
  { name: "GoBill Enterprise", price: 96000, commissionPct: 9 },
];

export const commissionStructures = [
  "Standard 6%",
  "Premium 7.5%",
  "Enterprise 9%",
  "Flat Fee",
  "Volume Slab",
];

const bizSuffix = ["Pvt Ltd", "& Sons", "Enterprises", "Trading Co", "LLP"];

/** Extended customer records built from the existing dealer customer list. */
export const dealerCustomerRecords: DealerCustomerRecord[] = dealerCustomers.map((c, i) => {
  const lic = dealerLicenses.find((l) => l.customer === c.name);
  const plan = tariffPlans.find((p) => p.name === c.plan) ?? tariffPlans[1];
  return {
    id: c.id,
    name: c.name,
    businessName: `${c.name.split(" ")[0]} ${bizSuffix[i % bizSuffix.length]}`,
    contact: c.contact,
    email: c.email,
    address: `${20 + i} MG Road, Bengaluru 5600${(11 + i).toString().padStart(2, "0")}`,
    gstin: `29AA${String(1000 + i * 7)}CZ${i}Z${i % 9}`,
    regNumber: `U74999KA20${20 + (i % 6)}PTC${100200 + i * 13}`,
    plan: c.plan,
    licenseKey: lic?.key ?? `GB-STD-2026-${4000 + i * 11}-XX${i}0`,
    licenseStatus: c.licenseStatus,
    subscriptionStart: lic?.activated ?? "01 Jan 2026",
    subscriptionExpiry: c.validTill,
    subscriptionStatus:
      c.licenseStatus === "Active"
        ? "Active"
        : c.licenseStatus === "Expiring Soon"
          ? "Expiring Soon"
          : "Expired",
    commissionStructure:
      plan.commissionPct >= 9
        ? "Enterprise 9%"
        : plan.commissionPct >= 7.5
          ? "Premium 7.5%"
          : "Standard 6%",
    commissionPct: plan.commissionPct,
    outstanding: c.outstanding,
    creditLimit: 50000 + (i % 5) * 25000,
    parentMapping:
      i % 3 === 0
        ? "Direct — Anand Enterprises"
        : `Sub-dealer ${["North", "South", "East"][i % 3]} Desk`,
    status: c.status,
  };
});

/* ------------------------------- Add-ons -------------------------------- */

export type AddonCatalogItem = {
  id: string;
  name: string;
  category: "Accounting" | "Inventory" | "Retail" | "Manufacturing" | "Integration";
  version: string;
  compatiblePlans: string[];
  price: number;
  authorized: boolean;
  activeInstalls: number;
  description: string;
};

export const addonCatalog: AddonCatalogItem[] = [
  {
    id: "AD-101",
    name: "GST e-Invoicing Add-on",
    category: "Accounting",
    version: "3.2.1",
    compatiblePlans: ["GoBill Standard", "GoBill Premium", "GoBill Enterprise"],
    price: 6000,
    authorized: true,
    activeInstalls: 5,
    description: "IRN generation and e-invoice sync with the GST portal.",
  },
  {
    id: "AD-102",
    name: "Barcode & Label Pack",
    category: "Inventory",
    version: "2.0.4",
    compatiblePlans: ["GoBill Premium", "GoBill Enterprise"],
    price: 4500,
    authorized: true,
    activeInstalls: 3,
    description: "Barcode generation, label templates and thermal printer profiles.",
  },
  {
    id: "AD-103",
    name: "POS Retail Module",
    category: "Retail",
    version: "4.1.0",
    compatiblePlans: ["GoBill Premium", "GoBill Enterprise"],
    price: 9500,
    authorized: true,
    activeInstalls: 4,
    description: "Counter billing, shift close and offline-first POS terminal.",
  },
  {
    id: "AD-104",
    name: "Production Planner",
    category: "Manufacturing",
    version: "1.7.2",
    compatiblePlans: ["GoBill Enterprise"],
    price: 12000,
    authorized: true,
    activeInstalls: 1,
    description: "BOM, work orders and shop-floor scheduling.",
  },
  {
    id: "AD-105",
    name: "Tally Data Bridge",
    category: "Integration",
    version: "2.5.0",
    compatiblePlans: ["GoBill Standard", "GoBill Premium", "GoBill Enterprise"],
    price: 5200,
    authorized: true,
    activeInstalls: 2,
    description: "Two-way ledger sync with Tally company files.",
  },
  {
    id: "AD-106",
    name: "Payroll & HR Suite",
    category: "Accounting",
    version: "3.0.0",
    compatiblePlans: ["GoBill Enterprise"],
    price: 11000,
    authorized: false,
    activeInstalls: 0,
    description: "Requires GoBill admin authorization for your dealership.",
  },
];

export type ProvisioningStatus = "Pending" | "Processing" | "Completed" | "Failed";

export type ProvisioningUpload = {
  id: string;
  customer: string;
  addon: string;
  fileName: string;
  version: string;
  uploadDate: string;
  status: ProvisioningStatus;
  uploadedBy: string;
  notes: string;
};

export const provisioningUploads: ProvisioningUpload[] = [
  {
    id: "PV-9001",
    customer: "Sri Venkateswara Traders",
    addon: "GST e-Invoicing Add-on",
    fileName: "svt_gst_master_v3.sql",
    version: "3.2.1",
    uploadDate: "20 Aug 2026",
    status: "Completed",
    uploadedBy: "Anand Rao",
    notes: "Provisioned to production schema.",
  },
  {
    id: "PV-9002",
    customer: "Nova Retail Pvt Ltd",
    addon: "POS Retail Module",
    fileName: "nova_pos_seed.db",
    version: "4.1.0",
    uploadDate: "19 Aug 2026",
    status: "Processing",
    uploadedBy: "Anand Rao",
    notes: "Awaiting schema validation by GoBill ops.",
  },
  {
    id: "PV-9003",
    customer: "Ravi Electronics",
    addon: "Barcode & Label Pack",
    fileName: "ravi_labels_v2.zip",
    version: "2.0.4",
    uploadDate: "18 Aug 2026",
    status: "Pending",
    uploadedBy: "Anand Rao",
    notes: "Queued for review.",
  },
  {
    id: "PV-9004",
    customer: "Kumar Mobiles",
    addon: "Tally Data Bridge",
    fileName: "kumar_tally_dump.sql",
    version: "2.5.0",
    uploadDate: "12 Aug 2026",
    status: "Failed",
    uploadedBy: "Anand Rao",
    notes: "Schema mismatch — re-upload with version 2.5.0 template.",
  },
  {
    id: "PV-9005",
    customer: "Zenith Systems",
    addon: "Production Planner",
    fileName: "zenith_bom_master.csv",
    version: "1.7.2",
    uploadDate: "09 Aug 2026",
    status: "Completed",
    uploadedBy: "Anand Rao",
    notes: "Provisioned with 412 BOM rows.",
  },
];

export type AddonRequest = {
  id: string;
  customer: string;
  addon: string;
  requestedOn: string;
  status: "Pending" | "Approved" | "Rejected";
};

export const addonRequests: AddonRequest[] = [
  {
    id: "AR-4401",
    customer: "Sunrise Distributors",
    addon: "POS Retail Module",
    requestedOn: "21 Aug 2026",
    status: "Pending",
  },
  {
    id: "AR-4402",
    customer: "Meera Enterprises",
    addon: "GST e-Invoicing Add-on",
    requestedOn: "17 Aug 2026",
    status: "Approved",
  },
  {
    id: "AR-4403",
    customer: "Patel Agro",
    addon: "Payroll & HR Suite",
    requestedOn: "11 Aug 2026",
    status: "Rejected",
  },
];

/* -------------------------- Software distribution ------------------------ */

export type SoftwarePackage = {
  id: string;
  name: string;
  version: string;
  packageType: "Installer" | "Update" | "Plug-in" | "Patch";
  releaseDate: string;
  compatiblePlan: string;
  addons: string[];
  sizeMb: number;
  downloadStatus: "Available" | "Downloaded" | "Restricted";
  notes: string;
};

export const softwarePackages: SoftwarePackage[] = [
  {
    id: "SW-7001",
    name: "GoBill Desktop",
    version: "12.4.2",
    packageType: "Installer",
    releaseDate: "18 Aug 2026",
    compatiblePlan: "All Plans",
    addons: ["GST e-Invoicing Add-on"],
    sizeMb: 268,
    downloadStatus: "Available",
    notes: "Full installer with GST-ready billing engine.",
  },
  {
    id: "SW-7002",
    name: "GoBill Desktop",
    version: "12.3.9",
    packageType: "Update",
    releaseDate: "02 Aug 2026",
    compatiblePlan: "All Plans",
    addons: [],
    sizeMb: 74,
    downloadStatus: "Downloaded",
    notes: "Cumulative update — stability and print fixes.",
  },
  {
    id: "SW-7003",
    name: "GoBill POS Terminal",
    version: "4.1.0",
    packageType: "Installer",
    releaseDate: "28 Jul 2026",
    compatiblePlan: "GoBill Premium",
    addons: ["POS Retail Module", "Barcode & Label Pack"],
    sizeMb: 152,
    downloadStatus: "Available",
    notes: "Counter billing terminal with offline mode.",
  },
  {
    id: "SW-7004",
    name: "Tally Bridge Plug-in",
    version: "2.5.0",
    packageType: "Plug-in",
    releaseDate: "14 Jul 2026",
    compatiblePlan: "GoBill Standard",
    addons: ["Tally Data Bridge"],
    sizeMb: 22,
    downloadStatus: "Available",
    notes: "Ledger sync connector.",
  },
  {
    id: "SW-7005",
    name: "Manufacturing Suite",
    version: "1.7.2",
    packageType: "Installer",
    releaseDate: "30 Jun 2026",
    compatiblePlan: "GoBill Enterprise",
    addons: ["Production Planner"],
    sizeMb: 194,
    downloadStatus: "Available",
    notes: "Requires Enterprise licence key.",
  },
  {
    id: "SW-7006",
    name: "Payroll Suite",
    version: "3.0.0",
    packageType: "Installer",
    releaseDate: "22 Jun 2026",
    compatiblePlan: "GoBill Enterprise",
    addons: ["Payroll & HR Suite"],
    sizeMb: 118,
    downloadStatus: "Restricted",
    notes: "Not authorized for your dealership.",
  },
  {
    id: "SW-7007",
    name: "GoBill Desktop",
    version: "12.3.4",
    packageType: "Patch",
    releaseDate: "05 Jun 2026",
    compatiblePlan: "All Plans",
    addons: [],
    sizeMb: 18,
    downloadStatus: "Downloaded",
    notes: "Security patch for licence validation.",
  },
];

export type SoftwareVersion = { version: string; releaseDate: string; notes: string };

export const softwareVersionHistory: Record<string, SoftwareVersion[]> = {
  "GoBill Desktop": [
    {
      version: "12.4.2",
      releaseDate: "18 Aug 2026",
      notes: "GST e-invoice batch mode, faster ledger posting.",
    },
    {
      version: "12.3.9",
      releaseDate: "02 Aug 2026",
      notes: "Print layout fixes, thermal printer support.",
    },
    { version: "12.3.4", releaseDate: "05 Jun 2026", notes: "Licence validation security patch." },
  ],
  "GoBill POS Terminal": [
    {
      version: "4.1.0",
      releaseDate: "28 Jul 2026",
      notes: "Offline queue and shift close report.",
    },
    { version: "4.0.2", releaseDate: "12 May 2026", notes: "Barcode scanner latency fix." },
  ],
  "Tally Bridge Plug-in": [
    {
      version: "2.5.0",
      releaseDate: "14 Jul 2026",
      notes: "Two-way sync with conflict resolution.",
    },
    { version: "2.4.1", releaseDate: "03 Mar 2026", notes: "Ledger mapping improvements." },
  ],
  "Manufacturing Suite": [
    { version: "1.7.2", releaseDate: "30 Jun 2026", notes: "Shop-floor scheduling board." },
  ],
  "Payroll Suite": [
    { version: "3.0.0", releaseDate: "22 Jun 2026", notes: "Statutory compliance pack." },
  ],
};

/* ----------------------------- Upgrade offers ---------------------------- */

export type UpgradeOffer = {
  id: string;
  name: string;
  currentPlan: string;
  upgradePlan: string;
  listPrice: number;
  dealerPrice: number;
  discount: string;
  validity: string;
  type: "Volume Discount" | "Promotional" | "License Upgrade" | "Dealer Special";
  status: "Active" | "Upcoming" | "Expired";
  terms: string;
};

export const upgradeOffers: UpgradeOffer[] = [
  {
    id: "UO-3101",
    name: "Standard → Premium Upgrade",
    currentPlan: "GoBill Standard",
    upgradePlan: "GoBill Premium",
    listPrice: 48000,
    dealerPrice: 38400,
    discount: "20% dealer price",
    validity: "01 Aug – 30 Sep 2026",
    type: "License Upgrade",
    status: "Active",
    terms: "Applies to renewals with at least 60 days remaining.",
  },
  {
    id: "UO-3102",
    name: "Premium → Enterprise Jump",
    currentPlan: "GoBill Premium",
    upgradePlan: "GoBill Enterprise",
    listPrice: 96000,
    dealerPrice: 76800,
    discount: "20% + free onboarding",
    validity: "15 Aug – 15 Oct 2026",
    type: "License Upgrade",
    status: "Active",
    terms: "Includes 2 hours of migration support.",
  },
  {
    id: "UO-3103",
    name: "Volume Slab — 5+ Licenses",
    currentPlan: "Any Plan",
    upgradePlan: "Same Plan",
    listPrice: 0,
    dealerPrice: 0,
    discount: "Extra 8% on 5+ licenses",
    validity: "01 Jul – 31 Dec 2026",
    type: "Volume Discount",
    status: "Active",
    terms: "Slab applied automatically at invoice generation.",
  },
  {
    id: "UO-3104",
    name: "Festive Retail Push",
    currentPlan: "GoBill Free",
    upgradePlan: "GoBill Standard",
    listPrice: 24000,
    dealerPrice: 16800,
    discount: "30% first year",
    validity: "01 Oct – 15 Nov 2026",
    type: "Promotional",
    status: "Upcoming",
    terms: "New customers only.",
  },
  {
    id: "UO-3105",
    name: "Monsoon Dealer Special",
    currentPlan: "GoBill Standard",
    upgradePlan: "GoBill Premium",
    listPrice: 48000,
    dealerPrice: 40800,
    discount: "15% dealer price",
    validity: "01 Jun – 31 Jul 2026",
    type: "Dealer Special",
    status: "Expired",
    terms: "Expired — retained for reference.",
  },
];

export const dealerCurrentLicense = {
  key: "GB-DLR-2026-1001-AXQ4",
  plan: "Dealer Partner Plan",
  tier: "Gold",
  seats: 25,
  seatsUsed: 18,
  activated: "02 Jun 2025",
  expiry: "01 Jun 2027",
  status: "Active" as const,
};

/* ------------------------------ Tax settings ----------------------------- */

export const dealerTaxSettings = {
  gstin: "29AACCA1234K1ZP",
  legalName: "Anand Enterprises Private Limited",
  registrationType: "Regular" as "Regular" | "Composition" | "Unregistered" | "SEZ",
  state: "Karnataka (29)",
  pan: "AACCA1234K",
  taxDetails: "GST @18% applicable on commission invoices.",
  commissionRate: 7.5,
  tdsApplicable: true,
  tdsRate: 5,
  deductionStatus: "Active" as "Active" | "Exempt" | "Pending Review",
  accountVerification: "Verified" as "Verified" | "Pending" | "Rejected",
};

/* ------------------------------ Date helpers ----------------------------- */

/** Demo "today" so remaining-day maths stays stable in the frontend demo. */
export const DEMO_TODAY = new Date("2026-09-01T00:00:00Z");

export function remainingDays(dateText: string): number | null {
  const t = Date.parse(dateText);
  if (Number.isNaN(t)) return null;
  return Math.round((t - DEMO_TODAY.getTime()) / 86_400_000);
}

/* -------------------------------- Metrics -------------------------------- */

export const currentMonthCommission = () =>
  dealerCommissions.filter((c) => /Aug 2026$/.test(c.date)).reduce((s, c) => s + c.amount, 0);

export function dealerPortalMetrics() {
  return {
    expiringLicenses: dealerCustomerRecords.filter((c) => c.subscriptionStatus === "Expiring Soon")
      .length,
    activeAddons: addonCatalog
      .filter((a) => a.authorized)
      .reduce((s, a) => s + a.activeInstalls, 0),
    pendingProvisioning: provisioningUploads.filter(
      (p) => p.status === "Pending" || p.status === "Processing",
    ).length,
    availableOffers: upgradeOffers.filter((o) => o.status === "Active").length,
    currentMonthCommission: currentMonthCommission(),
    authorizedPackages: softwarePackages.filter((s) => s.downloadStatus !== "Restricted").length,
  };
}
