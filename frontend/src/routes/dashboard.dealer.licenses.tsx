/**
 * Dealer Licenses — /dashboard/dealer/licenses
 *
 * License keys issued to the dealer's customers. A license is stored on the
 * customer (license key, plan, subscription start/expiry), so generating,
 * editing and renewing update the customer through
 * PUT /api/dealers/:dealerId/customers/:id. Keys are unique across all dealers.
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tariffPlans } from "@/lib/dealer-portal-data";
import { generateDealerLicenseKey } from "@/lib/dealer-store";
import {
  dateLabel,
  isoDate,
  useDealerCustomerRecords,
  useUpdateDealerCustomer,
} from "@/lib/dealer-api";

export const Route = createFileRoute("/dashboard/dealer/licenses")({
  head: () => ({
    meta: [
      { title: "Dealer Licenses — GoBill ERP" },
      {
        name: "description",
        content: "License keys issued to your customers, with validity and status.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerLicensesPage,
});

const PLANS = tariffPlans.map((p) => p.name);

const today = () => isoDate(new Date().toISOString());
const inOneYear = (from: string) => {
  const d = new Date(`${from}T00:00:00`);
  d.setFullYear(d.getFullYear() + 1);
  return isoDate(d.toISOString());
};

function DealerLicensesPage() {
  const { rows: customers, isLoading, error } = useDealerCustomerRecords();
  const update = useUpdateDealerCustomer();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // A license is a customer with a key.
  const licensed = useMemo(() => customers.filter((c) => c.licenseKey), [customers]);
  const unlicensed = useMemo(() => customers.filter((c) => !c.licenseKey), [customers]);
  const editing = licensed.find((c) => c.id === editingId) ?? null;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return licensed.filter((l) => {
      const matchesTerm =
        !term ||
        [l.name, l.licenseKey, l.plan, l.code, l.licenseStatus]
          .join(" ")
          .toLowerCase()
          .includes(term);
      const matchesStatus =
        status === "all" || l.licenseStatus.toLowerCase().replace(/\s+/g, "-") === status;
      return matchesTerm && matchesStatus;
    });
  }, [licensed, q, status]);

  const counts = {
    active: licensed.filter((l) => l.licenseStatus === "Active").length,
    expiring: licensed.filter((l) => l.licenseStatus === "Expiring Soon").length,
    expired: licensed.filter((l) => l.licenseStatus === "Expired").length,
  };

  const fields: FieldDef[] = [
    {
      name: "customer",
      label: "Customer",
      type: "select",
      required: true,
      options: (editing ? [editing] : unlicensed).map((c) => ({
        label: `${c.name} (${c.code})`,
        value: c.id,
      })),
    },
    {
      name: "plan",
      label: "Plan",
      type: "select",
      required: true,
      options: PLANS.map((p) => ({ label: p, value: p })),
    },
    { name: "activated", label: "Activation Date", type: "date", required: true },
    { name: "expiry", label: "Expiry Date", type: "date", required: true },
    {
      name: "key",
      label: "License Key (generated if blank)",
      type: "text",
      placeholder: "GB-PRE-2026-0000-AB12",
    },
  ];

  const save = (
    id: string,
    fields: Parameters<typeof update.mutate>[0]["fields"],
    success: string,
  ) =>
    new Promise<boolean>((resolve) => {
      update.mutate(
        { id, fields },
        {
          onSuccess: () => {
            toast.success(success);
            resolve(true);
          },
          onError: (e) => {
            toast.error(e.message || "Could not save the license");
            resolve(false);
          },
        },
      );
    });

  const handleSubmit = async (values: Record<string, unknown>) => {
    const customerId = String(values.customer ?? "");
    const plan = String(values.plan ?? "").trim();
    const activated = String(values.activated ?? "");
    const expiry = String(values.expiry ?? "");
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return toast.error("Select a customer");
    if (!plan) return toast.error("Select a plan");
    if (!activated || !expiry) return toast.error("Choose activation and expiry dates");
    if (expiry <= activated) return toast.error("Expiry date must be after the activation date");

    const typedKey = String(values.key ?? "")
      .trim()
      .toUpperCase();
    const otherKeys = licensed.filter((l) => l.id !== customerId).map((l) => l.licenseKey);
    if (typedKey && otherKeys.some((k) => k.toUpperCase() === typedKey))
      return toast.error("That license key is already issued");
    // The server also rejects a key used by another dealer's customer.
    const key = typedKey || editing?.licenseKey || generateDealerLicenseKey(plan, otherKeys);

    const ok = await save(
      customerId,
      {
        tariff_plan: plan,
        license_key: key,
        subscription_start: activated,
        subscription_expiry: expiry,
        license_status: "Active",
        subscription_status: "Active",
      },
      editing
        ? `License for ${customer.name} updated`
        : `License generated for ${customer.name} · ${key}`,
    );
    if (ok) {
      setOpen(false);
      setEditingId(null);
    }
  };

  const renew = (id: string) => {
    const l = licensed.find((x) => x.id === id);
    if (!l) return;
    const from =
      l.subscriptionExpiry && l.subscriptionExpiry > today() ? l.subscriptionExpiry : today();
    const expiry = inOneYear(from);
    void save(
      id,
      { subscription_expiry: expiry, license_status: "Active", subscription_status: "Active" },
      `${l.name} renewed till ${dateLabel(expiry)}`,
    );
  };

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Licenses" subtitle="Could not load your licenses" />
        <DataCard className="p-6 text-sm text-muted-foreground">{error}</DataCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Licenses"
        subtitle="License keys issued to your customers."
        onNew={() => {
          if (!unlicensed.length) {
            toast.info(
              customers.length
                ? "Every customer already has a license. Renew or edit one below."
                : "Add a customer first.",
            );
            return;
          }
          setEditingId(null);
          setOpen(true);
        }}
        newLabel="Generate License"
        exportRows={() =>
          filtered.map((l) => ({
            Customer: l.name,
            "Customer ID": l.code,
            Key: l.licenseKey,
            Plan: l.plan,
            Activated: dateLabel(l.subscriptionStart),
            Expiry: dateLabel(l.subscriptionExpiry),
            Status: l.licenseStatus,
          }))
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Licenses" value={String(licensed.length)} i={0} />
        <KpiCard label="Active" value={String(counts.active)} i={1} />
        <KpiCard label="Expiring Soon" value={String(counts.expiring)} trend="down" i={2} />
        <KpiCard label="Expired" value={String(counts.expired)} trend="down" i={3} />
      </div>
      <DataCard className="p-5 space-y-4">
        <TableToolbar
          placeholder="Search licenses"
          value={q}
          onChange={setQ}
          filters={[
            { label: "All statuses", value: "all" },
            { label: "Active", value: "active" },
            { label: "Expiring Soon", value: "expiring-soon" },
            { label: "Expired", value: "expired" },
          ]}
          filterValue={status}
          onFilterChange={setStatus}
        />
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Activated</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-medium">
                    {l.name}
                    <div className="text-xs text-muted-foreground">{l.code}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{l.licenseKey}</TableCell>
                  <TableCell>{l.plan || "—"}</TableCell>
                  <TableCell>{dateLabel(l.subscriptionStart)}</TableCell>
                  <TableCell>{dateLabel(l.subscriptionExpiry)}</TableCell>
                  <TableCell>
                    <StatusBadge status={l.licenseStatus} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Copy license key"
                      onClick={() => {
                        void navigator.clipboard?.writeText(l.licenseKey);
                        toast.success("License key copied");
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        setEditingId(l.id);
                        setOpen(true);
                      }}
                    >
                      View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full"
                      disabled={update.isPending}
                      onClick={() => renew(l.id)}
                    >
                      Renew
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-sm text-muted-foreground py-10"
                  >
                    {isLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading…
                      </span>
                    ) : licensed.length ? (
                      "No licenses match your search."
                    ) : (
                      "No licenses issued yet."
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DataCard>

      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditingId(null);
        }}
        title={editing ? `License · ${editing.name}` : "Generate License"}
        fields={fields}
        submitting={update.isPending}
        initial={
          editing
            ? {
                customer: editing.id,
                plan: editing.plan || "GoBill Standard",
                activated: editing.subscriptionStart || today(),
                expiry: editing.subscriptionExpiry || inOneYear(today()),
                key: editing.licenseKey,
              }
            : {
                customer: unlicensed[0]?.id ?? "",
                plan: "GoBill Standard",
                activated: today(),
                expiry: inOneYear(today()),
              }
        }
        onSubmit={async (v) => {
          await handleSubmit(v);
        }}
      />
    </div>
  );
}
