import { ReactNode, useState } from "react";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Filter, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/* ---------------------------------------------------------------------------
 * Shared building blocks for the Admin Management modules.
 * Uses the same tokens/among the same primitives as the rest of the console.
 * ------------------------------------------------------------------------ */

export type Kpi = { label: string; value: string; delta?: string; trend?: "up" | "down" };

export function AdminPage({
  title,
  subtitle,
  kpis,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  kpis?: Kpi[];
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} subtitle={subtitle} actions={actions ?? <span />} />
      {kpis && kpis.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k, i) => (
            <KpiCard key={k.label} {...k} i={i} />
          ))}
        </div>
      )}
      {children}
    </div>
  );
}

export function AdminTabs({
  tabs,
  defaultValue,
}: {
  tabs: { value: string; label: string; icon?: LucideIcon; content: ReactNode }[];
  defaultValue?: string;
}) {
  return (
    <Tabs defaultValue={defaultValue ?? tabs[0]?.value} className="space-y-4">
      <TabsList className="flex flex-wrap h-auto gap-1 rounded-2xl bg-muted/60 p-1">
        {tabs.map((t) => (
          <TabsTrigger
            key={t.value}
            value={t.value}
            className="rounded-full data-[state=active]:bg-background data-[state=active]:shadow-soft"
          >
            {t.icon && <t.icon className="h-4 w-4 mr-1.5" />}
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value} className="space-y-4">
          {t.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function SearchFilterBar({
  q,
  onQ,
  placeholder = "Search…",
  filters,
  filter,
  onFilter,
  right,
}: {
  q: string;
  onQ: (v: string) => void;
  placeholder?: string;
  filters?: { label: string; value: string }[];
  filter?: string;
  onFilter?: (v: string) => void;
  right?: ReactNode;
}) {
  const activeLabel = filters?.find((f) => f.value === filter)?.label ?? "Filters";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[200px] max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder={placeholder}
          className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
        />
      </div>
      {filters && onFilter && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="rounded-full h-10 gap-1.5">
              <Filter className="h-4 w-4" />
              {filter && filter !== "all" ? activeLabel : "Filters"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="rounded-2xl w-48">
            {filters.map((f) => (
              <DropdownMenuItem key={f.value} onClick={() => onFilter(f.value)}>
                {f.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <div className="flex-1" />
      {right}
    </div>
  );
}

export type Column<T> = {
  key: string;
  label: string;
  className?: string;
  render?: (row: T) => ReactNode;
};

export function RecordTable<T extends { id: string }>({
  columns,
  rows,
  empty = "No records yet",
  actions,
  toolbar,
}: {
  columns: Column<T>[];
  rows: T[];
  empty?: string;
  actions?: (row: T) => ReactNode;
  toolbar?: ReactNode;
}) {
  return (
    <DataCard>
      {toolbar && <div className="p-5 pb-0">{toolbar}</div>}
      <div className="p-5 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.key} className={c.className}>
                  {c.label}
                </TableHead>
              ))}
              {actions && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (actions ? 1 : 0)}
                  className="text-center text-sm text-muted-foreground py-10"
                >
                  {empty}
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.id}>
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.className}>
                    {c.render
                      ? c.render(row)
                      : String((row as Record<string, unknown>)[c.key] ?? "—")}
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
    </DataCard>
  );
}

const TONES: Record<string, string> = {
  approved: "bg-success/15 text-success",
  active: "bg-success/15 text-success",
  paid: "bg-success/15 text-success",
  verified: "bg-success/15 text-success",
  completed: "bg-success/15 text-success",
  success: "bg-success/15 text-success",
  pending: "bg-warning/15 text-warning",
  processing: "bg-warning/15 text-warning",
  "in review": "bg-warning/15 text-warning",
  "follow-up": "bg-warning/15 text-warning",
  rejected: "bg-destructive/15 text-destructive",
  suspended: "bg-destructive/15 text-destructive",
  failed: "bg-destructive/15 text-destructive",
  expired: "bg-destructive/15 text-destructive",
  overdue: "bg-destructive/15 text-destructive",
};

export function Pill({ value }: { value: string }) {
  const tone = TONES[value.toLowerCase()] ?? "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${tone}`}
    >
      {value}
    </span>
  );
}

export function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-xs">{children}</span>;
}

export function SectionCard({
  title,
  description,
  children,
  right,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <DataCard className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="font-semibold">{title}</div>
          {description && <div className="text-sm text-muted-foreground mt-0.5">{description}</div>}
        </div>
        {right}
      </div>
      {children}
    </DataCard>
  );
}

/** Small labelled input used across the admin forms. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function useSearch(initialFilter = "all") {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState(initialFilter);
  return { q, setQ, filter, setFilter };
}
