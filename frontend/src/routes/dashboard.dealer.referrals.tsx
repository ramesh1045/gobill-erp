import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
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
import { toast } from "sonner";
import { inr, type DealerReferral } from "@/lib/dealer-dashboard-data";
import {
  dealerDateLabel,
  fromDateInput,
  nextDealerId,
  toDateInput,
  useDealerReferrals,
} from "@/lib/dealer-store";

export const Route = createFileRoute("/dashboard/dealer/referrals")({
  head: () => ({
    meta: [
      { title: "Dealer Referrals — GoBill ERP" },
      { name: "description", content: "Referral partners linked to your dealer account." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerReferralsPage,
});

const fields: FieldDef[] = [
  {
    name: "name",
    label: "Referral Partner",
    type: "text",
    required: true,
    placeholder: "Anup Desai",
  },
  { name: "code", label: "Referral Code", type: "text", required: true, placeholder: "REF-AND21" },
  { name: "customers", label: "Referred Customers", type: "number", step: "1" },
  { name: "commission", label: "Referral Commission (₹)", type: "number", step: "1" },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: [
      { label: "Active", value: "Active" },
      { label: "Inactive", value: "Inactive" },
    ],
  },
  { name: "joined", label: "Joined On", type: "date", required: true },
];

function DealerReferralsPage() {
  const { rows, add, update } = useDealerReferrals();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DealerReferral | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesTerm =
        !term || [r.id, r.name, r.code, r.status].join(" ").toLowerCase().includes(term);
      const matchesStatus = status === "all" || r.status.toLowerCase() === status;
      return matchesTerm && matchesStatus;
    });
  }, [rows, q, status]);

  const active = rows.filter((r) => r.status === "Active").length;
  const customers = rows.reduce((s, r) => s + r.customers, 0);
  const commission = rows.reduce((s, r) => s + r.commission, 0);

  const handleSubmit = (values: Record<string, unknown>) => {
    const name = String(values.name ?? "").trim();
    const code = String(values.code ?? "")
      .trim()
      .toUpperCase();
    const customersCount = Math.max(0, Number(values.customers ?? 0) || 0);
    const commissionAmt = Math.max(0, Number(values.commission ?? 0) || 0);
    const rowStatus = String(values.status ?? "Active") as DealerReferral["status"];

    if (!name) return toast.error("Enter the referral partner name");
    if (!code) return toast.error("Enter a referral code");
    if (rows.some((r) => r.code.toUpperCase() === code && r.id !== editing?.id)) {
      return toast.error(`Referral code ${code} is already in use`);
    }
    const joined = values.joined ? fromDateInput(String(values.joined)) : dealerDateLabel();

    if (editing) {
      update(editing.id, {
        name,
        code,
        customers: customersCount,
        commission: commissionAmt,
        status: rowStatus,
        joined,
      });
      toast.success(`${name} updated`);
    } else {
      add({
        id: nextDealerId("RF", rows),
        name,
        code,
        customers: customersCount,
        commission: commissionAmt,
        status: rowStatus,
        joined,
      });
      toast.success(`Referral partner ${name} added`);
    }
    setOpen(false);
    setEditing(null);
  };

  const toggleStatus = (r: DealerReferral) => {
    const next: DealerReferral["status"] = r.status === "Active" ? "Inactive" : "Active";
    update(r.id, { status: next });
    toast.success(`${r.name} marked ${next}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referrals"
        subtitle="Referral partners and the business they bring in."
        onNew={() => {
          setEditing(null);
          setOpen(true);
        }}
        newLabel="New Referral"
        exportRows={() =>
          filtered.map((r) => ({
            Referral: r.name,
            ID: r.id,
            Code: r.code,
            Customers: r.customers,
            Commission: r.commission,
            Status: r.status,
            Joined: r.joined,
          }))
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Referrals" value={String(rows.length)} i={0} />
        <KpiCard label="Active Referrals" value={String(active)} i={1} />
        <KpiCard label="Referred Customers" value={String(customers)} i={2} />
        <KpiCard label="Referral Commission" value={inr(commission)} i={3} />
      </div>
      <DataCard className="p-5">
        <TableToolbar
          placeholder="Search referral, code or status"
          value={q}
          onChange={setQ}
          filters={[
            { label: "All statuses", value: "all" },
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]}
          filterValue={status}
          onFilterChange={setStatus}
        />
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Referral</TableHead>
                <TableHead>Code</TableHead>
                <TableHead className="text-right">Customers</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    {r.name}
                    <div className="text-xs text-muted-foreground">{r.id}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{r.code}</TableCell>
                  <TableCell className="text-right">{r.customers}</TableCell>
                  <TableCell className="text-right">{inr(r.commission)}</TableCell>
                  <TableCell>
                    <StatusBadge status={r.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{r.joined}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        setEditing(r);
                        setOpen(true);
                      }}
                    >
                      View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full"
                      onClick={() => toggleStatus(r)}
                    >
                      {r.status === "Active" ? "Deactivate" : "Activate"}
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
                    No referral partners match your search.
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
          if (!o) setEditing(null);
        }}
        title={editing ? `Referral ${editing.id}` : "New Referral Partner"}
        fields={fields}
        initial={
          editing
            ? { ...editing, joined: toDateInput(editing.joined) }
            : {
                status: "Active",
                customers: 0,
                commission: 0,
                joined: toDateInput(dealerDateLabel()),
              }
        }
        onSubmit={(v) => {
          handleSubmit(v);
        }}
      />
    </div>
  );
}
