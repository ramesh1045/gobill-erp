/**
 * End-User (customer) reports — /dashboard/user/reports
 *
 * TENANT-SCOPED: every report reads from `@/lib/user-reports-data`, which only
 * contains rows for this customer's own company (`userCompany`). No admin,
 * dealer, referral, staff or other-company figures are reachable here, even by
 * direct URL (the /dashboard/user layout is wrapped in `RoleGuard allow="USER"`).
 *
 * Nothing is duplicated: sales / purchase / stock / customer / supplier / invoice
 * figures come from the existing report definitions, and exports reuse the
 * shared `ExportMenu` (CSV / Excel / PDF) used across GoBill.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import { CalendarRange, FileBarChart2, RotateCcw, Search } from "lucide-react";
import { DataCard, ExportMenu, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ExportRow } from "@/lib/export";
import { userCompany } from "@/lib/user-portal-data";
import {
  DEFAULT_REPORT_RANGE,
  filterReportRows,
  getUserReports,
  inr,
  type ReportDef,
  type ReportKey,
  type ReportRow,
} from "@/lib/user-reports-data";

export const Route = createFileRoute("/dashboard/user/reports")({
  head: () => ({
    meta: [
      { title: "Reports — GoBill ERP" },
      {
        name: "description",
        content:
          "Sales, purchase, stock, GST, ledger, P&L, balance sheet and service reports for your own business.",
      },
      { property: "og:title", content: "Reports — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Business reports with date-range filters, totals and exports — scoped to your company.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserReportsPage,
});

/** Column used as the categorical filter (Status / Group) per report, if any. */
const FILTER_COLUMNS = ["Status", "Group"];

/** Which numeric column drives the chart for each report. */
const CHART_COLUMN: Record<ReportKey, string> = {
  sales: "Total",
  purchase: "Total",
  stock: "Value",
  gst: "Net payable",
  "customer-ledger": "Outstanding",
  "supplier-ledger": "Payable",
  "profit-loss": "Net profit",
  "balance-sheet": "Amount",
  service: "Charges",
};

const STOCK_TONE: Record<string, string> = {
  "In Stock": "Active",
  "Low Stock": "Pending",
  "Out of Stock": "Overdue",
};

function cellText(v: string | number) {
  return typeof v === "number" ? inr(v) : v;
}

function toExportRows(def: ReportDef, rows: ReportRow[]): ExportRow[] {
  return rows.map((r) => {
    const out: ExportRow = {};
    def.columns.forEach((c, i) => {
      out[c] = r.cells[i];
    });
    return out;
  });
}

function UserReportsPage() {
  const reports = useMemo(() => getUserReports(), []);
  const [active, setActive] = useState<ReportKey>("sales");
  const [from, setFrom] = useState(DEFAULT_REPORT_RANGE.from);
  const [to, setTo] = useState(DEFAULT_REPORT_RANGE.to);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const def = reports.find((r) => r.key === active) ?? reports[0];
  const filterIdx = def.columns.findIndex((c) => FILTER_COLUMNS.includes(c));
  const filterLabel = filterIdx >= 0 ? def.columns[filterIdx] : null;

  const filterOptions = useMemo(() => {
    if (filterIdx < 0) return [];
    return Array.from(new Set(def.rows.map((r) => String(r.cells[filterIdx]))));
  }, [def, filterIdx]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return filterReportRows(def, from, to).filter((r) => {
      if (filterIdx >= 0 && status !== "all" && String(r.cells[filterIdx]) !== status) return false;
      if (term && !r.cells.map(String).join(" ").toLowerCase().includes(term)) return false;
      return true;
    });
  }, [def, from, to, q, status, filterIdx]);

  const summary = def.summary(filtered);

  const totals = useMemo(
    () =>
      def.numeric.map((i) => ({
        i,
        value: filtered.reduce((t, r) => t + Number(r.cells[i] ?? 0), 0),
      })),
    [def, filtered],
  );

  const chartIdx = def.columns.indexOf(CHART_COLUMN[def.key]);
  const chartData = filtered.map((r) => ({
    name: String(r.cells[def.key === "balance-sheet" ? 1 : 0]).replace(/^(SI|PB|SRV)-\d{4}-/, ""),
    value: Number(r.cells[chartIdx] ?? 0),
  }));

  const dirty =
    q !== "" ||
    status !== "all" ||
    from !== DEFAULT_REPORT_RANGE.from ||
    to !== DEFAULT_REPORT_RANGE.to;
  const reset = () => {
    setQ("");
    setStatus("all");
    setFrom(DEFAULT_REPORT_RANGE.from);
    setTo(DEFAULT_REPORT_RANGE.to);
  };
  const pick = (key: ReportKey) => {
    setActive(key);
    setQ("");
    setStatus("all");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle={`Business reports for ${userCompany.name} (${userCompany.code}) · only your company's data`}
        actions={<ExportMenu name={def.title} rows={() => toExportRows(def, filtered)} />}
      />

      {/* Report picker */}
      <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        {reports.map((r) => {
          const on = r.key === def.key;
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => pick(r.key)}
              className={`flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-all ${
                on
                  ? "bg-gradient-primary text-primary-foreground shadow-glow border-transparent"
                  : "bg-card hover:bg-muted/60 border-border/60"
              }`}
            >
              <r.icon className={`h-4 w-4 ${on ? "" : "text-muted-foreground"}`} />
              <span className="text-xs font-semibold leading-tight">{r.title}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <DataCard className="p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="xl:col-span-2">
            <Label className="text-xs text-muted-foreground">Search</Label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${def.title.toLowerCase()}…`}
                className="pl-9 rounded-xl"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">From date</Label>
            <Input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">To date</Label>
            <Input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">{filterLabel ?? "Filter"}</Label>
            <Select value={status} onValueChange={setStatus} disabled={!filterLabel}>
              <SelectTrigger className="mt-1 rounded-xl">
                <SelectValue placeholder="Not applicable" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  All {filterLabel ? filterLabel.toLowerCase() : ""}
                </SelectItem>
                {filterOptions.map((o) => (
                  <SelectItem key={o} value={o}>
                    {o}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              className="rounded-xl gap-1.5 w-full"
              onClick={reset}
              disabled={!dirty}
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
          </div>
        </div>
      </DataCard>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {summary.map((s, i) => (
          <KpiCard key={s.label} label={s.label} value={s.value} i={i} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Chart */}
        <DataCard className="p-5 xl:col-span-1">
          <div className="flex items-center gap-2 mb-1">
            <FileBarChart2 className="h-4 w-4 text-muted-foreground" />
            <div className="font-semibold">{CHART_COLUMN[def.key]} breakdown</div>
          </div>
          <div className="text-xs text-muted-foreground mb-4 flex items-center gap-1">
            <CalendarRange className="h-3.5 w-3.5" /> {from || "Start"} → {to || "Today"}
          </div>
          {chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
              No data in this range
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={chartData} margin={{ left: -10, right: 4 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10 }}
                    stroke="var(--muted-foreground)"
                    interval={0}
                    angle={-20}
                    height={48}
                    textAnchor="end"
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    stroke="var(--muted-foreground)"
                    tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(v: number) => inr(v)}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar dataKey="value" name={CHART_COLUMN[def.key]} radius={[6, 6, 0, 0]}>
                    {chartData.map((d, i) => (
                      <Cell key={i} fill={d.value < 0 ? "var(--destructive)" : "var(--primary)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </DataCard>

        {/* Table */}
        <DataCard className="xl:col-span-2">
          <div className="p-5 pb-3">
            <div className="font-semibold">{def.title}</div>
            <p className="text-sm text-muted-foreground">{def.description}</p>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {def.columns.map((c, i) => (
                    <TableHead key={c} className={def.numeric.includes(i) ? "text-right" : ""}>
                      {c}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={def.columns.length} className="py-14 text-center">
                      <FileBarChart2 className="h-8 w-8 mx-auto text-muted-foreground" />
                      <div className="mt-3 font-medium">No records match your filters</div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Try a wider date range or reset the filters.
                      </p>
                      {dirty && (
                        <Button variant="outline" className="mt-4 rounded-xl" onClick={reset}>
                          Reset filters
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )}
                {filtered.map((r, ri) => (
                  <TableRow key={ri}>
                    {r.cells.map((v, ci) => {
                      const numeric = def.numeric.includes(ci);
                      const isStatus = ci === filterIdx && def.key !== "balance-sheet";
                      const isQty = numeric && def.key === "stock" && (ci === 2 || ci === 3);
                      return (
                        <TableCell
                          key={ci}
                          className={`whitespace-nowrap ${numeric ? "text-right" : ""} ${ci === 0 && def.key !== "balance-sheet" ? "font-medium" : ""} ${typeof v === "number" && v < 0 ? "text-destructive" : ""}`}
                        >
                          {isStatus ? (
                            <StatusBadge status={STOCK_TONE[String(v)] ?? String(v)} />
                          ) : isQty ? (
                            v
                          ) : (
                            cellText(v)
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
                {filtered.length > 0 && (
                  <TableRow className="bg-muted/40 font-semibold hover:bg-muted/40">
                    {def.columns.map((_, ci) => {
                      const t = totals.find((x) => x.i === ci);
                      const isQty = def.key === "stock" && (ci === 2 || ci === 3);
                      const isRate = def.key === "stock" && ci === 4;
                      return (
                        <TableCell
                          key={ci}
                          className={`whitespace-nowrap ${t ? "text-right" : ""}`}
                        >
                          {ci === 0
                            ? `Total (${filtered.length})`
                            : t && !isRate
                              ? isQty
                                ? t.value
                                : inr(t.value)
                              : ""}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DataCard>
      </div>
    </div>
  );
}
