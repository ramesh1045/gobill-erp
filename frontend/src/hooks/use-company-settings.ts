// Central hook to read company settings + resolve the logo image URL.
// Emits/listens to a "gobill-company" event so sidebar/logo/etc. refresh
// immediately after the Settings page saves changes.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const COMPANY_EVENT = "gobill-company";
export const LOGO_BUCKET = "company-logos";
// Demo app currently pins a single company id (matches use-auth.ts).
export const DEMO_COMPANY_ID = "00000000-0000-0000-0000-000000000001";

export type CompanySettings = {
  company_id: string;
  name: string;
  legal_name: string;
  logo_url: string;
  logo_path: string;
  gstin: string;
  pan: string;
  cin: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  postal_code: string;
  country: string;
  state: string;
  city: string;
  currency: string;
  timezone: string;
  language: string;
  financial_year: string;
  invoice_prefix: string;
  invoice_format: string;
  gst_enabled: boolean;
  default_tax: number;
  round_off: boolean;
  two_factor: boolean;
  session_timeout: number;
  email_notifications: boolean;
  browser_notifications: boolean;
  theme: string;
  accent_color: string;
};

export function normalizeSettings(r: Record<string, unknown>): CompanySettings {
  return {
    company_id: String(r.company_id ?? DEMO_COMPANY_ID),
    name: (r.name as string) ?? "",
    legal_name: (r.legal_name as string) ?? "",
    logo_url: (r.logo_url as string) ?? "",
    logo_path: (r.logo_path as string) ?? "",
    gstin: (r.gstin as string) ?? "",
    pan: (r.pan as string) ?? "",
    cin: (r.cin as string) ?? "",
    email: (r.email as string) ?? "",
    phone: (r.phone as string) ?? "",
    website: (r.website as string) ?? "",
    address: (r.address as string) ?? "",
    postal_code: (r.postal_code as string) ?? "",
    country: (r.country as string) ?? "IN",
    state: (r.state as string) ?? "",
    city: (r.city as string) ?? "",
    currency: (r.currency as string) ?? "INR",
    timezone: (r.timezone as string) ?? "Asia/Kolkata",
    language: (r.language as string) ?? "en",
    financial_year: (r.financial_year as string) ?? "Apr-Mar",
    invoice_prefix: (r.invoice_prefix as string) ?? "INV",
    invoice_format: (r.invoice_format as string) ?? "INV-{YYYY}-{0000}",
    gst_enabled: (r.gst_enabled as boolean) ?? true,
    default_tax: Number(r.default_tax ?? 18),
    round_off: (r.round_off as boolean) ?? true,
    two_factor: (r.two_factor as boolean) ?? false,
    session_timeout: Number(r.session_timeout ?? 30),
    email_notifications: (r.email_notifications as boolean) ?? true,
    browser_notifications: (r.browser_notifications as boolean) ?? false,
    theme: (r.theme as string) ?? "system",
    accent_color: (r.accent_color as string) ?? "#6366f1",
  };
}

export function emitCompanyChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(COMPANY_EVENT));
}

/** Resolve the display URL for a logo stored in the private bucket. */
export async function resolveLogoUrl(path: string | null | undefined): Promise<string> {
  if (!path) return "";
  const { data } = await supabase.storage.from(LOGO_BUCKET).createSignedUrl(path, 60 * 60 * 24 * 7);
  return data?.signedUrl ?? "";
}

export function useCompanySettings(companyId: string = DEMO_COMPANY_ID) {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [logoDisplayUrl, setLogoDisplayUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("company_settings")
      .select("*")
      .eq("company_id", companyId)
      .maybeSingle();
    const row = data ? normalizeSettings(data as Record<string, unknown>) : null;
    setSettings(row);
    if (row?.logo_path) setLogoDisplayUrl(await resolveLogoUrl(row.logo_path));
    else setLogoDisplayUrl("");
    setLoading(false);
  }, [companyId]);

  useEffect(() => {
    load();
    const handler = () => load();
    if (typeof window !== "undefined") window.addEventListener(COMPANY_EVENT, handler);
    return () => {
      if (typeof window !== "undefined") window.removeEventListener(COMPANY_EVENT, handler);
    };
  }, [load]);

  return { settings, logoDisplayUrl, loading, refresh: load };
}
