import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { DataCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { userSubscription } from "@/lib/user-portal-data";
import { useUserAddons } from "@/lib/user-store";

export const Route = createFileRoute("/dashboard/user/addon-requests")({
  head: () => ({
    meta: [
      { title: "Add-on Requests — GoBill ERP" },
      { name: "description", content: "Track the status of add-ons your company has requested." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserAddonRequestsPage,
});

function UserAddonRequestsPage() {
  const [addons] = useUserAddons();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [viewName, setViewName] = useState<string | null>(null);
  const plan =
    (userSubscription as { planName?: string; plan?: string }).planName ??
    (userSubscription as { plan?: string }).plan ??
    "Current plan";

  const requests = useMemo(
    () =>
      addons.filter(
        (a) =>
          (a.state === "Requested" || a.requestStatus) &&
          (status === "all" || (a.requestStatus ?? "Pending") === status) &&
          a.name.toLowerCase().includes(q.toLowerCase()),
      ),
    [addons, q, status],
  );
  const view = addons.find((a) => a.name === viewName) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add-on Requests"
        subtitle="Requests raised by your company and their current status."
      />
      <DataCard className="p-5 space-y-3">
        <TableToolbar
          placeholder="Search add-ons..."
          value={q}
          onChange={setQ}
          filters={["Pending", "Reviewing", "Approved", "Rejected"].map((s) => ({
            label: s,
            value: s,
          }))}
          filterValue={status}
          onFilterChange={setStatus}
        />
        {requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">No add-on requests match.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Add-on</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead>Plan / license</TableHead>
                <TableHead>Activated</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((a) => (
                <TableRow key={a.name}>
                  <TableCell className="font-medium">{a.name}</TableCell>
                  <TableCell className="text-muted-foreground">{a.category}</TableCell>
                  <TableCell className="text-muted-foreground">{a.requestedOn ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{plan}</TableCell>
                  <TableCell className="text-muted-foreground">{a.activatedOn ?? "—"}</TableCell>
                  <TableCell className="text-right">{a.price}</TableCell>
                  <TableCell>
                    <StatusBadge status={a.requestStatus ?? "Pending"} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      onClick={() => setViewName(a.name)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataCard>

      <Dialog open={!!view} onOpenChange={(o) => !o && setViewName(null)}>
        <DialogContent>
          {view && (
            <>
              <DialogHeader>
                <DialogTitle>{view.name}</DialogTitle>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">{view.detail}</p>
              <div className="text-sm">
                Status: <StatusBadge status={view.requestStatus ?? "Pending"} />
              </div>
              <ol className="border-l pl-4 space-y-3">
                {(view.timeline ?? []).map((s, i) => (
                  <li key={i} className="text-sm">
                    <div className="font-medium">{s.label}</div>
                    <div className="text-xs text-muted-foreground">{s.at}</div>
                  </li>
                ))}
                {view.requestStatus !== "Approved" && view.requestStatus !== "Rejected" && (
                  <li className="text-sm text-muted-foreground">Awaiting GoBill approval</li>
                )}
              </ol>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
