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
import { Label } from "@/components/ui/label";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Power,
} from "lucide-react";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/app/users")({ component: Users });

type AppUser = {
  id: string;
  company_id: string;
  branch_id: string | null;
  employee_id: string | null;
  user_name: string;
  login_id: string;
  password: string;
  role: string;
  department: string | null;
  mobile: string | null;
  email: string | null;
  profile_photo: string | null;
  status: string;
  created_at: string;
};

type BranchLite = { id: string; name: string };

const ROLES = [
  "Super Admin",
  "Owner",
  "Manager",
  "Sales",
  "Billing",
  "Accounts",
  "Purchase",
  "Inventory",
  "Service",
  "Production",
  "Vendor",
  "Retailer",
  "Customer",
] as const;

const PAGE_SIZE = 10;

const userSchema = z.object({
  user_name: z.string().trim().min(1, "User name is required").max(120),
  login_id: z.string().trim().min(3, "Login ID must be at least 3 characters").max(80),
  password: z.string().min(6, "Password must be at least 6 characters").max(200),
  role: z.string().min(1, "Role is required"),
  email: z
    .union([z.literal(""), z.string().trim().email("Invalid email").max(255)])
    .nullable()
    .optional(),
  mobile: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .regex(/^[+0-9\s\-()]{7,20}$/, "Invalid mobile number"),
    ])
    .nullable()
    .optional(),
  status: z.enum(["active", "inactive"]),
});

function Users() {
  const { company } = useAuth();
  const companyId = company?.id ?? null;
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [viewing, setViewing] = useState<AppUser | null>(null);
  const [toDelete, setToDelete] = useState<AppUser | null>(null);
  const [resetting, setResetting] = useState<AppUser | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const { data: branches = [] } = useQuery<BranchLite[]>({
    queryKey: ["branches-lite", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("id, name")
        .eq("company_id", companyId!)
        .order("name");
      if (error) throw error;
      return (data ?? []) as BranchLite[];
    },
  });

  const { data = [], isLoading } = useQuery<AppUser[]>({
    queryKey: ["app_users", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_users")
        .select("*")
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as AppUser[];
    },
  });

  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.name ?? "—";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((u) => {
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (branchFilter !== "all" && u.branch_id !== branchFilter) return false;
      if (!q) return true;
      return (
        u.user_name.toLowerCase().includes(q) ||
        u.login_id.toLowerCase().includes(q) ||
        (u.employee_id ?? "").toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q) ||
        (u.mobile ?? "").toLowerCase().includes(q) ||
        (u.department ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, search, statusFilter, roleFilter, branchFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const paged = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);

  const fields: FieldDef[] = [
    { name: "employee_id", label: "Employee ID", type: "text" },
    { name: "user_name", label: "User Name", type: "text", required: true },
    { name: "login_id", label: "Login ID", type: "text", required: true },
    {
      name: "password",
      label: "Password",
      type: "text",
      required: true,
      placeholder: "Min 6 characters",
    },
    {
      name: "role",
      label: "Role",
      type: "select",
      required: true,
      options: ROLES.map((r) => ({ label: r, value: r })),
    },
    { name: "department", label: "Department", type: "text" },
    { name: "mobile", label: "Mobile", type: "phone" },
    { name: "email", label: "Email", type: "email" },
    {
      name: "branch_id",
      label: "Branch",
      type: "select",
      options: [
        { label: "— None —", value: "__none__" },
        ...branches.map((b) => ({ label: b.name, value: b.id })),
      ],
    },
    { name: "profile_photo", label: "Profile Photo URL", type: "text" },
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
  ];

  const upsert = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      if (!companyId) throw new Error("No company context");
      const parsed = userSchema.safeParse(values);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);

      const login_id = String(values.login_id).trim();
      const dup = data.find(
        (u) => u.login_id.trim().toLowerCase() === login_id.toLowerCase() && u.id !== editing?.id,
      );
      if (dup) throw new Error("Login ID already exists");

      const branchRaw = values.branch_id as string | undefined;
      const payload = {
        company_id: companyId,
        employee_id: (values.employee_id as string) || null,
        user_name: String(values.user_name).trim(),
        login_id,
        password: String(values.password),
        role: String(values.role),
        department: (values.department as string) || null,
        mobile: (values.mobile as string) || null,
        email: (values.email as string) || null,
        profile_photo: (values.profile_photo as string) || null,
        branch_id: branchRaw && branchRaw !== "__none__" ? branchRaw : null,
        status: (values.status as string) || "active",
      };

      if (editing?.id) {
        const { error } = await supabase.from("app_users").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("app_users").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["app_users", companyId] });
      toast.success(editing ? "User updated" : "User created");
      setOpen(false);
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("app_users").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["app_users", companyId] });
      toast.success("User deleted");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleStatus = useMutation({
    mutationFn: async (u: AppUser) => {
      const next = u.status === "active" ? "inactive" : "active";
      const { error } = await supabase.from("app_users").update({ status: next }).eq("id", u.id);
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => {
      qc.invalidateQueries({ queryKey: ["app_users", companyId] });
      toast.success(next === "active" ? "User enabled" : "User disabled");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resetPassword = useMutation({
    mutationFn: async () => {
      if (!resetting) throw new Error("No user selected");
      if (newPassword.length < 6) throw new Error("Password must be at least 6 characters");
      const { error } = await supabase
        .from("app_users")
        .update({ password: newPassword })
        .eq("id", resetting.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["app_users", companyId] });
      toast.success("Password reset");
      setResetting(null);
      setNewPassword("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const initials = (name: string) =>
    name
      .split(" ")
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Manage users, roles, branch assignments and access."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New User
          </Button>
        }
      />
      <DataCard>
        <div className="p-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              className="pl-9 h-10 rounded-full bg-muted/60 border-transparent"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <Select
            value={roleFilter}
            onValueChange={(v) => {
              setRoleFilter(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="h-10 rounded-full w-[150px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={branchFilter}
            onValueChange={(v) => {
              setBranchFilter(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="h-10 rounded-full w-[160px]">
              <SelectValue placeholder="Branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All branches</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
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
              <TableHead>User</TableHead>
              <TableHead>Employee ID</TableHead>
              <TableHead>Login ID</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!isLoading && paged.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-sm text-muted-foreground">
                  No users yet. Click "New User" to add one.
                </TableCell>
              </TableRow>
            )}
            {paged.map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {u.profile_photo ? (
                      <img
                        src={u.profile_photo}
                        alt=""
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-gradient-primary text-primary-foreground grid place-items-center text-xs font-semibold">
                        {initials(u.user_name)}
                      </div>
                    )}
                    <div>
                      <div className="font-medium">{u.user_name}</div>
                      <div className="text-xs text-muted-foreground">{u.email ?? ""}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">{u.employee_id ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{u.login_id}</TableCell>
                <TableCell className="text-sm">{u.role}</TableCell>
                <TableCell className="text-sm">{u.department ?? "—"}</TableCell>
                <TableCell className="text-sm">{branchName(u.branch_id)}</TableCell>
                <TableCell className="text-sm">{u.mobile ?? "—"}</TableCell>
                <TableCell>
                  <StatusBadge status={u.status === "active" ? "Active" : "Inactive"} />
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    title="View"
                    onClick={() => setViewing(u)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    title="Edit"
                    onClick={() => {
                      setEditing(u);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    title="Reset password"
                    onClick={() => {
                      setResetting(u);
                      setNewPassword("");
                    }}
                  >
                    <KeyRound className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8"
                    title={u.status === "active" ? "Disable" : "Enable"}
                    onClick={() => toggleStatus.mutate(u)}
                  >
                    <Power className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="rounded-full h-8 w-8 text-destructive"
                    title="Delete"
                    onClick={() => setToDelete(u)}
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
        title={editing ? "Edit User" : "New User"}
        fields={fields}
        initial={
          editing
            ? {
                ...editing,
                branch_id: editing.branch_id ?? "__none__",
              }
            : { status: "active", role: "Sales", branch_id: "__none__" }
        }
        submitting={upsert.isPending}
        onSubmit={(v) => upsert.mutate(v)}
      />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{viewing?.user_name}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <ViewField label="Employee ID" value={viewing.employee_id} mono />
              <ViewField label="Login ID" value={viewing.login_id} mono />
              <ViewField label="Role" value={viewing.role} />
              <ViewField label="Department" value={viewing.department} />
              <ViewField label="Mobile" value={viewing.mobile} />
              <ViewField label="Email" value={viewing.email} />
              <ViewField label="Branch" value={branchName(viewing.branch_id)} />
              <ViewField label="Status" value={viewing.status} />
              {viewing.profile_photo && (
                <div className="sm:col-span-2">
                  <div className="text-xs text-muted-foreground mb-1">Profile Photo</div>
                  <img
                    src={viewing.profile_photo}
                    alt=""
                    className="h-24 w-24 rounded-2xl object-cover border"
                  />
                </div>
              )}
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

      <Dialog
        open={!!resetting}
        onOpenChange={(o) => {
          if (!o) {
            setResetting(null);
            setNewPassword("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Set a new password for <span className="font-medium">{resetting?.user_name}</span>.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setResetting(null);
                setNewPassword("");
              }}
            >
              Cancel
            </Button>
            <Button
              className="bg-gradient-primary text-primary-foreground"
              disabled={resetPassword.isPending}
              onClick={() => resetPassword.mutate()}
            >
              {resetPassword.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.user_name} will be permanently removed.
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
