/**
 * Dealer Settings — /dashboard/dealer/settings
 *
 * Dealer-scoped settings only (profile, company, contact, bank, GST,
 * commission, notifications, account, password). DEMO state only — values are
 * held in component state and seeded from the dealer demo dataset.
 */
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { dealerBank, dealerProfile, inr } from "@/lib/dealer-dashboard-data";

export const Route = createFileRoute("/dashboard/dealer/settings")({
  head: () => ({
    meta: [
      { title: "Dealer Settings — GoBill ERP" },
      {
        name: "description",
        content:
          "Manage dealer profile, company, bank, GST, commission, notification and account settings.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerSettingsPage,
});

function Field({
  label,
  value,
  onChange,
  type = "text",
  disabled,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        className="h-11 rounded-xl"
      />
    </div>
  );
}

function DealerSettingsPage() {
  const { signOut } = useAuth();

  // Dealer profile
  const [dealerName, setDealerName] = useState(dealerProfile.dealerName);
  const [contactPerson, setContactPerson] = useState(dealerProfile.contactPerson);
  const [territory, setTerritory] = useState(dealerProfile.territory);

  // Company
  const [companyName, setCompanyName] = useState(dealerProfile.companyName);
  const [branch, setBranch] = useState(dealerProfile.branch);
  const [address, setAddress] = useState(dealerProfile.address);

  // Contact
  const [email, setEmail] = useState(dealerProfile.email);
  const [mobile, setMobile] = useState(dealerProfile.mobile);
  const [altPhone, setAltPhone] = useState("+91 80 4123 9900");

  // Bank
  const [accountName, setAccountName] = useState(dealerBank.accountName);
  const [bankName, setBankName] = useState(dealerBank.bankName);
  const [accountNumber, setAccountNumber] = useState(dealerBank.accountNumber);
  const [ifsc, setIfsc] = useState(dealerBank.ifsc);
  const [bankBranch, setBankBranch] = useState(dealerBank.branch);
  const [upi, setUpi] = useState(dealerBank.upi);

  // GST
  const [gstin, setGstin] = useState("29AACCA1234K1ZP");
  const [pan, setPan] = useState("AACCA1234K");
  const [gstState, setGstState] = useState("Karnataka (29)");
  const [gstRegistered, setGstRegistered] = useState(true);

  // Notifications
  const [notify, setNotify] = useState({
    commission: true,
    payout: true,
    licenseExpiry: true,
    followUp: true,
    offers: false,
    email: true,
    sms: false,
  });

  // Account / password
  const [twoFactor, setTwoFactor] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const save = (section: string) => toast.success(`${section} saved (demo)`);

  const changePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Fill in all password fields");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast.success("Password updated (demo)");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your dealer profile, payouts, GST and account preferences."
      />

      {/* Dealer Profile */}
      <DataCard className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold">Dealer Profile</div>
            <div className="text-sm text-muted-foreground">
              Dealer code {dealerProfile.dealerCode} · Member since {dealerProfile.memberSince}
            </div>
          </div>
          <StatusBadge status={dealerProfile.status} />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Dealer name" value={dealerName} onChange={setDealerName} />
          <Field label="Contact person" value={contactPerson} onChange={setContactPerson} />
          <Field label="Territory" value={territory} onChange={setTerritory} />
          <Field label="Dealer code" value={dealerProfile.dealerCode} disabled />
        </div>
        <div className="flex justify-end">
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => save("Dealer profile")}
          >
            Save profile
          </Button>
        </div>
      </DataCard>

      {/* Company Information */}
      <DataCard className="p-5 space-y-4">
        <div className="font-semibold">Company Information</div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Company name" value={companyName} onChange={setCompanyName} />
          <Field label="Branch" value={branch} onChange={setBranch} />
          <Field label="Registered address" value={address} onChange={setAddress} />
        </div>
        <div className="flex justify-end">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => save("Company information")}
          >
            Save company
          </Button>
        </div>
      </DataCard>

      {/* Contact Details */}
      <DataCard className="p-5 space-y-4">
        <div className="font-semibold">Contact Details</div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Email" type="email" value={email} onChange={setEmail} />
          <Field label="Mobile" value={mobile} onChange={setMobile} />
          <Field label="Alternate phone" value={altPhone} onChange={setAltPhone} />
        </div>
        <div className="flex justify-end">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => save("Contact details")}
          >
            Save contact
          </Button>
        </div>
      </DataCard>

      {/* Bank Details */}
      <DataCard className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold">Bank Details</div>
            <div className="text-sm text-muted-foreground">Used for commission payouts.</div>
          </div>
          <StatusBadge status={dealerBank.kycStatus} />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Account holder" value={accountName} onChange={setAccountName} />
          <Field label="Bank name" value={bankName} onChange={setBankName} />
          <Field label="Account number" value={accountNumber} onChange={setAccountNumber} />
          <Field label="IFSC" value={ifsc} onChange={setIfsc} />
          <Field label="Bank branch" value={bankBranch} onChange={setBankBranch} />
          <Field label="UPI ID" value={upi} onChange={setUpi} />
        </div>
        <div className="flex justify-end">
          <Button variant="outline" className="rounded-full" onClick={() => save("Bank details")}>
            Save bank details
          </Button>
        </div>
      </DataCard>

      {/* GST Details */}
      <DataCard className="p-5 space-y-4">
        <div className="font-semibold">GST Details</div>
        <div className="flex items-center justify-between rounded-xl border p-3">
          <div>
            <div className="text-sm font-medium">GST registered</div>
            <div className="text-xs text-muted-foreground">
              Invoices will include GST when enabled.
            </div>
          </div>
          <Switch checked={gstRegistered} onCheckedChange={setGstRegistered} />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="GSTIN" value={gstin} onChange={setGstin} disabled={!gstRegistered} />
          <Field label="PAN" value={pan} onChange={setPan} />
          <Field
            label="State / code"
            value={gstState}
            onChange={setGstState}
            disabled={!gstRegistered}
          />
        </div>
        <div className="flex justify-end">
          <Button variant="outline" className="rounded-full" onClick={() => save("GST details")}>
            Save GST details
          </Button>
        </div>
      </DataCard>

      {/* Commission Information */}
      <DataCard className="p-5 space-y-4">
        <div className="font-semibold">Commission Information</div>
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Commission rate" value={`${dealerProfile.commissionRate}%`} disabled />
          <Field label="Credit limit" value={inr(dealerProfile.creditLimit)} disabled />
          <Field label="Credit used" value={inr(dealerProfile.creditUsed)} disabled />
          <Field label="Pending payout" value={inr(dealerBank.pendingPayout)} disabled />
        </div>
        <p className="text-xs text-muted-foreground">
          Commission rate and credit limits are set by GoBill admin. Contact your account manager to
          request a change.
        </p>
      </DataCard>

      {/* Notification Preferences */}
      <DataCard className="p-5 space-y-4">
        <div className="font-semibold">Notification Preferences</div>
        <div className="grid gap-3 md:grid-cols-2">
          {[
            ["commission", "Commission updates"],
            ["payout", "Payout updates"],
            ["licenseExpiry", "License expiry alerts"],
            ["followUp", "Follow-up reminders"],
            ["offers", "Offer announcements"],
            ["email", "Email notifications"],
            ["sms", "SMS notifications"],
          ].map(([key, label]) => (
            <div key={key} className="flex items-center justify-between rounded-xl border p-3">
              <span className="text-sm">{label}</span>
              <Switch
                checked={notify[key as keyof typeof notify]}
                onCheckedChange={(v) => setNotify((n) => ({ ...n, [key]: v }))}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => save("Notification preferences")}
          >
            Save preferences
          </Button>
        </div>
      </DataCard>

      {/* Account Settings + Change Password */}
      <DataCard className="p-5 space-y-4">
        <div className="font-semibold">Account Settings</div>
        <div className="flex items-center justify-between rounded-xl border p-3">
          <div>
            <div className="text-sm font-medium">Two-factor authentication</div>
            <div className="text-xs text-muted-foreground">
              Available once real authentication is connected.
            </div>
          </div>
          <Switch checked={twoFactor} onCheckedChange={setTwoFactor} />
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="font-semibold text-sm">Change Password</div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Current password</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-11 rounded-xl pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Field
              label="New password"
              type="password"
              value={newPassword}
              onChange={setNewPassword}
            />
            <Field
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" className="rounded-full" onClick={() => void signOut()}>
              Sign out
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              onClick={changePassword}
            >
              Update password
            </Button>
          </div>
        </div>
      </DataCard>
    </div>
  );
}
