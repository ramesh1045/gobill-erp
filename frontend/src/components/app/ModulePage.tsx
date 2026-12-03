import { useMemo, useState } from "react";
import { DataCard, KpiCard, PageHeader, TableToolbar, StatusBadge } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { LucideIcon } from "lucide-react";
import { toast } from "sonner";

export type ModuleRow = Record<string, string>;

export function ModulePage({
  title,
  subtitle,
  kpis,
  columns,
  rows,
  headerAction,
  cards,
}: {
  title: string;
  subtitle?: string;
  kpis: { label: string; value: string; delta?: string; trend?: "up" | "down" }[];
  columns: string[];
  rows: ModuleRow[];
  headerAction?: React.ReactNode;
  cards?: { icon: LucideIcon; title: string; desc: string; tone?: string }[];
}) {
  const [extra, setExtra] = useState<ModuleRow[]>([]);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<ModuleRow | null>(null);

  const all = useMemo(() => [...extra, ...rows], [extra, rows]);
  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return all;
    return all.filter((r) => Object.values(r).join(" ").toLowerCase().includes(term));
  }, [all, q]);

  const fields: FieldDef[] = columns.map((c) => ({ name: c, label: c, type: "text" as const }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={headerAction}
        onNew={() => setCreating(true)}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} {...k} i={i} />
        ))}
      </div>
      {cards && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <DataCard key={c.title} className="p-5">
              <div
                className={`h-10 w-10 rounded-xl grid place-items-center ${c.tone ?? "bg-primary/10 text-primary"}`}
              >
                <c.icon className="h-5 w-5" />
              </div>
              <div className="mt-3 font-semibold">{c.title}</div>
              <div className="text-sm text-muted-foreground mt-1">{c.desc}</div>
            </DataCard>
          ))}
        </div>
      )}
      <DataCard>
        <div className="p-5">
          <TableToolbar value={q} onChange={setQ} placeholder={`Search ${title.toLowerCase()}…`} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c}>{c}</TableHead>
              ))}
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length + 1}
                  className="text-center text-sm text-muted-foreground py-10"
                >
                  No records yet
                </TableCell>
              </TableRow>
            )}
            {visible.map((r, i) => (
              <TableRow key={i}>
                {columns.map((c) => (
                  <TableCell key={c}>
                    {c.toLowerCase() === "status" ? (
                      <StatusBadge status={r[c]} />
                    ) : c.toLowerCase().includes("id") ||
                      c.toLowerCase().includes("sku") ||
                      c.toLowerCase().includes("gst") ? (
                      <span className="font-mono text-xs">{r[c]}</span>
                    ) : (
                      <span className={c === columns[0] ? "font-medium" : ""}>{r[c]}</span>
                    )}
                  </TableCell>
                ))}
                <TableCell>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => setViewing(r)}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={creating}
        onOpenChange={setCreating}
        title={`New ${title} record`}
        fields={fields}
        initial={{}}
        onSubmit={(values) => {
          const row: ModuleRow = {};
          columns.forEach((c) => {
            row[c] = String(values[c] ?? "");
          });
          setExtra((prev) => [row, ...prev]);
          setCreating(false);
          toast.success("Record created");
        }}
      />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{title} details</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {viewing &&
              columns.map((c) => (
                <div
                  key={c}
                  className="flex items-start justify-between gap-4 text-sm border-b border-border/60 py-2 last:border-0"
                >
                  <span className="text-muted-foreground">{c}</span>
                  <span className="font-medium text-right">{viewing[c] || "—"}</span>
                </div>
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
