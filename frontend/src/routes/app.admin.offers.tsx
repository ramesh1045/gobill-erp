import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  BadgePercent,
  Copy,
  Eye,
  Pencil,
  PauseCircle,
  PlayCircle,
  Tag,
  Timer,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { AdminPage, AdminTabs, Field, Mono, SectionCard } from "@/components/admin/parts";
import {
  CommissionTable,
  DateRange,
  FilterSelect,
  type CommissionColumn,
} from "@/components/admin/commission-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { inr, useCollection } from "@/lib/admin-store";
import {
  CUSTOMER_TYPES,
  DISCOUNT_TYPES,
  LIMIT_WARNING_PCT,
  NEAR_EXPIRY_DAYS,
  OFFER_BRANCHES,
  OFFER_DEALERS,
  OFFER_PLANS,
  OFFER_PRODUCTS,
  OFFER_STATUSES,
  OFFER_TARGETS,
  OFFER_TYPES,
  STATUS_TONE,
  addDaysIso,
  daysUntil,
  discountLabel,
  effectiveStatus,
  generateOfferCode,
  isNearExpiry,
  isReachingLimit,
  remainingUsage,
  seedOffers,
  todayIso,
  usagePct,
  type CustomerType,
  type DiscountType,
  type Offer,
  type OfferStatus,
  type OfferType,
} from "@/lib/offer-data";

export const Route = createFileRoute("/app/admin/offers")({
  head: () => ({
    meta: [
      { title: "Offer Management — GoBill ERP" },
      {
        name: "description",
        content:
          "Create, schedule, target and track promotional offers, discounts and dealer deals across GoBill ERP.",
      },
      { property: "og:title", content: "Offer Management — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Configure discounts, usage limits, targeting and redemption analytics for every GoBill offer.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OffersPage,
});

/* --------------------------------- helpers -------------------------------- */

function StatusPill({ value }: { value: OfferStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${STATUS_TONE[value]}`}
    >
      {value}
    </span>
  );
}

function UsageBar({ offer }: { offer: Offer }) {
  const pct = usagePct(offer);
  const tone =
    pct >= 100 ? "bg-destructive" : pct >= LIMIT_WARNING_PCT ? "bg-warning" : "bg-primary";
  return (
    <div className="min-w-[110px]">
      <div className="text-xs font-medium">
        Used: {offer.usedCount} / {offer.usageLimit}
      </div>
      <div className="mt-1 h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm border-b border-border/60 py-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value ?? "—"}</span>
    </div>
  );
}

type Draft = {
  name: string;
  code: string;
  description: string;
  type: OfferType;
  discountType: DiscountType;
  discountValue: string;
  plan: string;
  customerType: CustomerType;
  dealer: string;
  minPurchase: string;
  maxDiscount: string;
  startDate: string;
  endDate: string;
  usageLimit: string;
  perCustomerLimit: string;
  perDealerLimit: string;
  status: OfferStatus;
  branch: string;
  targets: string[];
  products: string[];
};

const emptyDraft = (code: string): Draft => ({
  name: "",
  code,
  description: "",
  type: "Percentage Discount",
  discountType: "Percentage",
  discountValue: "10",
  plan: "All Plans",
  customerType: "All Customers",
  dealer: "All Dealers",
  minPurchase: "5000",
  maxDiscount: "5000",
  startDate: todayIso(),
  endDate: addDaysIso(30),
  usageLimit: "100",
  perCustomerLimit: "1",
  perDealerLimit: "10",
  status: "Draft",
  branch: "Head Office",
  targets: ["All Customers"],
  products: [],
});

const toDraft = (o: Offer): Draft => ({
  name: o.name,
  code: o.code,
  description: o.description,
  type: o.type,
  discountType: o.discountType,
  discountValue: String(o.discountValue),
  plan: o.plan,
  customerType: o.customerType,
  dealer: o.dealer,
  minPurchase: String(o.minPurchase),
  maxDiscount: String(o.maxDiscount),
  startDate: o.startDate,
  endDate: o.endDate,
  usageLimit: String(o.usageLimit),
  perCustomerLimit: String(o.perCustomerLimit),
  perDealerLimit: String(o.perDealerLimit),
  status: o.status,
  branch: o.branch,
  targets: o.targets,
  products: o.products,
});

/* ---------------------------------- page ---------------------------------- */

function OffersPage() {
  const { rows, add, update, remove } = useCollection<Offer>("offers", seedOffers);

  const offers = useMemo(() => rows.map((o) => ({ ...o, status: effectiveStatus(o) })), [rows]);

  const [editing, setEditing] = useState<Offer | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(generateOfferCode()));
  const [viewing, setViewing] = useState<Offer | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; body: string; run: () => void } | null>(
    null,
  );

  // filters
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [plan, setPlan] = useState("all");
  const [custType, setCustType] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(
    () =>
      offers.filter((o) => {
        if (status !== "all" && o.status !== status) return false;
        if (type !== "all" && o.type !== type) return false;
        if (plan !== "all" && o.plan !== plan) return false;
        if (custType !== "all" && o.customerType !== custType) return false;
        if (from && o.endDate < from) return false;
        if (to && o.startDate > to) return false;
        return true;
      }),
    [offers, status, type, plan, custType, from, to],
  );

  const kpis = useMemo(() => {
    const totalRedemptions = offers.reduce((s, o) => s + o.usedCount, 0);
    return [
      { label: "Total Offers", value: String(offers.length) },
      { label: "Active Offers", value: String(offers.filter((o) => o.status === "Active").length) },
      {
        label: "Scheduled Offers",
        value: String(offers.filter((o) => o.status === "Scheduled").length),
      },
      {
        label: "Expired Offers",
        value: String(offers.filter((o) => o.status === "Expired").length),
      },
      { label: "Offers Reaching Limit", value: String(offers.filter(isReachingLimit).length) },
      { label: "Total Redemptions", value: totalRedemptions.toLocaleString("en-IN") },
    ];
  }, [offers]);

  /* -------------------------------- actions ------------------------------- */

  const openNew = () => {
    setEditing(null);
    setDraft(emptyDraft(generateOfferCode(rows.map((r) => r.code))));
    setFormOpen(true);
  };
  const openEdit = (o: Offer) => {
    setEditing(o);
    setDraft(toDraft(o));
    setFormOpen(true);
  };

  const validate = (d: Draft): string | null => {
    if (!d.name.trim()) return "Offer name is required.";
    if (!d.code.trim()) return "Offer code is required.";
    if (
      rows.some((r) => r.code.toLowerCase() === d.code.trim().toLowerCase() && r.id !== editing?.id)
    )
      return "This offer code already exists. Use a unique code.";
    const value = Number(d.discountValue);
    if (!Number.isFinite(value) || value <= 0) return "Discount value must be greater than zero.";
    if (d.discountType === "Percentage" && value > 100)
      return "Percentage discount cannot exceed 100%.";
    const max = Number(d.maxDiscount);
    if (!Number.isFinite(max) || max < 0) return "Maximum discount must be a valid amount.";
    if (d.discountType === "Fixed Amount" && max > 0 && value > max)
      return "Discount value cannot be greater than the configured maximum discount.";
    if (Number(d.minPurchase) < 0) return "Minimum purchase value cannot be negative.";
    if (!d.startDate || !d.endDate) return "Start and end dates are required.";
    if (d.endDate < d.startDate) return "End date cannot be before the start date.";
    const limit = Number(d.usageLimit);
    if (!Number.isInteger(limit) || limit <= 0)
      return "Total usage limit must be a positive whole number.";
    const perCust = Number(d.perCustomerLimit);
    if (!Number.isInteger(perCust) || perCust <= 0)
      return "Per customer limit must be a positive whole number.";
    if (perCust > limit) return "Per customer limit cannot exceed the total usage limit.";
    const perDealer = Number(d.perDealerLimit);
    if (!Number.isInteger(perDealer) || perDealer <= 0)
      return "Per dealer limit must be a positive whole number.";
    if (editing && limit < editing.usedCount)
      return `Usage limit cannot be lower than the ${editing.usedCount} redemptions already recorded.`;
    return null;
  };

  const save = () => {
    const error = validate(draft);
    if (error) {
      toast.error(error);
      return;
    }
    const base = {
      name: draft.name.trim(),
      code: draft.code.trim().toUpperCase(),
      description: draft.description.trim(),
      type: draft.type,
      discountType: draft.discountType,
      discountValue: Number(draft.discountValue),
      plan: draft.plan,
      customerType: draft.customerType,
      dealer: draft.dealer,
      products: draft.products,
      targets: draft.targets,
      minPurchase: Number(draft.minPurchase),
      maxDiscount: Number(draft.maxDiscount),
      startDate: draft.startDate,
      endDate: draft.endDate,
      usageLimit: Number(draft.usageLimit),
      perCustomerLimit: Number(draft.perCustomerLimit),
      perDealerLimit: Number(draft.perDealerLimit),
      status: draft.status,
      branch: draft.branch,
    };

    if (editing) {
      update(editing.id, {
        ...base,
        activity: [
          {
            id: `${editing.id}-ACT-${editing.activity.length + 1}`,
            date: todayIso(),
            action: "Updated",
            note: "Offer details edited by admin.",
            by: "Admin",
          },
          ...editing.activity,
        ],
      });
      toast.success(`Offer ${base.code} updated`);
    } else {
      const id = `OFR-${1001 + rows.length + Math.floor(Math.random() * 90)}`;
      add({
        id,
        ...base,
        usedCount: 0,
        createdDate: todayIso(),
        totalDiscountGiven: 0,
        redemptions: [],
        activity: [
          {
            id: `${id}-ACT-1`,
            date: todayIso(),
            action: "Created",
            note: `Offer created for ${base.plan}.`,
            by: "Admin",
          },
        ],
      });
      toast.success(`Offer ${base.code} created`);
    }
    setFormOpen(false);
  };

  const duplicate = (o: Offer) => {
    const id = `OFR-${1001 + rows.length + Math.floor(Math.random() * 90)}`;
    const code = generateOfferCode(rows.map((r) => r.code));
    add({
      ...o,
      id,
      code,
      name: `${o.name} (Copy)`,
      status: "Draft",
      usedCount: 0,
      totalDiscountGiven: 0,
      redemptions: [],
      createdDate: todayIso(),
      activity: [
        {
          id: `${id}-ACT-1`,
          date: todayIso(),
          action: "Duplicated",
          note: `Copied from ${o.code}.`,
          by: "Admin",
        },
      ],
    });
    toast.success(`Duplicated as ${code}`);
  };

  const setStatusFor = (o: Offer, next: OfferStatus, verb: string) => {
    update(o.id, {
      status: next,
      activity: [
        {
          id: `${o.id}-ACT-${o.activity.length + 1}`,
          date: todayIso(),
          action: verb,
          note: `Status changed to ${next}.`,
          by: "Admin",
        },
        ...o.activity,
      ],
    });
    toast.success(`${o.code} ${verb.toLowerCase()}`);
  };

  const askActivate = (o: Offer) =>
    setConfirm({
      title: "Activate this offer?",
      body: `${o.name} (${o.code}) will become redeemable within its validity period.`,
      run: () => setStatusFor(o, daysUntil(o.startDate) > 0 ? "Scheduled" : "Active", "Activated"),
    });
  const askDeactivate = (o: Offer) =>
    setConfirm({
      title: "Deactivate this offer?",
      body: `${o.name} (${o.code}) will move to Draft and stop accepting redemptions.`,
      run: () => setStatusFor(o, "Draft", "Deactivated"),
    });
  const askPause = (o: Offer) =>
    setConfirm({
      title: "Pause this offer?",
      body: `${o.name} (${o.code}) will be paused and can be resumed later.`,
      run: () => setStatusFor(o, "Paused", "Paused"),
    });
  const askDelete = (o: Offer) =>
    setConfirm({
      title: "Delete this offer?",
      body: `${o.name} (${o.code}) and its ${o.redemptions.length} redemption records will be removed. This cannot be undone.`,
      run: () => {
        remove(o.id);
        toast.success(`${o.code} deleted`);
      },
    });

  /* -------------------------------- columns ------------------------------- */

  const columns: CommissionColumn<Offer>[] = [
    { key: "id", label: "Offer ID", render: (o) => <Mono>{o.id}</Mono> },
    {
      key: "name",
      label: "Offer Name",
      render: (o) => (
        <div>
          <div className="font-medium">{o.name}</div>
          <div className="text-[11px] text-muted-foreground font-mono">{o.code}</div>
        </div>
      ),
    },
    { key: "type", label: "Offer Type" },
    { key: "plan", label: "Applicable Plan" },
    {
      key: "discountValue",
      label: "Discount",
      value: (o) => o.discountValue,
      render: (o) => discountLabel(o),
    },
    { key: "startDate", label: "Start Date" },
    { key: "endDate", label: "End Date" },
    { key: "usageLimit", label: "Usage Limit", value: (o) => o.usageLimit },
    {
      key: "usedCount",
      label: "Used",
      value: (o) => o.usedCount,
      render: (o) => <UsageBar offer={o} />,
    },
    { key: "status", label: "Status", render: (o) => <StatusPill value={o.status} /> },
  ];

  const exportRow = (o: Offer) => ({
    "Offer ID": o.id,
    "Offer Name": o.name,
    "Offer Code": o.code,
    "Offer Type": o.type,
    "Applicable Plan": o.plan,
    "Customer Type": o.customerType,
    Dealer: o.dealer,
    Discount: discountLabel(o),
    "Min Purchase": o.minPurchase,
    "Max Discount": o.maxDiscount,
    "Start Date": o.startDate,
    "End Date": o.endDate,
    "Usage Limit": o.usageLimit,
    Used: o.usedCount,
    "Per Customer Limit": o.perCustomerLimit,
    Status: o.status,
    Branch: o.branch,
  });

  const actions = (o: Offer) => (
    <>
      <Button
        size="icon"
        variant="ghost"
        className="rounded-full h-8 w-8"
        title="View"
        onClick={() => setViewing(o)}
      >
        <Eye className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="rounded-full h-8 w-8"
        title="Edit"
        onClick={() => openEdit(o)}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="rounded-full h-8 w-8"
        title="Duplicate"
        onClick={() => duplicate(o)}
      >
        <Copy className="h-4 w-4" />
      </Button>
      {o.status !== "Active" && o.status !== "Scheduled" && (
        <Button
          size="icon"
          variant="ghost"
          className="rounded-full h-8 w-8 text-success"
          title="Activate"
          onClick={() => askActivate(o)}
        >
          <PlayCircle className="h-4 w-4" />
        </Button>
      )}
      {(o.status === "Active" || o.status === "Scheduled") && (
        <>
          <Button
            size="icon"
            variant="ghost"
            className="rounded-full h-8 w-8 text-warning"
            title="Pause"
            onClick={() => askPause(o)}
          >
            <PauseCircle className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="rounded-full h-8 w-8"
            title="Deactivate"
            onClick={() => askDeactivate(o)}
          >
            <Timer className="h-4 w-4" />
          </Button>
        </>
      )}
      <Button
        size="icon"
        variant="ghost"
        className="rounded-full h-8 w-8 text-destructive"
        title="Delete"
        onClick={() => askDelete(o)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </>
  );

  const filterBar = (
    <>
      <FilterSelect
        label="All statuses"
        value={status}
        options={OFFER_STATUSES}
        onChange={setStatus}
      />
      <FilterSelect
        label="All types"
        value={type}
        options={OFFER_TYPES}
        onChange={setType}
        width="w-56"
      />
      <FilterSelect label="All plans" value={plan} options={OFFER_PLANS} onChange={setPlan} />
      <FilterSelect
        label="All customer types"
        value={custType}
        options={CUSTOMER_TYPES}
        onChange={setCustType}
        width="w-56"
      />
      <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} label="Validity" />
    </>
  );

  const table = (rowsIn: Offer[], empty: string) => (
    <CommissionTable
      columns={columns}
      rows={rowsIn}
      actions={actions}
      filters={filterBar}
      exportName="offers"
      exportRow={exportRow}
      searchPlaceholder="Search by offer name or code…"
      empty={empty}
    />
  );

  const analytics = useMemo(() => {
    const mostUsed = [...offers].sort((a, b) => b.usedCount - a.usedCount).slice(0, 6);
    const nearExpiry = offers
      .filter((o) => isNearExpiry(o) && o.status !== "Expired")
      .sort((a, b) => daysUntil(a.endDate) - daysUntil(b.endDate));
    return {
      mostUsed,
      nearExpiry,
      totalRedemptions: offers.reduce((s, o) => s + o.usedCount, 0),
      remaining: offers.reduce((s, o) => s + remainingUsage(o), 0),
      discountGiven: offers.reduce((s, o) => s + o.totalDiscountGiven, 0),
    };
  }, [offers]);

  return (
    <AdminPage
      title="Offer Management"
      subtitle="Create, schedule and track discounts, dealer deals and promotional campaigns."
      kpis={kpis}
      actions={
        <Button className="rounded-full gap-1.5" onClick={openNew}>
          <Tag className="h-4 w-4" /> New Offer
        </Button>
      }
    >
      <AdminTabs
        tabs={[
          {
            value: "all",
            label: "All Offers",
            icon: Tag,
            content: table(filtered, "No offers match these filters"),
          },
          {
            value: "active",
            label: "Active",
            icon: PlayCircle,
            content: table(
              filtered.filter((o) => o.status === "Active"),
              "No active offers",
            ),
          },
          {
            value: "scheduled",
            label: "Scheduled",
            icon: Timer,
            content: table(
              filtered.filter((o) => o.status === "Scheduled"),
              "No scheduled offers",
            ),
          },
          {
            value: "limit",
            label: "Reaching Limit",
            icon: BadgePercent,
            content: (
              <div className="space-y-4">
                <SectionCard
                  title="Offers reaching their usage limit"
                  description={`Offers above ${LIMIT_WARNING_PCT}% of their configured usage limit.`}
                >
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {offers.filter(isReachingLimit).length === 0 && (
                      <div className="text-sm text-muted-foreground">
                        No offers are close to their limit.
                      </div>
                    )}
                    {offers.filter(isReachingLimit).map((o) => (
                      <div
                        key={o.id}
                        className="rounded-2xl border border-warning/40 bg-warning/5 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-medium text-sm">{o.name}</div>
                          <StatusPill value={o.status} />
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                          {o.code}
                        </div>
                        <div className="mt-3">
                          <UsageBar offer={o} />
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          {remainingUsage(o)} redemptions remaining · ends {o.endDate}
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>
                {table(filtered.filter(isReachingLimit), "No offers reaching their limit")}
              </div>
            ),
          },
          {
            value: "expired",
            label: "Expired",
            icon: Timer,
            content: table(
              filtered.filter((o) => o.status === "Expired" || o.status === "Exhausted"),
              "No expired or exhausted offers",
            ),
          },
          {
            value: "analytics",
            label: "Analytics",
            icon: TrendingUp,
            content: (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <SectionCard title="Total redemptions">
                    <div className="text-3xl font-extrabold">
                      {analytics.totalRedemptions.toLocaleString("en-IN")}
                    </div>
                  </SectionCard>
                  <SectionCard title="Remaining usage">
                    <div className="text-3xl font-extrabold">
                      {analytics.remaining.toLocaleString("en-IN")}
                    </div>
                  </SectionCard>
                  <SectionCard title="Total discount given">
                    <div className="text-3xl font-extrabold">{inr(analytics.discountGiven)}</div>
                  </SectionCard>
                </div>
                <div className="grid lg:grid-cols-2 gap-4">
                  <SectionCard title="Most used offers" description="Ranked by redemption count.">
                    <div className="space-y-3">
                      {analytics.mostUsed.map((o) => (
                        <div key={o.id} className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{o.name}</div>
                            <div className="mt-1 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${usagePct(o)}%` }}
                              />
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground whitespace-nowrap">
                            {o.usedCount} / {o.usageLimit}
                          </div>
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                  <SectionCard
                    title="Offers nearing expiry"
                    description={`Ending within ${NEAR_EXPIRY_DAYS} days.`}
                  >
                    <div className="space-y-2">
                      {analytics.nearExpiry.length === 0 && (
                        <div className="text-sm text-muted-foreground">Nothing expiring soon.</div>
                      )}
                      {analytics.nearExpiry.map((o) => (
                        <div
                          key={o.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2"
                        >
                          <div>
                            <div className="text-sm font-medium">{o.name}</div>
                            <div className="text-[11px] text-muted-foreground">
                              Ends {o.endDate}
                            </div>
                          </div>
                          <span className="text-xs font-medium text-warning">
                            {daysUntil(o.endDate)} day(s) left
                          </span>
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                </div>
              </div>
            ),
          },
        ]}
      />

      {/* ------------------------------ form dialog ---------------------------- */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.code}` : "New Offer"}</DialogTitle>
          </DialogHeader>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Offer Name">
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Festive Season Discount"
              />
            </Field>
            <Field label="Offer Code">
              <div className="flex gap-2">
                <Input
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  className="font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl whitespace-nowrap"
                  onClick={() =>
                    setDraft({ ...draft, code: generateOfferCode(rows.map((r) => r.code)) })
                  }
                >
                  Generate
                </Button>
              </div>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description">
                <Textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Short internal description of this campaign"
                />
              </Field>
            </div>
            <Field label="Offer Type">
              <Select
                value={draft.type}
                onValueChange={(v) => setDraft({ ...draft, type: v as OfferType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFER_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Discount Type">
              <Select
                value={draft.discountType}
                onValueChange={(v) => setDraft({ ...draft, discountType: v as DiscountType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DISCOUNT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              label={
                draft.discountType === "Percentage" ? "Discount Value (%)" : "Discount Value (₹)"
              }
            >
              <Input
                type="number"
                min={0}
                value={draft.discountValue}
                onChange={(e) => setDraft({ ...draft, discountValue: e.target.value })}
              />
            </Field>
            <Field label="Maximum Discount (₹)">
              <Input
                type="number"
                min={0}
                value={draft.maxDiscount}
                onChange={(e) => setDraft({ ...draft, maxDiscount: e.target.value })}
              />
            </Field>
            <Field label="Applicable Plan">
              <Select value={draft.plan} onValueChange={(v) => setDraft({ ...draft, plan: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFER_PLANS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Applicable Customer Type">
              <Select
                value={draft.customerType}
                onValueChange={(v) => setDraft({ ...draft, customerType: v as CustomerType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CUSTOMER_TYPES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Applicable Dealer">
              <Select value={draft.dealer} onValueChange={(v) => setDraft({ ...draft, dealer: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFER_DEALERS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Branch">
              <Select value={draft.branch} onValueChange={(v) => setDraft({ ...draft, branch: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFER_BRANCHES.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Minimum Purchase Value (₹)">
              <Input
                type="number"
                min={0}
                value={draft.minPurchase}
                onChange={(e) => setDraft({ ...draft, minPurchase: e.target.value })}
              />
            </Field>
            <Field label="Start Date">
              <Input
                type="date"
                value={draft.startDate}
                onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              />
            </Field>
            <Field label="End Date">
              <Input
                type="date"
                value={draft.endDate}
                onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              />
            </Field>
            <Field label="Total Usage Limit">
              <Input
                type="number"
                min={1}
                value={draft.usageLimit}
                onChange={(e) => setDraft({ ...draft, usageLimit: e.target.value })}
              />
            </Field>
            <Field label="Per Customer Limit">
              <Input
                type="number"
                min={1}
                value={draft.perCustomerLimit}
                onChange={(e) => setDraft({ ...draft, perCustomerLimit: e.target.value })}
              />
            </Field>
            <Field label="Per Dealer Limit">
              <Input
                type="number"
                min={1}
                value={draft.perDealerLimit}
                onChange={(e) => setDraft({ ...draft, perDealerLimit: e.target.value })}
              />
            </Field>
            <Field label="Status">
              <Select
                value={draft.status}
                onValueChange={(v) => setDraft({ ...draft, status: v as OfferStatus })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFER_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <div className="sm:col-span-2 space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Offer Targeting</div>
              <div className="flex flex-wrap gap-2">
                {OFFER_TARGETS.map((t) => {
                  const on = draft.targets.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          targets: on
                            ? draft.targets.filter((x) => x !== t)
                            : [...draft.targets, t],
                        })
                      }
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${on ? "bg-primary text-primary-foreground border-transparent" : "bg-muted/50 border-border/60 hover:bg-muted"}`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Specific Products</div>
              <div className="flex flex-wrap gap-2">
                {OFFER_PRODUCTS.map((p) => {
                  const on = draft.products.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          products: on
                            ? draft.products.filter((x) => x !== p)
                            : [...draft.products, p],
                        })
                      }
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${on ? "bg-primary text-primary-foreground border-transparent" : "bg-muted/50 border-border/60 hover:bg-muted"}`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button className="rounded-full" onClick={save}>
              {editing ? "Save changes" : "Create offer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ------------------------------ details sheet -------------------------- */}
      <Sheet open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          {viewing && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  {viewing.name} <StatusPill value={viewing.status} />
                </SheetTitle>
                <SheetDescription>
                  {viewing.description || "No description provided."}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-5 space-y-4">
                <SectionCard title="Offer information">
                  <Row label="Offer ID" value={<Mono>{viewing.id}</Mono>} />
                  <Row label="Offer Code" value={<Mono>{viewing.code}</Mono>} />
                  <Row label="Offer Type" value={viewing.type} />
                  <Row label="Branch" value={viewing.branch} />
                  <Row label="Created" value={viewing.createdDate} />
                </SectionCard>

                <SectionCard title="Discount details">
                  <Row label="Discount Type" value={viewing.discountType} />
                  <Row label="Discount" value={discountLabel(viewing)} />
                  <Row label="Minimum Purchase" value={inr(viewing.minPurchase)} />
                  <Row label="Maximum Discount" value={inr(viewing.maxDiscount)} />
                  <Row label="Applicable Plan" value={viewing.plan} />
                </SectionCard>

                <SectionCard title="Validity">
                  <Row label="Start Date" value={viewing.startDate} />
                  <Row label="End Date" value={viewing.endDate} />
                  <Row
                    label="Days remaining"
                    value={
                      daysUntil(viewing.endDate) < 0
                        ? "Expired"
                        : `${daysUntil(viewing.endDate)} day(s)`
                    }
                  />
                </SectionCard>

                <SectionCard title="Usage limits & current usage">
                  <Row label="Total Usage Limit" value={viewing.usageLimit} />
                  <Row label="Per Customer Limit" value={viewing.perCustomerLimit} />
                  <Row label="Per Dealer Limit" value={viewing.perDealerLimit} />
                  <Row label="Used" value={`${viewing.usedCount} / ${viewing.usageLimit}`} />
                  <Row label="Remaining" value={remainingUsage(viewing)} />
                  <Row label="Total discount given" value={inr(viewing.totalDiscountGiven)} />
                  <div className="pt-3">
                    <UsageBar offer={viewing} />
                  </div>
                </SectionCard>

                <SectionCard title="Applicable customers & dealers">
                  <Row label="Customer Type" value={viewing.customerType} />
                  <Row label="Dealer" value={viewing.dealer} />
                  <Row label="Targets" value={viewing.targets.join(", ") || "—"} />
                  <Row label="Products" value={viewing.products.join(", ") || "All products"} />
                </SectionCard>

                <SectionCard
                  title="Recent redemptions"
                  description={`${viewing.redemptions.length} of ${viewing.usedCount} shown.`}
                >
                  {viewing.redemptions.length === 0 && (
                    <div className="text-sm text-muted-foreground">
                      No redemptions recorded yet.
                    </div>
                  )}
                  {viewing.redemptions.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 text-sm border-b border-border/60 py-2 last:border-0"
                    >
                      <div>
                        <div className="font-medium">{r.customer}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {r.invoice} · {r.date}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{inr(r.discount)}</div>
                        <div className="text-[11px] text-muted-foreground">
                          on {inr(r.orderValue)}
                        </div>
                      </div>
                    </div>
                  ))}
                </SectionCard>

                <SectionCard title="Activity history">
                  {viewing.activity.map((a) => (
                    <div
                      key={a.id}
                      className="flex gap-3 py-2 border-b border-border/60 last:border-0"
                    >
                      <span className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                      <div>
                        <div className="text-sm font-medium">
                          {a.action}{" "}
                          <span className="text-xs text-muted-foreground font-normal">
                            · {a.date} · {a.by}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">{a.note}</div>
                      </div>
                    </div>
                  ))}
                </SectionCard>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ----------------------------- confirmation ---------------------------- */}
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full"
              onClick={() => {
                confirm?.run();
                setConfirm(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  );
}
