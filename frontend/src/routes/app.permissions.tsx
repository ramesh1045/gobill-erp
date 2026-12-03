import { useMemo, useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Loader2, Save, RotateCcw, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/app/permissions")({ component: Permissions });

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

const MODULES = [
  "Dashboard",
  "Reports",
  "Sales / Billing",
  "Customers",
  "Purchase",
  "Suppliers",
  "Inventory",
  "Products",
  "Company Settings",
  "Branches",
  "User Management",
  "User Profile",
  "Permissions",
] as const;

const ACTIONS = [
  { key: "can_view", label: "View" },
  { key: "can_add", label: "Add" },
  { key: "can_edit", label: "Edit" },
  { key: "can_delete", label: "Delete" },
  { key: "can_print", label: "Print" },
  { key: "can_export", label: "Export" },
  { key: "can_settings", label: "Settings" },
] as const;

type ActionKey = (typeof ACTIONS)[number]["key"];

type PermRow = {
  id?: string;
  company_id: string;
  branch_id: string | null;
  role: string;
  module: string;
} & Record<ActionKey, boolean>;

type BranchLite = { id: string; name: string };

const ALL_BRANCHES = "__all__";

function defaultsFor(role: string, module: string): Record<ActionKey, boolean> {
  const full = {
    can_view: true,
    can_add: true,
    can_edit: true,
    can_delete: true,
    can_print: true,
    can_export: true,
    can_settings: true,
  };
  const viewOnly = {
    can_view: true,
    can_add: false,
    can_edit: false,
    can_delete: false,
    can_print: true,
    can_export: false,
    can_settings: false,
  };
  const none = {
    can_view: false,
    can_add: false,
    can_edit: false,
    can_delete: false,
    can_print: false,
    can_export: false,
    can_settings: false,
  };
  if (role === "Super Admin" || role === "Owner") return full;
  if (role === "Manager")
    return {
      ...full,
      can_settings:
        module === "Company Settings" || module === "User Management" || module === "Permissions"
          ? true
          : false,
    };
  if (role === "Sales")
    return module.startsWith("Sales") ||
      module === "Customers" ||
      module === "Dashboard" ||
      module === "Reports"
      ? {
          can_view: true,
          can_add: true,
          can_edit: true,
          can_delete: false,
          can_print: true,
          can_export: true,
          can_settings: false,
        }
      : viewOnly;
  if (role === "Billing")
    return module === "Sales / Billing" || module === "Customers"
      ? {
          can_view: true,
          can_add: true,
          can_edit: true,
          can_delete: false,
          can_print: true,
          can_export: true,
          can_settings: false,
        }
      : viewOnly;
  if (role === "Accounts")
    return module === "Reports" || module === "Sales / Billing" || module === "Purchase"
      ? {
          can_view: true,
          can_add: false,
          can_edit: true,
          can_delete: false,
          can_print: true,
          can_export: true,
          can_settings: false,
        }
      : viewOnly;
  if (role === "Purchase")
    return module === "Purchase" || module === "Suppliers" || module === "Products"
      ? {
          can_view: true,
          can_add: true,
          can_edit: true,
          can_delete: false,
          can_print: true,
          can_export: true,
          can_settings: false,
        }
      : viewOnly;
  if (role === "Inventory")
    return module === "Inventory" || module === "Products"
      ? {
          can_view: true,
          can_add: true,
          can_edit: true,
          can_delete: false,
          can_print: true,
          can_export: true,
          can_settings: false,
        }
      : viewOnly;
  if (role === "Service" || role === "Production")
    return module === "Dashboard" || module === "Products" || module === "Inventory"
      ? viewOnly
      : none;
  if (role === "Vendor" || role === "Retailer" || role === "Customer")
    return module === "Dashboard" ? viewOnly : none;
  return none;
}

function Permissions() {
  const { company } = useAuth();
  const companyId = company?.id ?? null;
  const qc = useQueryClient();

  const [roleSearch, setRoleSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>(ROLES[0]);
  const [branchId, setBranchId] = useState<string>(ALL_BRANCHES);
  const [matrix, setMatrix] = useState<Record<string, Record<ActionKey, boolean>>>({});
  const [dirty, setDirty] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const branchesQ = useQuery<BranchLite[]>({
    queryKey: ["branches-lite", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("id,name")
        .eq("company_id", companyId!)
        .order("name");
      if (error) throw error;
      return (data ?? []) as BranchLite[];
    },
  });

  const permsQ = useQuery<PermRow[]>({
    queryKey: ["role_permissions", companyId, selectedRole, branchId],
    enabled: !!companyId,
    queryFn: async () => {
      let q = supabase
        .from("role_permissions" as never)
        .select("*")
        .eq("company_id", companyId!)
        .eq("role", selectedRole);
      q = branchId === ALL_BRANCHES ? q.is("branch_id", null) : q.eq("branch_id", branchId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as PermRow[];
    },
  });

  useEffect(() => {
    const next: Record<string, Record<ActionKey, boolean>> = {};
    for (const m of MODULES) {
      const row = permsQ.data?.find((r) => r.module === m);
      next[m] = row
        ? {
            can_view: row.can_view,
            can_add: row.can_add,
            can_edit: row.can_edit,
            can_delete: row.can_delete,
            can_print: row.can_print,
            can_export: row.can_export,
            can_settings: row.can_settings,
          }
        : defaultsFor(selectedRole, m);
    }
    setMatrix(next);
    setDirty(false);
  }, [permsQ.data, selectedRole, branchId]);

  const filteredRoles = useMemo(
    () => ROLES.filter((r) => r.toLowerCase().includes(roleSearch.trim().toLowerCase())),
    [roleSearch],
  );

  const toggle = (module: string, key: ActionKey) => {
    setMatrix((prev) => ({ ...prev, [module]: { ...prev[module], [key]: !prev[module]?.[key] } }));
    setDirty(true);
  };

  const toggleRow = (module: string, value: boolean) => {
    const all = ACTIONS.reduce(
      (a, x) => ({ ...a, [x.key]: value }),
      {} as Record<ActionKey, boolean>,
    );
    setMatrix((prev) => ({ ...prev, [module]: all }));
    setDirty(true);
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error("No company");
      const rows = MODULES.map((m) => ({
        company_id: companyId,
        branch_id: branchId === ALL_BRANCHES ? null : branchId,
        role: selectedRole,
        module: m,
        ...matrix[m],
      }));
      // Upsert per row (delete-then-insert to respect COALESCE unique index).
      let delQ = supabase
        .from("role_permissions" as never)
        .delete()
        .eq("company_id", companyId)
        .eq("role", selectedRole);
      delQ =
        branchId === ALL_BRANCHES ? delQ.is("branch_id", null) : delQ.eq("branch_id", branchId);
      const { error: delErr } = await delQ;
      if (delErr) throw delErr;
      const { error: insErr } = await supabase
        .from("role_permissions" as never)
        .insert(rows as never);
      if (insErr) throw insErr;
    },
    onSuccess: () => {
      toast.success("Permissions saved");
      setDirty(false);
      qc.invalidateQueries({ queryKey: ["role_permissions", companyId, selectedRole, branchId] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to save"),
  });

  const resetToDefault = () => {
    const next: Record<string, Record<ActionKey, boolean>> = {};
    for (const m of MODULES) next[m] = defaultsFor(selectedRole, m);
    setMatrix(next);
    setDirty(true);
    setResetOpen(false);
    toast.message("Reset to default (not saved)");
  };

  const loading = permsQ.isLoading || branchesQ.isLoading;

  return (
    <div>
      <PageHeader
        title="Permission Management"
        subtitle="Assign role-based, branch-aware permissions across every module."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-full gap-1.5 h-10"
              onClick={() => setResetOpen(true)}
            >
              <RotateCcw className="h-4 w-4" /> Reset to Default
            </Button>
            <Button
              className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              onClick={() => saveMut.mutate()}
              disabled={!dirty || saveMut.isPending}
            >
              {saveMut.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        <DataCard className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">Roles</div>
          </div>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              placeholder="Search roles"
              className="pl-9 rounded-full h-9"
            />
          </div>
          <ul className="space-y-1 max-h-[520px] overflow-y-auto">
            {filteredRoles.map((r) => (
              <li key={r}>
                <button
                  onClick={() => setSelectedRole(r)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm transition ${
                    selectedRole === r
                      ? "bg-gradient-primary text-primary-foreground shadow-glow"
                      : "hover:bg-muted"
                  }`}
                >
                  {r}
                </button>
              </li>
            ))}
            {filteredRoles.length === 0 && (
              <li className="text-xs text-muted-foreground px-2 py-4">No roles match.</li>
            )}
          </ul>
        </DataCard>

        <DataCard className="p-4">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <div className="text-xs text-muted-foreground">Editing role</div>
              <div className="text-lg font-bold truncate">{selectedRole}</div>
            </div>
            <div className="w-56">
              <Label className="text-xs">Branch scope</Label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger className="rounded-full h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_BRANCHES}>All Branches (default)</SelectItem>
                  {(branchesQ.data ?? []).map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-10 justify-center">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading permissions…
            </div>
          ) : (
            <div className="rounded-2xl border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[180px]">Module</TableHead>
                    {ACTIONS.map((a) => (
                      <TableHead key={a.key} className="text-center">
                        {a.label}
                      </TableHead>
                    ))}
                    <TableHead className="text-center">All</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MODULES.map((m) => {
                    const row = matrix[m] ?? defaultsFor(selectedRole, m);
                    const allOn = ACTIONS.every((a) => row[a.key]);
                    return (
                      <TableRow key={m}>
                        <TableCell className="font-medium">{m}</TableCell>
                        {ACTIONS.map((a) => (
                          <TableCell key={a.key} className="text-center">
                            <div className="flex justify-center">
                              <Checkbox
                                checked={!!row[a.key]}
                                onCheckedChange={() => toggle(m, a.key)}
                              />
                            </div>
                          </TableCell>
                        ))}
                        <TableCell className="text-center">
                          <div className="flex justify-center">
                            <Checkbox checked={allOn} onCheckedChange={(v) => toggleRow(m, !!v)} />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </DataCard>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset to default permissions?</AlertDialogTitle>
            <AlertDialogDescription>
              This will replace the current matrix for {selectedRole} (
              {branchId === ALL_BRANCHES ? "All Branches" : "selected branch"}) with the default
              template. You still need to click Save to persist.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={resetToDefault}>Reset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
