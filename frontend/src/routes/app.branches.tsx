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
import { Input } from "@/components/ui/input";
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
  Building2,
} from "lucide-react";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/app/branches")({ component: Branches });

type BranchRow = {
  id: string;
  company_id: string;
  name: string;
  code: string | null;
  address: string | null;
  mobile: string | null;
  email: string | null;
  gst_number: string | null;
  warehouse: string | null;
  branch_manager: string | null;
  status: string;
  created_at: string;
};

const PAGE_SIZE = 10;

const fields: FieldDef[] = [
  { name: "name", label: "Branch Name", type: "text", required: true },
  { name: "code", label: "Branch Code", type: "text" },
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
  { name: "mobile", label: "Mobile", type: "phone" },
  { name: "email", label: "Email", type: "email" },
  { name: "gst_number", label: "GST Number", type: "text" },
  { name: "warehouse", label: "Warehouse", type: "text" },
  { name: "branch_manager", label: "Branch Manager", type: "text" },
  { name: "address", label: "Address", type: "textarea" },
];

const branchSchema = z.object({
  name: z.string().trim().min(1, "Branch name is required").max(200),
  email: z
    .union([z.literal(""), z.string().trim().email("Invalid email").max(255)])
    .nullable()
    .optional(),
  status: z.enum(["active", "inactive"]),
});

function Branches() {
  const { company } = useAuth();
  const companyId = company?.id ?? null;
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BranchRow | null>(null);
  const [viewing, setViewing] = useState<BranchRow | null>(null);
  const [toDelete, setToDelete] = useState<BranchRow | null>(null);

  const { data = [], isLoading } = useQuery<BranchRow[]>({
    queryKey: ["branches", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select(
          "id, company_id, name, code, address, mobile, email, gst_number, warehouse, branch_manager, status, created_at",
        )
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as BranchRow[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        (b.code ?? "").toLowerCase().includes(q) ||
        (b.email ?? "").toLowerCase().includes(q) ||
        (b.mobile ?? "").toLowerCase().includes(q) ||
        (b.branch_manager ?? "").toLowerCase().includes(q) ||
        (b.warehouse ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const paged = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);

  const upsert = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      if (!companyId) throw new Error("No company context");
      const parsed = branchSchema.safeParse(values);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);

      const name = String(values.name).trim();
      const dup = data.find(
        (b) => b.name.trim().toLowerCase() === name.toLowerCase() && b.id !== editing?.id,
      );
      if (dup) throw new Error("A branch with this name already exists");

      const payload = {
        company_id: companyId,
        name,
        code: (values.code as string) || null,
        address: (values.address as string) || null,
        mobile: (values.mobile as string) || null,
        email: (values.email as string) || null,
        gst_number: (values.gst_number as string) || null,
        warehouse: (values.warehouse as string) || null,
        branch_manager: (values.branch_manager as string) || null,
        status: (values.status as string) || "active",
      };

      if (editing?.id) {
        const { error } = await supabase.from("branches").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("branches").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches", companyId] });
      toast.success(editing ? "Branch updated" : "Branch created");
      setOpen(false);
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("branches").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches", companyId] });
      toast.success("Branch deleted");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branches"
        subtitle="Manage branch offices, warehouses and managers."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Branch
          </Button>
        }
      />
      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search branches..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </div>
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
              <TableHead>Branch</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Manager</TableHead>
              <TableHead>Warehouse</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>GST</TableHead>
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
                  No branches yet. Click "New Branch" to add one.
                </TableCell>
              </TableRow>
            )}
            {paged.map((b) => (
              <TableRow key={b.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gradient-primary text-primary-foreground grid place-items-center">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-medium">{b.name}</div>
                      {b.address && (
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {b.address}
                        </div>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">{b.code ?? "—"}</TableCell>
                <TableCell className="text-sm">{b.branch_manager ?? "—"}</TableCell>
                <TableCell className="text-sm">{b.warehouse ?? "—"}</TableCell>
                <TableCell className="text-sm">
                  <div>{b.mobile ?? "—"}</div>
                  <div className="text-xs text-muted-foreground">{b.email ?? ""}</div>
                </TableCell>
                <TableCell className="font-mono text-xs">{b.gst_number ?? "—"}</TableCell>
                <TableCell>
                  <StatusBadge status={b.status === "active" ? "Active" : "Inactive"} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => setViewing(b)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    onClick={() => {
                      setEditing(b);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    onClick={() => setToDelete(b)}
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
        title={editing ? "Edit Branch" : "New Branch"}
        fields={fields}
        initial={editing ?? { status: "active" }}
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
              <ViewField label="Branch Code" value={viewing.code} mono />
              <ViewField label="Status" value={viewing.status} />
              <ViewField label="Branch Manager" value={viewing.branch_manager} />
              <ViewField label="Warehouse" value={viewing.warehouse} />
              <ViewField label="Mobile" value={viewing.mobile} />
              <ViewField label="Email" value={viewing.email} />
              <ViewField label="GST Number" value={viewing.gst_number} mono />
              <div className="sm:col-span-2">
                <ViewField label="Address" value={viewing.address} />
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
            <AlertDialogTitle>Delete branch?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.name} will be permanently removed.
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
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={mono ? "font-mono text-sm" : "text-sm"}>{value ?? "—"}</div>
    </div>
  );
}
