/**
 * Referral → Settings (/dashboard/referral/settings)
 *
 * Referral-only account preferences and password change. No global/system
 * settings are exposed here. Demo behaviour — wire to the auth/profile API later.
 */
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { DataCard, PageHeader } from "@/components/app/parts";
import { Field } from "@/components/referral/parts";
import { referralProfile } from "@/lib/referral-dashboard-data";

export const Route = createFileRoute("/dashboard/referral/settings")({
  head: () => ({
    meta: [
      { title: "Settings — GoBill Referral" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReferralSettingsPage,
});

function ReferralSettingsPage() {
  const [prefs, setPrefs] = useState({
    commissionEmail: true,
    payoutEmail: true,
    requestUpdates: true,
    customerExpiry: true,
    productNews: false,
    smsAlerts: false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const toggle = (k: keyof typeof prefs) => setPrefs((p) => ({ ...p, [k]: !p[k] }));

  const savePrefs = () => {
    setSavingPrefs(true);
    window.setTimeout(() => {
      setSavingPrefs(false);
      toast.success("Notification preferences saved");
    }, 400);
  };

  const requestPasswordChange = () => {
    if (!pw.current) return toast.error("Enter your current password");
    if (pw.next.length < 8) return toast.error("New password must be at least 8 characters");
    if (pw.next === pw.current)
      return toast.error("New password must be different from the current one");
    if (pw.next !== pw.confirm) return toast.error("New password and confirmation do not match");
    setConfirmOpen(true);
  };

  const changePassword = () => {
    setSavingPw(true);
    window.setTimeout(() => {
      setSavingPw(false);
      setConfirmOpen(false);
      setPw({ current: "", next: "", confirm: "" });
      toast.success("Password updated (demo mode — no credentials are stored)");
    }, 600);
  };

  const rows: Array<{ key: keyof typeof prefs; label: string; hint: string }> = [
    {
      key: "commissionEmail",
      label: "Commission updates",
      hint: "Email when a commission is approved or rejected.",
    },
    {
      key: "payoutEmail",
      label: "Payout notifications",
      hint: "Email when a payout is processed to your bank.",
    },
    {
      key: "requestUpdates",
      label: "Request status updates",
      hint: "Feature and add-on request progress.",
    },
    {
      key: "customerExpiry",
      label: "Customer plan expiry",
      hint: "Alerts when a referred customer's plan is expiring.",
    },
    {
      key: "productNews",
      label: "Product announcements",
      hint: "New GoBill features and release notes.",
    },
    {
      key: "smsAlerts",
      label: "SMS alerts",
      hint: "Critical alerts on your registered mobile number.",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Notification preferences and account security for your referral account."
        actions={<span />}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <DataCard>
          <div className="text-sm font-semibold mb-1">Account</div>
          <p className="text-xs text-muted-foreground mb-4">
            Account details are managed on the Profile page.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field k="Referral Partner" v={referralProfile.name} />
            <Field k="Referral Code" v={referralProfile.code} />
            <Field k="Email" v={referralProfile.email} />
            <Field k="Mobile" v={referralProfile.mobile} />
            <Field k="Assigned Dealer" v={referralProfile.assignedDealer} />
            <Field k="Status" v={referralProfile.status} />
          </div>
        </DataCard>

        <DataCard>
          <div className="text-sm font-semibold mb-1">Notification preferences</div>
          <p className="text-xs text-muted-foreground mb-4">
            Choose what you want to be notified about.
          </p>
          <div className="space-y-3">
            {rows.map((r) => (
              <div
                key={r.key}
                className="flex items-start justify-between gap-4 rounded-2xl border bg-muted/30 p-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">{r.label}</div>
                  <div className="text-xs text-muted-foreground">{r.hint}</div>
                </div>
                <Switch checked={prefs[r.key]} onCheckedChange={() => toggle(r.key)} />
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <Button
              className="rounded-xl bg-gradient-primary text-primary-foreground"
              disabled={savingPrefs}
              onClick={savePrefs}
            >
              {savingPrefs ? "Saving…" : "Save preferences"}
            </Button>
          </div>
        </DataCard>

        <DataCard className="lg:col-span-2">
          <div className="text-sm font-semibold mb-1">Change password</div>
          <p className="text-xs text-muted-foreground mb-4">
            Use at least 8 characters. You will stay signed in on this device.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="cur">Current password</Label>
              <Input
                id="cur"
                type="password"
                className="h-11 rounded-xl"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="next">New password</Label>
              <Input
                id="next"
                type="password"
                className="h-11 rounded-xl"
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="conf">Confirm new password</Label>
              <Input
                id="conf"
                type="password"
                className="h-11 rounded-xl"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button
              className="rounded-xl bg-gradient-primary text-primary-foreground"
              onClick={requestPasswordChange}
            >
              Update password
            </Button>
          </div>
        </DataCard>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Update your password?</AlertDialogTitle>
            <AlertDialogDescription>
              This changes the password for your referral sign-in. Your referral code and commission
              records are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction className="rounded-xl" disabled={savingPw} onClick={changePassword}>
              {savingPw ? "Updating…" : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
