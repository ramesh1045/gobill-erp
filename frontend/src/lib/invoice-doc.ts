// Maps app entities onto the shared A4 / thermal document model.
import type { InvoiceDocData } from "./invoice-template";
import type { Estimate } from "./estimate-data";
import type { InvoiceMeta } from "./billing-meta";
import type { CompanySettings } from "@/hooks/use-company-settings";
import { BRAND_LOGO, BRAND_NAME } from "./brand";

export const DEFAULT_TERMS = [
  "Goods once sold will not be taken back or exchanged.",
  "Interest @18% p.a. is charged on overdue payments.",
  "All disputes are subject to local jurisdiction only.",
];

const logoUrl = () =>
  typeof window !== "undefined" ? window.location.origin + BRAND_LOGO : BRAND_LOGO;

export function companyBlock(settings: CompanySettings | null) {
  return {
    name: settings?.name || BRAND_NAME,
    address: settings?.address || "",
    phone: settings?.phone || "",
    email: settings?.email || "",
    website: settings?.website || "",
    gstin: settings?.gstin || "",
    state: settings?.state || "",
    logo: settings?.logo_url || logoUrl(),
  };
}

/** Same GST state-code rule used for invoices. */
export function isInterState(companyGstin: string, partyGstin: string) {
  const a = (companyGstin || "").slice(0, 2);
  const b = (partyGstin || "").slice(0, 2);
  return !!a && !!b && a !== b;
}

export function estimateToDoc(
  e: Estimate,
  settings: CompanySettings | null,
  copyLabel = "Customer Copy",
): InvoiceDocData {
  const gst = e.tax_type === "gst";
  const inter = gst && isInterState(settings?.gstin || "", e.customer_gstin);
  const total = Number(e.total_amount) || 0;
  const roundOff = Math.round(total) - total;
  return {
    docTitle: "ESTIMATE / QUOTATION",
    gstEnabled: gst,
    interState: inter,
    copyLabel,
    invoiceNo: e.estimate_no,
    invoiceDate: e.estimate_date,
    dueDate: e.valid_until,
    paymentTerms: "Valid until " + (e.valid_until || "—"),
    salesPerson: e.sales_person,
    placeOfSupply: e.place_of_supply,
    reverseCharge: "No",
    company: companyBlock(settings),
    customer: {
      name: e.customer_name,
      address: e.customer_address,
      gstin: e.customer_gstin,
      phone: e.customer_phone,
      email: e.customer_email,
    },
    shipping: e.shipping_address,
    items: e.items.map((it) => ({
      name: it.description,
      hsn: it.hsn,
      qty: Number(it.quantity),
      unit: it.unit || "NOS",
      rate: Number(it.unit_price),
      discount: Number(it.discount) || 0,
      gstRate: gst ? Number(it.tax_rate) || 0 : 0,
      taxAmount: gst ? Number(it.tax_amount) || 0 : 0,
      total: Number(it.line_total) || 0,
    })),
    totals: {
      subtotal: Number(e.subtotal) || 0,
      discount: Number(e.discount_amount) || 0,
      cgst: gst && !inter ? (Number(e.tax_amount) || 0) / 2 : 0,
      sgst: gst && !inter ? (Number(e.tax_amount) || 0) / 2 : 0,
      igst: gst && inter ? Number(e.tax_amount) || 0 : 0,
      roundOff,
      grandTotal: total + roundOff,
      paid: 0,
      balance: total + roundOff,
    },
    bank: { name: "", account: "", ifsc: "", holder: settings?.name || "", upi: "" },
    qrDataUrl: "",
    terms: (e.terms || "").split("\n").filter(Boolean),
    notes: e.notes,
  };
}

/* ---------------- Invoices ---------------- */

export type InvoiceDocInput = {
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  customer: { name: string; address: string; gstin: string; phone: string; email: string };
  shipping: string;
  meta: InvoiceMeta;
  items: {
    description: string;
    hsn: string;
    unit: string;
    quantity: number;
    unit_price: number;
    discount: number;
    tax_rate: number;
    tax_amount: number;
    line_total: number;
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  notes: string;
  roundOffEnabled: boolean;
  bank: { name: string; account: string; ifsc: string; holder: string; upi: string };
  qrDataUrl?: string;
  copyLabel?: string;
  terms?: string[];
};

/** Maps a saved invoice + its local meta onto the shared A4 / thermal model. */
export function invoiceToDoc(
  input: InvoiceDocInput,
  settings: CompanySettings | null,
): InvoiceDocData {
  const gst = input.meta.taxType === "gst";
  const inter = gst && isInterState(settings?.gstin || "", input.customer.gstin);
  const tax = gst ? Number(input.tax) || 0 : 0;
  const total = Number(input.total) || 0;
  const roundOff = input.roundOffEnabled ? Math.round(total) - total : 0;
  const grand = total + roundOff;
  return {
    docTitle: gst ? "TAX INVOICE" : "INVOICE",
    gstEnabled: gst,
    interState: inter,
    copyLabel: input.copyLabel ?? "Original for Recipient",
    invoiceNo: input.invoiceNo,
    invoiceDate: input.invoiceDate,
    dueDate: input.dueDate,
    paymentTerms: input.meta.paymentTerms,
    salesPerson: input.meta.salesPerson,
    placeOfSupply: input.meta.placeOfSupply || settings?.state || "",
    reverseCharge: "No",
    company: companyBlock(settings),
    customer: input.customer,
    shipping: input.shipping || input.customer.address,
    items: input.items.map((it) => ({
      name: it.description,
      hsn: it.hsn,
      qty: Number(it.quantity),
      unit: it.unit || "NOS",
      rate: Number(it.unit_price),
      discount: Number(it.discount) || 0,
      gstRate: gst ? Number(it.tax_rate) || 0 : 0,
      taxAmount: gst ? Number(it.tax_amount) || 0 : 0,
      total: Number(it.line_total) || 0,
    })),
    totals: {
      subtotal: Number(input.subtotal) || 0,
      discount: Number(input.discount) || 0,
      cgst: gst && !inter ? tax / 2 : 0,
      sgst: gst && !inter ? tax / 2 : 0,
      igst: gst && inter ? tax : 0,
      roundOff,
      grandTotal: grand,
      paid: Number(input.paid) || 0,
      balance: Math.max(0, grand - (Number(input.paid) || 0)),
    },
    bank: input.bank,
    qrDataUrl: input.qrDataUrl ?? "",
    terms: input.terms ?? DEFAULT_TERMS,
    notes: input.notes,
  };
}
