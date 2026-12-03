// Demo/sample dataset powering the ERP admin dashboard preview.
// Values are illustrative only — replace with live Supabase queries when the
// corresponding backend modules are wired up.

export type Kpi = { label: string; value: string; delta?: string; trend?: "up" | "down" };
export type RevenuePoint = { m: string; revenue: number; expense: number };
export type CategorySlice = { name: string; value: number };
export type InvoiceRow = {
  id: string;
  customer: string;
  amount: string;
  status: string;
  date: string;
};
export type ProductRow = { name: string; sku: string; stock: number; sold: number; price: string };
export type CustomerRow = { name: string; city: string; type: string; due: string; ltv: string };
export type SupplierRow = {
  name: string;
  city: string;
  category: string;
  balance: string;
  gst: string;
  payable: string;
};
export type NotificationRow = { title: string; time: string; type: "success" | "warning" | "info" };

export type PurchaseRow = {
  po: string;
  supplier: string;
  amount: string;
  status: string;
  date: string;
};
export type TopProductRow = {
  name: string;
  sku: string;
  qty: number;
  revenue: string;
  stockStatus: "In Stock" | "Low Stock" | "Out of Stock";
};
export type LowStockRow = { name: string; sku: string; stock: number; reorder: number };
export type BranchRow = {
  branch: string;
  city: string;
  sales: number;
  lastMonth: number;
  target: number;
};
export type ApprovalRow = {
  id: string;
  kind: "Dealer Activation" | "User Activation" | "License Approval";
  name: string;
  detail: string;
  requested: string;
};
export type ActivityRow = {
  kind: "login" | "invoice" | "payment" | "customer" | "product";
  text: string;
  who: string;
  time: string;
};
export type FollowUpRow = { customer: string; due: string; staff: string; status: string };
export type AiInsight = { title: string; body: string; tag: string };

export const kpis: Kpi[] = [
  { label: "Today's Sales", value: "₹4.86 L", delta: "+12.4%", trend: "up" },
  { label: "Monthly Sales", value: "₹1.24 Cr", delta: "+8.9%", trend: "up" },
  { label: "Total Customers", value: "8,412", delta: "+236", trend: "up" },
  { label: "Total Dealers", value: "312", delta: "+9", trend: "up" },
  { label: "Active Licenses", value: "1,148", delta: "+42", trend: "up" },
  { label: "Total Products", value: "3,940", delta: "+118", trend: "up" },
  { label: "Pending Payments", value: "184", delta: "-11", trend: "down" },
  { label: "Outstanding Amount", value: "₹38.6 L", delta: "-4.2%", trend: "down" },
  { label: "Total Revenue (FY)", value: "₹12.9 Cr", delta: "+18.3%", trend: "up" },
  { label: "Net Profit (FY)", value: "₹2.41 Cr", delta: "+21.7%", trend: "up" },
];

export const revenueSeries: RevenuePoint[] = [
  { m: "Sep", revenue: 78, expense: 54 },
  { m: "Oct", revenue: 96, expense: 61 },
  { m: "Nov", revenue: 112, expense: 70 },
  { m: "Dec", revenue: 134, expense: 82 },
  { m: "Jan", revenue: 104, expense: 68 },
  { m: "Feb", revenue: 98, expense: 64 },
  { m: "Mar", revenue: 142, expense: 88 },
  { m: "Apr", revenue: 108, expense: 71 },
  { m: "May", revenue: 121, expense: 76 },
  { m: "Jun", revenue: 133, expense: 79 },
  { m: "Jul", revenue: 147, expense: 85 },
  { m: "Aug", revenue: 158, expense: 91 },
];

export const revenueQuarterly: RevenuePoint[] = [
  { m: "Q1 FY25", revenue: 286, expense: 185 },
  { m: "Q2 FY25", revenue: 344, expense: 213 },
  { m: "Q3 FY25", revenue: 362, expense: 226 },
  { m: "Q4 FY25", revenue: 438, expense: 255 },
];

export const revenueYearly: RevenuePoint[] = [
  { m: "FY 2021", revenue: 640, expense: 470 },
  { m: "FY 2022", revenue: 812, expense: 566 },
  { m: "FY 2023", revenue: 985, expense: 662 },
  { m: "FY 2024", revenue: 1180, expense: 758 },
  { m: "FY 2025", revenue: 1430, expense: 879 },
];

export const categoryShare: CategorySlice[] = [
  { name: "Retail", value: 38 },
  { name: "Dealer", value: 27 },
  { name: "Online", value: 21 },
  { name: "Direct Sales", value: 14 },
];

export const recentInvoices: InvoiceRow[] = [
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
    status: "Pending",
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
    status: "Paid",
    date: "31 Jul 2026",
  },
  {
    id: "INV-2026-1037",
    customer: "Meera Enterprises",
    amount: "₹74,600",
    status: "Draft",
    date: "30 Jul 2026",
  },
  {
    id: "INV-2026-1036",
    customer: "Zenith Systems",
    amount: "₹3,05,400",
    status: "Pending",
    date: "29 Jul 2026",
  },
];

export const recentPurchases: PurchaseRow[] = [
  {
    po: "PO-2026-0418",
    supplier: "Samsung India Pvt Ltd",
    amount: "₹8,42,000",
    status: "Received",
    date: "03 Aug 2026",
  },
  {
    po: "PO-2026-0417",
    supplier: "Havells Distribution",
    amount: "₹2,16,500",
    status: "Pending",
    date: "02 Aug 2026",
  },
  {
    po: "PO-2026-0416",
    supplier: "Lenovo Channel Partner",
    amount: "₹5,78,900",
    status: "Approved",
    date: "02 Aug 2026",
  },
  {
    po: "PO-2026-0415",
    supplier: "Boat Lifestyle",
    amount: "₹94,300",
    status: "Received",
    date: "31 Jul 2026",
  },
  {
    po: "PO-2026-0414",
    supplier: "Crompton Greaves",
    amount: "₹1,48,200",
    status: "Cancelled",
    date: "30 Jul 2026",
  },
  {
    po: "PO-2026-0413",
    supplier: "Godrej Appliances",
    amount: "₹3,62,750",
    status: "Approved",
    date: "29 Jul 2026",
  },
];

export const topProducts: ProductRow[] = [
  { name: "OnePlus 13 5G 256GB", sku: "MOB-OP13-256", stock: 128, sold: 412, price: "₹64,999" },
  { name: 'Samsung 55" QLED TV', sku: "TV-SM-Q55", stock: 34, sold: 268, price: "₹78,500" },
  { name: "Lenovo IdeaPad Slim 5", sku: "LAP-LN-IP5", stock: 61, sold: 214, price: "₹58,990" },
  { name: "boAt Airdopes 191G", sku: "AUD-BT-191", stock: 9, sold: 1860, price: "₹1,499" },
  { name: "Havells Ceiling Fan Pro", sku: "FAN-HV-PRO", stock: 0, sold: 742, price: "₹3,250" },
];

export const topSelling: TopProductRow[] = [
  {
    name: "boAt Airdopes 191G",
    sku: "AUD-BT-191",
    qty: 1860,
    revenue: "₹27.8 L",
    stockStatus: "Low Stock",
  },
  {
    name: "Havells Ceiling Fan Pro",
    sku: "FAN-HV-PRO",
    qty: 742,
    revenue: "₹24.1 L",
    stockStatus: "Out of Stock",
  },
  {
    name: "OnePlus 13 5G 256GB",
    sku: "MOB-OP13-256",
    qty: 412,
    revenue: "₹2.67 Cr",
    stockStatus: "In Stock",
  },
  {
    name: 'Samsung 55" QLED TV',
    sku: "TV-SM-Q55",
    qty: 268,
    revenue: "₹2.10 Cr",
    stockStatus: "In Stock",
  },
  {
    name: "Lenovo IdeaPad Slim 5",
    sku: "LAP-LN-IP5",
    qty: 214,
    revenue: "₹1.26 Cr",
    stockStatus: "In Stock",
  },
];

export const lowStock: LowStockRow[] = [
  { name: "Havells Ceiling Fan Pro", sku: "FAN-HV-PRO", stock: 0, reorder: 40 },
  { name: "boAt Airdopes 191G", sku: "AUD-BT-191", stock: 9, reorder: 100 },
  { name: "Anchor Modular Switch 6A", sku: "ELE-AN-6A", stock: 14, reorder: 75 },
  { name: "HP Ink Cartridge 682", sku: "PRT-HP-682", stock: 18, reorder: 60 },
  { name: 'Samsung 55" QLED TV', sku: "TV-SM-Q55", stock: 34, reorder: 40 },
];

export const branches: BranchRow[] = [
  {
    branch: "Hyderabad HQ",
    city: "Telangana",
    sales: 4820000,
    lastMonth: 4310000,
    target: 5000000,
  },
  { branch: "Bengaluru", city: "Karnataka", sales: 3960000, lastMonth: 4120000, target: 4200000 },
  { branch: "Chennai", city: "Tamil Nadu", sales: 3140000, lastMonth: 2780000, target: 3300000 },
  { branch: "Pune", city: "Maharashtra", sales: 2470000, lastMonth: 2290000, target: 2800000 },
  { branch: "Kochi", city: "Kerala", sales: 1580000, lastMonth: 1640000, target: 2000000 },
];

export const pendingApprovals: ApprovalRow[] = [
  {
    id: "AP-3012",
    kind: "Dealer Activation",
    name: "Shree Balaji Agencies",
    detail: "Vijayawada · Tier-2 dealer",
    requested: "2 hours ago",
  },
  {
    id: "AP-3011",
    kind: "User Activation",
    name: "Priya Nair",
    detail: "Branch accountant · Kochi",
    requested: "5 hours ago",
  },
  {
    id: "AP-3010",
    kind: "License Approval",
    name: "Nova Retail Pvt Ltd",
    detail: "Enterprise · 25 seats",
    requested: "Yesterday",
  },
  {
    id: "AP-3009",
    kind: "Dealer Activation",
    name: "Metro Electronics",
    detail: "Pune · Tier-1 dealer",
    requested: "Yesterday",
  },
  {
    id: "AP-3008",
    kind: "User Activation",
    name: "Arjun Mehta",
    detail: "Sales executive · Pune",
    requested: "2 days ago",
  },
];

export const recentActivities: ActivityRow[] = [
  {
    kind: "login",
    text: "signed in from Hyderabad (Chrome · Windows)",
    who: "admin@gobillerp.com",
    time: "6 min ago",
  },
  {
    kind: "invoice",
    text: "created invoice INV-2026-1042 for ₹1,84,500",
    who: "Sneha Reddy",
    time: "24 min ago",
  },
  {
    kind: "payment",
    text: "received ₹2,41,900 against INV-2026-1040",
    who: "Nova Retail Pvt Ltd",
    time: "1 hour ago",
  },
  {
    kind: "customer",
    text: "added new customer Kumar Mobiles (Retail)",
    who: "Arjun Mehta",
    time: "3 hours ago",
  },
  {
    kind: "product",
    text: "updated price of OnePlus 13 5G 256GB to ₹64,999",
    who: "Inventory Bot",
    time: "5 hours ago",
  },
  {
    kind: "invoice",
    text: "cancelled purchase order PO-2026-0414",
    who: "Ravi Kumar",
    time: "Yesterday",
  },
];

export const followUps: FollowUpRow[] = [
  { customer: "Zenith Systems", due: "04 Aug 2026", staff: "Sneha Reddy", status: "Pending" },
  { customer: "Kumar Mobiles", due: "05 Aug 2026", staff: "Arjun Mehta", status: "Scheduled" },
  { customer: "Sunrise Distributors", due: "06 Aug 2026", staff: "Priya Nair", status: "Pending" },
  { customer: "Meera Enterprises", due: "08 Aug 2026", staff: "Ravi Kumar", status: "Completed" },
  { customer: "Metro Electronics", due: "09 Aug 2026", staff: "Sneha Reddy", status: "Scheduled" },
];

export const notifications: NotificationRow[] = [
  {
    title: "Low stock: Havells Ceiling Fan Pro is out of stock",
    time: "10 min ago",
    type: "warning",
  },
  { title: "License GB-ENT-2291 expires in 6 days", time: "1 hour ago", type: "warning" },
  { title: "Payment of ₹2,41,900 received from Nova Retail", time: "1 hour ago", type: "success" },
  { title: "New dealer registration: Shree Balaji Agencies", time: "2 hours ago", type: "info" },
  { title: "18 invoices crossed their payment due date", time: "Today, 08:10", type: "warning" },
  { title: "New user registration: Priya Nair (Kochi)", time: "Yesterday", type: "info" },
];

export const aiInsights: AiInsight[] = [
  {
    tag: "Sales trend",
    title: "Revenue trending 18% above last quarter",
    body: "August is pacing at ₹1.58 Cr, the strongest month of FY 2026 so far. Weekend retail footfall is the main driver.",
  },
  {
    tag: "Best seller",
    title: "boAt Airdopes 191G leads by volume",
    body: "1,860 units this month (+34% MoM). OnePlus 13 leads by value at ₹2.67 Cr.",
  },
  {
    tag: "Revenue growth",
    title: "Dealer channel growing fastest",
    body: "Dealer sales up 26% QoQ while retail grew 9%. Consider expanding Tier-2 dealer onboarding.",
  },
  {
    tag: "Recommendation",
    title: "Recover ₹38.6 L outstanding",
    body: "184 invoices are unpaid; 22% are 60+ days overdue. Automated reminders could recover ~₹12 L this month.",
  },
  {
    tag: "Stock prediction",
    title: "5 SKUs will stock out in 9 days",
    body: "At the current run rate, Airdopes 191G and Anchor 6A switches need reorder within 72 hours.",
  },
];

export const customers: CustomerRow[] = [
  {
    name: "Sri Venkateswara Traders",
    city: "Hyderabad",
    type: "Dealer",
    due: "₹0",
    ltv: "₹42.6 L",
  },
  { name: "Nova Retail Pvt Ltd", city: "Bengaluru", type: "B2B", due: "₹1,20,000", ltv: "₹38.1 L" },
  { name: "Kumar Mobiles", city: "Chennai", type: "Retail", due: "₹38,750", ltv: "₹9.4 L" },
  { name: "Zenith Systems", city: "Pune", type: "B2B", due: "₹3,05,400", ltv: "₹26.8 L" },
];

export const suppliers: SupplierRow[] = [
  {
    name: "Samsung India Pvt Ltd",
    city: "Gurugram",
    category: "Electronics",
    balance: "₹8,42,000",
    gst: "06AABCS1429B1Z1",
    payable: "₹4,10,000",
  },
  {
    name: "Havells Distribution",
    city: "Noida",
    category: "Appliances",
    balance: "₹2,16,500",
    gst: "09AAACH1234D1ZQ",
    payable: "₹1,05,000",
  },
  {
    name: "Lenovo Channel Partner",
    city: "Bengaluru",
    category: "Computing",
    balance: "₹5,78,900",
    gst: "29AACCL5678K1Z8",
    payable: "₹2,80,400",
  },
];
