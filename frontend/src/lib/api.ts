// Supabase-backed data helpers shared by the ERP modules.
// Reads are scoped to the active company; mutations upsert/delete by id and
// invalidate the relevant query caches so tables refresh immediately.

import { useQuery, useMutation, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/* eslint-disable @typescript-eslint/no-explicit-any */
const db = () => supabase as any;

export function useCompanyId(): string | null {
  const { company } = useAuth();
  return company?.id ?? null;
}

export function useCompanyList<T>(
  table: string,
  opts: {
    select?: string;
    orderBy?: { column: string; ascending?: boolean };
    filters?: (q: any) => any;
    enabled?: boolean;
    key?: unknown[];
  } = {},
): UseQueryResult<T[]> {
  const companyId = useCompanyId();
  return useQuery<T[]>({
    queryKey: [table, companyId, ...(opts.key ?? [])],
    enabled: !!companyId && (opts.enabled ?? true),
    queryFn: async () => {
      let q = db()
        .from(table)
        .select(opts.select ?? "*")
        .eq("company_id", companyId);
      if (opts.filters) q = opts.filters(q);
      if (opts.orderBy)
        q = q.order(opts.orderBy.column, { ascending: opts.orderBy.ascending ?? false });
      const { data, error } = await q;
      if (error) {
        // Unknown/absent table in this project should not break the page,
        // but say so in development instead of silently showing "no data".
        if (/does not exist|schema cache|not find the table/i.test(error.message)) {
          if (import.meta.env.DEV)
            console.warn(`[api] table "${table}" is missing:`, error.message);
          return [];
        }
        throw new Error(error.message);
      }
      return (data ?? []) as T[];
    },
  });
}

export function useUpsert(table: string, invalidateKeys: string[] = []) {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: async (row: Record<string, unknown>) => {
      if (!companyId) throw new Error("No active company selected");
      const payload: Record<string, unknown> = { ...row, company_id: companyId };
      if (!payload.id) delete payload.id;
      const { data, error } = await db().from(table).upsert(payload).select().maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [table] });
      invalidateKeys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      toast.success("Saved successfully");
    },
    onError: (e: Error) => toast.error(e.message || "Could not save"),
  });
}

export function useDeleteRow(table: string, invalidateKeys: string[] = []) {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: async (id: string) => {
      let q = db().from(table).delete().eq("id", id);
      if (companyId) q = q.eq("company_id", companyId);
      const { error } = await q;
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [table] });
      invalidateKeys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      toast.success("Deleted successfully");
    },
    onError: (e: Error) => toast.error(e.message || "Could not delete"),
  });
}

export async function sumColumn(
  table: string,
  column: string,
  companyId: string,
  filters?: (q: any) => any,
): Promise<number> {
  let q = db().from(table).select(column).eq("company_id", companyId);
  if (filters) q = filters(q);
  const { data, error } = await q;
  if (error) return 0;
  return (data ?? []).reduce(
    (acc: number, r: Record<string, unknown>) => acc + Number(r[column] ?? 0),
    0,
  );
}

export async function countRows(
  table: string,
  companyId: string,
  filters?: (q: any) => any,
): Promise<number> {
  let q = db().from(table).select("id", { count: "exact", head: true }).eq("company_id", companyId);
  if (filters) q = filters(q);
  const { count, error } = await q;
  if (error) return 0;
  return count ?? 0;
}

export function formatMoney(n: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${n.toFixed(0)}`;
  }
}

export async function logAudit(params: {
  companyId: string;
  action: string;
  entityType?: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  severity?: "info" | "warn" | "ok" | "error";
}) {
  try {
    await db()
      .from("audit_logs")
      .insert({
        company_id: params.companyId,
        action: params.action,
        entity_type: params.entityType ?? null,
        entity_id: params.entityId ?? null,
        details: params.details ?? null,
        severity: params.severity ?? "info",
      });
  } catch {
    /* auditing must never block the user action */
  }
}
