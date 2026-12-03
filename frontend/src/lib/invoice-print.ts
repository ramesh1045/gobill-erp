// Print / PDF / share helpers for the A4 GST tax invoice.
import QRCode from "qrcode";
import {
  buildInvoiceDocument,
  buildThermalDocument,
  type InvoiceDocData,
} from "./invoice-template";

export async function upiQrDataUrl(opts: {
  upi: string;
  name: string;
  amount: number;
  note: string;
}) {
  if (!opts.upi) return "";
  const url = `upi://pay?pa=${encodeURIComponent(opts.upi)}&pn=${encodeURIComponent(opts.name)}&am=${opts.amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(opts.note)}`;
  try {
    return await QRCode.toDataURL(url, {
      margin: 0,
      width: 240,
      color: { dark: "#1A1A1F", light: "#FFFFFF" },
    });
  } catch {
    return "";
  }
}

function openDoc(d: InvoiceDocData) {
  const w = window.open("", "_blank", "width=900,height=1100");
  if (!w) return null;
  w.document.write(buildInvoiceDocument(d));
  w.document.close();
  return w;
}

/** Opens the browser print dialog with the A4 sheet. */
export function printInvoice(d: InvoiceDocData): boolean {
  const w = openDoc(d);
  if (!w) return false;
  setTimeout(() => {
    w.focus();
    w.print();
  }, 500);
  return true;
}

/** Same clean A4 output — user picks "Save as PDF" in the print dialog. */
export const downloadInvoicePdf = printInvoice;

/** Fallback download of the standalone HTML document. */
export function downloadInvoiceHtml(d: InvoiceDocData) {
  const blob = new Blob([buildInvoiceDocument(d)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${d.invoiceNo.replace(/[^\w-]+/g, "_")}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function invoiceShareText(d: InvoiceDocData) {
  return [
    `Tax Invoice ${d.invoiceNo} from ${d.company.name}`,
    `Date: ${d.invoiceDate}${d.dueDate ? ` · Due: ${d.dueDate}` : ""}`,
    `Grand Total: INR ${d.totals.grandTotal.toFixed(2)}`,
    `Balance Due: INR ${d.totals.balance.toFixed(2)}`,
    d.bank.upi ? `Pay via UPI: ${d.bank.upi}` : "",
    "Thank you for your business!",
  ]
    .filter(Boolean)
    .join("\n");
}

export function shareInvoiceWhatsApp(d: InvoiceDocData) {
  const phone = (d.customer.phone || "").replace(/\D/g, "");
  const text = encodeURIComponent(invoiceShareText(d));
  window.open(
    phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`,
    "_blank",
  );
}

export function shareInvoiceEmail(d: InvoiceDocData) {
  const subject = encodeURIComponent(`Tax Invoice ${d.invoiceNo} — ${d.company.name}`);
  const body = encodeURIComponent(invoiceShareText(d));
  window.location.href = `mailto:${d.customer.email || ""}?subject=${subject}&body=${body}`;
}

/** Opens the 80mm thermal receipt in the print dialog. */
export function printThermal(d: InvoiceDocData): boolean {
  const w = window.open("", "_blank", "width=420,height=800");
  if (!w) return false;
  w.document.write(buildThermalDocument(d));
  w.document.close();
  setTimeout(() => {
    w.focus();
    w.print();
  }, 400);
  return true;
}
