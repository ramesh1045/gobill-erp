/**
 * End-User (customer) portal demo dataset — /dashboard/user/*
 *
 * TENANT-SCOPED ONLY. Everything here belongs to the signed-in customer's own
 * company. It must never contain admin-wide data, other companies, dealer or
 * referral commissions, or staff records.
 *
 * Replace each export with a tenant-scoped API/server-function response later;
 * the UI reads only through this module.
 */

export type LicenseStatus = "Active" | "Expiring Soon" | "Expired" | "Suspended";

export const userCompany = {
  name: "Sri Venkateswara Traders",
  code: "CUST-10482",
  owner: "Sneha Kulkarni",
  email: "user@gobill.com",
  phone: "+91 97600 44552",
  gstin: "29AAECS4521M1ZQ",
  city: "Bengaluru",
  state: "Karnataka",
  memberSince: "12 Sep 2024",
};

/** Editable profile of the signed-in customer (own tenant only). */
export type UserProfileRecord = {
  fullName: string;
  email: string;
  mobile: string;
  companyName: string;
  businessType: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  contactPerson: string;
  contactPhone: string;
};

export const BUSINESS_TYPES = [
  "Proprietorship",
  "Partnership",
  "LLP",
  "Private Limited",
  "Public Limited",
  "Trust / Society",
] as const;

let profileRecord: UserProfileRecord = {
  fullName: "Sneha Kulkarni",
  email: "user@gobill.com",
  mobile: "+91 97600 44552",
  companyName: "Sri Venkateswara Traders",
  businessType: "Private Limited",
  addressLine: "No. 42, 3rd Cross, Jayanagar 4th Block",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560011",
  gstin: "29AAECS4521M1ZQ",
  contactPerson: "Sneha Kulkarni",
  contactPhone: "+91 80 4123 5566",
};

export const getUserProfile = (): UserProfileRecord => ({ ...profileRecord });

/** Simulated tenant-scoped save. Swap for a server function later. */
export async function saveUserProfile(next: UserProfileRecord): Promise<UserProfileRecord> {
  await new Promise((r) => setTimeout(r, 700));
  if (!next.fullName.trim()) throw new Error("Profile could not be saved.");
  profileRecord = { ...next };
  return { ...profileRecord };
}

/** Read-only account facts — never editable by the customer. */
export const userAccountInfo = {
  customerId: "CUST-10482",
  status: "Active" as "Active" | "Inactive" | "Suspended",
  associatedDealer: "Nova Systems (DLR-2201)",
  memberSince: "12 Sep 2024",
};

export const userLicense = {
  key: "GB-PRE-2026-8842-XQ71",
  plan: "GoBill Premium",
  planTier: "Premium" as const,
  status: "Active" as LicenseStatus,
  billingCycle: "Yearly",
  amount: "₹24,000 / year",
  activationDate: "12 Sep 2025",
  expiryDate: "11 Sep 2026",
  daysRemaining: 21,
  totalDays: 365,
  autoRenew: true,
  seats: 25,
  seatsUsed: 17,
  devices: 6,
  deviceLimit: 10,
};

export type UserInvoiceRow = {
  id: string;
  description: string;
  amount: string;
  status: "Paid" | "Pending" | "Overdue";
  date: string;
};

export const userInvoiceHistory: UserInvoiceRow[] = [
  {
    id: "INV-2026-0431",
    description: "GoBill Premium — Annual renewal",
    amount: "₹24,000",
    status: "Pending",
    date: "05 Aug 2026",
  },
  {
    id: "INV-2026-0388",
    description: "E-Way Bill Automation add-on",
    amount: "₹1,499",
    status: "Paid",
    date: "01 Aug 2026",
  },
  {
    id: "INV-2026-0344",
    description: "WhatsApp Invoice Sharing add-on",
    amount: "₹799",
    status: "Paid",
    date: "01 Jul 2026",
  },
  {
    id: "INV-2026-0301",
    description: "Extra 5 user seats",
    amount: "₹3,500",
    status: "Paid",
    date: "18 Jun 2026",
  },
  {
    id: "INV-2026-0266",
    description: "Cloud Backup — quarterly",
    amount: "₹2,100",
    status: "Overdue",
    date: "02 Jun 2026",
  },
];

export type UserAddonRow = {
  name: string;
  category: string;
  price: string;
  state: "Active" | "Available" | "Requested";
  detail: string;
  requestStatus?: "Pending" | "Reviewing" | "Approved" | "Rejected";
  activatedOn?: string;
};

export const userAddonList: UserAddonRow[] = [
  {
    name: "E-Way Bill Automation",
    category: "Compliance",
    price: "₹1,499 / mo",
    state: "Active",
    detail: "Auto-generates e-way bills on invoice save.",
    activatedOn: "01 Aug 2026",
  },
  {
    name: "WhatsApp Invoice Sharing",
    category: "Communication",
    price: "₹799 / mo",
    state: "Active",
    detail: "Send invoices and reminders on WhatsApp.",
    activatedOn: "01 Jul 2026",
  },
  {
    name: "Multi-Branch Analytics",
    category: "Reporting",
    price: "₹1,999 / mo",
    state: "Active",
    detail: "Cross-branch sales and stock comparison.",
    activatedOn: "14 May 2026",
  },
  {
    name: "Tally Sync Bridge",
    category: "Accounting",
    price: "₹2,499 / mo",
    state: "Requested",
    detail: "Two-way ledger sync with Tally.",
    requestStatus: "Reviewing",
  },
  {
    name: "Advanced GST Audit",
    category: "Compliance",
    price: "₹1,799 / mo",
    state: "Requested",
    detail: "GSTR reconciliation with vendor filings.",
    requestStatus: "Pending",
  },
  {
    name: "Loyalty & Rewards",
    category: "CRM",
    price: "₹1,299 / mo",
    state: "Available",
    detail: "Points, tiers and coupon redemption.",
  },
  {
    name: "Barcode Label Designer",
    category: "Inventory",
    price: "₹999 / mo",
    state: "Available",
    detail: "Custom label sizes with batch printing.",
  },
];

export type UserTicket = {
  id: string;
  subject: string;
  category: string;
  priority: "Low" | "Medium" | "High" | "Critical";
  status: "Open" | "In Progress" | "Waiting on You" | "Resolved" | "Closed";
  createdOn: string;
  lastUpdate: string;
};

export const userTickets: UserTicket[] = [
  {
    id: "TKT-4821",
    subject: "GST report shows wrong HSN summary",
    category: "Reports",
    priority: "High",
    status: "In Progress",
    createdOn: "03 Aug 2026",
    lastUpdate: "2 hours ago",
  },
  {
    id: "TKT-4805",
    subject: "Add 3 more user seats to our plan",
    category: "Licensing",
    priority: "Medium",
    status: "Waiting on You",
    createdOn: "31 Jul 2026",
    lastUpdate: "Yesterday",
  },
  {
    id: "TKT-4790",
    subject: "Barcode printer not detected on billing PC",
    category: "Technical",
    priority: "Medium",
    status: "Open",
    createdOn: "28 Jul 2026",
    lastUpdate: "2 days ago",
  },
  {
    id: "TKT-4744",
    subject: "Invoice template logo alignment",
    category: "Customisation",
    priority: "Low",
    status: "Resolved",
    createdOn: "12 Jul 2026",
    lastUpdate: "18 Jul 2026",
  },
];

export const userBackup = {
  status: "Healthy" as "Healthy" | "Warning" | "Failed",
  lastBackupAt: "Today, 03:10 AM",
  lastBackupSize: "412 MB",
  destination: "GoBill Secure Cloud (Mumbai)",
  frequency: "Daily, 03:00 AM IST",
  retention: "30 days",
  nextBackupAt: "Tomorrow, 03:00 AM",
  restorePoints: 28,
  history: [
    { date: "07 Sep 2026, 03:10 AM", size: "412 MB", result: "Success" as const },
    { date: "06 Sep 2026, 03:08 AM", size: "409 MB", result: "Success" as const },
    { date: "05 Sep 2026, 03:12 AM", size: "406 MB", result: "Success" as const },
    { date: "04 Sep 2026, 03:22 AM", size: "—", result: "Failed" as const },
    { date: "03 Sep 2026, 03:07 AM", size: "398 MB", result: "Success" as const },
  ],
};

// ── Backup Settings ─────────────────────────────────────────────────────────
/** Cloud backup connector state for the customer's company. */
export type CloudBackupTarget = {
  id: "google-drive" | "onedrive";
  name: string;
  connected: boolean;
  account: string | null;
  lastSyncAt: string | null;
};

export const userBackupSettings = {
  localBackupPath: "D:\\GoBill\\Backups\\ACME-DEMO",
  localBackupEnabled: true,
  autoBackup: {
    enabled: true,
    frequency: userBackup.frequency,
    nextRunAt: userBackup.nextBackupAt,
    retention: userBackup.retention,
  },
  cloudTargets: [
    {
      id: "google-drive",
      name: "Google Drive Backup",
      connected: true,
      account: "backup@acmetraders.in",
      lastSyncAt: "Today, 03:14 AM",
    },
    {
      id: "onedrive",
      name: "OneDrive Backup",
      connected: false,
      account: null,
      lastSyncAt: null,
    },
  ] as CloudBackupTarget[],
};

export type UserNotice = {
  id: string;
  category: string;
  title: string;
  time: string;
  tone: "info" | "warning" | "success";
};

export const userNotices: UserNotice[] = [
  {
    id: "n1",
    category: "License",
    title: "Your license expires in 21 days (11 Sep 2026).",
    time: "10 min ago",
    tone: "warning",
  },
  {
    id: "n2",
    category: "Billing",
    title: "Renewal invoice INV-2026-0431 of ₹24,000 is pending.",
    time: "1 hour ago",
    tone: "warning",
  },
  {
    id: "n3",
    category: "Backup",
    title: "Backup on 04 Sep failed and was retried successfully.",
    time: "3 days ago",
    tone: "info",
  },
  {
    id: "n4",
    category: "Add-on",
    title: "E-Way Bill Automation activated for your company.",
    time: "01 Aug 2026",
    tone: "success",
  },
  {
    id: "n5",
    category: "Announcement",
    title: "Scheduled maintenance on 24 Sep 2026, 02:00–03:00 IST.",
    time: "5 days ago",
    tone: "info",
  },
];

// ── Notification Center ─────────────────────────────────────────────────────
/** Channels the company can receive notifications on. */
export type NotificationChannel = "SMS" | "WhatsApp" | "Email" | "Push Notification";

export type UserNotification = {
  id: string;
  channel: NotificationChannel;
  title: string;
  message: string;
  dateTime: string;
  tone: "info" | "success" | "warning" | "error";
  read: boolean;
};

/** Demo notification log for the signed-in company only (tenant-scoped). */
export const userNotifications: UserNotification[] = [
  {
    id: "ntf-001",
    channel: "Push Notification",
    title: "License expires in 21 days",
    message:
      "Your GoBill ERP licence for CUST-10482 expires on 11 Oct 2026. Renew early to avoid interruption.",
    dateTime: "22 Sep 2026, 09:40 AM",
    tone: "warning",
    read: false,
  },
  {
    id: "ntf-002",
    channel: "Email",
    title: "Invoice INV-2026-0431 pending",
    message: "Renewal invoice of ₹24,000 was emailed to user@gobill.com and is awaiting payment.",
    dateTime: "21 Sep 2026, 06:15 PM",
    tone: "warning",
    read: false,
  },
  {
    id: "ntf-003",
    channel: "WhatsApp",
    title: "Payment reminder sent",
    message: "A payment reminder for INV-2026-0431 was sent to your registered WhatsApp number.",
    dateTime: "21 Sep 2026, 10:05 AM",
    tone: "info",
    read: true,
  },
  {
    id: "ntf-004",
    channel: "SMS",
    title: "OTP for subscription update",
    message: "Your one-time password for updating the subscription plan was sent via SMS.",
    dateTime: "20 Sep 2026, 04:42 PM",
    tone: "info",
    read: true,
  },
  {
    id: "ntf-005",
    channel: "Email",
    title: "Add-on activated",
    message:
      "E-Way Bill Automation is now active for your company. Setup guide attached to the email.",
    dateTime: "18 Sep 2026, 11:30 AM",
    tone: "success",
    read: true,
  },
  {
    id: "ntf-006",
    channel: "Push Notification",
    title: "Backup retried successfully",
    message: "The backup scheduled on 04 Sep failed once and completed on retry. No data was lost.",
    dateTime: "17 Sep 2026, 02:20 AM",
    tone: "success",
    read: false,
  },
  {
    id: "ntf-007",
    channel: "WhatsApp",
    title: "Support ticket updated",
    message: "Ticket TCK-1042 (Tally import mapping) has a new reply from GoBill support.",
    dateTime: "15 Sep 2026, 01:10 PM",
    tone: "info",
    read: true,
  },
  {
    id: "ntf-008",
    channel: "SMS",
    title: "Delivery status update",
    message: "Vendor delivery DLV-220 for PO-2026-118 is in transit and expected tomorrow.",
    dateTime: "14 Sep 2026, 09:00 AM",
    tone: "info",
    read: true,
  },
  {
    id: "ntf-009",
    channel: "Email",
    title: "Scheduled maintenance",
    message: "GoBill services will be under maintenance on 24 Sep 2026, 02:00–03:00 IST.",
    dateTime: "12 Sep 2026, 05:00 PM",
    tone: "error",
    read: false,
  },
  {
    id: "ntf-010",
    channel: "Push Notification",
    title: "New version available",
    message:
      "GoBill ERP Desktop 12.5.0-beta is available in your downloads with GST e-invoice improvements.",
    dateTime: "10 Sep 2026, 03:35 PM",
    tone: "success",
    read: true,
  },
];

export const NOTIFICATION_CHANNELS: NotificationChannel[] = [
  "SMS",
  "WhatsApp",
  "Email",
  "Push Notification",
];

export type UserDownload = {
  name: string;
  version: string;
  platform: string;
  size: string;
  releasedOn: string;
  channel: "Stable" | "Beta";
};

export const userDownloads: UserDownload[] = [
  {
    name: "GoBill ERP Desktop",
    version: "12.4.2",
    platform: "Windows 10/11 (64-bit)",
    size: "184 MB",
    releasedOn: "28 Aug 2026",
    channel: "Stable",
  },
  {
    name: "GoBill ERP Desktop",
    version: "12.4.2",
    platform: "macOS 13+",
    size: "196 MB",
    releasedOn: "28 Aug 2026",
    channel: "Stable",
  },
  {
    name: "GoBill Billing Agent",
    version: "4.1.0",
    platform: "Windows Service",
    size: "42 MB",
    releasedOn: "12 Aug 2026",
    channel: "Stable",
  },
  {
    name: "GoBill Mobile",
    version: "3.9.5",
    platform: "Android APK",
    size: "58 MB",
    releasedOn: "05 Aug 2026",
    channel: "Stable",
  },
  {
    name: "GoBill ERP Desktop",
    version: "12.5.0-beta",
    platform: "Windows 10/11 (64-bit)",
    size: "188 MB",
    releasedOn: "02 Sep 2026",
    channel: "Beta",
  },
];

/** Headline numbers for the dashboard summary cards. */
export function userDashboardMetrics() {
  const activeAddons = userAddonList.filter((a) => a.state === "Active").length;
  const requestedAddons = userAddonList.filter((a) => a.state === "Requested").length;
  const openTickets = userTickets.filter(
    (t) => t.status === "Open" || t.status === "In Progress" || t.status === "Waiting on You",
  ).length;
  const pendingInvoices = userInvoiceHistory.filter((i) => i.status !== "Paid").length;
  const overdueInvoices = userInvoiceHistory.filter((i) => i.status === "Overdue").length;

  return {
    licenseStatus: userLicense.status,
    daysRemaining: userLicense.daysRemaining,
    activeAddons,
    requestedAddons,
    pendingInvoices,
    overdueInvoices,
    openTickets,
    totalTickets: userTickets.length,
    backupStatus: userBackup.status,
    lastBackupAt: userBackup.lastBackupAt,
  };
}

/** Modules enabled on this company's licence (read-only for the customer). */
export type UserModule = { name: string; category: string; enabled: boolean };

export const userLicenseModules: UserModule[] = [
  { name: "Billing & Invoicing", category: "Core", enabled: true },
  { name: "Inventory", category: "Core", enabled: true },
  { name: "GST & Compliance", category: "Compliance", enabled: true },
  { name: "Accounting", category: "Finance", enabled: true },
  { name: "CRM", category: "Sales", enabled: true },
  { name: "Purchase", category: "Operations", enabled: true },
  { name: "Reports & Analytics", category: "Insights", enabled: true },
  { name: "Manufacturing", category: "Operations", enabled: false },
  { name: "HR & Payroll", category: "People", enabled: false },
];

/** Renewal request state for this company's licence. */
export type RenewalRequest = {
  status: "None" | "Requested" | "Approved" | "Rejected";
  requestedOn?: string;
  note?: string;
};

let renewalRequest: RenewalRequest = { status: "None" };

export const getRenewalRequest = (): RenewalRequest => ({ ...renewalRequest });

export async function requestLicenseRenewal(note: string): Promise<RenewalRequest> {
  await new Promise((r) => setTimeout(r, 700));
  renewalRequest = {
    status: "Requested",
    requestedOn: new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    note: note.trim() || undefined,
  };
  return { ...renewalRequest };
}

/* ------------------------------------------------ subscription & plan (own tenant) */

/**
 * The tariff plan code this company is subscribed to. Links
 * User -> Company -> Subscription -> Tariff Plan -> License -> Modules -> Add-ons.
 * Plan catalogue itself lives in @/lib/tariff-data (shared, read-only here).
 */
export const userSubscription = {
  id: "SUB-10482",
  planCode: "GB-PREM",
  startDate: userLicense.activationDate,
  expiryDate: userLicense.expiryDate,
  daysRemaining: userLicense.daysRemaining,
  totalDays: userLicense.totalDays,
  autoRenew: userLicense.autoRenew,
  status: userLicense.status,
  seats: userLicense.seats,
  seatsUsed: userLicense.seatsUsed,
  devices: userLicense.devices,
  deviceLimit: userLicense.deviceLimit,
};

/** Plan codes this customer is allowed to see/request. Others stay hidden. */
export const eligiblePlanCodes = ["GB-STD-M", "GB-STD-Y", "GB-PREM", "GB-DIST-H", "GB-ENT"];

export type UpgradeRequest = {
  status: "None" | "Requested" | "Approved" | "Rejected";
  planCode?: string;
  planName?: string;
  requestedOn?: string;
  note?: string;
};

let upgradeRequest: UpgradeRequest = { status: "None" };

export const getUpgradeRequest = (): UpgradeRequest => ({ ...upgradeRequest });

/** Demo-mode upgrade request. No payment is taken and the licence is unchanged. */
export async function requestPlanUpgrade(
  planCode: string,
  planName: string,
  note: string,
): Promise<UpgradeRequest> {
  await new Promise((r) => setTimeout(r, 700));
  if (!eligiblePlanCodes.includes(planCode))
    throw new Error("This plan is not available for your account.");
  upgradeRequest = {
    status: "Requested",
    planCode,
    planName,
    requestedOn: new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    note: note.trim() || undefined,
  };
  return { ...upgradeRequest };
}

/* ------------------------------------------------ invoices (own tenant only) */

/**
 * Detailed line-level view of the SAME invoices listed in `userInvoiceHistory`
 * (same numbers, dates and statuses) — no separate invoice system, and scoped
 * to this customer's company only.
 */
export type UserInvoiceItem = {
  description: string;
  hsn: string;
  unit: string;
  quantity: number;
  unit_price: number;
  discount: number;
  tax_rate: number;
};

export type UserPaymentStatus = "Paid" | "Partial" | "Pending" | "Overdue";
export type UserInvoiceStatus = "Issued" | "Draft" | "Cancelled";
export type UserInvoiceType = "Subscription" | "Add-on" | "Seats" | "Service";

export type UserInvoiceDetail = {
  id: string;
  type: UserInvoiceType;
  invoiceDate: string;
  /** ISO date used for range filtering / sorting. */
  isoDate: string;
  dueDate: string;
  isoDueDate: string;
  paymentStatus: UserPaymentStatus;
  invoiceStatus: UserInvoiceStatus;
  paymentTerms: string;
  paid: number;
  notes: string;
  items: UserInvoiceItem[];
};

const line = (
  description: string,
  unit_price: number,
  quantity = 1,
  discount = 0,
  hsn = "998314",
): UserInvoiceItem => ({
  description,
  hsn,
  unit: "NOS",
  quantity,
  unit_price,
  discount,
  tax_rate: 18,
});

export const userInvoices: UserInvoiceDetail[] = [
  {
    id: "INV-2026-0431",
    type: "Subscription",
    invoiceDate: "05 Aug 2026",
    isoDate: "2026-08-05",
    dueDate: "20 Aug 2026",
    isoDueDate: "2026-08-20",
    paymentStatus: "Pending",
    invoiceStatus: "Issued",
    paymentTerms: "Net 15 days",
    paid: 0,
    notes: "GoBill Premium annual renewal for licence GB-PRE-2026-8842-XQ71.",
    items: [line("GoBill Premium — Annual subscription (25 seats)", 24000)],
  },
  {
    id: "INV-2026-0388",
    type: "Add-on",
    invoiceDate: "01 Aug 2026",
    isoDate: "2026-08-01",
    dueDate: "01 Aug 2026",
    isoDueDate: "2026-08-01",
    paymentStatus: "Paid",
    invoiceStatus: "Issued",
    paymentTerms: "Due on receipt",
    paid: 1768.82,
    notes: "E-Way Bill Automation add-on — monthly charge.",
    items: [line("E-Way Bill Automation add-on (monthly)", 1499)],
  },
  {
    id: "INV-2026-0344",
    type: "Add-on",
    invoiceDate: "01 Jul 2026",
    isoDate: "2026-07-01",
    dueDate: "01 Jul 2026",
    isoDueDate: "2026-07-01",
    paymentStatus: "Paid",
    invoiceStatus: "Issued",
    paymentTerms: "Due on receipt",
    paid: 942.82,
    notes: "WhatsApp Invoice Sharing add-on — monthly charge.",
    items: [line("WhatsApp Invoice Sharing add-on (monthly)", 799)],
  },
  {
    id: "INV-2026-0301",
    type: "Seats",
    invoiceDate: "18 Jun 2026",
    isoDate: "2026-06-18",
    dueDate: "03 Jul 2026",
    isoDueDate: "2026-07-03",
    paymentStatus: "Paid",
    invoiceStatus: "Issued",
    paymentTerms: "Net 15 days",
    paid: 4130,
    notes: "5 additional user seats added to the current plan.",
    items: [line("Additional user seat — pro-rata", 700, 5)],
  },
  {
    id: "INV-2026-0266",
    type: "Service",
    invoiceDate: "02 Jun 2026",
    isoDate: "2026-06-02",
    dueDate: "17 Jun 2026",
    isoDueDate: "2026-06-17",
    paymentStatus: "Overdue",
    invoiceStatus: "Issued",
    paymentTerms: "Net 15 days",
    paid: 0,
    notes: "Cloud Backup — quarterly charge (Mumbai region).",
    items: [line("Cloud Backup — quarterly (Secure Cloud, Mumbai)", 2100)],
  },
  {
    id: "INV-2026-0212",
    type: "Add-on",
    invoiceDate: "14 May 2026",
    isoDate: "2026-05-14",
    dueDate: "29 May 2026",
    isoDueDate: "2026-05-29",
    paymentStatus: "Partial",
    invoiceStatus: "Issued",
    paymentTerms: "Net 15 days",
    paid: 1200,
    notes: "Multi-Branch Analytics add-on activation.",
    items: [line("Multi-Branch Analytics add-on (monthly)", 1999, 1, 100)],
  },
];

export type UserInvoiceTotals = {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  balance: number;
};

/** Line maths shared by the list, the detail dialog and the printed document. */
export function userInvoiceTotals(inv: UserInvoiceDetail): UserInvoiceTotals {
  let subtotal = 0;
  let discount = 0;
  let tax = 0;
  for (const it of inv.items) {
    const gross = it.quantity * it.unit_price;
    const disc = it.discount * it.quantity;
    const net = gross - disc;
    subtotal += gross;
    discount += disc;
    tax += (net * it.tax_rate) / 100;
  }
  const total = subtotal - discount + tax;
  const paid = inv.invoiceStatus === "Cancelled" ? 0 : inv.paid;
  return { subtotal, discount, tax, total, paid, balance: Math.max(0, total - paid) };
}

export function userInvoiceLineTotal(it: UserInvoiceItem) {
  const net = it.quantity * (it.unit_price - it.discount);
  return net + (net * it.tax_rate) / 100;
}

/** Only this customer's invoices are ever returned. */
export function getUserInvoices(): UserInvoiceDetail[] {
  return userInvoices.map((i) => ({ ...i, items: i.items.map((it) => ({ ...it })) }));
}

export function getUserInvoiceById(id: string): UserInvoiceDetail | null {
  return getUserInvoices().find((i) => i.id.toLowerCase() === id.toLowerCase()) ?? null;
}

/* ------------------------------------------------ software (own licence only) */

/**
 * Software authorized for THIS company's licence. Same package/version shape as
 * the rest of GoBill (name + version + release date + notes), but scoped to the
 * customer's own plan — dealer distribution packages are never exposed here.
 */
export type UserSoftwareAccess = "Authorized" | "Not in your plan" | "Inactive";

export type UserSoftwareVersion = { version: string; releasedOn: string; notes: string };

export type UserSoftwarePackage = {
  id: string;
  name: string;
  version: string;
  platform: string;
  packageType: "Installer" | "Update" | "Plug-in" | "Mobile App";
  size: string;
  releasedOn: string;
  channel: "Stable" | "Beta";
  description: string;
  /** Licence module or add-on that grants access. */
  requires: string;
  access: UserSoftwareAccess;
  /** false when the build exists but no package file is published yet. */
  downloadAvailable: boolean;
  history: UserSoftwareVersion[];
};

export const userSoftwarePackages: UserSoftwarePackage[] = [
  {
    id: "SW-U-101",
    name: "GoBill ERP Desktop",
    version: "12.4.2",
    platform: "Windows 10/11 (64-bit)",
    packageType: "Installer",
    size: "184 MB",
    releasedOn: "28 Aug 2026",
    channel: "Stable",
    description: "Full billing, inventory and GST desktop application for your licence.",
    requires: "Billing & Invoicing",
    access: "Authorized",
    downloadAvailable: true,
    history: [
      {
        version: "12.4.2",
        releasedOn: "28 Aug 2026",
        notes: "GST e-invoice batch mode, faster ledger posting.",
      },
      {
        version: "12.3.9",
        releasedOn: "02 Aug 2026",
        notes: "Print layout and thermal printer fixes.",
      },
      { version: "12.3.4", releasedOn: "05 Jun 2026", notes: "Licence validation security patch." },
    ],
  },
  {
    id: "SW-U-102",
    name: "GoBill ERP Desktop",
    version: "12.4.2",
    platform: "macOS 13+",
    packageType: "Installer",
    size: "196 MB",
    releasedOn: "28 Aug 2026",
    channel: "Stable",
    description: "macOS build of the GoBill desktop application.",
    requires: "Billing & Invoicing",
    access: "Authorized",
    downloadAvailable: true,
    history: [
      { version: "12.4.2", releasedOn: "28 Aug 2026", notes: "Apple silicon native build." },
      { version: "12.3.9", releasedOn: "02 Aug 2026", notes: "PDF export sharpness fix." },
    ],
  },
  {
    id: "SW-U-103",
    name: "GoBill Billing Agent",
    version: "4.1.0",
    platform: "Windows Service",
    packageType: "Installer",
    size: "42 MB",
    releasedOn: "12 Aug 2026",
    channel: "Stable",
    description: "Background service for printer, scanner and cloud backup sync.",
    requires: "Cloud Backup",
    access: "Authorized",
    downloadAvailable: true,
    history: [
      {
        version: "4.1.0",
        releasedOn: "12 Aug 2026",
        notes: "Backup retry queue and log rotation.",
      },
      { version: "4.0.3", releasedOn: "19 Jun 2026", notes: "Barcode scanner latency fix." },
    ],
  },
  {
    id: "SW-U-104",
    name: "GoBill Mobile",
    version: "3.9.5",
    platform: "Android APK",
    packageType: "Mobile App",
    size: "58 MB",
    releasedOn: "05 Aug 2026",
    channel: "Stable",
    description: "On-the-go invoicing, outstanding and stock lookup.",
    requires: "CRM",
    access: "Authorized",
    downloadAvailable: true,
    history: [
      { version: "3.9.5", releasedOn: "05 Aug 2026", notes: "Offline invoice drafts." },
      { version: "3.8.1", releasedOn: "02 Jun 2026", notes: "UPI collection reminders." },
    ],
  },
  {
    id: "SW-U-105",
    name: "E-Way Bill Connector",
    version: "2.3.1",
    platform: "Windows Plug-in",
    packageType: "Plug-in",
    size: "16 MB",
    releasedOn: "01 Aug 2026",
    channel: "Stable",
    description: "Generates e-way bills automatically when an invoice is saved.",
    requires: "E-Way Bill Automation add-on",
    access: "Authorized",
    downloadAvailable: true,
    history: [
      { version: "2.3.1", releasedOn: "01 Aug 2026", notes: "NIC portal API v1.03 support." },
    ],
  },
  {
    id: "SW-U-106",
    name: "GoBill ERP Desktop",
    version: "12.5.0-beta",
    platform: "Windows 10/11 (64-bit)",
    packageType: "Update",
    size: "188 MB",
    releasedOn: "02 Sep 2026",
    channel: "Beta",
    description: "Preview build with the redesigned reports workspace.",
    requires: "Billing & Invoicing",
    access: "Authorized",
    downloadAvailable: false,
    history: [
      {
        version: "12.5.0-beta",
        releasedOn: "02 Sep 2026",
        notes: "Beta package not yet published for download.",
      },
    ],
  },
  {
    id: "SW-U-107",
    name: "Tally Sync Bridge",
    version: "2.5.0",
    platform: "Windows Plug-in",
    packageType: "Plug-in",
    size: "22 MB",
    releasedOn: "14 Jul 2026",
    channel: "Stable",
    description: "Two-way ledger sync with Tally. Requires the Tally Sync Bridge add-on.",
    requires: "Tally Sync Bridge add-on",
    access: "Inactive",
    downloadAvailable: false,
    history: [
      {
        version: "2.5.0",
        releasedOn: "14 Jul 2026",
        notes: "Add-on request is still under review.",
      },
    ],
  },
  {
    id: "SW-U-108",
    name: "Manufacturing Suite",
    version: "1.7.2",
    platform: "Windows 10/11 (64-bit)",
    packageType: "Installer",
    size: "194 MB",
    releasedOn: "30 Jun 2026",
    channel: "Stable",
    description: "Production planning and shop-floor scheduling.",
    requires: "Manufacturing module",
    access: "Not in your plan",
    downloadAvailable: false,
    history: [
      {
        version: "1.7.2",
        releasedOn: "30 Jun 2026",
        notes: "Available on plans that include Manufacturing.",
      },
    ],
  },
  {
    id: "SW-U-109",
    name: "Payroll Suite",
    version: "3.0.0",
    platform: "Windows 10/11 (64-bit)",
    packageType: "Installer",
    size: "118 MB",
    releasedOn: "22 Jun 2026",
    channel: "Stable",
    description: "Salary processing with statutory compliance pack.",
    requires: "HR & Payroll module",
    access: "Not in your plan",
    downloadAvailable: false,
    history: [
      {
        version: "3.0.0",
        releasedOn: "22 Jun 2026",
        notes: "Available on plans that include HR & Payroll.",
      },
    ],
  },
];

/** Only this company's authorized catalogue is ever returned. */
export function getUserSoftware(): UserSoftwarePackage[] {
  return userSoftwarePackages.map((p) => ({ ...p, history: p.history.map((h) => ({ ...h })) }));
}
