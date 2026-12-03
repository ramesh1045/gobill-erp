/**
 * Dealer-scoped persisted collections for the Dealer Console.
 *
 * Reuses the existing `useCollection` store (localStorage) and the existing
 * dealer demo datasets as seeds — no new data structures, no new backend.
 * Every key is dealer-prefixed so dealer data stays isolated from Admin,
 * Referral, Staff and End-User modules.
 */
import { useCollection } from "@/lib/admin-store";
import {
  dealerCommissions,
  dealerLicenses,
  dealerOffers,
  dealerProfile,
  dealerReferrals,
  type DealerCommissionRow,
  type DealerLicense,
  type DealerOffer,
  type DealerReferral,
} from "@/lib/dealer-dashboard-data";

const KEY = {
  commissions: `dealer.${dealerProfile.dealerCode}.commissions`,
  referrals: `dealer.${dealerProfile.dealerCode}.referrals`,
  licenses: `dealer.${dealerProfile.dealerCode}.licenses`,
  offers: `dealer.${dealerProfile.dealerCode}.offers`,
} as const;

export const useDealerCommissions = () =>
  useCollection<DealerCommissionRow>(KEY.commissions, dealerCommissions);
export const useDealerReferrals = () =>
  useCollection<DealerReferral>(KEY.referrals, dealerReferrals);
export const useDealerLicenses = () => useCollection<DealerLicense>(KEY.licenses, dealerLicenses);
export const useDealerOffers = () => useCollection<DealerOffer>(KEY.offers, dealerOffers);

/** Next sequential id for a dealer collection, e.g. DCM-7411. */
export function nextDealerId(prefix: string, rows: { id: string }[]): string {
  const max = rows.reduce((m, r) => {
    const n = Number(String(r.id).replace(/\D/g, ""));
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `${prefix}-${max + 1}`;
}

/** "23 Sep 2026" — the label format used across all dealer datasets. */
export function dealerDateLabel(d: Date = new Date()): string {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** Parses the dealer date label back into a Date (falls back to today). */
export function parseDealerDate(label: string): Date {
  const t = Date.parse(label);
  return Number.isNaN(t) ? new Date() : new Date(t);
}

/** yyyy-mm-dd for <input type="date"> round-trips. */
export function toDateInput(label: string): string {
  const d = parseDealerDate(label);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fromDateInput(value: string): string {
  if (!value) return dealerDateLabel();
  return dealerDateLabel(new Date(`${value}T00:00:00`));
}

/** Commission amount — same rule as the seeded dataset (rounded rupees). */
export function commissionAmount(txnAmount: number, pct: number): number {
  return Math.round((txnAmount * pct) / 100);
}

const PLAN_CODE: Record<string, string> = {
  "GoBill Free": "FRE",
  "GoBill Standard": "STD",
  "GoBill Premium": "PRE",
  "GoBill Enterprise": "ENT",
};

/** License key in the existing GB-XXX-YYYY-####-AA## shape, unique per list. */
export function generateDealerLicenseKey(plan: string, existing: string[]): string {
  const code = PLAN_CODE[plan] ?? plan.slice(0, 3).toUpperCase();
  const year = new Date().getFullYear();
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const pick = () => letters[Math.floor(Math.random() * letters.length)];
  for (let i = 0; i < 50; i++) {
    const key = `GB-${code}-${year}-${String(Math.floor(1000 + Math.random() * 9000))}-${pick()}${pick()}${String(Math.floor(10 + Math.random() * 90))}`;
    if (!existing.some((k) => k.toUpperCase() === key.toUpperCase())) return key;
  }
  return `GB-${code}-${year}-${Date.now().toString().slice(-4)}-ZZ99`;
}

/** License status derived from expiry (60-day "Expiring Soon" window). */
export function licenseStatusFor(expiry: string): DealerLicense["status"] {
  const days = Math.ceil((parseDealerDate(expiry).getTime() - Date.now()) / 86400000);
  if (days < 0) return "Expired";
  if (days <= 60) return "Expiring Soon";
  return "Active";
}

/** Offer status derived from the stored validity range where parseable. */
export function offerStatusFor(
  validity: string,
  fallback: DealerOffer["status"],
): DealerOffer["status"] {
  const parts = validity.split(/–|-|to/).map((p) => p.trim());
  if (parts.length < 2) return fallback;
  const end = Date.parse(parts[parts.length - 1] ?? "");
  const start = Date.parse(parts[0] ?? "");
  const now = Date.now();
  if (!Number.isNaN(end) && end < now) return "Expired";
  if (!Number.isNaN(start) && start > now) return "Upcoming";
  return Number.isNaN(end) ? fallback : "Active";
}

/** Commission roll-up used by the Commissions KPIs (live rows, not seeds). */
export function commissionTotals(rows: DealerCommissionRow[]) {
  const sum = (s: DealerCommissionRow["status"]) =>
    rows.filter((r) => r.status === s).reduce((a, r) => a + r.amount, 0);
  const pending = sum("Pending");
  const approved = sum("Approved");
  const paid = sum("Paid");
  return { pending, approved, paid, total: pending + approved + paid };
}

/* ---------------- Payouts ---------------- */
import { dealerBank, dealerPayouts, type DealerPayout } from "@/lib/dealer-dashboard-data";

export const useDealerPayouts = () =>
  useCollection<DealerPayout>(`dealer.${dealerProfile.dealerCode}.payouts`, dealerPayouts);

const SEED_PAYOUT_IDS = new Set(dealerPayouts.map((p) => p.id));

/** Eligible balance = dealer's settled pending balance minus requests this dealer has raised since. */
export function eligiblePayout(rows: DealerPayout[]): number {
  const requested = rows
    .filter((r) => !SEED_PAYOUT_IDS.has(r.id) && r.status !== "Rejected")
    .reduce((s, r) => s + r.amount, 0);
  return Math.max(0, dealerBank.pendingPayout - requested);
}

export type PayoutRequestInput = {
  amount: number;
  method: DealerPayout["method"];
  details: string;
  remarks?: string;
};

/**
 * Isolated payout-request service. Currently persists to the dealer-scoped
 * store; swap this body for the backend API call when it is available.
 */
export function submitPayoutRequest(
  input: PayoutRequestInput,
  rows: DealerPayout[],
  add: (row: DealerPayout & { details?: string; remarks?: string }) => void,
): { ok: true; id: string } | { ok: false; error: string } {
  const eligible = eligiblePayout(rows);
  if (!Number.isFinite(input.amount) || input.amount <= 0)
    return { ok: false, error: "Request amount must be greater than 0" };
  if (input.amount > eligible)
    return {
      ok: false,
      error: `Amount cannot exceed eligible balance of ₹${eligible.toLocaleString("en-IN")}`,
    };
  if (!input.details.trim())
    return {
      ok: false,
      error: input.method === "UPI" ? "UPI ID is required" : "Bank account details are required",
    };
  if (input.method === "UPI" && !/^[\w.-]+@[\w.-]+$/.test(input.details.trim()))
    return { ok: false, error: "Enter a valid UPI ID" };
  const id = nextDealerId("PO", rows);
  add({
    id,
    amount: Math.round(input.amount),
    method: input.method,
    reference: "—",
    status: "Pending",
    transferStatus: "Not Initiated",
    date: dealerDateLabel(),
    details: input.details.trim(),
    remarks: input.remarks?.trim(),
  });
  return { ok: true, id };
}
