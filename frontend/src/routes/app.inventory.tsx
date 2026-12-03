import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Warehouse, AlertTriangle, Loader2 } from "lucide-react";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { useCompanyList, useUpsert, useDeleteRow, formatMoney } from "@/lib/api";

export const Route = createFileRoute("/app/inventory")({ component: Inventory });

type WarehouseRow = {
  id: string;
  name: string;
  code: string | null;
  address: string | null;
  is_primary: boolean;
};
type StockRow = {
  id: string;
  warehouse_id: string;
  product_id: string;
  quantity: number;
  product: { name: string; sku: string; reorder_level: number; selling_price: number } | null;
  warehouse: { name: string } | null;
};

const wFields: FieldDef[] = [
  { name: "name", label: "Warehouse name", type: "text", required: true },
  { name: "code", label: "Code", type: "text" },
  { name: "address", label: "Address", type: "textarea" },
];

function Inventory() {
  const { data: warehouses = [], isLoading: wLoading } = useCompanyList<WarehouseRow>(
    "warehouses",
    { orderBy: { column: "created_at", ascending: true } },
  );
  const { data: stock = [], isLoading: sLoading } = useCompanyList<StockRow>("stock", {
    select:
      "id, warehouse_id, product_id, quantity, product:products(name,sku,reorder_level,selling_price), warehouse:warehouses(name)",
    orderBy: { column: "updated_at" },
  });
  const upsertW = useUpsert("warehouses");
  const delW = useDeleteRow("warehouses");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WarehouseRow | null>(null);

  const kpis = useMemo(() => {
    const total = stock.reduce((n, s) => n + Number(s.quantity), 0);
    const low = stock.filter(
      (s) => s.product && Number(s.quantity) < Number(s.product.reorder_level ?? 0),
    ).length;
    const value = stock.reduce(
      (n, s) => n + Number(s.quantity) * Number(s.product?.selling_price ?? 0),
      0,
    );
    return { skus: stock.length, total, low, value, warehouses: warehouses.length };
  }, [stock, warehouses]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle="Realtime stock across all warehouses & branches."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Warehouse
          </Button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="SKUs in stock" value={String(kpis.skus)} i={0} />
        <KpiCard label="Low stock alerts" value={String(kpis.low)} trend="down" i={1} />
        <KpiCard label="Warehouses" value={String(kpis.warehouses)} i={2} />
        <KpiCard label="Stock value" value={formatMoney(kpis.value)} i={3} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {wLoading && (
          <div className="col-span-3 text-center text-muted-foreground py-6">
            <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
            Loading warehouses…
          </div>
        )}
        {!wLoading && warehouses.length === 0 && (
          <DataCard className="col-span-3 p-8 text-center text-sm text-muted-foreground">
            No warehouses yet. Add one to start tracking stock.
          </DataCard>
        )}
        {warehouses.map((w) => (
          <DataCard key={w.id} className="p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                <Warehouse className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold truncate">{w.name}</div>
                <div className="text-xs text-muted-foreground truncate">{w.code ?? "—"}</div>
              </div>
              {w.is_primary && (
                <Badge className="ml-auto bg-success/15 text-success border-0">Primary</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-3">{w.address ?? "No address"}</div>
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setEditing(w);
                  setOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5 mr-1" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full text-destructive"
                onClick={() => confirm(`Delete ${w.name}?`) && delW.mutate(w.id)}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Delete
              </Button>
            </div>
          </DataCard>
        ))}
      </div>

      <DataCard>
        <div className="p-5 font-semibold">Stock ledger</div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Warehouse</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!sLoading && stock.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-sm text-muted-foreground">
                  Stock movements will appear here as you record purchases and sales.
                </TableCell>
              </TableRow>
            )}
            {stock.map((s) => {
              const low = s.product && Number(s.quantity) < Number(s.product.reorder_level ?? 0);
              return (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.product?.name ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{s.product?.sku ?? "—"}</TableCell>
                  <TableCell className="text-sm">{s.warehouse?.name ?? "—"}</TableCell>
                  <TableCell>{Number(s.quantity)}</TableCell>
                  <TableCell>
                    {low ? (
                      <span className="inline-flex items-center gap-1 text-xs text-warning font-medium">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Low
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] bg-success/15 text-success font-medium">
                        Healthy
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Warehouse" : "New Warehouse"}
        fields={wFields}
        initial={editing ?? {}}
        submitting={upsertW.isPending}
        onSubmit={async (v) => {
          await upsertW.mutateAsync({ id: editing?.id, ...v });
          setOpen(false);
        }}
      />
    </div>
  );
}
