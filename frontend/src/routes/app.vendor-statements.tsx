import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { FileDown, FileSpreadsheet, Search } from "lucide-react";
import { formatMoney } from "@/lib/api";
import { useVendorPortal, paymentStatusLabel } from "@/lib/vendor-portal-data";

export const Route = createFileRoute("/app/vendor-statements")({
  head: () => ({
    meta: [{ title: "Vendor Portal — Statements" }, { name: "robots", content: "noindex" }],
  }),
  component: VendorStatementsPage,
});

type Txn = {
  date: string;
  type: string;
  reference: string;
  debit: number;
  credit: number;
  balance: number;
};

function VendorStatementsPage() {
  const { pos, payments } = useVendorPortal();
  const vendors = useMemo(
    () =>
      Array.from(new Set([...pos.map((p) => p.vendor), ...payments.map((p) => p.vendor)])).sort(),
    [pos, payments],
  );
  const [vendor, setVendor] = useState<string>(vendors[0] ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");

  const txns: Txn[] = useMemo(() => {
    if (!vendor) return [];
    const raw: Omit<Txn, "balance">[] = [];
    pos
      .filter((p) => p.vendor === vendor)
      .forEach((p) => {
        raw.push({
          date: p.order_date,
          type: `PO ${p.status}`,
          reference: p.reference,
          debit: p.amount,
          credit: 0,
        });
      });
    payments
      .filter((p) => p.vendor === vendor && p.paid > 0)
      .forEach((p) => {
        raw.push({
          date: p.invoice_date,
          type: `Payment (${paymentStatusLabel[p.status]})`,
          reference: p.reference,
          debit: 0,
          credit: p.paid,
        });
      });
    raw.sort((a, b) => a.date.localeCompare(b.date));
    let bal = 0;
    return raw
      .filter((r) => (!from || r.date >= from) && (!to || r.date <= to))
      .filter((r) => !search || (r.reference + r.type).toLowerCase().includes(search.toLowerCase()))
      .map((r) => {
        bal += r.debit - r.credit;
        return { ...r, balance: bal };
      });
  }, [vendor, pos, payments, from, to, search]);

  const totals = useMemo(() => {
    const debit = txns.reduce((s, t) => s + t.debit, 0);
    const credit = txns.reduce((s, t) => s + t.credit, 0);
    return { debit, credit, outstanding: debit - credit };
  }, [txns]);

  const downloadPDF = () => {
    if (!vendor) {
      toast.error("Select a vendor first");
      return;
    }
    const html = `<!doctype html><html><head><title>${vendor} Statement</title>
      <style>body{font-family:system-ui;padding:24px;color:#111}h1{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px}th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left}tfoot td{font-weight:600}</style>
      </head><body>
      <h1>Vendor Statement</h1><div>${vendor}${from || to ? ` · ${from || "…"} to ${to || "…"}` : ""}</div>
      <table><thead><tr><th>Date</th><th>Type</th><th>Reference</th><th>Debit</th><th>Credit</th><th>Balance</th></tr></thead>
      <tbody>${txns.map((t) => `<tr><td>${t.date}</td><td>${t.type}</td><td>${t.reference}</td><td>${t.debit ? formatMoney(t.debit) : ""}</td><td>${t.credit ? formatMoney(t.credit) : ""}</td><td>${formatMoney(t.balance)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td colspan="3">Totals</td><td>${formatMoney(totals.debit)}</td><td>${formatMoney(totals.credit)}</td><td>${formatMoney(totals.outstanding)}</td></tr></tfoot>
      </table></body></html>`;
    const w = window.open("", "_blank");
    if (!w) {
      toast.error("Popup blocked — allow popups to download PDF");
      return;
    }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 250);
    toast.success("Statement ready — use browser dialog to save as PDF");
  };

  const downloadExcel = () => {
    if (!vendor) {
      toast.error("Select a vendor first");
      return;
    }
    const rows = [
      ["Date", "Type", "Reference", "Debit", "Credit", "Balance"],
      ...txns.map((t) => [t.date, t.type, t.reference, t.debit, t.credit, t.balance]),
    ];
    const csv = rows
      .map((r) =>
        r
          .map((c) => {
            const s = String(c ?? "");
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${vendor.replace(/\s+/g, "_")}_statement.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Excel export downloaded");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Statements"
        subtitle="Transaction ledger, outstanding balance and exports."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" className="rounded-full h-10 gap-1.5" onClick={downloadExcel}>
              <FileSpreadsheet className="h-4 w-4" />
              Excel
            </Button>
            <Button
              className="rounded-full h-10 gap-1.5 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={downloadPDF}
            >
              <FileDown className="h-4 w-4" />
              PDF
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard label="Debit total" value={formatMoney(totals.debit)} i={0} />
        <KpiCard label="Credit total" value={formatMoney(totals.credit)} i={1} />
        <KpiCard label="Outstanding balance" value={formatMoney(totals.outstanding)} i={2} />
      </div>

      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <Select value={vendor} onValueChange={setVendor}>
            <SelectTrigger className="h-10 w-[220px] rounded-full">
              <SelectValue placeholder="Select vendor" />
            </SelectTrigger>
            <SelectContent>
              {vendors.map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-10 w-[150px] rounded-full"
          />
          <Input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-10 w-[150px] rounded-full"
          />
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search reference or type"
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <StatusBadge status={totals.outstanding > 0 ? "Overdue" : "Paid"} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Debit</TableHead>
              <TableHead className="text-right">Credit</TableHead>
              <TableHead className="text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {txns.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                  No transactions in this range.
                </TableCell>
              </TableRow>
            )}
            {txns.map((t, i) => (
              <TableRow key={i}>
                <TableCell className="text-sm">{t.date}</TableCell>
                <TableCell className="text-sm">{t.type}</TableCell>
                <TableCell className="font-mono text-xs">{t.reference}</TableCell>
                <TableCell className="text-right">{t.debit ? formatMoney(t.debit) : "—"}</TableCell>
                <TableCell className="text-right">
                  {t.credit ? formatMoney(t.credit) : "—"}
                </TableCell>
                <TableCell className="text-right font-medium">{formatMoney(t.balance)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}
