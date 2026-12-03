import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  RefreshCcw,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { AdminPage, AdminTabs, Mono, Pill, SectionCard } from "@/components/admin/parts";
import {
  CommissionTable,
  DateRange,
  FilterSelect,
  type CommissionColumn,
} from "@/components/admin/commission-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { DataCard } from "@/components/app/parts";
import { inr, today, uid, useCollection } from "@/lib/admin-store";
import {
  BANKS,
  BRANCHES,
  maskAccount,
  seedAccounts,
  seedPayouts,
  seedTransfers,
  type BankAccount,
  type BeneficiaryType,
  type Payout,
  type Transfer,
} from "@/lib/bank-data";

export const Route = createFileRoute("/app/admin/banking")({
  head: () => ({
    meta: [
      { title: "Bank Accounts & Transfers — GoBill ERP" },
      {
        name: "description",
        content:
          "Track beneficiary bank accounts, KYC verification, transfers and payouts from one admin console.",
      },
      { property: "og:title", content: "Bank Accounts & Transfers — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Track beneficiary bank accounts, KYC verification, transfers and payouts from one admin console.",
      },
    ],
  }),
  component: BankingPage,
});

const BENEFICIARY_TYPES: BeneficiaryType[] = ["Dealer", "Referral", "Staff"];

/* ------------------------------- confirmation ---------------------------- */

function useConfirm() {
  const [state, setState] = useState<{ title: string; body: string; action: () => void } | null>(
    null,
  );
  const node = (
    <AlertDialog open={!!state} onOpenChange={(o) => !o && setState(null)}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{state?.title}</AlertDialogTitle>
          <AlertDialogDescription>{state?.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              state?.action();
              setState(null);
            }}
          >
            Confirm
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return {
    confirm: (title: string, body: string, action: () => void) => setState({ title, body, action }),
    node,
  };
}

/* ------------------------------ add account ------------------------------ */

const emptyForm = {
  holder: "",
  beneficiaryType: "Dealer" as BeneficiaryType,
  accountNumber: "",
  bankName: BANKS[0],
  ifsc: "",
  branch: BRANCHES[0],
  upi: "",
  mobile: "",
  email: "",
  city: "",
  pan: "",
};

function AddAccountDialog({ onCreate }: { onCreate: (row: BankAccount) => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ ...emptyForm });
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = () => {
    if (!f.holder.trim()) return toast.error("Account holder name is required");
    if (!/^\d{9,18}$/.test(f.accountNumber.trim()))
      return toast.error("Account number must be 9–18 digits");
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.ifsc.trim().toUpperCase()))
      return toast.error("Enter a valid IFSC code (e.g. HDFC0001234)");
    if (f.upi && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(f.upi.trim()))
      return toast.error("Enter a valid UPI ID");
    if (!/^[6-9]\d{4}\s?\d{5}$/.test(f.mobile.replace(/\s+/g, " ").trim()))
      return toast.error("Enter a valid 10-digit mobile number");
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()))
      return toast.error("Enter a valid email address");
    if (f.pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(f.pan.trim().toUpperCase()))
      return toast.error("Enter a valid PAN number");

    onCreate({
      id: uid("BA"),
      holder: f.holder.trim(),
      beneficiaryType: f.beneficiaryType,
      accountNumber: f.accountNumber.trim(),
      bankName: f.bankName,
      ifsc: f.ifsc.trim().toUpperCase(),
      branch: f.branch,
      upi: f.upi.trim(),
      kyc: "Pending",
      verification: "Pending",
      mobile: f.mobile.trim(),
      email: f.email.trim(),
      city: f.city.trim(),
      pan: f.pan.trim().toUpperCase(),
      addedOn: today(),
      commissionBalance: 0,
      documents: [],
    });
    toast.success(`Bank account added for ${f.holder.trim()}`);
    setF({ ...emptyForm });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-full bg-gradient-primary text-primary-foreground shadow-glow">
          + Add Bank Account
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl rounded-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New bank account</DialogTitle>
        </DialogHeader>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            label="Account holder name"
            value={f.holder}
            onChange={(v) => set("holder", v)}
            placeholder="Ramesh Traders"
          />
          <Picker
            label="Beneficiary type"
            value={f.beneficiaryType}
            options={BENEFICIARY_TYPES}
            onChange={(v) => set("beneficiaryType", v)}
          />
          <Field
            label="Account number"
            value={f.accountNumber}
            onChange={(v) => set("accountNumber", v)}
            placeholder="509118273645"
          />
          <Picker
            label="Bank name"
            value={f.bankName}
            options={BANKS}
            onChange={(v) => set("bankName", v)}
          />
          <Field
            label="IFSC code"
            value={f.ifsc}
            onChange={(v) => set("ifsc", v)}
            placeholder="HDFC0001234"
          />
          <Picker
            label="Branch"
            value={f.branch}
            options={BRANCHES}
            onChange={(v) => set("branch", v)}
          />
          <Field
            label="UPI ID"
            value={f.upi}
            onChange={(v) => set("upi", v)}
            placeholder="name@okhdfcbank"
          />
          <Field
            label="Mobile"
            value={f.mobile}
            onChange={(v) => set("mobile", v)}
            placeholder="98200 41122"
          />
          <Field
            label="Email"
            value={f.email}
            onChange={(v) => set("email", v)}
            placeholder="accounts@company.in"
          />
          <Field
            label="City"
            value={f.city}
            onChange={(v) => set("city", v)}
            placeholder="Mumbai"
          />
          <Field
            label="PAN number"
            value={f.pan}
            onChange={(v) => set("pan", v)}
            placeholder="AAGCR4521K"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={submit}
          >
            Save account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="rounded-xl"
      />
    </div>
  );
}

function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="rounded-xl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/* --------------------------------- page ---------------------------------- */

function BankingPage() {
  const accounts = useCollection<BankAccount>("bank.accounts", seedAccounts);
  const transfers = useCollection<Transfer>("bank.transfers", seedTransfers);
  const payouts = useCollection<Payout>("bank.payouts", seedPayouts);
  const { confirm, node: confirmNode } = useConfirm();
  const [profile, setProfile] = useState<BankAccount | null>(null);

  const kpis = useMemo(() => {
    const t = transfers.rows;
    return [
      { label: "Total bank accounts", value: String(accounts.rows.length) },
      {
        label: "Verified accounts",
        value: String(accounts.rows.filter((a) => a.verification === "Verified").length),
      },
      {
        label: "Pending verification",
        value: String(accounts.rows.filter((a) => a.verification === "Pending").length),
      },
      { label: "Total transfers", value: String(t.length) },
      {
        label: "Successful transfers",
        value: String(t.filter((r) => r.status === "Successful").length),
        trend: "up" as const,
      },
      {
        label: "Failed transfers",
        value: String(t.filter((r) => r.status === "Failed").length),
        trend: "down" as const,
      },
      {
        label: "Pending transfers",
        value: String(t.filter((r) => r.status === "Pending" || r.status === "Processing").length),
      },
      {
        label: "Total payout amount",
        value: inr(t.filter((r) => r.status === "Successful").reduce((s, r) => s + r.amount, 0)),
      },
    ];
  }, [accounts.rows, transfers.rows]);

  return (
    <>
      <AdminPage
        title="Bank Account & Transfer Tracking"
        subtitle="Beneficiary bank details, KYC verification, transfer status and payout settlement in one place."
        kpis={kpis}
        actions={<AddAccountDialog onCreate={accounts.add} />}
      >
        <AdminTabs
          tabs={[
            {
              value: "accounts",
              label: "Bank Accounts",
              icon: Landmark,
              content: <AccountsTab store={accounts} onProfile={setProfile} confirm={confirm} />,
            },
            {
              value: "transfers",
              label: "Transfer Tracking",
              icon: RefreshCcw,
              content: <TransfersTab store={transfers} confirm={confirm} />,
            },
            {
              value: "payouts",
              label: "Payout Management",
              icon: Wallet,
              content: <PayoutsTab store={payouts} confirm={confirm} />,
            },
            {
              value: "beneficiaries",
              label: "Beneficiary Profiles",
              icon: Users,
              content: (
                <BeneficiariesTab
                  accounts={accounts.rows}
                  transfers={transfers.rows}
                  onProfile={setProfile}
                />
              ),
            },
          ]}
        />
      </AdminPage>

      <BeneficiarySheet
        account={profile}
        transfers={transfers.rows}
        payouts={payouts.rows}
        onClose={() => setProfile(null)}
      />
      {confirmNode}
    </>
  );
}

type Store<T extends { id: string }> = ReturnType<typeof useCollection<T>>;
type Confirm = (title: string, body: string, action: () => void) => void;

/* ------------------------------ accounts tab ----------------------------- */

function AccountsTab({
  store,
  onProfile,
  confirm,
}: {
  store: Store<BankAccount>;
  onProfile: (a: BankAccount) => void;
  confirm: Confirm;
}) {
  const [type, setType] = useState("all");
  const [branch, setBranch] = useState("all");
  const [kyc, setKyc] = useState("all");
  const [verification, setVerification] = useState("all");
  const [editing, setEditing] = useState<BankAccount | null>(null);

  const rows = store.rows.filter(
    (a) =>
      (type === "all" || a.beneficiaryType === type) &&
      (branch === "all" || a.branch === branch) &&
      (kyc === "all" || a.kyc === kyc) &&
      (verification === "all" || a.verification === verification),
  );

  const columns: CommissionColumn<BankAccount>[] = [
    {
      key: "holder",
      label: "Account holder",
      render: (r) => <span className="font-medium">{r.holder}</span>,
    },
    { key: "beneficiaryType", label: "Type", render: (r) => <Pill value={r.beneficiaryType} /> },
    {
      key: "accountNumber",
      label: "Account number",
      render: (r) => <Mono>{maskAccount(r.accountNumber)}</Mono>,
    },
    { key: "bankName", label: "Bank" },
    { key: "ifsc", label: "IFSC", render: (r) => <Mono>{r.ifsc}</Mono> },
    { key: "branch", label: "Branch" },
    { key: "upi", label: "UPI ID", render: (r) => <Mono>{r.upi || "—"}</Mono> },
    { key: "kyc", label: "KYC", render: (r) => <Pill value={r.kyc} /> },
    { key: "verification", label: "Verification", render: (r) => <Pill value={r.verification} /> },
  ];

  return (
    <>
      <CommissionTable
        rows={rows}
        columns={columns}
        exportName="bank-accounts"
        searchPlaceholder="Search holder, bank, IFSC, UPI…"
        exportRow={(r) => ({
          Holder: r.holder,
          Type: r.beneficiaryType,
          Account: maskAccount(r.accountNumber),
          Bank: r.bankName,
          IFSC: r.ifsc,
          Branch: r.branch,
          UPI: r.upi,
          KYC: r.kyc,
          Verification: r.verification,
        })}
        filters={
          <>
            <FilterSelect
              label="Beneficiary type"
              value={type}
              options={BENEFICIARY_TYPES as string[]}
              onChange={setType}
            />
            <FilterSelect label="Branch" value={branch} options={BRANCHES} onChange={setBranch} />
            <FilterSelect
              label="KYC status"
              value={kyc}
              options={["Verified", "Pending", "Rejected"]}
              onChange={setKyc}
            />
            <FilterSelect
              label="Verification"
              value={verification}
              options={["Verified", "Pending", "Failed"]}
              onChange={setVerification}
            />
          </>
        }
        actions={(r) => (
          <>
            <Button size="sm" variant="ghost" className="rounded-full" onClick={() => onProfile(r)}>
              View
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full"
              onClick={() => setEditing(r)}
            >
              Edit
            </Button>
            {r.kyc !== "Verified" && (
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full text-success"
                onClick={() =>
                  confirm("Verify KYC?", `Mark KYC for ${r.holder} as verified.`, () => {
                    store.update(r.id, { kyc: "Verified", verification: "Verified" });
                    toast.success(`KYC verified for ${r.holder}`);
                  })
                }
              >
                Verify KYC
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full text-destructive"
              onClick={() =>
                confirm(
                  "Delete bank account?",
                  `${r.holder} — ${maskAccount(r.accountNumber)}. This cannot be undone.`,
                  () => {
                    store.remove(r.id);
                    toast.success("Bank account deleted");
                  },
                )
              }
            >
              Delete
            </Button>
          </>
        )}
      />
      <EditAccountDialog
        account={editing}
        onClose={() => setEditing(null)}
        onSave={(patch) => {
          if (!editing) return;
          store.update(editing.id, patch);
          toast.success("Bank account updated");
          setEditing(null);
        }}
      />
    </>
  );
}

function EditAccountDialog({
  account,
  onClose,
  onSave,
}: {
  account: BankAccount | null;
  onClose: () => void;
  onSave: (patch: Partial<BankAccount>) => void;
}) {
  const [draft, setDraft] = useState<BankAccount | null>(null);
  const a = draft && account && draft.id === account.id ? draft : account;
  const set = (k: keyof BankAccount, v: string) => a && setDraft({ ...a, [k]: v });

  return (
    <Dialog
      open={!!account}
      onOpenChange={(o) => {
        if (!o) {
          setDraft(null);
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-2xl rounded-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit bank account</DialogTitle>
        </DialogHeader>
        {a && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field
              label="Account holder name"
              value={a.holder}
              onChange={(v) => set("holder", v)}
            />
            <Picker
              label="Beneficiary type"
              value={a.beneficiaryType}
              options={BENEFICIARY_TYPES}
              onChange={(v) => set("beneficiaryType", v)}
            />
            <Field
              label="Account number"
              value={a.accountNumber}
              onChange={(v) => set("accountNumber", v)}
            />
            <Picker
              label="Bank name"
              value={a.bankName}
              options={BANKS}
              onChange={(v) => set("bankName", v)}
            />
            <Field label="IFSC code" value={a.ifsc} onChange={(v) => set("ifsc", v)} />
            <Picker
              label="Branch"
              value={a.branch}
              options={BRANCHES}
              onChange={(v) => set("branch", v)}
            />
            <Field label="UPI ID" value={a.upi} onChange={(v) => set("upi", v)} />
            <Field label="Mobile" value={a.mobile} onChange={(v) => set("mobile", v)} />
            <Field label="Email" value={a.email} onChange={(v) => set("email", v)} />
            <Field label="City" value={a.city} onChange={(v) => set("city", v)} />
            <Picker
              label="KYC status"
              value={a.kyc}
              options={["Verified", "Pending", "Rejected"]}
              onChange={(v) => set("kyc", v)}
            />
            <Picker
              label="Verification status"
              value={a.verification}
              options={["Verified", "Pending", "Failed"]}
              onChange={(v) => set("verification", v)}
            />
          </div>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => {
              setDraft(null);
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              if (!a) return;
              if (!a.holder.trim()) return toast.error("Account holder name is required");
              if (!/^\d{9,18}$/.test(a.accountNumber.trim()))
                return toast.error("Account number must be 9–18 digits");
              onSave({ ...a });
              setDraft(null);
            }}
          >
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ----------------------------- transfers tab ----------------------------- */

function TransfersTab({ store, confirm }: { store: Store<Transfer>; confirm: Confirm }) {
  const [status, setStatus] = useState("all");
  const [branch, setBranch] = useState("all");
  const [type, setType] = useState("all");
  const [mode, setMode] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = store.rows.filter(
    (t) =>
      (status === "all" || t.status === status) &&
      (branch === "all" || t.branch === branch) &&
      (type === "all" || t.beneficiaryType === type) &&
      (mode === "all" || t.mode === mode) &&
      (!from || t.initiated >= from) &&
      (!to || t.initiated <= to),
  );

  const columns: CommissionColumn<Transfer>[] = [
    { key: "txnId", label: "Transaction ID", render: (r) => <Mono>{r.txnId}</Mono> },
    {
      key: "beneficiary",
      label: "Beneficiary",
      render: (r) => (
        <div>
          <div className="font-medium">{r.beneficiary}</div>
          <div className="text-xs text-muted-foreground">
            {r.beneficiaryType} · {r.branch}
          </div>
        </div>
      ),
    },
    { key: "amount", label: "Amount", value: (r) => r.amount, render: (r) => inr(r.amount) },
    { key: "mode", label: "Mode" },
    { key: "reference", label: "Reference", render: (r) => <Mono>{r.reference}</Mono> },
    { key: "initiated", label: "Initiated" },
    { key: "completed", label: "Completed" },
    { key: "status", label: "Status", render: (r) => <Pill value={r.status} /> },
    { key: "remarks", label: "Remarks", className: "max-w-[220px]" },
  ];

  return (
    <CommissionTable
      rows={rows}
      columns={columns}
      exportName="transfer-tracking"
      searchPlaceholder="Search transaction, beneficiary, reference…"
      exportRow={(r) => ({
        "Transaction ID": r.txnId,
        Beneficiary: r.beneficiary,
        Type: r.beneficiaryType,
        Branch: r.branch,
        Amount: r.amount,
        Mode: r.mode,
        Reference: r.reference,
        Initiated: r.initiated,
        Completed: r.completed,
        Status: r.status,
        Remarks: r.remarks,
      })}
      filters={
        <>
          <FilterSelect
            label="Status"
            value={status}
            options={["Successful", "Pending", "Processing", "Failed"]}
            onChange={setStatus}
          />
          <FilterSelect
            label="Beneficiary type"
            value={type}
            options={BENEFICIARY_TYPES as string[]}
            onChange={setType}
          />
          <FilterSelect label="Branch" value={branch} options={BRANCHES} onChange={setBranch} />
          <FilterSelect label="Mode" value={mode} options={["Bank", "UPI"]} onChange={setMode} />
          <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
        </>
      }
      actions={(r) => (
        <>
          {r.status !== "Successful" && (
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full text-success"
              onClick={() =>
                confirm(
                  "Mark transfer complete?",
                  `${r.txnId} — ${inr(r.amount)} to ${r.beneficiary}.`,
                  () => {
                    store.update(r.id, {
                      status: "Successful",
                      completed: today(),
                      remarks: "Marked complete by admin",
                    });
                    toast.success(`${r.txnId} marked as completed`);
                  },
                )
              }
            >
              Mark complete
            </Button>
          )}
          {r.status === "Failed" && (
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full"
              onClick={() =>
                confirm(
                  "Retry this transfer?",
                  `A fresh attempt will be queued for ${r.beneficiary}.`,
                  () => {
                    store.update(r.id, { status: "Processing", remarks: "Retry queued" });
                    toast.success(`Retry queued for ${r.txnId}`);
                  },
                )
              }
            >
              Retry
            </Button>
          )}
        </>
      )}
    />
  );
}

/* ------------------------------ payouts tab ------------------------------ */

function PayoutsTab({ store, confirm }: { store: Store<Payout>; confirm: Confirm }) {
  const [status, setStatus] = useState("all");
  const [branch, setBranch] = useState("all");
  const [type, setType] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [paying, setPaying] = useState<Payout | null>(null);
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");

  const rows = store.rows.filter(
    (p) =>
      (status === "all" || p.status === status) &&
      (branch === "all" || p.branch === branch) &&
      (type === "all" || p.beneficiaryType === type) &&
      (!from || p.requestedOn >= from) &&
      (!to || p.requestedOn <= to),
  );

  const buckets = [
    { label: "Pending payouts", key: "Pending", icon: Banknote },
    { label: "Approved payouts", key: "Approved", icon: CheckCircle2 },
    { label: "Paid payouts", key: "Paid", icon: Wallet },
    { label: "Failed payouts", key: "Failed", icon: CreditCard },
  ] as const;

  const columns: CommissionColumn<Payout>[] = [
    { key: "payoutId", label: "Payout ID", render: (r) => <Mono>{r.payoutId}</Mono> },
    {
      key: "beneficiary",
      label: "Beneficiary",
      render: (r) => (
        <div>
          <div className="font-medium">{r.beneficiary}</div>
          <div className="text-xs text-muted-foreground">
            {r.beneficiaryType} · {r.branch}
          </div>
        </div>
      ),
    },
    { key: "period", label: "Period" },
    { key: "amount", label: "Amount", value: (r) => r.amount, render: (r) => inr(r.amount) },
    { key: "mode", label: "Mode" },
    { key: "requestedOn", label: "Requested" },
    {
      key: "reference",
      label: "Payment reference",
      render: (r) => <Mono>{r.reference || "—"}</Mono>,
    },
    { key: "status", label: "Status", render: (r) => <Pill value={r.status} /> },
    { key: "remarks", label: "Remarks", className: "max-w-[200px]" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {buckets.map((b) => {
          const list = store.rows.filter((p) => p.status === b.key);
          return (
            <DataCard key={b.key} className="p-5">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary grid place-items-center">
                <b.icon className="h-5 w-5" />
              </div>
              <div className="mt-3 text-sm text-muted-foreground">{b.label}</div>
              <div className="text-2xl font-semibold">{list.length}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {inr(list.reduce((s, p) => s + p.amount, 0))}
              </div>
            </DataCard>
          );
        })}
      </div>

      <CommissionTable
        rows={rows}
        columns={columns}
        exportName="payout-management"
        searchPlaceholder="Search payout, beneficiary, reference…"
        exportRow={(r) => ({
          "Payout ID": r.payoutId,
          Beneficiary: r.beneficiary,
          Type: r.beneficiaryType,
          Branch: r.branch,
          Period: r.period,
          Amount: r.amount,
          Mode: r.mode,
          Requested: r.requestedOn,
          Reference: r.reference,
          Status: r.status,
          Remarks: r.remarks,
        })}
        filters={
          <>
            <FilterSelect
              label="Status"
              value={status}
              options={["Pending", "Approved", "Paid", "Failed"]}
              onChange={setStatus}
            />
            <FilterSelect
              label="Beneficiary type"
              value={type}
              options={BENEFICIARY_TYPES as string[]}
              onChange={setType}
            />
            <FilterSelect label="Branch" value={branch} options={BRANCHES} onChange={setBranch} />
            <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
          </>
        }
        actions={(r) => (
          <>
            {r.status === "Pending" && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-full text-success"
                  onClick={() =>
                    confirm(
                      "Approve payout?",
                      `${r.payoutId} — ${inr(r.amount)} to ${r.beneficiary}.`,
                      () => {
                        store.update(r.id, { status: "Approved", remarks: "Approved by admin" });
                        toast.success(`${r.payoutId} approved`);
                      },
                    )
                  }
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-full text-destructive"
                  onClick={() =>
                    confirm("Reject payout?", `${r.payoutId} will be marked as failed.`, () => {
                      store.update(r.id, { status: "Failed", remarks: "Rejected by admin" });
                      toast.error(`${r.payoutId} rejected`);
                    })
                  }
                >
                  Reject
                </Button>
              </>
            )}
            {(r.status === "Approved" || r.status === "Failed") && (
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full"
                onClick={() => {
                  setPaying(r);
                  setRef(r.reference);
                  setNote("");
                }}
              >
                {r.status === "Failed" ? "Retry payment" : "Mark as paid"}
              </Button>
            )}
          </>
        )}
      />

      <Dialog open={!!paying} onOpenChange={(o) => !o && setPaying(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Settle {paying?.payoutId}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {paying?.beneficiary} · {paying && inr(paying.amount)} ·{" "}
              {paying?.mode === "UPI" ? "UPI transfer" : "Bank transfer"}
            </div>
            <div className="space-y-1.5">
              <Label>{paying?.mode === "UPI" ? "UPI reference" : "Bank transfer reference"}</Label>
              <Input
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                placeholder={paying?.mode === "UPI" ? "UPI/992211003" : "NEFT/HDFC/8891231"}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Remarks</Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Settlement note"
                className="rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setPaying(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={() => {
                if (!paying) return;
                if (!ref.trim()) {
                  toast.error("Payment reference is required");
                  return;
                }
                store.update(paying.id, {
                  status: "Paid",
                  reference: ref.trim(),
                  remarks: note.trim() || "Settled by admin",
                });
                toast.success(`${paying.payoutId} marked as paid`);
                setPaying(null);
              }}
            >
              Mark as paid
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* --------------------------- beneficiaries tab --------------------------- */

function BeneficiariesTab({
  accounts,
  transfers,
  onProfile,
}: {
  accounts: BankAccount[];
  transfers: Transfer[];
  onProfile: (a: BankAccount) => void;
}) {
  const [type, setType] = useState("all");
  const [branch, setBranch] = useState("all");

  const rows = accounts.filter(
    (a) =>
      (type === "all" || a.beneficiaryType === type) && (branch === "all" || a.branch === branch),
  );

  const paidOf = (name: string) =>
    transfers
      .filter((t) => t.beneficiary === name && t.status === "Successful")
      .reduce((s, t) => s + t.amount, 0);

  const columns: CommissionColumn<BankAccount>[] = [
    {
      key: "holder",
      label: "Beneficiary",
      render: (r) => <span className="font-medium">{r.holder}</span>,
    },
    { key: "beneficiaryType", label: "Type", render: (r) => <Pill value={r.beneficiaryType} /> },
    { key: "branch", label: "Branch" },
    { key: "mobile", label: "Mobile" },
    { key: "kyc", label: "KYC", render: (r) => <Pill value={r.kyc} /> },
    {
      key: "commissionBalance",
      label: "Commission balance",
      value: (r) => r.commissionBalance,
      render: (r) => inr(r.commissionBalance),
    },
    {
      key: "paid",
      label: "Total paid",
      value: (r) => paidOf(r.holder),
      render: (r) => inr(paidOf(r.holder)),
    },
  ];

  return (
    <CommissionTable
      rows={rows}
      columns={columns}
      exportName="beneficiary-profiles"
      searchPlaceholder="Search beneficiary, mobile, branch…"
      exportRow={(r) => ({
        Beneficiary: r.holder,
        Type: r.beneficiaryType,
        Branch: r.branch,
        Mobile: r.mobile,
        KYC: r.kyc,
        "Commission balance": r.commissionBalance,
        "Total paid": paidOf(r.holder),
      })}
      filters={
        <>
          <FilterSelect
            label="Beneficiary type"
            value={type}
            options={BENEFICIARY_TYPES as string[]}
            onChange={setType}
          />
          <FilterSelect label="Branch" value={branch} options={BRANCHES} onChange={setBranch} />
        </>
      }
      actions={(r) => (
        <Button size="sm" variant="ghost" className="rounded-full" onClick={() => onProfile(r)}>
          View profile
        </Button>
      )}
    />
  );
}

/* --------------------------- beneficiary drawer -------------------------- */

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm border-b border-border/60 py-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value || "—"}</span>
    </div>
  );
}

function BeneficiarySheet({
  account,
  transfers,
  payouts,
  onClose,
}: {
  account: BankAccount | null;
  transfers: Transfer[];
  payouts: Payout[];
  onClose: () => void;
}) {
  const history = account ? transfers.filter((t) => t.beneficiary === account.holder) : [];
  const pending = account
    ? payouts.filter((p) => p.beneficiary === account.holder && p.status !== "Paid")
    : [];

  return (
    <Sheet open={!!account} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{account?.holder}</SheetTitle>
          <SheetDescription>
            {account?.beneficiaryType} beneficiary · {account?.branch}
          </SheetDescription>
        </SheetHeader>
        {account && (
          <div className="mt-5 space-y-5">
            <SectionCard title="Personal details">
              <Row label="Mobile" value={account.mobile} />
              <Row label="Email" value={account.email} />
              <Row label="City" value={account.city} />
              <Row label="PAN" value={<Mono>{account.pan}</Mono>} />
              <Row label="Added on" value={account.addedOn} />
            </SectionCard>

            <SectionCard title="Bank details">
              <Row label="Bank" value={account.bankName} />
              <Row
                label="Account number"
                value={<Mono>{maskAccount(account.accountNumber)}</Mono>}
              />
              <Row label="IFSC" value={<Mono>{account.ifsc}</Mono>} />
              <Row label="UPI ID" value={<Mono>{account.upi}</Mono>} />
              <Row label="Verification" value={<Pill value={account.verification} />} />
            </SectionCard>

            <SectionCard title="KYC documents" right={<Pill value={account.kyc} />}>
              {account.documents.length === 0 && (
                <div className="text-sm text-muted-foreground">No documents uploaded yet.</div>
              )}
              {account.documents.map((d) => (
                <div
                  key={d.name}
                  className="flex items-center justify-between border-b border-border/60 py-2 last:border-0 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                    {d.name}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{d.uploadedOn}</span>
                    <Pill value={d.status} />
                  </div>
                </div>
              ))}
            </SectionCard>

            <SectionCard
              title="Commission balance"
              description="Unsettled earnings and open payout requests"
            >
              <div className="text-2xl font-semibold">{inr(account.commissionBalance)}</div>
              <div className="mt-3 space-y-2">
                {pending.length === 0 && (
                  <div className="text-sm text-muted-foreground">No open payout requests.</div>
                )}
                {pending.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-sm">
                    <span>
                      <Mono>{p.payoutId}</Mono> · {p.period}
                    </span>
                    <span className="flex items-center gap-2">
                      {inr(p.amount)}
                      <Pill value={p.status} />
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Payment history" description={`${history.length} transfer(s)`}>
              {history.length === 0 && (
                <div className="text-sm text-muted-foreground">No transfers recorded.</div>
              )}
              {history.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between border-b border-border/60 py-2 last:border-0 text-sm"
                >
                  <div>
                    <Mono>{t.txnId}</Mono>
                    <div className="text-xs text-muted-foreground">
                      {t.initiated} · {t.mode}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {inr(t.amount)}
                    <Pill value={t.status} />
                  </div>
                </div>
              ))}
            </SectionCard>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
