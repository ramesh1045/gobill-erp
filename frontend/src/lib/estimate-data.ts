/**
 * Estimates / Quotations store.
 *
 * The backend has no `estimates` table yet, so this keeps realistic demo data
 * in localStorage behind a small async API. Every function is `async` and
 * returns the same shapes an Estimate API would, so swapping the body for a
 * Supabase / REST call later requires no UI changes.
 */
import { nextSequence, formatDocNumber, type TaxType } from "./billing-meta";

export type EstimateItem = {
  product_id: string | null;
  description: string;
  hsn: string;
  quantity: number;
  unit: string;
  unit_price: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  line_total: number;
};

export type EstimateStatus = "draft" | "sent" | "accepted" | "rejected" | "expired" | "converted";

export type Estimate = {
  id: string;
  company_id: string;
  estimate_no: string;
  estimate_date: string;
  valid_until: string;
  customer_id: string | null;
  customer_name: string;
  customer_gstin: string;
  customer_phone: string;
  customer_email: string;
  customer_address: string;
  shipping_address: string;
  status: EstimateStatus;
  tax_type: TaxType;
  place_of_supply: string;
  sales_person: string;
  branch: string;
  items: EstimateItem[];
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  notes: string;
  terms: string;
  converted_invoice_no: string | null;
  created_at: string;
};

export const ESTIMATE_STATUSES: { value: EstimateStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "expired", label: "Expired" },
  { value: "converted", label: "Converted" },
];

export const DEFAULT_ESTIMATE_TERMS =
  "Quotation valid until the date shown above.\nPrices are exclusive of freight unless stated.\nOrders are confirmed against a written purchase order.";

const KEY = "gobill:estimates";
const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeEstimateItem(it: EstimateItem): EstimateItem {
  const taxable = Math.max(
    0,
    (Number(it.quantity) || 0) * (Number(it.unit_price) || 0) - (Number(it.discount) || 0),
  );
  const tax = (taxable * (Number(it.tax_rate) || 0)) / 100;
  return { ...it, tax_amount: round2(tax), line_total: round2(taxable + tax) };
}

export function computeEstimateTotals(items: EstimateItem[], docDiscount = 0) {
  const subtotal = items.reduce(
    (n, it) =>
      n + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0) - (Number(it.discount) || 0),
    0,
  );
  const tax = items.reduce((n, it) => n + (Number(it.tax_amount) || 0), 0);
  const total = Math.max(0, subtotal + tax - (Number(docDiscount) || 0));
  return { subtotal: round2(subtotal), tax: round2(tax), total: round2(total) };
}

function ymd(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function demoEstimate(
  i: number,
  o: {
    no: string;
    date: string;
    valid: string;
    status: EstimateStatus;
    customer: string;
    gstin: string;
    phone: string;
    email: string;
    address: string;
    person: string;
    branch: string;
    state: string;
    items: [string, string, number, number, number][];
    converted?: string;
  },
): Estimate {
  const items: EstimateItem[] = o.items.map(([description, hsn, quantity, unit_price, tax_rate]) =>
    computeEstimateItem({
      product_id: null,
      description,
      hsn,
      quantity,
      unit: "NOS",
      unit_price,
      discount: 0,
      tax_rate,
      tax_amount: 0,
      line_total: 0,
    }),
  );
  const t = computeEstimateTotals(items);
  return {
    id: `demo-est-${i}`,
    company_id: "demo",
    estimate_no: o.no,
    estimate_date: o.date,
    valid_until: o.valid,
    customer_id: null,
    customer_name: o.customer,
    customer_gstin: o.gstin,
    customer_phone: o.phone,
    customer_email: o.email,
    customer_address: o.address,
    shipping_address: o.address,
    status: o.status,
    tax_type: "gst",
    place_of_supply: o.state,
    sales_person: o.person,
    branch: o.branch,
    items,
    subtotal: t.subtotal,
    discount_amount: 0,
    tax_amount: t.tax,
    total_amount: t.total,
    notes: "",
    terms: DEFAULT_ESTIMATE_TERMS,
    converted_invoice_no: o.converted ?? null,
    created_at: new Date().toISOString(),
  };
}

function seed(): Estimate[] {
  const yr = new Date().getFullYear();
  return [
    demoEstimate(1, {
      no: `EST-${yr}-0001`,
      date: ymd(-18),
      valid: ymd(12),
      status: "converted",
      customer: "Sunrise Traders",
      gstin: "27AAECS1234F1Z5",
      phone: "9820011223",
      email: "accounts@sunrisetraders.in",
      address: "12 Marol Industrial Estate\nAndheri East, Mumbai 400059",
      person: "Rahul Sharma",
      branch: "Mumbai Branch",
      state: "Maharashtra",
      items: [
        ["Steel Storage Rack 5-Tier", "9403", 12, 6450, 18],
        ["Installation & Setup", "9987", 1, 4500, 18],
      ],
      converted: `INV-${yr}-0012`,
    }),
    demoEstimate(2, {
      no: `EST-${yr}-0002`,
      date: ymd(-11),
      valid: ymd(19),
      status: "accepted",
      customer: "Kaveri Electronics Pvt Ltd",
      gstin: "29AABCK9012M1ZP",
      phone: "9845567788",
      email: "purchase@kaverielec.com",
      address: "48 Peenya 2nd Stage\nBengaluru 560058",
      person: "Priya Nair",
      branch: "Bengaluru Branch",
      state: "Karnataka",
      items: [
        ["LED Panel Light 36W", "9405", 250, 720, 12],
        ["Digital Timer Module", "8536", 60, 1180, 18],
      ],
    }),
    demoEstimate(3, {
      no: `EST-${yr}-0003`,
      date: ymd(-8),
      valid: ymd(7),
      status: "sent",
      customer: "Deepak Hardware Mart",
      gstin: "07AAFCD5566Q1ZT",
      phone: "9810099887",
      email: "deepak@hardwaremart.in",
      address: "Shop 22, Bhagirath Palace\nChandni Chowk, New Delhi 110006",
      person: "Imran Qureshi",
      branch: "Delhi Branch",
      state: "Delhi",
      items: [
        ["Cordless Drill Kit 18V", "8467", 25, 5350, 18],
        ["Tool Bag Heavy Duty", "4202", 25, 890, 12],
      ],
    }),
    demoEstimate(4, {
      no: `EST-${yr}-0004`,
      date: ymd(-5),
      valid: ymd(25),
      status: "draft",
      customer: "Nova Interiors LLP",
      gstin: "",
      phone: "9930022110",
      email: "hello@novainteriors.co",
      address: "Unit 4, Kalina Business Park\nSantacruz East, Mumbai 400098",
      person: "Anita Desai",
      branch: "Mumbai Branch",
      state: "Maharashtra",
      items: [["Modular Workstation 4-Seater", "9403", 6, 38500, 18]],
    }),
    demoEstimate(5, {
      no: `EST-${yr}-0005`,
      date: ymd(-40),
      valid: ymd(-10),
      status: "expired",
      customer: "Sri Balaji Distributors",
      gstin: "36AAKCS7788R1ZM",
      phone: "9701122334",
      email: "orders@sribalajidist.in",
      address: "Plot 9, Balanagar\nHyderabad 500037",
      person: "Vikram Rao",
      branch: "Head Office",
      state: "Telangana",
      items: [["Packaged Drinking Water 1L (Case)", "2201", 400, 240, 18]],
    }),
    demoEstimate(6, {
      no: `EST-${yr}-0006`,
      date: ymd(-2),
      valid: ymd(28),
      status: "rejected",
      customer: "Gupta Auto Spares",
      gstin: "09AAGCG3344H1Z9",
      phone: "9838877665",
      email: "gupta.spares@gmail.com",
      address: "Transport Nagar\nLucknow 226012",
      person: "Imran Qureshi",
      branch: "Delhi Branch",
      state: "Uttar Pradesh",
      items: [
        ["Brake Pad Set", "8708", 80, 1450, 28],
        ["Engine Oil 5L", "2710", 40, 2100, 18],
      ],
    }),
  ];
}

function readAll(): Estimate[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(KEY);
  if (!raw) {
    const s = seed();
    window.localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
  try {
    return JSON.parse(raw) as Estimate[];
  } catch {
    return [];
  }
}

function writeAll(rows: Estimate[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(rows));
}

/** Marks past-validity, non-final estimates as expired (demo lifecycle rule). */
function applyLifecycle(rows: Estimate[]): Estimate[] {
  const today = new Date().toISOString().slice(0, 10);
  return rows.map((e) =>
    e.valid_until && e.valid_until < today && (e.status === "sent" || e.status === "draft")
      ? { ...e, status: "expired" as EstimateStatus }
      : e,
  );
}

export async function listEstimates(): Promise<Estimate[]> {
  return applyLifecycle(readAll()).sort((a, b) => (a.estimate_date < b.estimate_date ? 1 : -1));
}

export async function nextEstimateNo(format?: string, prefix = "EST"): Promise<string> {
  const rows = readAll();
  return formatDocNumber({ format, prefix, seq: nextSequence(rows.map((r) => r.estimate_no)) });
}

export async function estimateNoExists(no: string, exceptId?: string): Promise<boolean> {
  return readAll().some(
    (e) => e.estimate_no.toLowerCase() === no.trim().toLowerCase() && e.id !== exceptId,
  );
}

export async function saveEstimate(e: Estimate): Promise<Estimate> {
  const rows = readAll();
  const idx = rows.findIndex((r) => r.id === e.id);
  if (idx >= 0) rows[idx] = e;
  else rows.unshift(e);
  writeAll(rows);
  return e;
}

export async function deleteEstimate(id: string): Promise<void> {
  writeAll(readAll().filter((r) => r.id !== id));
}

export async function duplicateEstimate(
  id: string,
  format?: string,
  prefix = "EST",
): Promise<Estimate | null> {
  const src = readAll().find((r) => r.id === id);
  if (!src) return null;
  const copy: Estimate = {
    ...src,
    id: `est-${Date.now()}`,
    estimate_no: await nextEstimateNo(format, prefix),
    estimate_date: new Date().toISOString().slice(0, 10),
    status: "draft",
    converted_invoice_no: null,
    created_at: new Date().toISOString(),
  };
  return saveEstimate(copy);
}

export async function markConverted(id: string, invoiceNo: string): Promise<void> {
  const rows = readAll();
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) return;
  rows[idx] = { ...rows[idx], status: "converted", converted_invoice_no: invoiceNo };
  writeAll(rows);
}

export function newEstimate(defaults: Partial<Estimate> = {}): Estimate {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `est-${Date.now()}`,
    company_id: "demo",
    estimate_no: "",
    estimate_date: today,
    valid_until: ymd(30),
    customer_id: null,
    customer_name: "",
    customer_gstin: "",
    customer_phone: "",
    customer_email: "",
    customer_address: "",
    shipping_address: "",
    status: "draft",
    tax_type: "gst",
    place_of_supply: "",
    sales_person: "",
    branch: "Head Office",
    items: [],
    subtotal: 0,
    discount_amount: 0,
    tax_amount: 0,
    total_amount: 0,
    notes: "",
    terms: DEFAULT_ESTIMATE_TERMS,
    converted_invoice_no: null,
    created_at: new Date().toISOString(),
    ...defaults,
  };
}
