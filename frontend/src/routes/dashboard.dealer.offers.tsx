import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { inr, type DealerOffer } from "@/lib/dealer-dashboard-data";
import {
  dealerDateLabel,
  fromDateInput,
  nextDealerId,
  offerStatusFor,
  toDateInput,
  useDealerOffers,
} from "@/lib/dealer-store";

export const Route = createFileRoute("/dashboard/dealer/offers")({
  head: () => ({
    meta: [
      { title: "Dealer Offers — GoBill ERP" },
      {
        name: "description",
        content: "Active, upcoming and expired dealer offers with target progress.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerOffersPage,
});

const isAmountTarget = (target: number) => target >= 10000;

/** Splits the stored "01 Aug 2026 – 30 Sep 2026" label into date inputs. */
function validityToInputs(validity: string) {
  const parts = validity.split("–").map((p) => p.trim());
  return {
    validFrom: toDateInput(parts[0] ?? ""),
    validTo: toDateInput(parts[parts.length - 1] ?? ""),
  };
}

const fields: FieldDef[] = [
  {
    name: "name",
    label: "Offer Name",
    type: "text",
    required: true,
    placeholder: "Festive Premium Push",
  },
  {
    name: "discount",
    label: "Discount / Dealer Pricing",
    type: "text",
    required: true,
    placeholder: "12% on Premium plans",
  },
  { name: "validFrom", label: "Valid From", type: "date", required: true },
  { name: "validTo", label: "Valid Till", type: "date", required: true },
  {
    name: "target",
    label: "Target (₹ or license count)",
    type: "number",
    required: true,
    step: "1",
  },
  { name: "achieved", label: "Achieved so far", type: "number", step: "1" },
];

function DealerOffersPage() {
  const { rows, add, update } = useDealerOffers();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DealerOffer | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((o) => {
      const matchesTerm =
        !term ||
        [o.id, o.name, o.discount, o.validity, o.status].join(" ").toLowerCase().includes(term);
      const matchesStatus = status === "all" || o.status.toLowerCase() === status;
      return matchesTerm && matchesStatus;
    });
  }, [rows, q, status]);

  const counts = {
    active: rows.filter((o) => o.status === "Active").length,
    upcoming: rows.filter((o) => o.status === "Upcoming").length,
    expired: rows.filter((o) => o.status === "Expired").length,
  };

  const handleSubmit = (values: Record<string, unknown>) => {
    const name = String(values.name ?? "").trim();
    const discount = String(values.discount ?? "").trim();
    const target = Math.max(0, Number(values.target ?? 0) || 0);
    const achieved = Math.max(0, Number(values.achieved ?? 0) || 0);

    if (!name) return toast.error("Enter an offer name");
    if (!discount) return toast.error("Enter the discount or dealer pricing");
    if (rows.some((o) => o.name.toLowerCase() === name.toLowerCase() && o.id !== editing?.id)) {
      return toast.error(`An offer named "${name}" already exists`);
    }
    if (!(target > 0)) return toast.error("Target must be greater than zero");

    const from = values.validFrom ? fromDateInput(String(values.validFrom)) : dealerDateLabel();
    const to = values.validTo ? fromDateInput(String(values.validTo)) : "";
    if (!to) return toast.error("Choose a validity end date");
    if (Date.parse(to) <= Date.parse(from))
      return toast.error("Valid Till must be after Valid From");

    const validity = `${from} – ${to}`;
    const nextStatus = offerStatusFor(validity, editing?.status ?? "Active");

    if (editing) {
      update(editing.id, { name, discount, validity, target, achieved, status: nextStatus });
      toast.success(`${name} updated`);
    } else {
      add({
        id: nextDealerId("OF", rows),
        name,
        discount,
        validity,
        target,
        achieved,
        status: nextStatus,
        applied: false,
      });
      toast.success(`Offer "${name}" created`);
    }
    setOpen(false);
    setEditing(null);
  };

  const toggleApply = (o: DealerOffer) => {
    if (o.status === "Expired") return toast.error(`${o.name} has expired and cannot be applied`);
    if (o.status === "Upcoming")
      return toast.error(`${o.name} starts later — it can't be applied yet`);
    update(o.id, { applied: !o.applied });
    toast.success(
      o.applied ? `${o.name} removed from your dealership` : `${o.name} applied to your dealership`,
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Offers"
        subtitle="Offers and incentives available to your dealership."
        onNew={() => {
          setEditing(null);
          setOpen(true);
        }}
        newLabel="New Offer"
        exportRows={() =>
          filtered.map((o) => ({
            "Offer ID": o.id,
            Offer: o.name,
            Discount: o.discount,
            Validity: o.validity,
            Target: o.target,
            Achieved: o.achieved,
            Status: o.status,
            Applied: o.applied ? "Yes" : "No",
          }))
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Offers" value={String(rows.length)} i={0} />
        <KpiCard label="Active" value={String(counts.active)} i={1} />
        <KpiCard label="Upcoming" value={String(counts.upcoming)} i={2} />
        <KpiCard label="Expired" value={String(counts.expired)} trend="down" i={3} />
      </div>

      <DataCard className="p-5">
        <TableToolbar
          placeholder="Search offer, discount or status"
          value={q}
          onChange={setQ}
          filters={[
            { label: "All statuses", value: "all" },
            { label: "Active", value: "active" },
            { label: "Upcoming", value: "upcoming" },
            { label: "Expired", value: "expired" },
          ]}
          filterValue={status}
          onFilterChange={setStatus}
        />
      </DataCard>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((o) => {
          const pct = o.target > 0 ? Math.min(100, Math.round((o.achieved / o.target) * 100)) : 0;
          const fmt = (n: number) => (isAmountTarget(o.target) ? inr(n) : String(n));
          return (
            <DataCard key={o.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold">{o.name}</div>
                  <div className="text-sm text-muted-foreground">{o.discount}</div>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="text-xs text-muted-foreground">Valid: {o.validity}</div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">
                    {fmt(o.achieved)} / {fmt(o.target)} ({pct}%)
                  </span>
                </div>
                <Progress value={pct} className="h-2" />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-muted-foreground">
                  {o.applied ? "Applied to your dealership" : "Not applied"}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      setEditing(o);
                      setOpen(true);
                    }}
                  >
                    View
                  </Button>
                  <Button
                    variant={o.applied ? "outline" : "default"}
                    size="sm"
                    className="rounded-full"
                    onClick={() => toggleApply(o)}
                  >
                    {o.applied ? "Remove" : "Apply"}
                  </Button>
                </div>
              </div>
            </DataCard>
          );
        })}
        {!filtered.length && (
          <DataCard className="p-10 md:col-span-2 text-center text-sm text-muted-foreground">
            No offers match your search.
          </DataCard>
        )}
      </div>

      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? `Offer ${editing.id}` : "New Offer"}
        fields={fields}
        initial={
          editing
            ? { ...editing, ...validityToInputs(editing.validity) }
            : {
                target: 0,
                achieved: 0,
                validFrom: toDateInput(dealerDateLabel()),
                validTo: toDateInput(dealerDateLabel(new Date(Date.now() + 30 * 86400000))),
              }
        }
        onSubmit={(v) => {
          handleSubmit(v);
        }}
      />
    </div>
  );
}
