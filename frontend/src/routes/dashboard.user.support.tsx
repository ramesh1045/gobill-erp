import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
import { CrudDialog } from "@/components/app/CrudDialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { todayLabel, useUserTickets, type StoredTicket } from "@/lib/user-store";

export const Route = createFileRoute("/dashboard/user/support")({
  head: () => ({
    meta: [
      { title: "Support Tickets — GoBill ERP" },
      { name: "description", content: "Raise and track support tickets for your GoBill account." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserSupportPage,
});

const STATUSES = ["Open", "In Progress", "Waiting on You", "Resolved", "Closed"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const opt = (xs: string[]) => xs.map((x) => ({ label: x, value: x }));

function UserSupportPage() {
  const [tickets, setTickets] = useUserTickets();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [creating, setCreating] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const view = tickets.find((t) => t.id === viewId) ?? null;

  const rows = useMemo(
    () =>
      tickets.filter(
        (t) =>
          (status === "all" || t.status === status) &&
          (priority === "all" || t.priority === priority) &&
          `${t.id} ${t.subject} ${t.category}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [tickets, q, status, priority],
  );
  const count = (s: string[]) => tickets.filter((t) => s.includes(t.status)).length;

  const create = (v: Record<string, unknown>) => {
    const subject = String(v.subject ?? "").trim();
    const description = String(v.description ?? "").trim();
    if (subject.length < 5) return void toast.error("Subject must be at least 5 characters");
    if (!v.category || !v.priority) return void toast.error("Choose a category and priority");
    if (description.length < 10)
      return void toast.error("Please describe the issue (10+ characters)");
    const max = tickets.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, "")) || 0), 4800);
    const t: StoredTicket = {
      id: `TKT-${max + 1}`,
      subject,
      description,
      category: String(v.category),
      priority: v.priority as StoredTicket["priority"],
      module: v.module ? String(v.module) : undefined,
      status: "Open",
      createdOn: todayLabel(),
      lastUpdate: "Just now",
      messages: [{ from: "You", text: description, at: todayLabel() }],
    };
    setTickets((p) => [t, ...p]);
    setCreating(false);
    toast.success(`Ticket ${t.id} raised`);
  };

  const sendReply = () => {
    if (!view) return;
    if (reply.trim().length < 2) return void toast.error("Write a reply first");
    setTickets((p) =>
      p.map((t) =>
        t.id === view.id
          ? {
              ...t,
              status: t.status === "Waiting on You" ? "In Progress" : t.status,
              lastUpdate: "Just now",
              messages: [...t.messages, { from: "You", text: reply.trim(), at: todayLabel() }],
            }
          : t,
      ),
    );
    setReply("");
    toast.success("Reply added");
  };

  const closeTicket = () => {
    if (!view) return;
    setTickets((p) =>
      p.map((t) => (t.id === view.id ? { ...t, status: "Closed", lastUpdate: "Just now" } : t)),
    );
    toast.success(`${view.id} closed`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Tickets"
        subtitle="Tickets raised by your company."
        actions={
          <Button className="rounded-full h-10 gap-2" onClick={() => setCreating(true)}>
            <LifeBuoy className="h-4 w-4" /> Raise Support Ticket
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          i={0}
          label="Open Tickets"
          value={String(count(["Open", "Waiting on You"]))}
          delta="awaiting resolution"
          trend="down"
        />
        <KpiCard
          i={1}
          label="In Progress"
          value={String(count(["In Progress"]))}
          delta="being worked on"
        />
        <KpiCard
          i={2}
          label="Resolved"
          value={String(count(["Resolved", "Closed"]))}
          delta="resolved or closed"
        />
      </div>

      <DataCard className="p-5 space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[240px]">
            <TableToolbar
              placeholder="Search tickets..."
              value={q}
              onChange={setQ}
              filters={opt(STATUSES)}
              filterValue={status}
              onFilterChange={setStatus}
            />
          </div>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="w-40 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No tickets match your filters.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.id}</TableCell>
                  <TableCell>{t.subject}</TableCell>
                  <TableCell className="text-muted-foreground">{t.category}</TableCell>
                  <TableCell className="text-muted-foreground">{t.priority}</TableCell>
                  <TableCell className="text-muted-foreground">{t.lastUpdate}</TableCell>
                  <TableCell>
                    <StatusBadge status={t.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      onClick={() => setViewId(t.id)}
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

      <CrudDialog
        open={creating}
        onOpenChange={setCreating}
        title="Raise Support Ticket"
        onSubmit={(v) => {
          create(v);
        }}
        fields={[
          { name: "subject", label: "Subject", type: "text", required: true },
          {
            name: "category",
            label: "Category",
            type: "select",
            required: true,
            options: opt([
              "Technical",
              "Billing",
              "Licensing",
              "Reports",
              "Customisation",
              "Backup",
              "Other",
            ]),
          },
          {
            name: "priority",
            label: "Priority",
            type: "select",
            required: true,
            options: opt(PRIORITIES),
          },
          {
            name: "module",
            label: "Related software / module",
            type: "text",
            placeholder: "e.g. GoBill Desktop, GST",
          },
          {
            name: "description",
            label: "Description & supporting information",
            type: "textarea",
            required: true,
          },
        ]}
      />

      <Dialog open={!!view} onOpenChange={(o) => !o && setViewId(null)}>
        <DialogContent className="max-w-2xl">
          {view && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {view.id} — {view.subject}
                </DialogTitle>
              </DialogHeader>
              <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                <StatusBadge status={view.status} />
                <span>{view.category}</span>
                <span>Priority: {view.priority}</span>
                {view.module && <span>Module: {view.module}</span>}
                <span>Raised {view.createdOn}</span>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {view.messages.map((m, i) => (
                  <div key={i} className="rounded-xl border bg-muted/40 p-3">
                    <div className="text-xs text-muted-foreground">
                      {m.from} · {m.at}
                    </div>
                    <div className="text-sm mt-1 whitespace-pre-wrap">{m.text}</div>
                  </div>
                ))}
              </div>
              {view.status !== "Closed" && (
                <div className="space-y-2">
                  <Textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Add a reply or update..."
                  />
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" className="rounded-xl" onClick={closeTicket}>
                      Close ticket
                    </Button>
                    <Button className="rounded-xl" onClick={sendReply}>
                      Send reply
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
