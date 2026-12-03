/**
 * Reports data for the End-User (customer) dashboard — /dashboard/user/reports.
 *
 * All rows below belong to THIS customer's own company/tenant (`userCompany`).
 * No admin-wide, other-company, dealer, referral or staff figures are included.
 * Same shapes as the rest of GoBill (id / date / amount / status) so the report
 * views reuse the existing table + card patterns. Demo data only — swap each
 * `rows` array for a tenant-scoped API call later without touching the UI.
 */
import {
  BarChart3,
  ShoppingCart,
  Boxes,
  Receipt,
  Users,
  Truck,
  TrendingUp,
  Scale,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type ReportKey =
  | "sales"
  | "purchase"
  | "stock"
  | "gst"
  | "customer-ledger"
  | "supplier-ledger"
  | "profit-loss"
  | "balance-sheet"
  | "service";

export type ReportRow = {
  /** ISO date used by the date-range filter. */
  isoDate: string;
  cells: (string | number)[];
};

export type ReportDef = {
  key: ReportKey;
  title: string;
  description: string;
  icon: LucideIcon;
  columns: string[];
  /** Column indexes rendered right-aligned (amounts / quantities). */
  numeric: number[];
  rows: ReportRow[];
  /** Short preview stats shown on the card, computed from the filtered rows. */
  summary: (rows: ReportRow[]) => { label: string; value: string }[];
};

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const sum = (rows: ReportRow[], idx: number) =>
  rows.reduce((t, r) => t + Number(r.cells[idx] ?? 0), 0);

const r = (isoDate: string, ...cells: (string | number)[]): ReportRow => ({ isoDate, cells });

export const USER_REPORTS: ReportDef[] = [
  {
    key: "sales",
    title: "Sales Report",
    description: "Invoices raised by your business, with tax and payment status.",
    icon: BarChart3,
    columns: ["Invoice No.", "Date", "Customer", "Taxable", "GST", "Total", "Status"],
    numeric: [3, 4, 5],
    rows: [
      r(
        "2026-08-04",
        "SI-2026-1188",
        "04 Aug 2026",
        "Sri Venkateswara Traders",
        156000,
        28080,
        184080,
        "Paid",
      ),
      r(
        "2026-08-02",
        "SI-2026-1187",
        "02 Aug 2026",
        "Ravi Electronics",
        52800,
        9504,
        62304,
        "Pending",
      ),
      r(
        "2026-07-29",
        "SI-2026-1186",
        "29 Jul 2026",
        "Nova Retail Pvt Ltd",
        205000,
        36900,
        241900,
        "Paid",
      ),
      r(
        "2026-07-22",
        "SI-2026-1185",
        "22 Jul 2026",
        "Kumar Mobiles",
        32800,
        5904,
        38704,
        "Overdue",
      ),
      r(
        "2026-07-08",
        "SI-2026-1184",
        "08 Jul 2026",
        "Sunrise Distributors",
        94900,
        17082,
        111982,
        "Partial",
      ),
      r(
        "2026-06-24",
        "SI-2026-1183",
        "24 Jun 2026",
        "Meera Enterprises",
        63200,
        11376,
        74576,
        "Paid",
      ),
    ],
    summary: (rows) => [
      { label: "Invoices", value: String(rows.length) },
      { label: "Total sales", value: inr(sum(rows, 5)) },
      { label: "GST collected", value: inr(sum(rows, 4)) },
    ],
  },
  {
    key: "purchase",
    title: "Purchase Report",
    description: "Purchase orders and supplier bills booked for your company.",
    icon: ShoppingCart,
    columns: ["Bill No.", "Date", "Supplier", "Taxable", "GST", "Total", "Status"],
    numeric: [3, 4, 5],
    rows: [
      r(
        "2026-08-03",
        "PB-2026-0442",
        "03 Aug 2026",
        "Shakti Components",
        84000,
        15120,
        99120,
        "Received",
      ),
      r(
        "2026-07-27",
        "PB-2026-0441",
        "27 Jul 2026",
        "Deccan Traders",
        46500,
        8370,
        54870,
        "Received",
      ),
      r(
        "2026-07-19",
        "PB-2026-0440",
        "19 Jul 2026",
        "Alpha Wholesale",
        128000,
        23040,
        151040,
        "Pending",
      ),
      r(
        "2026-07-05",
        "PB-2026-0439",
        "05 Jul 2026",
        "Metro Packaging",
        21400,
        3852,
        25252,
        "Received",
      ),
      r(
        "2026-06-21",
        "PB-2026-0438",
        "21 Jun 2026",
        "Prime Hardware",
        68300,
        12294,
        80594,
        "Received",
      ),
    ],
    summary: (rows) => [
      { label: "Bills", value: String(rows.length) },
      { label: "Total purchase", value: inr(sum(rows, 5)) },
      { label: "Input GST", value: inr(sum(rows, 4)) },
    ],
  },
  {
    key: "stock",
    title: "Stock Report",
    description: "Item-wise closing stock and valuation at your branch.",
    icon: Boxes,
    columns: ["Item", "SKU", "In stock", "Reorder", "Rate", "Value", "Status"],
    numeric: [2, 3, 4, 5],
    rows: [
      r("2026-08-05", "LED Panel 24W", "GB-LED-024", 182, 60, 640, 116480, "In Stock"),
      r("2026-08-05", "Smart Switch 4CH", "GB-SW-4CH", 46, 50, 1250, 57500, "Low Stock"),
      r("2026-08-05", "Copper Wire 1.5mm", "GB-WR-015", 320, 120, 210, 67200, "In Stock"),
      r("2026-08-05", "Inverter 1100VA", "GB-INV-11", 0, 8, 7450, 0, "Out of Stock"),
      r("2026-08-05", "MCB 32A", "GB-MCB-32", 148, 80, 340, 50320, "In Stock"),
    ],
    summary: (rows) => [
      { label: "Items", value: String(rows.length) },
      { label: "Stock value", value: inr(sum(rows, 5)) },
      {
        label: "Need reorder",
        value: String(rows.filter((x) => x.cells[6] !== "In Stock").length),
      },
    ],
  },
  {
    key: "gst",
    title: "GST Report",
    description: "Output and input GST summary for return filing reference.",
    icon: Receipt,
    columns: [
      "Period",
      "Taxable sales",
      "Output GST",
      "Taxable purchase",
      "Input GST",
      "Net payable",
    ],
    numeric: [1, 2, 3, 4, 5],
    rows: [
      r("2026-08-01", "Aug 2026", 208800, 37584, 130500, 23490, 14094),
      r("2026-07-01", "Jul 2026", 332700, 59886, 195900, 35262, 24624),
      r("2026-06-01", "Jun 2026", 63200, 11376, 68300, 12294, 0),
    ],
    summary: (rows) => [
      { label: "Output GST", value: inr(sum(rows, 2)) },
      { label: "Input GST", value: inr(sum(rows, 4)) },
      { label: "Net payable", value: inr(sum(rows, 5)) },
    ],
  },
  {
    key: "customer-ledger",
    title: "Customer Ledger",
    description: "Party-wise receivables and last payment received.",
    icon: Users,
    columns: ["Customer", "Last activity", "Billed", "Received", "Outstanding"],
    numeric: [2, 3, 4],
    rows: [
      r("2026-08-04", "Sri Venkateswara Traders", "04 Aug 2026", 184080, 184080, 0),
      r("2026-08-02", "Ravi Electronics", "02 Aug 2026", 62304, 0, 62304),
      r("2026-07-29", "Nova Retail Pvt Ltd", "29 Jul 2026", 241900, 241900, 0),
      r("2026-07-22", "Kumar Mobiles", "22 Jul 2026", 38704, 0, 38704),
      r("2026-07-08", "Sunrise Distributors", "08 Jul 2026", 111982, 56000, 55982),
    ],
    summary: (rows) => [
      { label: "Parties", value: String(rows.length) },
      { label: "Received", value: inr(sum(rows, 3)) },
      { label: "Outstanding", value: inr(sum(rows, 4)) },
    ],
  },
  {
    key: "supplier-ledger",
    title: "Supplier Ledger",
    description: "Party-wise payables against supplier bills.",
    icon: Truck,
    columns: ["Supplier", "Last activity", "Billed", "Paid", "Payable"],
    numeric: [2, 3, 4],
    rows: [
      r("2026-08-03", "Shakti Components", "03 Aug 2026", 99120, 99120, 0),
      r("2026-07-27", "Deccan Traders", "27 Jul 2026", 54870, 30000, 24870),
      r("2026-07-19", "Alpha Wholesale", "19 Jul 2026", 151040, 0, 151040),
      r("2026-07-05", "Metro Packaging", "05 Jul 2026", 25252, 25252, 0),
      r("2026-06-21", "Prime Hardware", "21 Jun 2026", 80594, 60000, 20594),
    ],
    summary: (rows) => [
      { label: "Parties", value: String(rows.length) },
      { label: "Paid", value: inr(sum(rows, 3)) },
      { label: "Payable", value: inr(sum(rows, 4)) },
    ],
  },
  {
    key: "profit-loss",
    title: "Profit & Loss",
    description: "Month-wise income, expenses and net profit.",
    icon: TrendingUp,
    columns: ["Period", "Income", "Purchases", "Expenses", "Net profit"],
    numeric: [1, 2, 3, 4],
    rows: [
      r("2026-08-01", "Aug 2026", 208800, 130500, 34200, 44100),
      r("2026-07-01", "Jul 2026", 332700, 195900, 41600, 95200),
      r("2026-06-01", "Jun 2026", 63200, 68300, 28900, -34000),
    ],
    summary: (rows) => [
      { label: "Income", value: inr(sum(rows, 1)) },
      { label: "Expenses", value: inr(sum(rows, 2) + sum(rows, 3)) },
      { label: "Net profit", value: inr(sum(rows, 4)) },
    ],
  },
  {
    key: "balance-sheet",
    title: "Balance Sheet",
    description: "Snapshot of assets and liabilities for your company.",
    icon: Scale,
    columns: ["Group", "Particulars", "Amount"],
    numeric: [2],
    rows: [
      r("2026-08-05", "Assets", "Closing stock", 291500),
      r("2026-08-05", "Assets", "Sundry debtors", 156990),
      r("2026-08-05", "Assets", "Cash & bank", 412300),
      r("2026-08-05", "Liabilities", "Sundry creditors", 196504),
      r("2026-08-05", "Liabilities", "GST payable", 38718),
      r("2026-08-05", "Liabilities", "Capital & reserves", 625568),
    ],
    summary: (rows) => {
      const assets = rows.filter((x) => x.cells[0] === "Assets");
      const liab = rows.filter((x) => x.cells[0] === "Liabilities");
      return [
        { label: "Total assets", value: inr(sum(assets, 2)) },
        { label: "Total liabilities", value: inr(sum(liab, 2)) },
        { label: "Entries", value: String(rows.length) },
      ];
    },
  },
  {
    key: "service",
    title: "Service Report",
    description: "Service jobs and warranty calls handled by your team.",
    icon: Wrench,
    columns: ["Job No.", "Date", "Customer", "Item", "Charges", "Status"],
    numeric: [4],
    rows: [
      r(
        "2026-08-04",
        "SRV-2026-0219",
        "04 Aug 2026",
        "Kumar Mobiles",
        "Inverter 1100VA",
        1800,
        "Completed",
      ),
      r(
        "2026-08-01",
        "SRV-2026-0218",
        "01 Aug 2026",
        "Nova Retail Pvt Ltd",
        "Smart Switch 4CH",
        950,
        "Pending",
      ),
      r(
        "2026-07-24",
        "SRV-2026-0217",
        "24 Jul 2026",
        "Ravi Electronics",
        "LED Panel 24W",
        600,
        "Completed",
      ),
      r(
        "2026-07-11",
        "SRV-2026-0216",
        "11 Jul 2026",
        "Sunrise Distributors",
        "MCB 32A",
        450,
        "Cancelled",
      ),
    ],
    summary: (rows) => [
      { label: "Jobs", value: String(rows.length) },
      { label: "Completed", value: String(rows.filter((x) => x.cells[5] === "Completed").length) },
      { label: "Service charges", value: inr(sum(rows, 4)) },
    ],
  },
];

/** Default range covers the demo dataset. */
export const DEFAULT_REPORT_RANGE = { from: "2026-06-01", to: "2026-08-31" };

export function filterReportRows(def: ReportDef, from: string, to: string): ReportRow[] {
  return def.rows.filter((row) => (!from || row.isoDate >= from) && (!to || row.isoDate <= to));
}

/** Only this tenant's reports are ever returned. */
export function getUserReports(): ReportDef[] {
  return USER_REPORTS;
}
