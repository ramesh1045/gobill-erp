// Demo dataset + role model powering the User Dashboard (/app/my-dashboard).
// All values are local demo data — swap each getter for a backend/API call
// (license, subscription, invoice, payment, notification, add-on services)
// without touching the dashboard UI.

export type UserRole = "Admin" | "Staff" | "Dealer" | "Referral Partner" | "Customer";

export const USER_ROLES: UserRole[] = ["Admin", "Staff", "Dealer", "Referral Partner", "Customer"];

/** Membership role (backend) -> dashboard role label. */
export const MEMBERSHIP_ROLE_MAP: Record<string, UserRole> = {
  owner: "Admin",
  admin: "Admin",
  manager: "Staff",
  staff: "Staff",
  viewer: "Customer",
};

export type QuickActionKey =
  | "create-invoice"
  | "create-estimate"
  | "add-customer"
  | "view-reports"
  | "make-payment"
  | "request-addon"
  | "contact-support";

/** Which quick actions each role may use. Replace with server permissions later. */
export const ROLE_ACTIONS: Record<UserRole, QuickActionKey[]> = {
  Admin: [
    "create-invoice",
    "create-estimate",
    "add-customer",
    "view-reports",
    "make-payment",
    "request-addon",
    "contact-support",
  ],
  Staff: ["create-invoice", "create-estimate", "add-customer", "view-reports", "contact-support"],
  Dealer: [
    "create-invoice",
    "create-estimate",
    "add-customer",
    "view-reports",
    "make-payment",
    "request-addon",
    "contact-support",
  ],
  "Referral Partner": ["view-reports", "request-addon", "contact-support"],
  Customer: ["view-reports", "make-payment", "contact-support"],
};

export type Subscription = {
  plan: string;
  planTier: "Free" | "Standard" | "Premium" | "Enterprise";
  billingCycle: string;
  amount: string;
  licenseKey: string;
  licenseStatus: "Active" | "Expiring Soon" | "Expired" | "Suspended";
  activationDate: string;
  expiryDate: string;
  daysRemaining: number;
  totalDays: number;
  renewalStatus: "Auto-renew ON" | "Auto-renew OFF" | "Renewal Pending";
  seats: number;
  seatsUsed: number;
};

export type UserAccount = {
  userName: string;
  companyName: string;
  email: string;
  mobile: string;
  role: UserRole;
  branch: string;
  status: "Active" | "Inactive" | "Suspended";
  memberSince: string;
};

export type UserInvoice = {
  id: string;
  customer: string;
  amount: string;
  status: "Paid" | "Partial" | "Unpaid" | "Overdue";
  date: string;
};
export type UserPayment = {
  id: string;
  mode: string;
  amount: string;
  date: string;
  against: string;
  status: "Success" | "Pending" | "Failed";
};
export type UserActivity = {
  kind: "invoice" | "estimate" | "payment" | "license" | "addon" | "subscription";
  text: string;
  time: string;
};
export type UserNotification = {
  id: string;
  category:
    | "License Expiry"
    | "Renewal Reminder"
    | "Payment Reminder"
    | "Subscription Update"
    | "Add-on Update"
    | "System Announcement";
  title: string;
  time: string;
  read: boolean;
  tone: "info" | "warning" | "success";
};
export type UserAddon = {
  name: string;
  category: string;
  price: string;
  state: "Active" | "Available" | "Requested";
  detail: string;
  requestStatus?: "Pending" | "Reviewing" | "Approved" | "Rejected";
};

export const subscription: Subscription = {
  plan: "GoBill Premium",
  planTier: "Premium",
  billingCycle: "Yearly",
  amount: "₹24,999 / year",
  licenseKey: "GB-PRE-2026-8842-XQ71",
  licenseStatus: "Active",
  activationDate: "12 Sep 2025",
  expiryDate: "11 Sep 2026",
  daysRemaining: 21,
  totalDays: 365,
  renewalStatus: "Auto-renew ON",
  seats: 25,
  seatsUsed: 18,
};

export const account: UserAccount = {
  userName: "Admin User",
  companyName: "GoBill Demo Pvt Ltd",
  email: "admin@gobillerp.com",
  mobile: "+91 98765 43210",
  role: "Admin",
  branch: "Hyderabad HQ",
  status: "Active",
  memberSince: "12 Sep 2025",
};

export const userInvoices: UserInvoice[] = [
  {
    id: "INV-2026-1042",
    customer: "Sri Venkateswara Traders",
    amount: "₹1,84,500",
    status: "Paid",
    date: "03 Aug 2026",
  },
  {
    id: "INV-2026-1041",
    customer: "Ravi Electronics",
    amount: "₹62,300",
    status: "Unpaid",
    date: "03 Aug 2026",
  },
  {
    id: "INV-2026-1040",
    customer: "Nova Retail Pvt Ltd",
    amount: "₹2,41,900",
    status: "Paid",
    date: "02 Aug 2026",
  },
  {
    id: "INV-2026-1039",
    customer: "Kumar Mobiles",
    amount: "₹38,750",
    status: "Overdue",
    date: "01 Aug 2026",
  },
  {
    id: "INV-2026-1038",
    customer: "Sunrise Distributors",
    amount: "₹1,12,000",
    status: "Partial",
    date: "31 Jul 2026",
  },
  {
    id: "INV-2026-1037",
    customer: "Meera Enterprises",
    amount: "₹74,600",
    status: "Unpaid",
    date: "30 Jul 2026",
  },
];

export const userPayments: UserPayment[] = [
  {
    id: "PAY-2026-0918",
    mode: "UPI",
    amount: "₹2,41,900",
    date: "02 Aug 2026",
    against: "INV-2026-1040",
    status: "Success",
  },
  {
    id: "PAY-2026-0917",
    mode: "NEFT",
    amount: "₹1,84,500",
    date: "01 Aug 2026",
    against: "INV-2026-1042",
    status: "Success",
  },
  {
    id: "PAY-2026-0916",
    mode: "Card",
    amount: "₹56,000",
    date: "29 Jul 2026",
    against: "INV-2026-1038",
    status: "Success",
  },
  {
    id: "PAY-2026-0915",
    mode: "Cheque",
    amount: "₹74,600",
    date: "27 Jul 2026",
    against: "INV-2026-1037",
    status: "Pending",
  },
];

export const paymentSummary = {
  totalPaid: "₹4,82,400",
  pending: "₹1,36,900",
  overdue: "₹38,750",
  nextDueDate: "08 Aug 2026",
  totalTransactions: 268,
};

export const userActivities: UserActivity[] = [
  {
    kind: "invoice",
    text: "Invoice INV-2026-1042 created for Sri Venkateswara Traders (₹1,84,500)",
    time: "Today, 09:14 AM",
  },
  {
    kind: "payment",
    text: "Payment of ₹2,41,900 received against INV-2026-1040",
    time: "Today, 08:02 AM",
  },
  {
    kind: "estimate",
    text: "Estimate EST-2026-0316 generated for Zenith Systems",
    time: "Yesterday, 06:41 PM",
  },
  { kind: "addon", text: "Add-on “E-Way Bill Automation” activated", time: "Yesterday, 11:20 AM" },
  {
    kind: "subscription",
    text: "Subscription updated to GoBill Premium (Yearly)",
    time: "18 Aug 2026, 04:15 PM",
  },
  {
    kind: "license",
    text: "License GB-PRE-2026-8842-XQ71 renewed for 12 months",
    time: "12 Sep 2025, 10:05 AM",
  },
];

export const userNotifications: UserNotification[] = [
  {
    id: "n1",
    category: "License Expiry",
    title: "Your license expires in 21 days (11 Sep 2026)",
    time: "10 min ago",
    read: false,
    tone: "warning",
  },
  {
    id: "n2",
    category: "Renewal Reminder",
    title: "Auto-renewal for GoBill Premium is scheduled on 09 Sep 2026",
    time: "1 hour ago",
    read: false,
    tone: "info",
  },
  {
    id: "n3",
    category: "Payment Reminder",
    title: "₹38,750 is overdue on INV-2026-1039",
    time: "3 hours ago",
    read: false,
    tone: "warning",
  },
  {
    id: "n4",
    category: "Subscription Update",
    title: "25 user seats are now included in your plan",
    time: "Yesterday",
    read: true,
    tone: "success",
  },
  {
    id: "n5",
    category: "Add-on Update",
    title: "E-Way Bill Automation add-on activated successfully",
    time: "Yesterday",
    read: true,
    tone: "success",
  },
  {
    id: "n6",
    category: "System Announcement",
    title: "Scheduled maintenance on 24 Aug 2026, 02:00–03:00 IST",
    time: "2 days ago",
    read: true,
    tone: "info",
  },
];

export const userAddons: UserAddon[] = [
  {
    name: "E-Way Bill Automation",
    category: "Compliance",
    price: "₹1,499 / mo",
    state: "Active",
    detail: "Auto-generates e-way bills on invoice save.",
  },
  {
    name: "WhatsApp Invoice Sharing",
    category: "Communication",
    price: "₹799 / mo",
    state: "Active",
    detail: "Send invoices and reminders on WhatsApp.",
  },
  {
    name: "Multi-Branch Analytics",
    category: "Reporting",
    price: "₹1,999 / mo",
    state: "Active",
    detail: "Cross-branch sales and stock comparison.",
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
];

/** Role-scoped demo dataset. Replace with user-scoped API responses later. */
export function dashboardDataFor(role: UserRole) {
  if (role === "Referral Partner") {
    return {
      invoices: userInvoices.slice(0, 3),
      payments: userPayments.slice(0, 2),
      summary: {
        ...paymentSummary,
        totalPaid: "₹1,24,000",
        pending: "₹18,500",
        overdue: "₹0",
        totalTransactions: 46,
      },
    };
  }
  if (role === "Customer") {
    return {
      invoices: userInvoices.slice(0, 4),
      payments: userPayments.slice(0, 3),
      summary: {
        ...paymentSummary,
        totalPaid: "₹86,300",
        pending: "₹12,400",
        overdue: "₹0",
        totalTransactions: 19,
      },
    };
  }
  if (role === "Dealer") {
    return {
      invoices: userInvoices.slice(0, 5),
      payments: userPayments,
      summary: {
        ...paymentSummary,
        totalPaid: "₹3,12,800",
        pending: "₹94,200",
        overdue: "₹22,400",
        totalTransactions: 132,
      },
    };
  }
  if (role === "Staff") {
    return {
      invoices: userInvoices.slice(0, 5),
      payments: userPayments.slice(0, 3),
      summary: { ...paymentSummary, totalTransactions: 74 },
    };
  }
  return { invoices: userInvoices, payments: userPayments, summary: paymentSummary };
}
