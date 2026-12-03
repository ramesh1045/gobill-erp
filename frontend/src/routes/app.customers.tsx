import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DataCard, PageHeader, StatusBadge } from "@/components/app/parts";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { formatMoney } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/app/customers")({ component: Customers });

type CustomerRow = {
  id: string;
  company_id: string;
  name: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  pan: string | null;
  billing_address: string | null;
  shipping_address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code: string | null;
  customer_type: string;
  status: string;
  credit_limit: number;
  opening_balance: number;
  notes: string | null;
  created_at: string;
};

const PAGE_SIZE = 10;

const fields: FieldDef[] = [
  { name: "name", label: "Customer Name", type: "text", required: true },
  { name: "company_name", label: "Company Name", type: "text" },
  {
    name: "customer_type",
    label: "Customer Type",
    type: "select",
    required: true,
    options: [
      { label: "Retail", value: "retail" },
      { label: "Wholesale", value: "wholesale" },
    ],
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
    ],
  },
  { name: "gstin", label: "GST Number", type: "text" },
  { name: "pan", label: "PAN Number", type: "text" },
  { name: "phone", label: "Phone Number", type: "phone" },
  { name: "email", label: "Email Address", type: "email" },
  { name: "city", label: "City", type: "text" },
  { name: "state", label: "State", type: "text" },
  { name: "country", label: "Country", type: "text" },
  { name: "postal_code", label: "Postal Code", type: "text" },
  { name: "opening_balance", label: "Opening Balance", type: "number", step: "0.01" },
  { name: "credit_limit", label: "Credit Limit", type: "number", step: "0.01" },
  { name: "billing_address", label: "Billing Address", type: "textarea" },
  { name: "shipping_address", label: "Shipping Address", type: "textarea" },
  { name: "notes", label: "Notes", type: "textarea" },
];

const customerSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required").max(200),
  email: z
    .union([z.literal(""), z.string().trim().email("Invalid email").max(255)])
    .nullable()
    .optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  gstin: z.string().trim().max(20).nullable().optional(),
  pan: z.string().trim().max(20).nullable().optional(),
  customer_type: z.enum(["retail", "wholesale"]),
  status: z.enum(["active", "inactive"]),
});

function Customers() {
  const { company } = useAuth();
  const companyId = company?.id ?? null;
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [viewing, setViewing] = useState<CustomerRow | null>(null);
  const [toDelete, setToDelete] = useState<CustomerRow | null>(null);

  const { data = [], isLoading } = useQuery<CustomerRow[]>({
    queryKey: ["customers", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("company_id", companyId!)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as CustomerRow[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((c) => {
      if (typeFilter !== "all" && c.customer_type !== typeFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.company_name ?? "").toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q) ||
        (c.gstin ?? "").toLowerCase().includes(q) ||
        (c.city ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, search, typeFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const paged = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);

  const upsert = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      if (!companyId) throw new Error("No company context");
      const parsed = customerSchema.safeParse(values);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);

      const name = String(values.name).trim();
      // Duplicate-name check within company (excluding this row and soft-deleted)
      const dup = data.find(
        (c) => c.name.trim().toLowerCase() === name.toLowerCase() && c.id !== editing?.id,
      );
      if (dup) throw new Error("A customer with this name already exists");

      const payload = {
        company_id: companyId,
        name,
        company_name: (values.company_name as string) || null,
        gstin: (values.gstin as string) || null,
        pan: (values.pan as string) || null,
        phone: (values.phone as string) || null,
        email: (values.email as string) || null,
        billing_address: (values.billing_address as string) || null,
        shipping_address: (values.shipping_address as string) || null,
        city: (values.city as string) || null,
        state: (values.state as string) || null,
        country: (values.country as string) || "IN",
        postal_code: (values.postal_code as string) || null,
        opening_balance: Number(values.opening_balance ?? 0) || 0,
        credit_limit: Number(values.credit_limit ?? 0) || 0,
        customer_type: (values.customer_type as string) || "retail",
        status: (values.status as string) || "active",
        notes: (values.notes as string) || null,
      };

      if (editing?.id) {
        const { error } = await supabase.from("customers").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("customers").insert(payload);
        if (error) {
          if (error.code === "23505") throw new Error("A customer with this name already exists");
          throw error;
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers", companyId] });
      toast.success(editing ? "Customer updated" : "Customer created");
      setOpen(false);
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("customers")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers", companyId] });
      toast.success("Customer deleted");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        subtitle="B2B, wholesale and retail customers."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Customer
          </Button>
        }
      />
      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search customers..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <Select
            value={typeFilter}
            onValueChange={(v) => {
              setTypeFilter(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="h-10 rounded-full w-[140px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="retail">Retail</SelectItem>
              <SelectItem value="wholesale">Wholesale</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="h-10 rounded-full w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex-1" />
          <div className="text-sm text-muted-foreground">
            {filtered.length} of {data.length}
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>City</TableHead>
              <TableHead>GSTIN</TableHead>
              <TableHead>Opening</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!isLoading && paged.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-sm text-muted-foreground">
                  No customers yet. Click "New Customer" to add one.
                </TableCell>
              </TableRow>
            )}
            {paged.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gradient-primary text-primary-foreground grid place-items-center font-semibold text-xs">
                      {c.name
                        .split(" ")
                        .map((x) => x[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium">{c.name}</div>
                      {c.company_name && (
                        <div className="text-xs text-muted-foreground">{c.company_name}</div>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="rounded-full capitalize">
                    {c.customer_type}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  <div>{c.email ?? "—"}</div>
                  <div className="text-xs text-muted-foreground">{c.phone ?? ""}</div>
                </TableCell>
                <TableCell className="text-sm">{c.city ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{c.gstin ?? "—"}</TableCell>
                <TableCell className="font-medium">
                  {formatMoney(Number(c.opening_balance))}
                </TableCell>
                <TableCell>
                  <StatusBadge status={c.status === "active" ? "Active" : "Inactive"} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => setViewing(c)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(c);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => setToDelete(c)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filtered.length > 0 && (
          <div className="p-4 flex items-center justify-between border-t border-border/60">
            <div className="text-xs text-muted-foreground">
              Page {currentPage + 1} of {pageCount}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-8"
                disabled={currentPage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full h-8"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Customer" : "New Customer"}
        fields={fields}
        initial={
          editing ?? {
            customer_type: "retail",
            status: "active",
            country: "IN",
            credit_limit: 0,
            opening_balance: 0,
          }
        }
        submitting={upsert.isPending}
        onSubmit={(v) => upsert.mutate(v)}
      />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{viewing?.name}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <ViewField label="Company Name" value={viewing.company_name} />
              <ViewField label="Type" value={viewing.customer_type} />
              <ViewField label="Status" value={viewing.status} />
              <ViewField label="Email" value={viewing.email} />
              <ViewField label="Phone" value={viewing.phone} />
              <ViewField label="GSTIN" value={viewing.gstin} mono />
              <ViewField label="PAN" value={viewing.pan} mono />
              <ViewField label="City" value={viewing.city} />
              <ViewField label="State" value={viewing.state} />
              <ViewField label="Country" value={viewing.country} />
              <ViewField label="Postal Code" value={viewing.postal_code} />
              <ViewField
                label="Opening Balance"
                value={formatMoney(Number(viewing.opening_balance))}
              />
              <ViewField label="Credit Limit" value={formatMoney(Number(viewing.credit_limit))} />
              <div className="sm:col-span-2">
                <ViewField label="Billing Address" value={viewing.billing_address} />
              </div>
              <div className="sm:col-span-2">
                <ViewField label="Shipping Address" value={viewing.shipping_address} />
              </div>
              <div className="sm:col-span-2">
                <ViewField label="Notes" value={viewing.notes} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewing(null)}>
              Close
            </Button>
            {viewing && (
              <Button
                className="bg-gradient-primary text-primary-foreground"
                onClick={() => {
                  setEditing(viewing);
                  setViewing(null);
                  setOpen(true);
                }}
              >
                Edit
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete customer?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.name} will be moved to the trash. This can be restored from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => toDelete && del.mutate(toDelete.id)}
            >
              {del.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ViewField({
  label,
  value,
  mono,
}: {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className={mono ? "font-mono text-xs" : ""}>{value || "—"}</div>
    </div>
  );
}
