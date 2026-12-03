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

export const Route = createFileRoute("/app/suppliers")({ component: Suppliers });

type SupplierRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  city: string | null;
  state: string | null;
  opening_balance: number;
};

const fields: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "phone" },
  { name: "gstin", label: "GSTIN", type: "text" },
  { name: "city", label: "City", type: "text" },
  { name: "state", label: "State", type: "text" },
  { name: "pincode", label: "Pincode", type: "text" },
  { name: "opening_balance", label: "Opening balance", type: "number", step: "0.01" },
  { name: "address", label: "Address", type: "textarea" },
];

function Suppliers() {
  const { data = [], isLoading } = useCompanyList<SupplierRow>("suppliers", {
    orderBy: { column: "created_at" },
  });
  const upsert = useUpsert("suppliers");
  const del = useDeleteRow("suppliers");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SupplierRow | null>(null);
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () =>
      data.filter((s) =>
        (s.name + (s.gstin ?? "") + (s.city ?? "")).toLowerCase().includes(search.toLowerCase()),
      ),
    [data, search],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        subtitle="Vendor master with GST and payables."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Supplier
          </Button>
        }
      />
      <DataCard>
        <div className="p-5 flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search suppliers..."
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
              <TableHead>Supplier</TableHead>
              <TableHead>GSTIN</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Opening</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!isLoading && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                  No suppliers yet.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell className="font-mono text-xs">{s.gstin ?? "—"}</TableCell>
                <TableCell className="text-sm">{s.email ?? s.phone ?? "—"}</TableCell>
                <TableCell className="text-sm">{s.city ?? "—"}</TableCell>
                <TableCell className="font-medium">
                  {formatMoney(Number(s.opening_balance))}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(s);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => confirm(`Delete ${s.name}?`) && del.mutate(s.id)}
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
        title={editing ? "Edit Supplier" : "New Supplier"}
        fields={fields}
        initial={editing ?? { opening_balance: 0 }}
        submitting={upsert.isPending}
        onSubmit={async (v) => {
          await upsert.mutateAsync({ id: editing?.id, ...v });
          setOpen(false);
        }}
      />
    </div>
  );
}
