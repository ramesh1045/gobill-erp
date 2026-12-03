// A4 GST Tax Invoice template.
// Builds a fully self-contained HTML document (own <style>) so the preview,
// the print window and the exported PDF are pixel-identical and never depend
// on the app's Tailwind runtime.

export type InvoiceDocItem = {
  name: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  discount: number;
  gstRate: number;
  taxAmount: number;
  total: number;
};

export type InvoiceDocData = {
  /** Heading printed on the sheet, e.g. "TAX INVOICE", "INVOICE", "ESTIMATE". */
  docTitle?: string;
  /** false → non-GST document: tax columns and GST breakup are hidden. */
  gstEnabled?: boolean;
  /** true → IGST document, false → CGST + SGST. */
  interState?: boolean;
  copyLabel: string;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  paymentTerms: string;
  salesPerson: string;
  placeOfSupply: string;
  reverseCharge: string;
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    gstin: string;
    state: string;
    logo: string;
  };
  customer: { name: string; address: string; gstin: string; phone: string; email: string };
  shipping: string;
  items: InvoiceDocItem[];
  totals: {
    subtotal: number;
    discount: number;
    cgst: number;
    sgst: number;
    igst: number;
    roundOff: number;
    grandTotal: number;
    paid: number;
    balance: number;
  };
  bank: { name: string; account: string; ifsc: string; holder: string; upi: string };
  qrDataUrl: string;
  terms: string[];
  notes: string;
};

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`;
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return `${h ? `${ONES[h]} Hundred${r ? " and " : ""}` : ""}${r ? twoDigits(r) : ""}`;
}

/** Indian numbering system: crore / lakh / thousand. */
export function amountInWords(value: number): string {
  const rupees = Math.floor(Math.abs(value));
  const paise = Math.round((Math.abs(value) - rupees) * 100);
  if (rupees === 0 && paise === 0) return "Zero Rupees only";

  const parts: string[] = [];
  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const rest = rupees % 1000;
  if (crore) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${threeDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${threeDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  let out = parts.join(" ").trim();
  if (rupees) out += " Rupees";
  if (paise) out += `${rupees ? " and " : ""}${twoDigits(paise)} Paise`;
  return `${(value < 0 ? "Minus " : "") + out} only`;
}

const esc = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string,
  );

const money = (n: number) =>
  `₹ ${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const lines = (s: string) => esc(s).replace(/\n/g, "<br/>");

/** Styles for the A4 sheet — brand colours are baked in as literals because
 *  the printed document has no access to app CSS variables. */
export const INVOICE_CSS = `
:root { --gb-red:#E53935; --gb-accent:#FF6B57; --gb-ink:#1A1A1F; --gb-mute:#6B6B75; --gb-line:#E4E4EA; }
* { box-sizing:border-box; }
.gb-sheet { width:210mm; min-height:297mm; margin:0 auto; background:#fff; color:var(--gb-ink);
  font-family:"Poppins", ui-sans-serif, system-ui, sans-serif; font-size:10.5px; line-height:1.45;
  padding:10mm 10mm 8mm; display:flex; flex-direction:column; position:relative; }
.gb-sheet .muted { color:var(--gb-mute); }
.gb-top { display:flex; justify-content:space-between; align-items:flex-start; gap:12px;
  border-bottom:3px solid var(--gb-red); padding-bottom:8px; }
.gb-logo { height:46px; width:auto; max-width:190px; object-fit:contain; }
.gb-cotitle { font-size:15px; font-weight:700; margin-top:6px; letter-spacing:.2px; }
.gb-head-mid { text-align:center; flex:1; }
.gb-title { font-size:22px; font-weight:700; letter-spacing:2px; color:var(--gb-red); }
.gb-title-rule { height:2px; width:120px; margin:4px auto 0; background:linear-gradient(90deg,var(--gb-red),var(--gb-accent)); }
.gb-copy { display:inline-block; margin-top:8px; background:var(--gb-red); color:#fff; font-weight:600;
  font-size:9.5px; letter-spacing:1px; padding:4px 12px; border-radius:999px; text-transform:uppercase; }
.gb-head-right { text-align:right; min-width:32%; }
.gb-head-right div { margin-bottom:2px; }
.gb-grid2 { display:flex; gap:8px; margin-top:10px; }
.gb-box { flex:1; border:1px solid var(--gb-line); border-radius:8px; overflow:hidden; }
.gb-box > h4 { margin:0; background:linear-gradient(90deg,var(--gb-red),var(--gb-accent)); color:#fff;
  font-size:9.5px; letter-spacing:1.2px; text-transform:uppercase; padding:5px 10px; font-weight:600; }
.gb-box .gb-body { padding:8px 10px; }
.gb-name { font-weight:700; font-size:11.5px; margin-bottom:2px; }
.gb-kv { display:flex; gap:6px; }
.gb-kv span:first-child { width:96px; color:var(--gb-mute); }
table.gb-items { width:100%; border-collapse:collapse; margin-top:10px; font-size:9.8px; }
table.gb-items th { background:var(--gb-red); color:#fff; font-weight:600; text-transform:uppercase;
  letter-spacing:.4px; padding:6px 5px; border:1px solid var(--gb-red); font-size:8.8px; }
table.gb-items td { border:1px solid var(--gb-line); padding:5px; vertical-align:top; }
table.gb-items tbody tr:nth-child(even) td { background:#FDF6F5; }
table.gb-items tfoot td { border:1px solid var(--gb-line); background:#F7F7F9; font-weight:700; padding:6px 5px; }
.r { text-align:right; } .c { text-align:center; }
.gb-lower { display:flex; gap:8px; margin-top:10px; align-items:stretch; }
.gb-lower .gb-box { flex:1; }
.gb-tot { width:100%; border-collapse:collapse; font-size:10px; }
.gb-tot td { padding:4px 10px; }
.gb-tot td:last-child { text-align:right; }
.gb-tot tr.sep td { border-top:1px solid var(--gb-line); }
.gb-tot tr.grand td { background:var(--gb-red); color:#fff; font-weight:700; font-size:12px; padding:7px 10px; }
.gb-tot tr.bal td { background:#FDECEA; color:var(--gb-red); font-weight:700; }
.gb-words { font-weight:600; font-size:10.5px; }
.gb-foot { display:flex; gap:8px; margin-top:10px; }
.gb-qr { width:78px; height:78px; object-fit:contain; }
.gb-sign { text-align:center; display:flex; flex-direction:column; justify-content:space-between; }
.gb-signline { border-top:1px dashed var(--gb-mute); margin-top:34px; padding-top:4px; font-weight:600; font-size:9.5px; }
.gb-terms li { margin:0 0 2px 0; }
.gb-terms ul { margin:0; padding-left:14px; }
.gb-thanks { margin-top:auto; padding-top:10px; text-align:center; font-size:10px; font-weight:600;
  color:var(--gb-red); border-top:3px solid var(--gb-red); margin-top:10px; padding-top:8px; }
.gb-watermark { position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
  pointer-events:none; font-size:86px; font-weight:800; color:rgba(229,57,53,.05);
  transform:rotate(-28deg); letter-spacing:12px; text-transform:uppercase; }
@media print {
  @page { size:A4 portrait; margin:0; }
  html, body { background:#fff !important; margin:0; padding:0; }
  .gb-sheet { box-shadow:none !important; margin:0; }
}
`;

/** Taxable value of a line (qty × rate − line discount). */
export const lineTaxable = (it: InvoiceDocItem) =>
  Math.max(0, (Number(it.qty) || 0) * (Number(it.rate) || 0) - (Number(it.discount) || 0));

export function buildInvoiceHtml(d: InvoiceDocData): string {
  const gst = d.gstEnabled !== false;
  const inter = !!d.interState;
  const colCount = gst ? (inter ? 11 : 12) : 8;

  const rows = d.items.length
    ? d.items
        .map((it, i) => {
          const taxable = lineTaxable(it);
          const tax = Number(it.taxAmount) || 0;
          const half = tax / 2;
          return `<tr>
      <td class="c">${i + 1}</td>
      <td><strong>${esc(it.name)}</strong></td>
      <td class="c">${esc(it.hsn || "—")}</td>
      <td class="r">${it.qty}</td>
      <td class="c">${esc(it.unit || "NOS")}</td>
      <td class="r">${money(it.rate)}</td>
      <td class="r">${it.discount ? money(it.discount) : "—"}</td>
      <td class="r">${money(taxable)}</td>
      ${gst ? `<td class="c">${it.gstRate}%</td>` : ""}
      ${gst && !inter ? `<td class="r">${money(half)}</td><td class="r">${money(half)}</td>` : ""}
      ${gst && inter ? `<td class="r">${money(tax)}</td>` : ""}
      <td class="r"><strong>${money(it.total)}</strong></td>
    </tr>`;
        })
        .join("")
    : `<tr><td colspan="${colCount}" class="c muted" style="padding:18px">No line items</td></tr>`;

  const head = `<tr>
      <th style="width:24px">S.No</th><th>Product</th><th style="width:56px">HSN/SAC</th>
      <th style="width:34px">Qty</th><th style="width:34px">Unit</th><th style="width:58px">Rate</th>
      <th style="width:48px">Disc.</th><th style="width:62px">Taxable</th>
      ${gst ? `<th style="width:34px">GST %</th>` : ""}
      ${gst && !inter ? `<th style="width:56px">CGST</th><th style="width:56px">SGST</th>` : ""}
      ${gst && inter ? `<th style="width:60px">IGST</th>` : ""}
      <th style="width:66px">Total</th>
    </tr>`;

  const totalQty = d.items.reduce((s, i) => s + Number(i.qty || 0), 0);
  const totalTax = d.items.reduce((s, i) => s + Number(i.taxAmount || 0), 0);
  const totalTaxable = d.items.reduce((s, i) => s + lineTaxable(i), 0);
  const taxCols = gst ? (inter ? 2 : 3) : 0;

  const foot = `<tr>
      <td colspan="3" class="r">TOTAL</td><td class="r">${totalQty}</td>
      <td colspan="3"></td><td class="r">${money(totalTaxable)}</td>
      ${taxCols ? `<td colspan="${taxCols}" class="r">${money(totalTax)}</td>` : ""}
      <td class="r">${money(totalTaxable + totalTax)}</td>
    </tr>`;

  const totalRow = (label: string, value: number, cls = "") =>
    `<tr class="${cls}"><td>${label}</td><td>${money(value)}</td></tr>`;

  return `<div class="gb-sheet">
  <div class="gb-watermark">${esc(d.copyLabel.split(" ")[0] || "Original")}</div>

  <div class="gb-top">
    <div style="max-width:34%">
      ${d.company.logo ? `<img class="gb-logo" src="${esc(d.company.logo)}" alt="${esc(d.company.name)}"/>` : ""}
      <div class="gb-cotitle">${esc(d.company.name)}</div>
      <div class="muted">${lines(d.company.address)}</div>
    </div>
    <div class="gb-head-mid">
      <div class="gb-title">${esc(d.docTitle || (gst ? "TAX INVOICE" : "INVOICE"))}</div>
      <div class="gb-title-rule"></div>
      <div class="gb-copy">${esc(d.copyLabel)}</div>
    </div>
    <div class="gb-head-right">
      ${d.company.phone ? `<div>${esc(d.company.phone)}</div>` : ""}
      ${d.company.email ? `<div>${esc(d.company.email)}</div>` : ""}
      ${d.company.website ? `<div>${esc(d.company.website)}</div>` : ""}
      ${d.company.gstin ? `<div><strong>GSTIN:</strong> ${esc(d.company.gstin)}</div>` : ""}
      ${d.company.state ? `<div><strong>State:</strong> ${esc(d.company.state)}</div>` : ""}
    </div>
  </div>

  <div class="gb-grid2">
    <div class="gb-box">
      <h4>Bill To</h4>
      <div class="gb-body">
        <div class="gb-name">${esc(d.customer.name || "—")}</div>
        <div class="muted">${lines(d.customer.address)}</div>
        ${d.customer.gstin ? `<div class="gb-kv"><span>GSTIN</span><span>${esc(d.customer.gstin)}</span></div>` : ""}
        ${d.customer.phone ? `<div class="gb-kv"><span>Phone</span><span>${esc(d.customer.phone)}</span></div>` : ""}
        ${d.customer.email ? `<div class="gb-kv"><span>Email</span><span>${esc(d.customer.email)}</span></div>` : ""}
      </div>
    </div>
    ${
      d.shipping
        ? `<div class="gb-box"><h4>Ship To</h4><div class="gb-body"><div class="muted">${lines(d.shipping)}</div></div></div>`
        : ""
    }
    <div class="gb-box">
      <h4>Invoice Details</h4>
      <div class="gb-body">
        <div class="gb-kv"><span>Invoice No.</span><span><strong>${esc(d.invoiceNo)}</strong></span></div>
        <div class="gb-kv"><span>Invoice Date</span><span>${esc(d.invoiceDate)}</span></div>
        <div class="gb-kv"><span>Due Date</span><span>${esc(d.dueDate || "—")}</span></div>
        <div class="gb-kv"><span>Payment Terms</span><span>${esc(d.paymentTerms)}</span></div>
        <div class="gb-kv"><span>Sales Person</span><span>${esc(d.salesPerson || "—")}</span></div>
        <div class="gb-kv"><span>Place of Supply</span><span>${esc(d.placeOfSupply || "—")}</span></div>
        <div class="gb-kv"><span>Reverse Charge</span><span>${esc(d.reverseCharge)}</span></div>
      </div>
    </div>
  </div>

  <table class="gb-items">
    <thead>${head}</thead>
    <tbody>${rows}</tbody>
    <tfoot>${foot}</tfoot>
  </table>


  <div class="gb-lower">
    <div class="gb-box">
      <h4>Amount in Words</h4>
      <div class="gb-body">
        <div class="gb-words">${esc(amountInWords(d.totals.grandTotal))}</div>
        <div class="muted" style="margin-top:8px">Payment Summary</div>
        <div class="gb-kv"><span>Amount Paid</span><span>${money(d.totals.paid)}</span></div>
        <div class="gb-kv"><span>Outstanding</span><span><strong>${money(d.totals.balance)}</strong></span></div>
      </div>
    </div>
    <div class="gb-box" style="max-width:44%">
      <h4>Amount Summary</h4>
      <table class="gb-tot">
        ${totalRow("Sub Total", d.totals.subtotal)}
        ${totalRow("Discount", d.totals.discount)}
        ${gst && !inter ? totalRow("CGST", d.totals.cgst) : ""}
        ${gst && !inter ? totalRow("SGST", d.totals.sgst) : ""}
        ${gst && inter ? totalRow("IGST", d.totals.igst) : ""}
        ${gst ? totalRow("Total Tax", d.totals.cgst + d.totals.sgst + d.totals.igst) : ""}

        ${totalRow("Round Off", d.totals.roundOff, "sep")}
        ${totalRow("GRAND TOTAL", d.totals.grandTotal, "grand")}
        ${totalRow("Balance Due", d.totals.balance, "bal")}
      </table>
    </div>
  </div>

  <div class="gb-foot">
    <div class="gb-box" style="flex:1.2">
      <h4>Bank Details</h4>
      <div class="gb-body" style="display:flex; gap:10px; align-items:flex-start">
        <div style="flex:1">
          <div class="gb-kv"><span>Bank</span><span>${esc(d.bank.name || "—")}</span></div>
          <div class="gb-kv"><span>Account No.</span><span>${esc(d.bank.account || "—")}</span></div>
          <div class="gb-kv"><span>IFSC</span><span>${esc(d.bank.ifsc || "—")}</span></div>
          <div class="gb-kv"><span>Holder</span><span>${esc(d.bank.holder || d.company.name)}</span></div>
          <div class="gb-kv"><span>UPI</span><span>${esc(d.bank.upi || "—")}</span></div>
        </div>
        ${d.qrDataUrl ? `<div class="c"><img class="gb-qr" src="${esc(d.qrDataUrl)}" alt="UPI QR"/><div class="muted" style="font-size:8px">Scan to pay</div></div>` : ""}
      </div>
    </div>
    <div class="gb-box" style="flex:1">
      <h4>Terms &amp; Conditions</h4>
      <div class="gb-body gb-terms">
        <ul>${d.terms.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        ${d.notes ? `<div class="muted" style="margin-top:6px">${lines(d.notes)}</div>` : ""}
      </div>
    </div>
    <div class="gb-box gb-sign" style="width:150px">
      <h4>Authorised</h4>
      <div class="gb-body gb-sign">
        <div style="font-weight:600">For ${esc(d.company.name)}</div>
        <div class="gb-signline">AUTHORISED SIGNATORY</div>
      </div>
    </div>
  </div>

  <div class="gb-thanks">Thank you for your business! · Generated with ${esc(d.company.name)}</div>
</div>`;
}

/** Full standalone document (used for print + PDF export). */
export function buildInvoiceDocument(d: InvoiceDocData): string {
  return `<!doctype html><html><head><meta charset="utf-8"/>
<title>${esc(d.invoiceNo)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap" rel="stylesheet"/>
<style>${INVOICE_CSS} body{margin:0;background:#fff;}</style>
</head><body>${buildInvoiceHtml(d)}</body></html>`;
}

/* ---------------- Thermal (80mm) receipt layout ---------------- */

export const THERMAL_CSS = `
.gb-thermal { width:80mm; margin:0 auto; padding:4mm 3mm; background:#fff; color:#111;
  font-family:"Courier New", ui-monospace, monospace; font-size:11px; line-height:1.35; }
.gb-thermal h1 { font-size:14px; margin:0; text-align:center; letter-spacing:.5px; }
.gb-thermal .c { text-align:center; }
.gb-thermal .r { text-align:right; }
.gb-thermal .mut { color:#444; }
.gb-thermal hr { border:none; border-top:1px dashed #888; margin:5px 0; }
.gb-thermal table { width:100%; border-collapse:collapse; font-size:10.5px; }
.gb-thermal td, .gb-thermal th { padding:1.5px 0; vertical-align:top; }
.gb-thermal .tot { font-weight:700; font-size:12px; }
.gb-thermal img.logo { max-width:44mm; max-height:14mm; object-fit:contain; display:block; margin:0 auto 4px; }
@media print { @page { size:80mm auto; margin:0; } html,body { background:#fff; margin:0; } }
`;

/** 80mm thermal receipt version of the same document. */
export function buildThermalHtml(d: InvoiceDocData): string {
  const gst = d.gstEnabled !== false;
  const rows = d.items
    .map(
      (
        it,
        i,
      ) => `<tr><td colspan="3">${i + 1}. ${esc(it.name)}${it.hsn ? ` <span class="mut">(${esc(it.hsn)})</span>` : ""}</td></tr>
<tr><td>${it.qty} ${esc(it.unit || "NOS")} x ${money(it.rate)}</td><td class="c">${gst ? `${it.gstRate}%` : ""}</td><td class="r">${money(it.total)}</td></tr>`,
    )
    .join("");

  const line = (k: string, v: string, cls = "") =>
    `<tr class="${cls}"><td colspan="2">${esc(k)}</td><td class="r">${v}</td></tr>`;

  return `<div class="gb-thermal">
  ${d.company.logo ? `<img class="logo" src="${esc(d.company.logo)}" alt=""/>` : ""}
  <h1>${esc(d.company.name)}</h1>
  <div class="c mut">${esc((d.company.address || "").replace(/\n/g, ", "))}</div>
  ${d.company.phone ? `<div class="c mut">Ph: ${esc(d.company.phone)}</div>` : ""}
  ${d.company.gstin ? `<div class="c mut">GSTIN: ${esc(d.company.gstin)}</div>` : ""}
  <hr/>
  <div class="c"><strong>${esc(d.docTitle || (gst ? "TAX INVOICE" : "INVOICE"))}</strong></div>
  <div>No: ${esc(d.invoiceNo)}</div>
  <div>Date: ${esc(d.invoiceDate)}${d.dueDate ? ` | Due: ${esc(d.dueDate)}` : ""}</div>
  <div>Customer: ${esc(d.customer.name || "Walk-in")}</div>
  ${d.customer.phone ? `<div>Phone: ${esc(d.customer.phone)}</div>` : ""}
  ${d.customer.gstin ? `<div>GSTIN: ${esc(d.customer.gstin)}</div>` : ""}
  <hr/>
  <table>${rows || `<tr><td class="c">No items</td></tr>`}</table>
  <hr/>
  <table>
    ${line("Sub Total", money(d.totals.subtotal))}
    ${d.totals.discount ? line("Discount", money(d.totals.discount)) : ""}
    ${gst && !d.interState ? line("CGST", money(d.totals.cgst)) : ""}
    ${gst && !d.interState ? line("SGST", money(d.totals.sgst)) : ""}
    ${gst && d.interState ? line("IGST", money(d.totals.igst)) : ""}
    ${d.totals.roundOff ? line("Round Off", money(d.totals.roundOff)) : ""}
    ${line("GRAND TOTAL", money(d.totals.grandTotal), "tot")}
    ${line("Paid", money(d.totals.paid))}
    ${line("Balance", money(d.totals.balance))}
  </table>
  <hr/>
  <div class="mut">${esc(amountInWords(d.totals.grandTotal))}</div>
  ${d.bank.upi ? `<div class="c" style="margin-top:4px">UPI: ${esc(d.bank.upi)}</div>` : ""}
  ${d.qrDataUrl ? `<div class="c"><img src="${esc(d.qrDataUrl)}" style="width:28mm;height:28mm"/></div>` : ""}
  <hr/>
  <div class="c">Thank you for your business!</div>
</div>`;
}

export function buildThermalDocument(d: InvoiceDocData): string {
  return `<!doctype html><html><head><meta charset="utf-8"/><title>${esc(d.invoiceNo)}</title>
<style>${THERMAL_CSS} body{margin:0;background:#fff;}</style>
</head><body>${buildThermalHtml(d)}</body></html>`;
}
