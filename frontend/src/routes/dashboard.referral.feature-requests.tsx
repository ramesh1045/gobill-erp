/**
 * Referral Feature / Customization Requests — /dashboard/referral/feature-requests
 * Reuses `referralFeatureRequests` demo structures; frontend-only workflow.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Lightbulb, Plus, Search } from "lucide-react";
import { DataCard, ExportMenu, KpiCard, PageHeader } from "@/components/app/parts";
import { EmptyState, Field, RefBadge } from "@/components/referral/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { referralCustomers } from "@/lib/referral-dashboard-data";
import { type ReferralFeatureRequest } from "@/lib/referral-portal-data";
import { nextReferralId, useReferralFeatureRequests } from "@/lib/referral-store";

export const Route = createFileRoute("/dashboard/referral/feature-requests")({
  head: () => ({
    meta: [
      { title: "Referral Feature Requests — GoBill ERP" },
      {
        name: "description",
        content: "Submit and track new module, customization and add-on requests.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: FeatureRequestsPage,
});

const CATEGORIES: ReferralFeatureRequest["category"][] = [
  "New Module",
  "Industry Module (Furniture)",
  "Customization",
  "Add-on",
  "Backup Configuration",
  "Tariff Plan Alignment",
  "Integration",
  "Report",
];
const STATUSES: ReferralFeatureRequest["status"][] = [
  "Pending",
  "In Review",
  "Approved",
  "Rejected",
];

const blank = {
  title: "",
  category: "New Module" as ReferralFeatureRequest["category"],
  customer: "",
  description: "",
  priority: "Medium" as ReferralFeatureRequest["priority"],
  details: "",
};

function FeatureRequestsPage() {
  const { rows, add, update } = useReferralFeatureRequests();
  const [editId, setEditId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [submitting, setSubmitting] = useState(false);
  const [detail, setDetail] = useState<ReferralFeatureRequest | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const errors = {
    title: form.title.trim().length < 5 ? "Enter at least 5 characters" : "",
    description:
      form.description.trim().length < 15 ? "Describe the requirement (15+ characters)" : "",
    customer: form.customer ? "" : "Select the customer / use case",
  };
  const invalid = Object.values(errors).some(Boolean);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (!term) return true;
      return [r.id, r.title, r.customer, r.category].some((v) => v.toLowerCase().includes(term));
    });
  }, [rows, q, status]);

  const counts = useMemo(
    () => ({
      total: rows.length,
      pending: rows.filter((r) => r.status === "Pending").length,
      review: rows.filter((r) => r.status === "In Review").length,
      approved: rows.filter((r) => r.status === "Approved").length,
    }),
    [rows],
  );

  const submit = () => {
    if (invalid) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      const today = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      if (editId) {
        update(editId, {
          title: form.title.trim(),
          category: form.category,
          customer: form.customer,
          description: form.description.trim(),
          priority: form.priority,
          remarks: form.details.trim() || "Awaiting review.",
        });
      } else {
        add({
          id: nextReferralId("FRQ", rows),
          title: form.title.trim(),
          category: form.category,
          customer: form.customer,
          description: form.description.trim(),
          priority: form.priority,
          status: "Pending",
          submitted: today,
          remarks: form.details.trim() || "Awaiting review.",
        });
      }
      setSubmitting(false);
      setOpen(false);
      setForm(blank);
      toast.success(editId ? "Feature request updated" : "Feature request submitted");
      setEditId(null);
    }, 600);
  };

  const startEdit = (r: ReferralFeatureRequest) => {
    setEditId(r.id);
    setForm({
      title: r.title,
      category: r.category,
      customer: r.customer,
      description: r.description,
      priority: r.priority,
      details: r.remarks === "Awaiting review." ? "" : r.remarks,
    });
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Request New Feature"
        subtitle="Ask for industry-specific modules, customizations and add-ons for your customers."
        actions={
          <div className="flex gap-2">
            <ExportMenu name="Referral Feature Requests" />
            <Button className="rounded-full h-10 gap-2" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> New Request
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="Total Requests"
          value={String(counts.total)}
          delta="submitted by you"
        />
        <KpiCard
          i={1}
          label="Pending"
          value={String(counts.pending)}
          delta="awaiting review"
          trend="down"
        />
        <KpiCard i={2} label="In Review" value={String(counts.review)} delta="with product team" />
        <KpiCard
          i={3}
          label="Approved"
          value={String(counts.approved)}
          delta="planned for release"
        />
      </div>

      <DataCard className="p-5">
        <div className="grid gap-3 sm:grid-cols-3 mb-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search requests…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9 rounded-xl"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No requests found"
            hint="Submit a new feature request to get started."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium max-w-[260px]">
                      <div className="truncate">{r.title}</div>
                      <div className="text-xs text-muted-foreground">{r.id}</div>
                    </TableCell>
                    <TableCell className="text-sm">{r.category}</TableCell>
                    <TableCell className="text-sm">{r.customer}</TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {r.submitted}
                    </TableCell>
                    <TableCell className="text-sm">{r.priority}</TableCell>
                    <TableCell>
                      <RefBadge status={r.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => setDetail(r)}
                      >
                        View
                      </Button>
                      {r.status === "Pending" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full ml-2"
                          onClick={() => startEdit(r)}
                        >
                          Edit
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DataCard>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setForm(blank);
            setEditId(null);
          }
        }}
      >
        <DialogContent className="rounded-2xl max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-primary" />{" "}
              {editId ? "Edit feature request" : "New feature request"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="fr-title">Request title</Label>
              <Input
                id="fr-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="rounded-xl"
              />
              {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, category: v as typeof f.category }))
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, priority: v as typeof f.priority }))
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Low", "Medium", "High"].map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Customer / use case</Label>
              <Select
                value={form.customer}
                onValueChange={(v) => setForm((f) => ({ ...f, customer: v }))}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select a referred customer" />
                </SelectTrigger>
                <SelectContent>
                  {referralCustomers.map((c) => (
                    <SelectItem key={c.id} value={c.name}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.customer && <p className="text-xs text-destructive">{errors.customer}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fr-desc">Description</Label>
              <Textarea
                id="fr-desc"
                rows={4}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="rounded-xl"
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fr-details">Supporting details (optional)</Label>
              <Textarea
                id="fr-details"
                rows={2}
                value={form.details}
                onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))}
                className="rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button className="rounded-xl" onClick={submit} disabled={submitting}>
              {submitting ? "Saving…" : editId ? "Save changes" : "Submit request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(detail)} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle>Request details</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field k="Request ID" v={detail.id} />
                <Field k="Category" v={detail.category} />
                <Field k="Customer" v={detail.customer} />
                <Field k="Priority" v={detail.priority} />
                <Field k="Submitted" v={detail.submitted} />
                <Field k="Status" v={<RefBadge status={detail.status} />} />
              </div>
              <Field k="Title" v={detail.title} />
              <Field k="Description" v={detail.description} />
              <Field k="Latest update" v={detail.remarks} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
