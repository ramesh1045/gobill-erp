import { ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Download, Filter, Plus, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { exportCsv, exportExcel, exportPdf, scrapeRows, type ExportRow } from "@/lib/export";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "export";

/** Exports the rows currently rendered on the page (respects active filters). */
export function ExportMenu({
  name,
  rows,
  label = "Export",
  variant = "outline",
}: {
  name: string;
  rows?: () => ExportRow[];
  label?: string;
  variant?: "outline" | "ghost";
}) {
  const collect = () => {
    const data = rows ? rows() : scrapeRows();
    if (!data.length) {
      toast.error("Nothing to export on this view");
      return null;
    }
    return data;
  };
  const run = (kind: "csv" | "excel" | "pdf") => {
    const data = collect();
    if (!data) return;
    const file = slug(name);
    if (kind === "csv") {
      exportCsv(file, data);
      toast.success(`Exported ${data.length} rows to CSV`);
    } else if (kind === "excel") {
      exportExcel(file, data);
      toast.success(`Exported ${data.length} rows to Excel`);
    } else if (exportPdf(file, data)) toast.success("Opening print / save as PDF…");
    else toast.error("Allow pop-ups to export PDF");
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} className="rounded-full gap-1.5 h-10">
          <Download className="h-4 w-4" />
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="rounded-2xl w-44">
        <DropdownMenuLabel>Export as</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => run("csv")}>CSV (.csv)</DropdownMenuItem>
        <DropdownMenuItem onClick={() => run("excel")}>Excel (.xls)</DropdownMenuItem>
        <DropdownMenuItem onClick={() => run("pdf")}>PDF / Print</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Fallback for pages whose create control lives inside a tab: click it. */
export function triggerPrimaryCreate(): boolean {
  const main = document.querySelector("main");
  if (!main) return false;
  const buttons = Array.from(main.querySelectorAll<HTMLButtonElement>("button"));
  const target = buttons.find((b) => {
    const t = (b.textContent || "").trim();
    return (
      b.offsetParent !== null &&
      /^(\+\s*)?(new|add|create|register|generate|issue)\b/i.test(t) &&
      t.toLowerCase() !== "new"
    );
  });
  if (!target) return false;
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.click();
  return true;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  onNew,
  newLabel = "New",
  exportRows,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  onNew?: () => void;
  newLabel?: string;
  exportRows?: () => ExportRow[];
}) {
  const handleNew = () => {
    if (onNew) {
      onNew();
      return;
    }
    if (!triggerPrimaryCreate()) toast.error("No create action available on this page");
  };
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight truncate">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {actions ?? (
          <>
            <ExportMenu name={title} rows={exportRows} />
            <Button
              data-page-header-new="true"
              onClick={handleNew}
              className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
            >
              <Plus className="h-4 w-4" />
              {newLabel}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  delta,
  trend = "up",
  i = 0,
}: {
  label: string;
  value: string;
  delta?: string;
  trend?: "up" | "down";
  i?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05 }}
    >
      <Card className="rounded-3xl p-5 border-border/60 shadow-soft hover:shadow-glow transition">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="mt-1 text-2xl font-extrabold tracking-tight">{value}</div>
        {delta && (
          <div
            className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${trend === "up" ? "text-success" : "text-destructive"}`}
          >
            {trend === "up" ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {delta} <span className="text-muted-foreground font-normal">vs last mo.</span>
          </div>
        )}
      </Card>
    </motion.div>
  );
}

export function TableToolbar({
  placeholder = "Search...",
  value,
  onChange,
  filters,
  filterValue,
  onFilterChange,
  period,
  onPeriodChange,
}: {
  placeholder?: string;
  value?: string;
  onChange?: (v: string) => void;
  filters?: { label: string; value: string }[];
  filterValue?: string;
  onFilterChange?: (v: string) => void;
  period?: string;
  onPeriodChange?: (v: string) => void;
}) {
  const [innerQ, setInnerQ] = useState("");
  const [innerFilter, setInnerFilter] = useState("all");
  const [innerPeriod, setInnerPeriod] = useState("This month");
  const q = value ?? innerQ;
  const setQ = onChange ?? setInnerQ;
  const currentFilter = filterValue ?? innerFilter;
  const setFilter = onFilterChange ?? setInnerFilter;
  const currentPeriod = period ?? innerPeriod;
  const setPeriod = onPeriodChange ?? setInnerPeriod;
  const options = filters ?? [
    { label: "All", value: "all" },
    { label: "Active", value: "Active" },
    { label: "Pending", value: "Pending" },
    { label: "Paid", value: "Paid" },
    { label: "Overdue", value: "Overdue" },
    { label: "Draft", value: "Draft" },
  ];
  const periods = ["Today", "This week", "This month", "This quarter", "This year", "All time"];
  const activeLabel = options.find((o) => o.value === currentFilter)?.label ?? "Filters";

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <div className="relative flex-1 min-w-[220px] max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
        />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="rounded-full h-10 gap-1.5">
            <Filter className="h-4 w-4" />
            {currentFilter === "all" ? "Filters" : activeLabel}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="rounded-2xl w-44">
          {options.map((o) => (
            <DropdownMenuItem key={o.value} onClick={() => setFilter(o.value)}>
              {o.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="rounded-full h-10">
            {currentPeriod}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="rounded-2xl w-44">
          {periods.map((p) => (
            <DropdownMenuItem key={p} onClick={() => setPeriod(p)}>
              {p}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="flex-1" />
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Paid: "bg-success/15 text-success",
    Pending: "bg-warning/15 text-warning",
    Overdue: "bg-destructive/15 text-destructive",
    Draft: "bg-muted text-muted-foreground",
    Active: "bg-success/15 text-success",
    Inactive: "bg-muted text-muted-foreground",
    Received: "bg-success/15 text-success",
    Approved: "bg-success/15 text-success",
    Cancelled: "bg-destructive/15 text-destructive",
    Completed: "bg-success/15 text-success",
    Scheduled: "bg-primary/15 text-primary",
    "In Stock": "bg-success/15 text-success",
    "Low Stock": "bg-warning/15 text-warning",
    "Out of Stock": "bg-destructive/15 text-destructive",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${map[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {status}
    </span>
  );
}

export function DataCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`rounded-3xl border-border/60 shadow-soft overflow-hidden ${className}`}>
      {children}
    </Card>
  );
}
