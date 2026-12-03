import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, PageHeader } from "@/components/app/parts";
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
import { Plus, Pencil, Trash2, Search, Loader2 } from "lucide-react";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { useCompanyList, useUpsert, useDeleteRow, formatMoney } from "@/lib/api";

export const Route = createFileRoute("/app/products")({ component: Products });

type ProductRow = {
  id: string;
  name: string;
  sku: string;
  hsn_code: string | null;
  gst_rate: number;
  cost_price: number;
  selling_price: number;
  reorder_level: number;
  category_id: string | null;
  brand_id: string | null;
  unit_id: string | null;
};
type NamedRow = { id: string; name: string; symbol?: string };

function Products() {
  const { data = [], isLoading } = useCompanyList<ProductRow>("products", {
    orderBy: { column: "created_at" },
  });
  const { data: cats = [] } = useCompanyList<NamedRow>("categories", {
    orderBy: { column: "name", ascending: true },
  });
  const { data: brands = [] } = useCompanyList<NamedRow>("brands", {
    orderBy: { column: "name", ascending: true },
  });
  const { data: units = [] } = useCompanyList<NamedRow>("units", {
    orderBy: { column: "name", ascending: true },
  });
  const upsert = useUpsert("products");
  const del = useDeleteRow("products");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [search, setSearch] = useState("");

  const fields: FieldDef[] = [
    { name: "name", label: "Name", type: "text", required: true },
    { name: "sku", label: "SKU", type: "text", required: true },
    { name: "hsn_code", label: "HSN Code", type: "text" },
    { name: "barcode", label: "Barcode", type: "text" },
    { name: "gst_rate", label: "GST %", type: "number", step: "0.01" },
    { name: "cost_price", label: "Cost price", type: "number", step: "0.01", required: true },
    { name: "selling_price", label: "Selling price", type: "number", step: "0.01", required: true },
    { name: "mrp", label: "MRP", type: "number", step: "0.01" },
    { name: "reorder_level", label: "Reorder level", type: "number", step: "0.001" },
    {
      name: "category_id",
      label: "Category",
      type: "select",
      options: cats.map((c) => ({ label: c.name, value: c.id })),
    },
    {
      name: "brand_id",
      label: "Brand",
      type: "select",
      options: brands.map((b) => ({ label: b.name, value: b.id })),
    },
    {
      name: "unit_id",
      label: "Unit",
      type: "select",
      options: units.map((u) => ({ label: u.name, value: u.id })),
    },
    { name: "description", label: "Description", type: "textarea" },
  ];

  const filtered = useMemo(
    () => data.filter((p) => (p.name + p.sku).toLowerCase().includes(search.toLowerCase())),
    [data, search],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        subtitle="Catalog with pricing, tax and stock levels."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Product
          </Button>
        }
      />
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-sm text-muted-foreground">
            {filtered.length} of {data.length}
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>HSN</TableHead>
              <TableHead>GST</TableHead>
              <TableHead>Cost</TableHead>
              <TableHead>Selling</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!isLoading && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-sm text-muted-foreground">
                  No products yet.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                <TableCell className="font-mono text-xs">{p.hsn_code ?? "—"}</TableCell>
                <TableCell className="text-sm">{Number(p.gst_rate)}%</TableCell>
                <TableCell>{formatMoney(Number(p.cost_price))}</TableCell>
                <TableCell className="font-medium">
                  {formatMoney(Number(p.selling_price))}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(p);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => confirm(`Delete ${p.name}?`) && del.mutate(p.id)}
                  >
                    <Trash2 className="h-4 w-4" />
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
        title={editing ? "Edit Product" : "New Product"}
        fields={fields}
        initial={editing ?? { gst_rate: 18, cost_price: 0, selling_price: 0, reorder_level: 0 }}
        submitting={upsert.isPending}
        onSubmit={async (v) => {
          await upsert.mutateAsync({ id: editing?.id, ...v });
          setOpen(false);
        }}
      />
    </div>
  );
}
