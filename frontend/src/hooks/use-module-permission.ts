import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

/** Membership role -> Permission Management role label. */
const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  admin: "Super Admin",
  manager: "Manager",
  staff: "Sales",
  viewer: "Customer",
};

export type PermissionAction =
  "can_view" | "can_add" | "can_edit" | "can_delete" | "can_print" | "can_export" | "can_settings";

type PermRow = { module: string } & Partial<Record<PermissionAction, boolean>>;

/** Roles that keep full access when the matrix has no explicit row. */
const ELEVATED = new Set(["Owner", "Super Admin", "Manager"]);

/**
 * Reads the existing role_permissions matrix for the signed-in user's role and
 * returns `can(module, action)` for admin-only surfaces (Audit Logs, Backup
 * Center, Notification templates). Falls back to role defaults when the matrix
 * has no row for that module yet.
 */
export function useModulePermission() {
  const { company, memberships } = useAuth();
  const companyId = company?.id ?? null;
  const role = ROLE_LABEL[memberships[0]?.role ?? "owner"] ?? "Owner";

  const { data } = useQuery<PermRow[]>({
    queryKey: ["role_permissions", "module-guard", companyId, role],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("role_permissions" as never)
        .select("module,can_view,can_add,can_edit,can_delete,can_print,can_export,can_settings")
        .eq("company_id", companyId!)
        .eq("role", role)
        .is("branch_id", null);
      if (error) return [];
      return (data ?? []) as unknown as PermRow[];
    },
  });

  const can = useMemo(() => {
    const map = new Map((data ?? []).map((r) => [r.module, r]));
    return (module: string, action: PermissionAction = "can_view") => {
      const row = map.get(module);
      const value = row?.[action];
      if (value === undefined) return ELEVATED.has(role);
      return !!value;
    };
  }, [data, role]);

  return { role, can };
}
