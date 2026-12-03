import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { todayLabel, useUserAddons } from "@/lib/user-store";

export const Route = createFileRoute("/dashboard/user/addons")({
  head: () => ({
    meta: [
      { title: "Add-ons — GoBill ERP" },
      {
        name: "description",
        content: "Add-ons active on your GoBill account and others you can request.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserAddonsPage,
});

function UserAddonsPage() {
  const [addons, setAddons] = useUserAddons();

  const request = (name: string) => {
    setAddons((p) =>
      p.map((a) =>
        a.name === name
          ? {
              ...a,
              state: "Requested",
              requestStatus: "Pending",
              requestedOn: todayLabel(),
              timeline: [...(a.timeline ?? []), { label: "Requested", at: todayLabel() }],
            }
          : a,
      ),
    );
    toast.success(`Request sent for ${name}. Track it under Add-on Requests.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add-ons"
        subtitle="Extra modules active on your account, and more you can add."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {addons.map((a) => (
          <DataCard key={a.name} className="p-5 flex flex-col">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{a.name}</div>
                <div className="text-xs text-muted-foreground">{a.category}</div>
              </div>
              <StatusBadge status={a.requestStatus ?? a.state} />
            </div>
            <p className="text-sm text-muted-foreground mt-3 flex-1">{a.detail}</p>
            <div className="mt-4 flex items-center gap-2">
              <span className="text-sm font-medium">{a.price}</span>
              <Button
                variant={a.state === "Available" ? "default" : "outline"}
                size="sm"
                className="ml-auto rounded-xl"
                disabled={a.state !== "Available"}
                onClick={() => request(a.name)}
              >
                {a.state === "Active"
                  ? "Active"
                  : a.state === "Requested"
                    ? "Requested"
                    : "Request add-on"}
              </Button>
            </div>
          </DataCard>
        ))}
      </div>
    </div>
  );
}
