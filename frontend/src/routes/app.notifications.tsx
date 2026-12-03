import { createFileRoute } from "@tanstack/react-router";
import { DataCard, PageHeader } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useCompanyList } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const Route = createFileRoute("/app/notifications")({ component: Notifications });

type NRow = {
  id: string;
  type: "info" | "success" | "warning" | "error";
  title: string;
  message: string | null;
  created_at: string;
  is_read: boolean;
};

function Notifications() {
  const { data = [], isLoading } = useCompanyList<NRow>("notifications", {
    orderBy: { column: "created_at" },
  });
  const qc = useQueryClient();

  const markAll = async () => {
    toast.success("All marked as read (demo)");
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center"
        subtitle="All alerts across your organization."
        actions={
          <Button variant="outline" className="rounded-full h-10 gap-1.5" onClick={markAll}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        }
      />
      <DataCard className="divide-y">
        {isLoading && (
          <div className="p-10 text-center text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
            Loading…
          </div>
        )}
        {!isLoading && data.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No notifications yet. Alerts from sales, stock, and payments will appear here.
          </div>
        )}
        {data.map((n) => (
          <div
            key={n.id}
            className={`p-4 flex items-start gap-3 hover:bg-accent/40 transition ${n.is_read ? "opacity-60" : ""}`}
          >
            <div
              className={`h-9 w-9 rounded-xl grid place-items-center ${n.type === "success" ? "bg-success/15 text-success" : n.type === "warning" ? "bg-warning/15 text-warning" : n.type === "error" ? "bg-destructive/15 text-destructive" : "bg-info/15 text-info"}`}
            >
              <Bell className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{n.title}</div>
              {n.message && <div className="text-xs text-muted-foreground">{n.message}</div>}
              <div className="text-[11px] text-muted-foreground mt-0.5">
                {new Date(n.created_at).toLocaleString()}
              </div>
            </div>
          </div>
        ))}
      </DataCard>
    </div>
  );
}
