/**
 * New Sign-ups — /app/admin/signups
 *
 * People who registered themselves. They cannot sign in until an Admin
 * approves them. Live data: /api/signups.
 */
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminPage, SectionCard } from "@/components/admin/parts";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api-client";
import { dateLabel } from "@/lib/dealer-api";

export const Route = createFileRoute("/app/admin/signups")({
  head: () => ({
    meta: [{ title: "New Sign-ups — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: SignupsPage,
});

type Signup = { id: number; full_name: string; email: string; created_at: string | null };

function SignupsPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["signups"],
    queryFn: () => api<{ signups: Signup[] }>("/api/signups"),
  });
  const decide = useMutation({
    mutationFn: (v: { id: number; status: "Active" | "Rejected" }) =>
      api<{ message: string }>(`/api/signups/${v.id}`, {
        method: "PATCH",
        body: { status: v.status },
      }),
    onSuccess: (res) => toast.success(res.message),
    onError: (e) => toast.error(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: ["signups"] }),
  });
  const rows = data?.signups ?? [];

  return (
    <AdminPage
      title="New Sign-ups"
      subtitle="People who registered. They cannot sign in until you approve them."
      kpis={[{ label: "Waiting for approval", value: String(rows.length) }]}
    >
      <SectionCard title="Waiting for approval">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.full_name}</TableCell>
                  <TableCell>{s.email}</TableCell>
                  <TableCell className="text-xs">{dateLabel(s.created_at)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full text-success"
                      disabled={decide.isPending}
                      onClick={() => decide.mutate({ id: s.id, status: "Active" })}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full text-destructive"
                      disabled={decide.isPending}
                      onClick={() => {
                        if (window.confirm(`Reject ${s.full_name}?`))
                          decide.mutate({ id: s.id, status: "Rejected" });
                      }}
                    >
                      Reject
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!rows.length && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    {isLoading ? "Loading…" : error ? error.message : "No one is waiting."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </SectionCard>
    </AdminPage>
  );
}
