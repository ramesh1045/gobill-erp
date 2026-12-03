/**
 * End-User profile — /dashboard/user/profile
 * Tenant-scoped: shows and edits ONLY the signed-in customer's own record.
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import { Loader2, Pencil, Save, X } from "lucide-react";
import { DataCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  BUSINESS_TYPES,
  getUserProfile,
  saveUserProfile,
  userAccountInfo,
  type UserProfileRecord,
} from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/profile")({
  head: () => ({
    meta: [
      { title: "My Profile — GoBill ERP" },
      {
        name: "description",
        content: "View and update your own contact, business and account details on GoBill ERP.",
      },
      { property: "og:title", content: "My Profile — GoBill ERP" },
      {
        property: "og:description",
        content: "View and update your own contact, business and account details.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserProfilePage,
});

const gstinRe = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(255),
  mobile: z
    .string()
    .trim()
    .regex(/^[+0-9][0-9 -]{7,17}$/, "Enter a valid mobile number"),
  companyName: z.string().trim().min(2, "Enter your business name").max(120),
  businessType: z.string().trim().min(1, "Select a business type"),
  addressLine: z.string().trim().min(5, "Enter your business address").max(200),
  city: z.string().trim().min(2, "Enter a city").max(60),
  state: z.string().trim().min(2, "Enter a state").max(60),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
  gstin: z
    .string()
    .trim()
    .max(15)
    .refine(
      (v) => v === "" || gstinRe.test(v.toUpperCase()),
      "Enter a valid 15-character GSTIN, or leave blank",
    ),
  contactPerson: z.string().trim().min(2, "Enter a contact person").max(80),
  contactPhone: z
    .string()
    .trim()
    .regex(/^[+0-9][0-9 -]{7,17}$/, "Enter a valid contact number"),
});

type Errors = Partial<Record<keyof UserProfileRecord, string>>;

function Field({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
  placeholder,
}: {
  id: keyof UserProfileRecord;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  disabled: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs uppercase tracking-widest text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl"
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function UserProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saved, setSaved] = useState<UserProfileRecord | null>(null);
  const [form, setForm] = useState<UserProfileRecord | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    const t = setTimeout(() => {
      const p = getUserProfile();
      setSaved(p);
      setForm(p);
      setLoading(false);
    }, 350);
    return () => clearTimeout(t);
  }, []);

  const set = (key: keyof UserProfileRecord) => (v: string) => {
    setForm((f) => (f ? { ...f, [key]: v } : f));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  /** Email, mobile and GSTIN changes are treated as sensitive. */
  const sensitiveChanges = useMemo(() => {
    if (!form || !saved) return [] as string[];
    const out: string[] = [];
    if (form.email !== saved.email) out.push("Email address");
    if (form.mobile !== saved.mobile) out.push("Mobile number");
    if (form.gstin.toUpperCase() !== saved.gstin.toUpperCase()) out.push("GSTIN");
    return out;
  }, [form, saved]);

  const validate = () => {
    if (!form) return false;
    const res = schema.safeParse(form);
    if (res.success) {
      setErrors({});
      return true;
    }
    const next: Errors = {};
    for (const issue of res.error.issues) {
      const k = issue.path[0] as keyof UserProfileRecord;
      if (!next[k]) next[k] = issue.message;
    }
    setErrors(next);
    toast.error("Please fix the highlighted fields.");
    return false;
  };

  const onSaveClick = () => {
    if (!validate()) return;
    if (sensitiveChanges.length > 0) {
      setConfirmOpen(true);
      return;
    }
    void persist();
  };

  const persist = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const next = await saveUserProfile({ ...form, gstin: form.gstin.toUpperCase() });
      setSaved(next);
      setForm(next);
      setEditing(false);
      toast.success("Profile updated successfully.");
    } catch {
      toast.error("We couldn't save your profile. Please try again.");
    } finally {
      setSaving(false);
      setConfirmOpen(false);
    }
  };

  const cancel = () => {
    setForm(saved);
    setErrors({});
    setEditing(false);
    toast.info("Changes discarded.");
  };

  if (loading || !form) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Profile" subtitle="Your personal, business and account details." />
        {[0, 1, 2].map((i) => (
          <DataCard key={i} className="p-5">
            <Skeleton className="h-4 w-40 mb-4" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((j) => (
                <Skeleton key={j} className="h-10 w-full rounded-xl" />
              ))}
            </div>
          </DataCard>
        ))}
      </div>
    );
  }

  const dis = !editing || saving;

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" subtitle="Your personal, business and account details." />

      <div className="flex flex-wrap items-center gap-2">
        {!editing ? (
          <Button className="rounded-xl gap-2" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" /> Edit profile
          </Button>
        ) : (
          <>
            <Button className="rounded-xl gap-2" onClick={onSaveClick} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving…" : "Save changes"}
            </Button>
            <Button
              variant="outline"
              className="rounded-xl gap-2"
              onClick={cancel}
              disabled={saving}
            >
              <X className="h-4 w-4" /> Cancel
            </Button>
          </>
        )}
      </div>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-4">Personal information</div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            id="fullName"
            label="Full name"
            value={form.fullName}
            onChange={set("fullName")}
            error={errors.fullName}
            disabled={dis}
          />
          <Field
            id="email"
            label="Email"
            value={form.email}
            onChange={set("email")}
            error={errors.email}
            disabled={dis}
          />
          <Field
            id="mobile"
            label="Mobile number"
            value={form.mobile}
            onChange={set("mobile")}
            error={errors.mobile}
            disabled={dis}
          />
        </div>
      </DataCard>

      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-4">Business information</div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            id="companyName"
            label="Company / business name"
            value={form.companyName}
            onChange={set("companyName")}
            error={errors.companyName}
            disabled={dis}
          />
          <div className="space-y-1.5">
            <Label
              htmlFor="businessType"
              className="text-xs uppercase tracking-widest text-muted-foreground"
            >
              Business type
            </Label>
            <Select value={form.businessType} onValueChange={set("businessType")} disabled={dis}>
              <SelectTrigger id="businessType" className="rounded-xl">
                <SelectValue placeholder="Select business type" />
              </SelectTrigger>
              <SelectContent>
                {BUSINESS_TYPES.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.businessType ? (
              <p className="text-xs text-destructive">{errors.businessType}</p>
            ) : null}
          </div>
          <Field
            id="gstin"
            label="GSTIN (if applicable)"
            value={form.gstin}
            onChange={set("gstin")}
            error={errors.gstin}
            disabled={dis}
            placeholder="Not registered"
          />
          <Field
            id="addressLine"
            label="Business address"
            value={form.addressLine}
            onChange={set("addressLine")}
            error={errors.addressLine}
            disabled={dis}
          />
          <Field
            id="city"
            label="City"
            value={form.city}
            onChange={set("city")}
            error={errors.city}
            disabled={dis}
          />
          <Field
            id="state"
            label="State"
            value={form.state}
            onChange={set("state")}
            error={errors.state}
            disabled={dis}
          />
          <Field
            id="pincode"
            label="PIN code"
            value={form.pincode}
            onChange={set("pincode")}
            error={errors.pincode}
            disabled={dis}
          />
          <Field
            id="contactPerson"
            label="Contact person"
            value={form.contactPerson}
            onChange={set("contactPerson")}
            error={errors.contactPerson}
            disabled={dis}
          />
          <Field
            id="contactPhone"
            label="Contact number"
            value={form.contactPhone}
            onChange={set("contactPhone")}
            error={errors.contactPhone}
            disabled={dis}
          />
        </div>
        {!form.gstin ? (
          <p className="mt-4 text-xs text-muted-foreground">
            No GSTIN on record — add one if your business is GST registered.
          </p>
        ) : null}
      </DataCard>

      <DataCard className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="text-sm font-semibold">Account information</div>
          <div className="ml-auto">
            <StatusBadge status={userAccountInfo.status} />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Customer ID
            </div>
            <div className="mt-0.5 text-sm font-medium">{userAccountInfo.customerId}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Account status
            </div>
            <div className="mt-0.5 text-sm font-medium">{userAccountInfo.status}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Associated dealer
            </div>
            <div className="mt-0.5 text-sm font-medium">
              {userAccountInfo.associatedDealer || "—"}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">
              Customer since
            </div>
            <div className="mt-0.5 text-sm font-medium">{userAccountInfo.memberSince}</div>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Account details are managed by GoBill. Contact support to change them.
        </p>
      </DataCard>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm sensitive changes</AlertDialogTitle>
            <AlertDialogDescription>
              You're changing {sensitiveChanges.join(", ")}. These details are used for billing,
              login and GST documents. Do you want to save them?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void persist();
              }}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save changes"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
