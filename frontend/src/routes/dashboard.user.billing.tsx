import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Search, Lock } from "lucide-react";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { inr } from "@/lib/user-reports-data";
import {
  BILL_STATUSES,
  BILL_TYPES,
  billTotal,
  moduleEnabled,
  nextBillId,
  todayISO,
  useUserBills,
  type BillDoc,
  type BillStatus,
  type BillType,
} from "@/lib/user-business-store";

export const Route = createFileRoute("/dashboard/user/billing")({
  head: () => ({
    meta: [
      { title: "Billing / Invoicing — GoBill ERP" },
      {
        name: "description",
        content: "Create GST and non-GST invoices, estimates, delivery challans and credit notes.",
      },
      { property: "og:title", content: "Billing / Invoicing — GoBill ERP" },
      { property: "og:description", content: "Your company's billing documents in GoBill ERP." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: BillingPage,
});

const fields: FieldDef[] = [
  {
    name: "type",
    label: "Document type",
    type: "select",
    required: true,
    options: BILL_TYPES.map((t) => ({ label: t, value: t })),
  },
  { name: "party", label: "Customer / Party", type: "text", required: true },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "taxable", label: "Taxable amount (₹)", type: "number", required: true, step: "0.01" },
  {
    name: "gstRate",
    label: "GST rate (%)",
    type: "select",
    options: ["0", "5", "12", "18", "28"].map((v) => ({ label: `${v}%`, value: v })),
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    required: true,
    options: BILL_STATUSES.map((s) => ({ label: s, value: s })),
  },
  { name: "notes", label: "Notes", type: "textarea" },
];

function BillingPage() {
  const { rows, add, update } = useUserBills();
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | BillType>("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BillDoc | null>(null);

  const list = useMemo(
    () =>
      rows.filter(
        (r) =>
          (type === "all" || r.type === type) &&
          `${r.id} ${r.party} ${r.status}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [rows, q, type],
  );

  if (!moduleEnabled("Billing & Invoicing")) return <Locked name="Billing & Invoicing" />;

  const count = (t: BillType) => rows.filter((r) => r.type === t).length;
  const invoiced = rows
    .filter((r) => r.type.includes("Invoice") && r.status !== "Cancelled")
    .reduce((n, r) => n + billTotal(r), 0);

  const submit = (v: Record<string, unknown>) => {
    const t = (v.type as BillType) ?? "GST Invoice";
    const taxable = Number(v.taxable);
    const party = String(v.party ?? "").trim();
    if (!party) return toast.error("Customer / Party is required");
    if (!Number.isFinite(taxable) || taxable <= 0) return toast.error("Enter a valid amount");
    const gstRate =
      t === "Non-GST Invoice" || t === "Delivery Challan" ? 0 : Number(v.gstRate ?? 18);
    const rec = {
      type: t,
      party,
      date: String(v.date || todayISO()),
      taxable,
      gstRate,
      status: (v.status as BillStatus) ?? "Draft",
      notes: String(v.notes ?? ""),
    };
    if (editing) {
      update(editing.id, rec);
      toast.success(`${editing.id} updated`);
    } else {
      const id = nextBillId(t, rows);
      add({ id, ...rec });
      toast.success(`${t} ${id} created`);
    }
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing / Invoicing"
        subtitle="GST & non-GST invoices, estimates, delivery challans and credit notes for your company."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="rounded-full gap-1.5 h-10 bg-gradient-primary text-primary-foreground shadow-glow"
          >
            <Plus className="h-4 w-4" />
            New Document
          </Button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard label="Invoiced (incl. GST)" value={inr(invoiced)} i={0} />
        <KpiCard
          label="Invoices"
          value={String(count("GST Invoice") + count("Non-GST Invoice"))}
          i={1}
        />
        <KpiCard label="Estimates" value={String(count("Estimate"))} i={2} />
        <KpiCard label="Delivery Challans" value={String(count("Delivery Challan"))} i={3} />
        <KpiCard label="Credit Notes" value={String(count("Credit Note"))} i={4} />
      </div>
      <DataCard>
        <div className="p-4 flex flex-wrap gap-2 border-b">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search number, party or status"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All documents</SelectItem>
              {BILL_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No.</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Party</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Taxable</TableHead>
              <TableHead className="text-right">GST</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                  No documents found.
                </TableCell>
              </TableRow>
            )}
            {list.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.id}</TableCell>
                <TableCell>{r.type}</TableCell>
                <TableCell>{r.party}</TableCell>
                <TableCell>{r.date}</TableCell>
                <TableCell className="text-right">{inr(r.taxable)}</TableCell>
                <TableCell className="text-right">{r.gstRate}%</TableCell>
                <TableCell className="text-right font-semibold">{inr(billTotal(r))}</TableCell>
                <TableCell>
                  <Select
                    value={r.status}
                    onValueChange={(v) => {
                      update(r.id, { status: v as BillStatus });
                      toast.success(`${r.id} marked ${v}`);
                    }}
                  >
                    <SelectTrigger className="h-8 w-[120px] border-0 bg-transparent p-0">
                      <StatusBadge status={r.status} />
                    </SelectTrigger>
                    <SelectContent>
                      {BILL_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Edit ${editing.id}` : "New billing document"}
        fields={fields}
        initial={
          editing
            ? { ...editing, gstRate: String(editing.gstRate) }
            : { type: "GST Invoice", date: todayISO(), gstRate: "18", status: "Draft" }
        }
        onSubmit={(v) => {
          submit(v);
        }}
      />
    </div>
  );
}

export function Locked({ name }: { name: string }) {
  return (
    <DataCard className="p-10 text-center">
      <Lock className="h-8 w-8 mx-auto text-muted-foreground" />
      <div className="font-semibold mt-3">{name} is not included in your plan</div>
      <div className="text-sm text-muted-foreground mt-1">
        Upgrade from Subscription & Plan to enable this module.
      </div>
    </DataCard>
  );
}
