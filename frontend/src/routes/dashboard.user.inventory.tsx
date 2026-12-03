import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Search, ScanBarcode, AlertTriangle, Minus } from "lucide-react";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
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
import { inr } from "@/lib/user-reports-data";
import {
  barcodeFor,
  moduleEnabled,
  stockState,
  todayISO,
  useUserStock,
  type StockItem,
} from "@/lib/user-business-store";
import { Locked } from "./dashboard.user.billing";

export const Route = createFileRoute("/dashboard/user/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory / Stock — GoBill ERP" },
      {
        name: "description",
        content: "Real-time stock tracking, low-stock alerts and barcodes for your company.",
      },
      { property: "og:title", content: "Inventory / Stock — GoBill ERP" },
      { property: "og:description", content: "Your company's stock in GoBill ERP." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: InventoryPage,
});

const fields: FieldDef[] = [
  { name: "name", label: "Item name", type: "text", required: true },
  { name: "sku", label: "SKU", type: "text", required: true },
  { name: "barcode", label: "Barcode (blank = auto-generate)", type: "text" },
  { name: "quantity", label: "Quantity", type: "number", required: true },
  { name: "reorder", label: "Reorder level", type: "number", required: true },
  { name: "rate", label: "Rate (₹)", type: "number", required: true, step: "0.01" },
];

/** Simple deterministic barcode graphic generated from the code digits. */
function Barcode({ code }: { code: string }) {
  const bars = code.split("").flatMap((d) => {
    const n = Number(d) || 0;
    return [1 + (n % 3), 1 + ((n >> 1) % 2)];
  });
  let x = 0;
  return (
    <div className="inline-flex flex-col items-center">
      <svg
        height="28"
        width={bars.reduce((a, b) => a + b, 0)}
        className="text-foreground"
        aria-label={`Barcode ${code}`}
      >
        {bars.map((w, i) => {
          const r =
            i % 2 === 0 ? (
              <rect key={i} x={x} y={0} width={w} height={28} fill="currentColor" />
            ) : null;
          x += w;
          return r;
        })}
      </svg>
      <span className="text-[10px] font-mono text-muted-foreground">{code}</span>
    </div>
  );
}

function InventoryPage() {
  const { rows, add, update } = useUserStock();
  const [q, setQ] = useState("");
  const [scan, setScan] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StockItem | null>(null);

  const list = useMemo(
    () =>
      rows.filter((r) => `${r.name} ${r.sku} ${r.barcode}`.toLowerCase().includes(q.toLowerCase())),
    [rows, q],
  );
  if (!moduleEnabled("Inventory")) return <Locked name="Inventory" />;

  const low = rows.filter((r) => stockState(r) !== "In Stock");
  const value = rows.reduce((n, r) => n + r.quantity * r.rate, 0);

  const adjust = (r: StockItem, delta: number) => {
    const next = r.quantity + delta;
    if (next < 0) return toast.error("Stock cannot go below zero");
    update(r.id, { quantity: next, updated: todayISO() });
  };

  const onScan = (e: React.FormEvent) => {
    e.preventDefault();
    const code = scan.trim();
    const hit = rows.find((r) => r.barcode === code || r.sku.toLowerCase() === code.toLowerCase());
    if (!hit) {
      toast.error(`No item with barcode ${code}`);
      return;
    }
    adjust(hit, 1);
    toast.success(`${hit.name}: +1 (now ${hit.quantity + 1})`);
    setScan("");
  };

  const submit = (v: Record<string, unknown>) => {
    const name = String(v.name ?? "").trim();
    const sku = String(v.sku ?? "").trim();
    const quantity = Number(v.quantity);
    const reorder = Number(v.reorder);
    const rate = Number(v.rate);
    if (!name || !sku) return toast.error("Item name and SKU are required");
    if ([quantity, reorder, rate].some((n) => !Number.isFinite(n) || n < 0))
      return toast.error("Quantity, reorder level and rate must be 0 or more");
    if (rows.some((r) => r.sku.toLowerCase() === sku.toLowerCase() && r.id !== editing?.id))
      return toast.error("SKU already exists");
    const rec = {
      name,
      sku,
      barcode: String(v.barcode ?? "").trim() || barcodeFor(sku),
      quantity,
      reorder,
      rate,
      updated: todayISO(),
    };
    if (editing) {
      update(editing.id, rec);
      toast.success(`${name} updated`);
    } else {
      add({ id: `${sku}-${Date.now()}`, ...rec });
      toast.success(`${name} added`);
    }
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory / Stock"
        subtitle="Real-time stock, low-stock alerts and barcodes for your company."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Item
          </Button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Items" value={String(rows.length)} i={0} />
        <KpiCard
          label="Units in stock"
          value={String(rows.reduce((n, r) => n + r.quantity, 0))}
          i={1}
        />
        <KpiCard label="Low-stock alerts" value={String(low.length)} trend="down" i={2} />
        <KpiCard label="Stock value" value={inr(value)} i={3} />
      </div>

      {low.length > 0 && (
        <DataCard className="p-4 border-warning/40">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4 text-warning" />
            Low-stock alerts
          </div>
          <ul className="mt-2 text-sm text-muted-foreground space-y-1">
            {low.map((r) => (
              <li key={r.id}>
                {r.name} ({r.sku}) — {r.quantity} left, reorder at {r.reorder}
              </li>
            ))}
          </ul>
        </DataCard>
      )}

      <DataCard>
        <div className="p-4 flex flex-wrap gap-2 border-b">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search item, SKU or barcode"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <form onSubmit={onScan} className="relative min-w-[240px]">
            <ScanBarcode className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Scan barcode to add stock"
              value={scan}
              onChange={(e) => setScan(e.target.value)}
              aria-label="Scan barcode"
            />
          </form>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Barcode</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Reorder</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                  No items found.
                </TableCell>
              </TableRow>
            )}
            {list.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell>{r.sku}</TableCell>
                <TableCell>
                  <Barcode code={r.barcode} />
                </TableCell>
                <TableCell className="text-right">{r.quantity}</TableCell>
                <TableCell className="text-right">{r.reorder}</TableCell>
                <TableCell className="text-right">{inr(r.quantity * r.rate)}</TableCell>
                <TableCell>
                  <StatusBadge status={stockState(r)} />
                </TableCell>
                <TableCell>{r.updated}</TableCell>
                <TableCell className="whitespace-nowrap">
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Stock out"
                    onClick={() => adjust(r, -1)}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Stock in"
                    onClick={() => adjust(r, 1)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Edit"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Edit ${editing.name}` : "New stock item"}
        fields={fields}
        initial={editing ?? { quantity: 0, reorder: 10 }}
        onSubmit={(v) => {
          submit(v);
        }}
      />
    </div>
  );
}
