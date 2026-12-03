import { useEffect, useMemo, useState } from "react";
import { useReferralProfileRecord } from "@/lib/referral-store";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy, Link2, Share2, Save } from "lucide-react";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { Field, RefBadge } from "@/components/referral/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  referralCustomers,
  referralLink,
  referralMetrics,
  referralProfile,
} from "@/lib/referral-dashboard-data";

export const Route = createFileRoute("/dashboard/referral/profile")({
  head: () => ({
    meta: [
      { title: "Referral Profile & Link — GoBill ERP" },
      {
        name: "description",
        content: "Manage referral partner profile, professional details and referral link.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ReferralProfilePage,
});

function ReferralProfilePage() {
  const m = useMemo(() => referralMetrics(), []);
  const profileStore = useReferralProfileRecord();
  const saved = profileStore.rows[0];
  const [form, setForm] = useState(saved);
  useEffect(() => {
    setForm(saved);
  }, [saved]);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  const link = referralLink(referralProfile.code);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const errors = {
    name: form.name.trim().length < 3 ? "Enter at least 3 characters" : "",
    email: /^\S+@\S+\.\S+$/.test(form.email) ? "" : "Enter a valid email address",
    mobile: form.mobile.replace(/\D/g, "").length < 10 ? "Enter a valid mobile number" : "",
    address: form.address.trim() ? "" : "Address is required",
  };
  const invalid = Object.values(errors).some(Boolean);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Copy failed — please copy manually");
    }
  };

  const share = () => {
    const text = `Sign up on GoBill ERP using my referral code ${referralProfile.code}: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const save = () => {
    if (invalid) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    setConfirm(true);
  };

  const confirmSave = () => {
    setSaving(true);
    window.setTimeout(() => {
      profileStore.setRows([{ ...form, id: "me" }]);
      setSaving(false);
      setConfirm(false);
      toast.success("Profile updated");
    }, 500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Link Management"
        subtitle="Personal and professional details, referral code and network reach."
        actions={
          <Button onClick={save} className="rounded-full h-10 gap-2">
            <Save className="h-4 w-4" /> Save Changes
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          i={0}
          label="Referral Code Uses"
          value={String(m.codeUses)}
          delta="lifetime signups"
        />
        <KpiCard
          i={1}
          label="Active Customers"
          value={String(m.activeCustomers)}
          delta={`of ${m.totalCustomers} referred`}
        />
        <KpiCard
          i={2}
          label="Conversion Rate"
          value={`${m.conversionRate}%`}
          delta="referral to active"
        />
        <KpiCard
          i={3}
          label="Plans Covered"
          value={String(new Set(referralCustomers.map((c) => c.plan)).size)}
          delta="network reach"
        />
      </div>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Link2 className="h-4 w-4 text-primary" /> Referral code & link
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          <Field k="Referral Code" v={referralProfile.code} />
          <div className="lg:col-span-2 rounded-2xl border bg-muted/30 p-3">
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Referral URL
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium break-all flex-1 min-w-[200px]">{link}</span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => copy(link, "Referral link")}
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="rounded-full" onClick={share}>
                <Share2 className="h-3.5 w-3.5 mr-1.5" /> Share
              </Button>
            </div>
          </div>
        </div>
      </DataCard>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-3">Referral account information</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field k="Account Status" v={<RefBadge status={referralProfile.status} />} />
          <Field k="Assigned Dealer" v={referralProfile.assignedDealer} />
          <Field k="Branch" v={referralProfile.branch} />
          <Field k="Commission Rate" v={`${referralProfile.commissionRate}%`} />
          <Field k="Joined On" v={referralProfile.joined} />
        </div>
      </DataCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <DataCard className="p-5">
          <div className="text-sm font-semibold mb-3">Personal details</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ref-name">Full Name</Label>
              <Input id="ref-name" value={form.name} onChange={set("name")} />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-email">Email</Label>
              <Input id="ref-email" value={form.email} onChange={set("email")} />
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-mobile">Mobile Number</Label>
              <Input id="ref-mobile" value={form.mobile} onChange={set("mobile")} />
              {errors.mobile && <p className="text-xs text-destructive">{errors.mobile}</p>}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ref-address">Address</Label>
              <Input id="ref-address" value={form.address} onChange={set("address")} />
              {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
            </div>
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="text-sm font-semibold mb-3">Professional details</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ref-prof">Profession</Label>
              <Input id="ref-prof" value={form.profession} onChange={set("profession")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-org">Organisation</Label>
              <Input id="ref-org" value={form.organisation} onChange={set("organisation")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-exp">Experience</Label>
              <Input id="ref-exp" value={form.experience} onChange={set("experience")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-terr">Territory</Label>
              <Input id="ref-terr" value={form.territory} onChange={set("territory")} />
            </div>
          </div>
        </DataCard>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Update referral profile?</AlertDialogTitle>
            <AlertDialogDescription>
              Your personal and professional details will be updated. Your referral code and sign-in
              details remain unchanged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl"
              disabled={saving}
              onClick={(e) => {
                e.preventDefault();
                confirmSave();
              }}
            >
              {saving ? "Saving…" : "Confirm & Save"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
