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

type PermRow = { module: string; can_add: boolean };

/**
 * Reads the existing role_permissions matrix for the signed-in user's role and
 * returns a predicate telling whether that role can ADD in a given module.
 * Falls back to allowed when no matrix row exists (matches module defaults).
 */
export function useCanAdd() {
  const { company, memberships } = useAuth();
  const companyId = company?.id ?? null;
  const role = ROLE_LABEL[memberships[0]?.role ?? "owner"] ?? "Owner";

  const { data } = useQuery<PermRow[]>({
    queryKey: ["role_permissions", "quick-create", companyId, role],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("role_permissions" as never)
        .select("module,can_add")
        .eq("company_id", companyId!)
        .eq("role", role)
        .is("branch_id", null);
      if (error) return [];
      return (data ?? []) as unknown as PermRow[];
    },
  });

  return useMemo(() => {
    const map = new Map((data ?? []).map((r) => [r.module, r.can_add]));
    return (module?: string) => {
      if (!module) return true;
      const v = map.get(module);
      return v === undefined ? true : v;
    };
  }, [data]);
}
