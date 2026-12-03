// Referral-facing demo data for feature requests, customer add-on requests and
// backup / tariff tracking. Scoped to the signed-in referral partner.
// Swap each array for a referral-scoped API call later; the UI reads only these.

import { referralCustomers } from "@/lib/referral-dashboard-data";

export type FeatureRequestStatus = "Pending" | "In Review" | "Approved" | "Rejected";

export type ReferralFeatureRequest = {
  id: string;
  title: string;
  category:
    | "New Module"
    | "Industry Module (Furniture)"
    | "Customization"
    | "Add-on"
    | "Backup Configuration"
    | "Tariff Plan Alignment"
    | "Integration"
    | "Report";
  customer: string;
  description: string;
  priority: "Low" | "Medium" | "High";
  status: FeatureRequestStatus;
  submitted: string;
  remarks: string;
};

export type ReferralAddonRequestStatus = "Pending" | "In Review" | "Approved" | "Rejected";

export type ReferralAddonRequest = {
  id: string;
  customer: string;
  addon: string;
  plan: string;
  requested: string;
  status: ReferralAddonRequestStatus;
  notes: string;
};

export type ReferralBackupTariffRow = {
  id: string;
  customer: string;
  plan: string;
  planStart: string;
  planExpiry: string;
  validity: "Active" | "Expiring Soon" | "Expired";
  backupMode: "Automatic" | "Manual";
  lastBackup: string;
  backupStatus: "Healthy" | "Delayed" | "Failed" | "Not Configured";
  backupSize: string;
};

/** Add-ons a referral partner may request on behalf of a referred customer. */
export const referralAddonCatalog = [
  {
    id: "ADX-01",
    name: "E-Way Bill Automation",
    description: "Auto-generate and track e-way bills from invoices.",
    plans: "Standard, Premium, Enterprise",
  },
  {
    id: "ADX-02",
    name: "WhatsApp Invoice Delivery",
    description: "Send invoices and payment reminders over WhatsApp.",
    plans: "All plans",
  },
  {
    id: "ADX-03",
    name: "Multi-Branch Inventory",
    description: "Stock visibility and transfers across branches.",
    plans: "Premium, Enterprise",
  },
  {
    id: "ADX-04",
    name: "Barcode & Label Printing",
    description: "Barcode generation with thermal label templates.",
    plans: "Standard, Premium",
  },
  {
    id: "ADX-05",
    name: "Advanced GST Reports",
    description: "GSTR-1/3B reconciliation with mismatch alerts.",
    plans: "Premium, Enterprise",
  },
  {
    id: "ADX-06",
    name: "Loyalty & Coupons",
    description: "Customer loyalty points and coupon campaigns.",
    plans: "Premium, Enterprise",
  },
];

export const referralFeatureRequests: ReferralFeatureRequest[] = [
  {
    id: "FRQ-7301",
    title: "Jewellery industry billing module",
    category: "New Module",
    customer: "Nakoda Agencies",
    description:
      "Requires purity-wise rate cards, making charges and hallmark tracking in invoices.",
    priority: "High",
    status: "In Review",
    submitted: "12 Aug 2026",
    remarks: "Product team evaluating scope.",
  },
  {
    id: "FRQ-7302",
    title: "Custom delivery challan format",
    category: "Customization",
    customer: "Ocean Blue Exports",
    description: "Export-specific challan layout with container and port fields.",
    priority: "Medium",
    status: "Approved",
    submitted: "29 Jul 2026",
    remarks: "Scheduled for the September release.",
  },
  {
    id: "FRQ-7303",
    title: "Tally data import add-on",
    category: "Add-on",
    customer: "Shree Ganesh Traders",
    description: "One-click migration of masters and opening balances from Tally.",
    priority: "High",
    status: "Pending",
    submitted: "04 Aug 2026",
    remarks: "Awaiting review.",
  },
  {
    id: "FRQ-7304",
    title: "Shopify order sync",
    category: "Integration",
    customer: "Pearl Garments",
    description: "Pull online orders into GoBill sales and sync stock back.",
    priority: "Medium",
    status: "Pending",
    submitted: "18 Aug 2026",
    remarks: "Awaiting review.",
  },
  {
    id: "FRQ-7305",
    title: "Salesman-wise profitability report",
    category: "Report",
    customer: "Sai Hardware Mart",
    description: "Margin report grouped by salesman and product category.",
    priority: "Low",
    status: "Rejected",
    submitted: "22 Jun 2026",
    remarks: "Covered by existing Sales Analytics report.",
  },
];

export const referralAddonRequests: ReferralAddonRequest[] = [
  {
    id: "ARQ-5501",
    customer: "Anmol Kirana",
    addon: "WhatsApp Invoice Delivery",
    plan: "GoBill Premium",
    requested: "17 Aug 2026",
    status: "Pending",
    notes: "Customer wants reminders for credit invoices.",
  },
  {
    id: "ARQ-5502",
    customer: "Trishul Auto Parts",
    addon: "Barcode & Label Printing",
    plan: "GoBill Standard",
    requested: "10 Aug 2026",
    status: "In Review",
    notes: "Thermal printer model shared with support.",
  },
  {
    id: "ARQ-5503",
    customer: "Ocean Blue Exports",
    addon: "Multi-Branch Inventory",
    plan: "GoBill Enterprise",
    requested: "26 Jul 2026",
    status: "Approved",
    notes: "Provisioning scheduled with the dealer.",
  },
  {
    id: "ARQ-5504",
    customer: "Mahalaxmi Stores",
    addon: "Advanced GST Reports",
    plan: "GoBill Standard",
    requested: "05 Aug 2026",
    status: "Rejected",
    notes: "Requires Premium plan upgrade first.",
  },
  {
    id: "ARQ-5505",
    customer: "Sai Hardware Mart",
    addon: "E-Way Bill Automation",
    plan: "GoBill Premium",
    requested: "19 Aug 2026",
    status: "Pending",
    notes: "Awaiting GST portal credentials.",
  },
];

const validityFor = (s: string): ReferralBackupTariffRow["validity"] =>
  s === "Active" ? "Active" : s === "Expiring Soon" ? "Expiring Soon" : "Expired";

const backupSeed: Array<
  Pick<ReferralBackupTariffRow, "backupMode" | "lastBackup" | "backupStatus" | "backupSize">
> = [
  {
    backupMode: "Automatic",
    lastBackup: "23 Aug 2026, 02:10 AM",
    backupStatus: "Healthy",
    backupSize: "412 MB",
  },
  {
    backupMode: "Automatic",
    lastBackup: "21 Aug 2026, 02:10 AM",
    backupStatus: "Delayed",
    backupSize: "188 MB",
  },
  {
    backupMode: "Automatic",
    lastBackup: "23 Aug 2026, 01:45 AM",
    backupStatus: "Healthy",
    backupSize: "1.2 GB",
  },
  {
    backupMode: "Manual",
    lastBackup: "02 Jul 2026, 06:20 PM",
    backupStatus: "Failed",
    backupSize: "96 MB",
  },
  {
    backupMode: "Automatic",
    lastBackup: "23 Aug 2026, 02:30 AM",
    backupStatus: "Healthy",
    backupSize: "356 MB",
  },
  { backupMode: "Manual", lastBackup: "—", backupStatus: "Not Configured", backupSize: "—" },
  {
    backupMode: "Automatic",
    lastBackup: "22 Aug 2026, 02:05 AM",
    backupStatus: "Healthy",
    backupSize: "504 MB",
  },
  {
    backupMode: "Automatic",
    lastBackup: "23 Aug 2026, 02:20 AM",
    backupStatus: "Healthy",
    backupSize: "271 MB",
  },
  {
    backupMode: "Automatic",
    lastBackup: "20 Aug 2026, 02:15 AM",
    backupStatus: "Delayed",
    backupSize: "233 MB",
  },
  {
    backupMode: "Automatic",
    lastBackup: "23 Aug 2026, 02:40 AM",
    backupStatus: "Healthy",
    backupSize: "318 MB",
  },
];

const expirySeed = [
  ["19 Jan 2026", "18 Jan 2027"],
  ["03 Feb 2026", "02 Sep 2026"],
  ["28 Feb 2026", "27 Feb 2027"],
  ["13 Mar 2026", "12 Jul 2026"],
  ["06 Apr 2026", "05 Apr 2027"],
  ["22 Apr 2026", "10 Sep 2026"],
  ["10 May 2026", "09 May 2027"],
  ["01 Jul 2026", "30 Jun 2027"],
  ["09 Aug 2026", "08 Aug 2027"],
  ["17 Aug 2026", "16 Aug 2027"],
];

/** Backup + tariff tracking rows derived from the referred-customer list. */
export const referralBackupTariff: ReferralBackupTariffRow[] = referralCustomers.map((c, i) => ({
  id: c.id,
  customer: c.name,
  plan: c.plan,
  planStart: expirySeed[i % expirySeed.length][0],
  planExpiry: expirySeed[i % expirySeed.length][1],
  validity: validityFor(c.licenseStatus),
  ...backupSeed[i % backupSeed.length],
}));

export function referralPortalMetrics() {
  return {
    featurePending: referralFeatureRequests.filter(
      (r) => r.status === "Pending" || r.status === "In Review",
    ).length,
    featureTotal: referralFeatureRequests.length,
    addonPending: referralAddonRequests.filter(
      (r) => r.status === "Pending" || r.status === "In Review",
    ).length,
    addonTotal: referralAddonRequests.length,
    expiringPlans: referralBackupTariff.filter((r) => r.validity === "Expiring Soon").length,
    expiredPlans: referralBackupTariff.filter((r) => r.validity === "Expired").length,
    backupIssues: referralBackupTariff.filter((r) => r.backupStatus !== "Healthy").length,
  };
}
