/**
 * Extra document metadata that the current `invoices` table does not carry yet
 * (tax type, place of supply, payment terms, sales person, shipping address,
 * branch). Stored locally for now and keyed by invoice id so the UI is fully
 * functional; when the backend gains these columns, swap the two functions
 * below for API calls — nothing else in the module changes.
 */

export type TaxType = "gst" | "non_gst";

export type InvoiceMeta = {
  taxType: TaxType;
  placeOfSupply: string;
  paymentTerms: string;
  salesPerson: string;
  shippingAddress: string;
  branch: string;
  /** Per-line HSN/SAC + unit, which the invoice_items table does not carry yet. */
  items: { hsn: string; unit: string }[];
};

export const DEFAULT_META: InvoiceMeta = {
  taxType: "gst",
  placeOfSupply: "",
  paymentTerms: "Due on receipt",
  salesPerson: "",
  shippingAddress: "",
  branch: "Head Office",
  items: [],
};

export const PAYMENT_TERMS = [
  "Due on receipt",
  "Net 7 days",
  "Net 15 days",
  "Net 30 days",
  "Net 45 days",
  "Advance payment",
];

export const SALES_PERSONS = [
  "Rahul Sharma",
  "Priya Nair",
  "Imran Qureshi",
  "Anita Desai",
  "Vikram Rao",
];

export const BRANCHES = ["Head Office", "Mumbai Branch", "Bengaluru Branch", "Delhi Branch"];

const KEY = "gobill:invoice-meta";

type MetaMap = Record<string, Partial<InvoiceMeta>>;

function readAll(): MetaMap {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "{}") as MetaMap;
  } catch {
    return {};
  }
}

/** Deterministic demo fallback so existing invoices already look complete. */
function seeded(id: string): Partial<InvoiceMeta> {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return {
    salesPerson: SALES_PERSONS[h % SALES_PERSONS.length],
    branch: BRANCHES[h % BRANCHES.length],
  };
}

export function getInvoiceMeta(id: string | null | undefined): InvoiceMeta {
  if (!id) return { ...DEFAULT_META };
  return { ...DEFAULT_META, ...seeded(id), ...(readAll()[id] ?? {}) };
}

export function setInvoiceMeta(id: string, meta: Partial<InvoiceMeta>) {
  if (typeof window === "undefined") return;
  const all = readAll();
  all[id] = { ...(all[id] ?? {}), ...meta };
  window.localStorage.setItem(KEY, JSON.stringify(all));
}

export function removeInvoiceMeta(id: string) {
  if (typeof window === "undefined") return;
  const all = readAll();
  delete all[id];
  window.localStorage.setItem(KEY, JSON.stringify(all));
}

/**
 * Builds the next sequential document number from the company settings format.
 * Supported tokens: {PREFIX} {YYYY} {YY} {MM} {0000}
 */
export function formatDocNumber(opts: {
  format?: string;
  prefix: string;
  seq: number;
  date?: Date;
}): string {
  const d = opts.date ?? new Date();
  const fmt = opts.format?.trim() || "{PREFIX}-{YYYY}-{0000}";
  const pad = fmt.match(/\{(0+)\}/)?.[1].length ?? 4;
  return fmt
    .replace(/\{PREFIX\}/g, opts.prefix)
    .replace(/\{YYYY\}/g, String(d.getFullYear()))
    .replace(/\{YY\}/g, String(d.getFullYear()).slice(-2))
    .replace(/\{MM\}/g, String(d.getMonth() + 1).padStart(2, "0"))
    .replace(/\{0+\}/g, String(opts.seq).padStart(pad, "0"));
}

/** Next sequence from a list of existing numbers (trailing digits win). */
export function nextSequence(existing: string[]): number {
  let max = 0;
  for (const n of existing) {
    const m = n?.match(/(\d+)\s*$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return max + 1;
}
