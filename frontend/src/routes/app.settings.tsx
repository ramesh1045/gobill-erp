import { createFileRoute } from "@tanstack/react-router";
import { DataCard, PageHeader } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bell,
  Building2,
  CreditCard,
  Globe,
  Palette,
  ShieldCheck,
  User,
  Loader2,
  Upload,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import {
  COMPANY_EVENT,
  DEMO_COMPANY_ID,
  LOGO_BUCKET,
  emitCompanyChanged,
  normalizeSettings,
  resolveLogoUrl,
  type CompanySettings,
} from "@/hooks/use-company-settings";

const sections = [
  { id: "profile", t: "Profile", i: User },
  { id: "company", t: "Company", i: Building2 },
  { id: "localization", t: "Localization", i: Globe },
  { id: "billing", t: "Billing", i: CreditCard },
  { id: "security", t: "Security", i: ShieldCheck },
  { id: "notifications", t: "Notifications", i: Bell },
  { id: "appearance", t: "Appearance", i: Palette },
];

const GST_PRESETS = [0, 3, 5, 6, 10, 12, 18, 28];

export const Route = createFileRoute("/app/settings")({ component: Settings });

const companyInfoSchema = z.object({
  name: z.string().trim().min(1, "Company name is required").max(200),
  email: z.string().trim().email("Invalid email").max(255).or(z.literal("")),
  phone: z.string().trim().max(30).optional(),
  gstin: z.string().trim().max(20).optional(),
  pan: z.string().trim().max(20).optional(),
  cin: z.string().trim().max(30).optional(),
  website: z.string().trim().max(255).optional(),
  address: z.string().trim().max(500).optional(),
  postal_code: z.string().trim().max(20).optional(),
});

const passwordSchema = z.object({
  current: z.string().min(1, "Current password required"),
  next: z.string().min(6, "New password must be at least 6 characters"),
});

function Settings() {
  const [tab, setTab] = useState("profile");
  const {
    company,
    adminProfile,
    updateAdminProfile,
    refresh,
    changePassword: changeAccountPassword,
  } = useAuth();

  const companyId = company?.id ?? DEMO_COMPANY_ID;
  const [row, setRow] = useState<CompanySettings | null>(null);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dirtyRef = useRef(false);

  // GST select state (either preset value or "custom")
  const [gstMode, setGstMode] = useState<string>("18");

  // Load settings
  useEffect(() => {
    let alive = true;
    if (!companyId) return;
    setFetching(true);
    (async () => {
      const { data, error } = await supabase
        .from("company_settings")
        .select("*")
        .eq("company_id", companyId)
        .maybeSingle();
      if (!alive) return;
      if (error) {
        toast.error(`Failed to load settings: ${error.message}`);
        setFetching(false);
        return;
      }
      let normalized: CompanySettings | null = null;
      if (!data) {
        const { data: inserted, error: insErr } = await supabase
          .from("company_settings")
          .insert({ company_id: companyId, name: company?.name ?? "" })
          .select("*")
          .single();
        if (insErr) toast.error(`Failed to init settings: ${insErr.message}`);
        else if (inserted) normalized = normalizeSettings(inserted as Record<string, unknown>);
      } else {
        normalized = normalizeSettings(data as Record<string, unknown>);
      }
      if (!alive) return;
      setRow(normalized);
      if (normalized?.logo_path) {
        setLogoPreview(await resolveLogoUrl(normalized.logo_path));
      }
      if (normalized) {
        const t = Number(normalized.default_tax);
        setGstMode(GST_PRESETS.includes(t) ? String(t) : "custom");
      }
      if (alive) setFetching(false);
    })();
    return () => {
      alive = false;
    };
  }, [companyId, company?.name]);

  const patch = (p: Partial<CompanySettings>) => {
    dirtyRef.current = true;
    setRow((r) => (r ? { ...r, ...p } : r));
  };

  // Profile tab (admin, local)
  const [fullName, setFullName] = useState(adminProfile.full_name);
  const [profileEmail, setProfileEmail] = useState(adminProfile.email);
  const [profilePhone, setProfilePhone] = useState(adminProfile.phone);
  const [savingProfile, setSavingProfile] = useState(false);
  useEffect(() => {
    setFullName(adminProfile.full_name);
    setProfileEmail(adminProfile.email);
    setProfilePhone(adminProfile.phone);
  }, [adminProfile]);

  const saveProfile = async () => {
    if (!fullName.trim()) {
      toast.error("Full name is required");
      return;
    }
    setSavingProfile(true);
    try {
      await updateAdminProfile({
        full_name: fullName.trim(),
        email: profileEmail.trim(),
        phone: profilePhone.trim(),
      });
    } catch (e) {
      setSavingProfile(false);
      toast.error(e instanceof Error ? e.message : "Could not update profile");
      return;
    }
    setSavingProfile(false);
    toast.success("Profile updated");
    await refresh();
  };

  // Security tab: password change against demo admin profile
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNext, setPwNext] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const changePassword = async () => {
    const parsed = passwordSchema.safeParse({ current: pwCurrent, next: pwNext });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setSavingPw(true);
    const err = await changeAccountPassword(pwCurrent, pwNext);
    setSavingPw(false);
    if (err) {
      toast.error(err);
      return;
    }
    setPwCurrent("");
    setPwNext("");
    toast.success("Password updated. Next login will use the new password.");
  };

  // Logo upload
  const onLogoPick = () => fileInputRef.current?.click();

  const onLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // reset so same file can be re-picked
    if (!file || !row || !companyId) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Logo must be under 5 MB");
      return;
    }

    // Local preview first
    const localUrl = URL.createObjectURL(file);
    setLogoPreview(localUrl);

    setUploadingLogo(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${companyId}/logo-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(LOGO_BUCKET).upload(path, file, {
      upsert: true,
      contentType: file.type,
    });
    if (upErr) {
      toast.error(`Upload failed: ${upErr.message}`);
      setUploadingLogo(false);
      return;
    }
    // Remove previous file (best effort)
    if (row.logo_path && row.logo_path !== path) {
      await supabase.storage.from(LOGO_BUCKET).remove([row.logo_path]);
    }
    const signed = await resolveLogoUrl(path);
    patch({ logo_path: path, logo_url: signed });
    setLogoPreview(signed);
    setUploadingLogo(false);

    // Persist immediately so sidebar/other consumers update
    const { error: saveErr } = await supabase
      .from("company_settings")
      .update({ logo_path: path, logo_url: signed })
      .eq("company_id", companyId);
    if (saveErr) toast.error(`Save failed: ${saveErr.message}`);
    else {
      toast.success("Logo updated");
      emitCompanyChanged();
    }
  };

  const removeLogo = async () => {
    if (!row || !companyId) return;
    if (row.logo_path) {
      await supabase.storage.from(LOGO_BUCKET).remove([row.logo_path]);
    }
    patch({ logo_path: "", logo_url: "" });
    setLogoPreview("");
    const { error } = await supabase
      .from("company_settings")
      .update({ logo_path: "", logo_url: "" })
      .eq("company_id", companyId);
    if (error) toast.error(`Save failed: ${error.message}`);
    else {
      toast.success("Logo removed");
      emitCompanyChanged();
    }
  };

  // GST select handler
  const onGstChange = (val: string) => {
    setGstMode(val);
    if (val !== "custom") patch({ default_tax: Number(val) });
  };

  // Persist a section to Supabase
  const saveCompanySettings = async (validateInfo = false) => {
    if (!row || !companyId) return;
    if (validateInfo) {
      const parsed = companyInfoSchema.safeParse({
        name: row.name,
        email: row.email,
        phone: row.phone,
        gstin: row.gstin,
        pan: row.pan,
        cin: row.cin,
        website: row.website,
        address: row.address,
        postal_code: row.postal_code,
      });
      if (!parsed.success) {
        toast.error(parsed.error.issues[0].message);
        return;
      }
    }
    setSaving(true);
    const { company_id: _cid, ...update } = row;
    const { error } = await supabase
      .from("company_settings")
      .update(update)
      .eq("company_id", companyId);
    setSaving(false);
    if (error) toast.error(`Save failed: ${error.message}`);
    else {
      dirtyRef.current = false;
      toast.success("Settings saved");
      emitCompanyChanged();
    }
  };

  const initials = useMemo(
    () =>
      (fullName || profileEmail || "?")
        .split(/[.\s@]/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase())
        .join("") || "?",
    [fullName, profileEmail],
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Configure your organization." actions={<></>} />
      <div className="grid lg:grid-cols-[260px_1fr] gap-4">
        <DataCard className="p-3 h-fit">
          <ul className="space-y-0.5">
            {sections.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => setTab(s.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition ${tab === s.id ? "bg-gradient-primary text-primary-foreground shadow-glow" : "hover:bg-accent/50"}`}
                >
                  <s.i className="h-4 w-4" /> {s.t}
                </button>
              </li>
            ))}
          </ul>
        </DataCard>

        <DataCard className="p-6">
          {fetching && tab !== "profile" && tab !== "security" ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading settings…
            </div>
          ) : null}

          {tab === "profile" && (
            <div className="grid gap-5 max-w-xl">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-gradient-primary text-primary-foreground grid place-items-center text-xl font-bold shadow-glow overflow-hidden">
                  {adminProfile.avatar_url ? (
                    <img
                      src={adminProfile.avatar_url}
                      className="h-full w-full object-cover"
                      alt=""
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div>
                  <div className="font-semibold">{fullName || "Unnamed user"}</div>
                  <div className="text-sm text-muted-foreground">{profileEmail}</div>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="grid gap-1.5">
                  <Label>Full name</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Email</Label>
                  <Input value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Phone</Label>
                  <Input value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
                </div>
              </div>
              <Button
                onClick={saveProfile}
                disabled={savingProfile}
                className="w-fit rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save profile"}
              </Button>
            </div>
          )}

          {tab === "company" && row && (
            <div className="grid gap-5 max-w-3xl">
              {/* Logo uploader */}
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-2xl bg-gradient-primary text-primary-foreground grid place-items-center text-2xl font-bold shadow-glow overflow-hidden">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Company logo"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    row.name?.charAt(0)?.toUpperCase() || "G"
                  )}
                </div>
                <div className="grid gap-2">
                  <Label>Company logo</Label>
                  <div className="flex gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={onLogoChange}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onLogoPick}
                      disabled={uploadingLogo}
                      className="rounded-full h-9"
                    >
                      {uploadingLogo ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Uploading…
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-1.5" /> Upload logo
                        </>
                      )}
                    </Button>
                    {logoPreview && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={removeLogo}
                        className="rounded-full h-9 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-1.5" /> Remove
                      </Button>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">PNG, JPG or SVG · up to 5 MB</div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="grid gap-1.5">
                  <Label>Company name *</Label>
                  <Input value={row.name} onChange={(e) => patch({ name: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Legal name</Label>
                  <Input
                    value={row.legal_name}
                    onChange={(e) => patch({ legal_name: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>GST number</Label>
                  <Input value={row.gstin} onChange={(e) => patch({ gstin: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>PAN number</Label>
                  <Input value={row.pan} onChange={(e) => patch({ pan: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>CIN (optional)</Label>
                  <Input value={row.cin} onChange={(e) => patch({ cin: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Business email</Label>
                  <Input
                    type="email"
                    value={row.email}
                    onChange={(e) => patch({ email: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Business phone</Label>
                  <Input value={row.phone} onChange={(e) => patch({ phone: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Website</Label>
                  <Input value={row.website} onChange={(e) => patch({ website: e.target.value })} />
                </div>
                <div className="grid gap-1.5 sm:col-span-2">
                  <Label>Address</Label>
                  <Input value={row.address} onChange={(e) => patch({ address: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>City</Label>
                  <Input value={row.city} onChange={(e) => patch({ city: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>State</Label>
                  <Input value={row.state} onChange={(e) => patch({ state: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Country</Label>
                  <Input value={row.country} onChange={(e) => patch({ country: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Postal code</Label>
                  <Input
                    value={row.postal_code}
                    onChange={(e) => patch({ postal_code: e.target.value })}
                  />
                </div>
              </div>
              <Button
                onClick={() => saveCompanySettings(true)}
                disabled={saving}
                className="w-fit rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
              </Button>
            </div>
          )}

          {tab === "localization" && row && (
            <div className="grid gap-5 max-w-3xl">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="grid gap-1.5">
                  <Label>Country</Label>
                  <Input value={row.country} onChange={(e) => patch({ country: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>State</Label>
                  <Input value={row.state} onChange={(e) => patch({ state: e.target.value })} />
                </div>
                <div className="grid gap-1.5">
                  <Label>Currency</Label>
                  <Input
                    value={row.currency}
                    onChange={(e) => patch({ currency: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Time zone</Label>
                  <Input
                    value={row.timezone}
                    onChange={(e) => patch({ timezone: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Language</Label>
                  <Input
                    value={row.language}
                    onChange={(e) => patch({ language: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Financial year</Label>
                  <Input
                    value={row.financial_year}
                    placeholder="Apr-Mar"
                    onChange={(e) => patch({ financial_year: e.target.value })}
                  />
                </div>
              </div>
              <Button
                onClick={() => saveCompanySettings()}
                disabled={saving}
                className="w-fit rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
              </Button>
            </div>
          )}

          {tab === "billing" && row && (
            <div className="grid gap-5 max-w-3xl">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="grid gap-1.5">
                  <Label>Invoice prefix</Label>
                  <Input
                    value={row.invoice_prefix}
                    onChange={(e) => patch({ invoice_prefix: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Invoice number format</Label>
                  <Input
                    value={row.invoice_format}
                    placeholder="INV-{YYYY}-{0000}"
                    onChange={(e) => patch({ invoice_format: e.target.value })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Default GST rate</Label>
                  <Select value={gstMode} onValueChange={onGstChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select GST rate" />
                    </SelectTrigger>
                    <SelectContent>
                      {GST_PRESETS.map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n}%
                        </SelectItem>
                      ))}
                      <SelectItem value="custom">Custom…</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {gstMode === "custom" && (
                  <div className="grid gap-1.5">
                    <Label>Custom GST rate (%)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={row.default_tax}
                      onChange={(e) => patch({ default_tax: Number(e.target.value) })}
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">GST enabled</div>
                  <div className="text-xs text-muted-foreground">
                    Apply GST on invoices, products & purchases
                  </div>
                </div>
                <Switch
                  checked={row.gst_enabled}
                  onCheckedChange={(v) => patch({ gst_enabled: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">Round off</div>
                  <div className="text-xs text-muted-foreground">
                    Round invoice totals to nearest integer
                  </div>
                </div>
                <Switch checked={row.round_off} onCheckedChange={(v) => patch({ round_off: v })} />
              </div>
              <Button
                onClick={() => saveCompanySettings()}
                disabled={saving}
                className="w-fit rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
              </Button>
            </div>
          )}

          {tab === "security" && row && (
            <div className="grid gap-5 max-w-xl">
              <div className="grid gap-3">
                <div className="font-medium text-sm">Change password</div>
                <div className="grid gap-1.5">
                  <Label>Current password</Label>
                  <Input
                    type="password"
                    value={pwCurrent}
                    onChange={(e) => setPwCurrent(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>New password</Label>
                  <Input
                    type="password"
                    value={pwNext}
                    onChange={(e) => setPwNext(e.target.value)}
                  />
                </div>
                <Button
                  onClick={changePassword}
                  disabled={savingPw}
                  className="w-fit rounded-full h-9 bg-gradient-primary text-primary-foreground shadow-glow"
                >
                  {savingPw ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update password"}
                </Button>
              </div>
              <div className="flex items-center justify-between pt-2 border-t">
                <div>
                  <div className="font-medium text-sm">Two-factor authentication</div>
                  <div className="text-xs text-muted-foreground">
                    Require an extra step at sign-in
                  </div>
                </div>
                <Switch
                  checked={row.two_factor}
                  onCheckedChange={(v) => patch({ two_factor: v })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Session timeout (minutes)</Label>
                <Input
                  type="number"
                  min={5}
                  value={row.session_timeout}
                  onChange={(e) => patch({ session_timeout: Number(e.target.value) })}
                />
              </div>
              <Button
                onClick={() => saveCompanySettings()}
                disabled={saving}
                className="w-fit rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
              </Button>
            </div>
          )}

          {tab === "notifications" && row && (
            <div className="grid gap-5 max-w-xl">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">Email notifications</div>
                  <div className="text-xs text-muted-foreground">
                    Invoices, payments, and alerts
                  </div>
                </div>
                <Switch
                  checked={row.email_notifications}
                  onCheckedChange={(v) => patch({ email_notifications: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">Browser notifications</div>
                  <div className="text-xs text-muted-foreground">Show desktop pop-ups</div>
                </div>
                <Switch
                  checked={row.browser_notifications}
                  onCheckedChange={(v) => patch({ browser_notifications: v })}
                />
              </div>
              <Button
                onClick={() => saveCompanySettings()}
                disabled={saving}
                className="w-fit rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
              </Button>
            </div>
          )}

          {tab === "appearance" && row && (
            <div className="grid gap-5 max-w-xl">
              <div className="grid gap-1.5">
                <Label>Theme</Label>
                <div className="flex gap-2">
                  {(["light", "dark", "system"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => patch({ theme: t })}
                      className={`px-4 py-2 rounded-xl text-sm border transition ${row.theme === t ? "bg-gradient-primary text-primary-foreground shadow-glow border-transparent" : "hover:bg-accent/50"}`}
                    >
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label>Accent color</Label>
                <div className="flex items-center gap-3">
                  <Input
                    type="color"
                    value={row.accent_color}
                    onChange={(e) => patch({ accent_color: e.target.value })}
                    className="h-10 w-16 p-1"
                  />
                  <Input
                    value={row.accent_color}
                    onChange={(e) => patch({ accent_color: e.target.value })}
                    className="max-w-[160px]"
                  />
                </div>
              </div>
              <Button
                onClick={() => saveCompanySettings()}
                disabled={saving}
                className="w-fit rounded-full h-10 bg-gradient-primary text-primary-foreground shadow-glow"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
              </Button>
            </div>
          )}
        </DataCard>
      </div>
    </div>
  );
}

// Silence unused import warning about COMPANY_EVENT (kept for symmetry with hook)
void COMPANY_EVENT;
