/**
 * Referral Banking & Payout portal — /dashboard/referral/bank-details
 * Demo only: no real bank verification. Reuses `referralBank` demo data.
 */
import { useEffect, useMemo, useState } from "react";
import { useReferralBankRecord } from "@/lib/referral-store";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Landmark, ShieldCheck, Save, Loader2 } from "lucide-react";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { EmptyState, Field, RefBadge } from "@/components/referral/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  inr,
  referralBank,
  referralMetrics,
  referralPayouts,
  referralProfile,
} from "@/lib/referral-dashboard-data";

export const Route = createFileRoute("/dashboard/referral/bank-details")({
  head: () => ({
    meta: [
      { title: "Referral Bank Details — GoBill ERP" },
      {
        name: "description",
        content: "Bank account, UPI and KYC verification for referral commission payouts.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReferralBankPage,
});

function ReferralBankPage() {
  const m = useMemo(() => referralMetrics(), []);
  const [editing, setEditing] = useState(false);
  const bankStore = useReferralBankRecord();
  const bank = bankStore.rows[0] ?? { id: "me", ...referralBank };
  const setBank = (b: typeof bank) => bankStore.setRows([{ ...b, id: "me" }]);
  const [form, setForm] = useState(bank);
  useEffect(() => {
    if (!editing) setForm(bank);
  }, [bankStore.rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const errors = {
    accountName: form.accountName.trim().length < 3 ? "Enter the account holder name" : "",
    bankName: form.bankName.trim() ? "" : "Bank name is required",
    accountNumber:
      form.accountNumber.replace(/\s/g, "").length < 8 ? "Enter a valid account number" : "",
    ifsc: /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(form.ifsc.trim())
      ? ""
      : "IFSC must look like ICIC0000341",
    upi:
      !form.upi.trim() || /^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(form.upi.trim())
        ? ""
        : "Enter a valid UPI ID",
  };
  const invalid = Object.values(errors).some(Boolean);
  const dirty = JSON.stringify(form) !== JSON.stringify(bank);

  const payoutReady = bank.kycStatus === "Verified" && Boolean(bank.accountNumber && bank.ifsc);

  const attemptSave = () => {
    if (invalid) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    if (!dirty) {
      toast.error("No changes to save");
      return;
    }
    setConfirm(true);
  };

  const confirmSave = () => {
    setSaving(true);
    window.setTimeout(() => {
      setBank({ ...form, kycStatus: "Pending" });
      setForm((f) => ({ ...f, kycStatus: "Pending" }));
      setSaving(false);
      setConfirm(false);
      setEditing(false);
      toast.success("Bank details updated — re-verification requested");
    }, 600);
  };

  const cancel = () => {
    setForm({ ...bank });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Banking & Payout Portal"
        subtitle="Bank account and UPI used for automated commission deposits."
        actions={
          editing ? (
            <div className="flex gap-2">
              <Button variant="outline" className="rounded-full h-10" onClick={cancel}>
                Cancel
              </Button>
              <Button className="rounded-full h-10 gap-2" onClick={attemptSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}{" "}
                Save
              </Button>
            </div>
          ) : (
            <Button className="rounded-full h-10 gap-2" onClick={() => setEditing(true)}>
              <Landmark className="h-4 w-4" /> Edit Bank Details
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="KYC Status"
          value={bank.kycStatus}
          delta="identity verification"
          trend={bank.kycStatus === "Verified" ? "up" : "down"}
        />
        <KpiCard
          i={1}
          label="Payout Readiness"
          value={payoutReady ? "Ready" : "Action Needed"}
          delta={payoutReady ? "bank verified" : "complete verification"}
          trend={payoutReady ? "up" : "down"}
        />
        <KpiCard
          i={2}
          label="Pending Payout"
          value={inr(m.pendingPayout)}
          delta="awaiting settlement"
          trend="down"
        />
        <KpiCard i={3} label="Total Settled" value={inr(m.totalPaidOut)} delta="lifetime payouts" />
      </div>

      <DataCard className="p-5">
        <div className="flex items-center gap-2 text-sm font-semibold mb-4">
          <ShieldCheck className="h-4 w-4 text-primary" /> Bank account
          <RefBadge status={bank.kycStatus} />
        </div>

        {editing ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(
              [
                ["accountName", "Account Holder Name"],
                ["bankName", "Bank Name"],
                ["accountNumber", "Account Number"],
                ["ifsc", "IFSC Code"],
                ["branch", "Branch"],
                ["upi", "UPI ID"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={key}>{label}</Label>
                <Input id={key} value={form[key]} onChange={set(key)} className="rounded-xl" />
                {(errors as Record<string, string>)[key] && (
                  <p className="text-xs text-destructive">
                    {(errors as Record<string, string>)[key]}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Field k="Account Holder Name" v={bank.accountName} />
            <Field k="Bank Name" v={bank.bankName} />
            <Field k="Account Number" v={bank.accountNumber} />
            <Field k="IFSC" v={bank.ifsc} />
            <Field k="Branch" v={bank.branch} />
            <Field k="UPI ID" v={bank.upi || "—"} />
            <Field k="Verification Status" v={<RefBadge status={bank.kycStatus} />} />
            <Field k="Payout Method" v="Bank Transfer / UPI" />
            <Field k="Registered To" v={`${referralProfile.name} · ${referralProfile.code}`} />
          </div>
        )}
      </DataCard>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Payout history</div>
        {referralPayouts.length === 0 ? (
          <EmptyState
            title="No payouts yet"
            hint="Approved commissions appear here once settled."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Payout</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Processed</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {referralPayouts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.id}</TableCell>
                    <TableCell className="font-semibold">{inr(p.amount)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.requested}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.processed}</TableCell>
                    <TableCell className="text-sm">{p.method}</TableCell>
                    <TableCell className="text-xs">{p.reference}</TableCell>
                    <TableCell>
                      <RefBadge status={p.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DataCard>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm banking changes</AlertDialogTitle>
            <AlertDialogDescription>
              Updating bank details resets verification to Pending, and payouts pause until the new
              account is verified. This is a demo — no real bank verification is performed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction className="rounded-xl" onClick={confirmSave}>
              Save changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
