// Shared export helpers (CSV / Excel / PDF) used across every ERP module.
// Exports always reflect what is currently rendered, so active search, date
// and status filters are respected automatically.

export type ExportRow = Record<string, unknown>;

function download(filename: string, mime: string, content: string) {
  const blob = new Blob(["\ufeff" + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const stamp = () => new Date().toISOString().slice(0, 10);

export function toCsv(rows: ExportRow[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join(
    "\n",
  );
}

const escHtml = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string,
  );

export function toXlsHtml(title: string, rows: ExportRow[]): string {
  const headers = rows.length ? Object.keys(rows[0]) : [];
  const th = headers.map((h) => `<th>${escHtml(h)}</th>`).join("");
  const tr = rows
    .map((r) => `<tr>${headers.map((h) => `<td>${escHtml(r[h])}</td>`).join("")}</tr>`)
    .join("");
  return `<html><head><meta charset="utf-8"><title>${escHtml(title)}</title></head><body><table border="1"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></body></html>`;
}

export function exportCsv(name: string, rows: ExportRow[]) {
  download(`${name}-${stamp()}.csv`, "text/csv;charset=utf-8", toCsv(rows));
}

export function exportExcel(name: string, rows: ExportRow[]) {
  download(`${name}-${stamp()}.xls`, "application/vnd.ms-excel", toXlsHtml(name, rows));
}

/** Opens a print window pre-filled with the rows so the user can save as PDF. */
export function exportPdf(name: string, rows: ExportRow[]) {
  const headers = rows.length ? Object.keys(rows[0]) : [];
  const w = window.open("", "_blank", "width=1000,height=800");
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(name)}</title>
    <style>
      @page { margin: 12mm; }
      body { font-family: system-ui, sans-serif; color: #111; }
      h1 { font-size: 18px; margin: 0 0 12px; text-transform: capitalize; }
      table { border-collapse: collapse; width: 100%; font-size: 12px; }
      th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
      thead { background: #f5f5f5; }
    </style></head><body>
    <h1>${escHtml(name.replace(/-/g, " "))}</h1>
    <table><thead><tr>${headers.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${headers.map((h) => `<td>${escHtml(r[h])}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></body></html>`);
  w.document.close();
  setTimeout(() => {
    w.focus();
    w.print();
  }, 300);
  return true;
}

/** Reads every rendered table inside a container into plain rows. */
export function scrapeRows(
  container: ParentNode | null = document.querySelector("main"),
): ExportRow[] {
  if (!container) return [];
  const out: ExportRow[] = [];
  container.querySelectorAll("table").forEach((table) => {
    const headers = Array.from(table.querySelectorAll("thead th")).map(
      (th, i) => (th.textContent || "").trim() || `Column ${i + 1}`,
    );
    table.querySelectorAll("tbody tr").forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll("td"));
      if (!cells.length) return;
      const row: ExportRow = {};
      cells.forEach((td, i) => {
        const key = headers[i] || `Column ${i + 1}`;
        if (!key) return;
        row[key] = (td.textContent || "").trim();
      });
      // Drop trailing action columns that render only buttons.
      Object.keys(row).forEach((k) => {
        if (row[k] === "" && /^column/i.test(k)) delete row[k];
      });
      if (Object.values(row).some((v) => v !== "")) out.push(row);
    });
  });
  return out;
}
