import { ReactNode, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown, Search } from "lucide-react";
import { DataCard } from "@/components/app/parts";
import { ExportMenu } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/* ---------------------------------------------------------------------------
 * Table + filter primitives used only by the Commission Management module.
 * Built on the existing admin/app primitives so the design system is unchanged.
 * ------------------------------------------------------------------------ */

export type CommissionColumn<T> = {
  key: string;
  label: string;
  className?: string;
  sortable?: boolean;
  value?: (row: T) => string | number;
  render?: (row: T) => ReactNode;
};

export function FilterSelect({
  label,
  value,
  options,
  onChange,
  width = "w-44",
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  width?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="rounded-full h-10 max-w-[220px] truncate">
          {value === "all" ? label : value}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={`rounded-2xl ${width} max-h-72 overflow-y-auto`}>
        <DropdownMenuItem onClick={() => onChange("all")}>{label}</DropdownMenuItem>
        {options.map((o) => (
          <DropdownMenuItem key={o} onClick={() => onChange(o)}>
            {o}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DateRange({
  from,
  to,
  onFrom,
  onTo,
  label = "Date range",
}: {
  from: string;
  to: string;
  onFrom: (v: string) => void;
  onTo: (v: string) => void;
  label?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground whitespace-nowrap">{label}</span>
      <Input
        type="date"
        value={from}
        onChange={(e) => onFrom(e.target.value)}
        className="h-10 w-[150px] rounded-full bg-muted/60 border-transparent"
      />
      <span className="text-xs text-muted-foreground">to</span>
      <Input
        type="date"
        value={to}
        onChange={(e) => onTo(e.target.value)}
        className="h-10 w-[150px] rounded-full bg-muted/60 border-transparent"
      />
    </div>
  );
}

export function CommissionTable<T extends { id: string }>({
  columns,
  rows,
  exportName,
  exportRow,
  filters,
  actions,
  searchPlaceholder = "Search…",
  empty = "No records match these filters",
  pageSize = 8,
  footer,
}: {
  columns: CommissionColumn<T>[];
  rows: T[];
  exportName: string;
  exportRow: (row: T) => Record<string, string | number>;
  filters?: ReactNode;
  actions?: (row: T) => ReactNode;
  searchPlaceholder?: string;
  empty?: string;
  pageSize?: number;
  footer?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [dir, setDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const raw = (row: T, col: CommissionColumn<T>) =>
    col.value
      ? col.value(row)
      : (((row as Record<string, unknown>)[col.key] as string | number) ?? "");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      Object.values(r as Record<string, unknown>)
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [rows, q]);

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = raw(a, col);
      const bv = raw(b, col);
      if (typeof av === "number" && typeof bv === "number")
        return dir === "asc" ? av - bv : bv - av;
      return dir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, sortKey, dir, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pageCount);
  const paged = sorted.slice((current - 1) * pageSize, current * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) setDir(dir === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setDir("asc");
    }
    setPage(1);
  };

  return (
    <DataCard>
      <div className="p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
            />
          </div>
          <div className="flex-1" />
          <ExportMenu name={exportName} rows={() => sorted.map(exportRow)} />
        </div>
        {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      </div>

      <div className="px-5 pb-5 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.key} className={c.className}>
                  {c.sortable === false ? (
                    c.label
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                    >
                      {c.label}
                      {sortKey === c.key ? (
                        dir === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        )
                      ) : (
                        <ChevronsUpDown className="h-3 w-3 opacity-40" />
                      )}
                    </button>
                  )}
                </TableHead>
              ))}
              {actions && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (actions ? 1 : 0)}
                  className="text-center text-sm text-muted-foreground py-10"
                >
                  {empty}
                </TableCell>
              </TableRow>
            )}
            {paged.map((row) => (
              <TableRow key={row.id}>
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.className}>
                    {c.render ? c.render(row) : String(raw(row, c) || "—")}
                  </TableCell>
                ))}
                {actions && (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">{actions(row)}</div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5">
        <div className="text-xs text-muted-foreground">
          Showing {paged.length} of {sorted.length} records · page {current} of {pageCount}
          {footer && <span className="ml-2">{footer}</span>}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full h-9"
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full h-9"
            disabled={current >= pageCount}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </DataCard>
  );
}
