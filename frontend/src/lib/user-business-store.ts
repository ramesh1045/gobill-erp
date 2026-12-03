// Customer (USER) business records: billing documents + inventory stock.
// Reuses the shared persisted `useCollection` store; keys are prefixed with the
// customer's company code so each tenant only ever reads its own rows.
// Stock is seeded from the existing tenant stock report (user-reports-data),
// so there is one source of demo stock data.
import { useCollection } from "@/lib/admin-store";
import { getUserReports } from "@/lib/user-reports-data";
import { userCompany, userLicenseModules } from "@/lib/user-portal-data";

export const BILL_TYPES = [
  "GST Invoice",
  "Non-GST Invoice",
  "Estimate",
  "Delivery Challan",
  "Credit Note",
] as const;
export type BillType = (typeof BILL_TYPES)[number];
export const BILL_STATUSES = ["Draft", "Issued", "Paid", "Cancelled"] as const;
export type BillStatus = (typeof BILL_STATUSES)[number];

export type BillDoc = {
  id: string;
  type: BillType;
  party: string;
  date: string;
  taxable: number;
  gstRate: number;
  status: BillStatus;
  notes?: string;
};

export type StockItem = {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  quantity: number;
  reorder: number;
  rate: number;
  updated: string;
};

const tenant = userCompany.code;
export const todayISO = () => new Date().toISOString().slice(0, 10);

const billSeed: BillDoc[] = [
  {
    id: "GST-0003",
    type: "GST Invoice",
    party: "Ravi Electronics",
    date: "2026-08-04",
    taxable: 52800,
    gstRate: 18,
    status: "Issued",
  },
  {
    id: "EST-0002",
    type: "Estimate",
    party: "Nova Retail Pvt Ltd",
    date: "2026-08-02",
    taxable: 18400,
    gstRate: 18,
    status: "Draft",
  },
  {
    id: "DC-0001",
    type: "Delivery Challan",
    party: "Kumar Mobiles",
    date: "2026-08-01",
    taxable: 9600,
    gstRate: 0,
    status: "Issued",
  },
  {
    id: "CN-0001",
    type: "Credit Note",
    party: "Ravi Electronics",
    date: "2026-07-30",
    taxable: 2400,
    gstRate: 18,
    status: "Issued",
  },
  {
    id: "NGS-0001",
    type: "Non-GST Invoice",
    party: "Walk-in Customer",
    date: "2026-07-28",
    taxable: 1250,
    gstRate: 0,
    status: "Paid",
  },
];

export const barcodeFor = (sku: string) => {
  let h = 0;
  for (const c of sku) h = (h * 31 + c.charCodeAt(0)) % 1_000_000_000;
  return `890${String(h).padStart(9, "0")}`;
};

const stockSeed: StockItem[] = (getUserReports().find((r) => r.key === "stock")?.rows ?? []).map(
  (r) => {
    const [name, sku, qty, reorder, rate] = r.cells as [string, string, number, number, number];
    return {
      id: sku,
      name,
      sku,
      barcode: barcodeFor(sku),
      quantity: qty,
      reorder,
      rate,
      updated: r.isoDate,
    };
  },
);

export const useUserBills = () =>
  useCollection<BillDoc>(`gobill.user.${tenant}.bills.v1`, billSeed);
export const useUserStock = () =>
  useCollection<StockItem>(`gobill.user.${tenant}.stock.v1`, stockSeed);

export const BILL_PREFIX: Record<BillType, string> = {
  "GST Invoice": "GST",
  "Non-GST Invoice": "NGS",
  Estimate: "EST",
  "Delivery Challan": "DC",
  "Credit Note": "CN",
};
export function nextBillId(type: BillType, rows: BillDoc[]) {
  const p = BILL_PREFIX[type];
  const n = rows
    .filter((r) => r.id.startsWith(p + "-"))
    .map((r) => Number(r.id.split("-")[1]) || 0);
  return `${p}-${String((n.length ? Math.max(...n) : 0) + 1).padStart(4, "0")}`;
}
export const billTotal = (b: BillDoc) => b.taxable + (b.taxable * b.gstRate) / 100;

export type StockState = "In Stock" | "Low Stock" | "Out of Stock";
export const stockState = (s: StockItem): StockState =>
  s.quantity <= 0 ? "Out of Stock" : s.quantity < s.reorder ? "Low Stock" : "In Stock";

/** Uses the existing licence module list — no new permission system. */
export const moduleEnabled = (name: string) =>
  userLicenseModules.some((m) => m.name === name && m.enabled);
