/**
 * Dealer portal data from the Go Bill API (`/api/dealers/:dealerId/...`).
 *
 * `useDealerData()` returns the same names and shapes the dashboard used to
 * import from `dealer-dashboard-data.ts` (dealerProfile, dealerCustomers, ...),
 * so screens switch from demo data to live data by changing one import.
 * The backend only returns the signed-in dealer's own records.
 */
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DealerCustomerRecord } from "@/lib/dealer-portal-data";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api-client";
import type {
  DealerCommissionRow,
  DealerCustomer,
  DealerFollowUp,
  DealerInvoice,
  DealerLedgerRow,
  DealerLicense,
  DealerNotification,
  DealerOffer,
  DealerPayout,
  DealerProfile,
  DealerReferral,
} from "@/lib/dealer-dashboard-data";
import { buildDealerLedger } from "@/lib/dealer-dashboard-data";

// ---------------------------------------------------------------------------
// Backend row shapes (only the fields we read)
// ---------------------------------------------------------------------------

type Num = number | string | null;

type ApiDashboard = {
  dealer: {
    id: number;
    dealer_code: string;
    dealer_name: string | null;
    company_name: string;
    mobile: string | null;
    email: string | null;
    address: string | null;
    branch: string | null;
    commission_rate: Num;
    credit_limit: Num;
    credit_utilized: Num;
    account_status: string | null;
    kyc_status: string | null;
  };
  bank_payout: {
    bank_name: string | null;
    account_number: string | null;
    ifsc_code: string | null;
    upi_id: string | null;
    pending_payout: Num;
    last_payout: Num;
    kyc_status: string | null;
  };
  summary: Record<string, Num>;
  sales_billing: {
    todays_sales: Num;
    monthly_sales: Num;
    pending_payments: Num;
    customer_outstanding: Num;
    monthly_target: Num;
  };
};

type ApiProfile = { dealer: { owner_name: string | null; created_at: string | null } };

export type ApiDealerCustomer = {
  id: number;
  customer_code: string | null;
  customer_name: string;
  business_name: string | null;
  contact_number: string | null;
  email: string | null;
  address: string | null;
  gstin: string | null;
  tariff_plan: string | null;
  license_key: string | null;
  license_status: string | null;
  subscription_start: string | null;
  subscription_expiry: string | null;
  subscription_status?: string | null;
  business_registration_number?: string | null;
  commission_structure?: { name?: string } | string | null;
  commission_percentage?: Num;
  credit_limit?: Num;
  parent_dealer_mapping?: string | null;
  outstanding: Num;
  account_status: string | null;
  last_follow_up: string | null;
};

type ApiCommission = {
  id: number;
  sale_id: number | null;
  reference?: string | null;
  customer_name?: string | null;
  base_amount: Num;
  gross_commission: Num;
  net_commission: Num;
  commission_percent?: Num;
  status: string | null;
  created_at: string | null;
};

type ApiPayout = {
  id: number;
  payout_id?: string | null;
  amount: Num;
  payout_status: string | null;
  payment_reference: string | null;
  payment_method: string | null;
  transfer_status: string | null;
  paid_at: string | null;
  created_at: string | null;
};

type ApiLicense = {
  id: number;
  customer_name: string;
  license_key: string | null;
  license_status: string | null;
  tariff_plan: string | null;
  subscription_start: string | null;
  subscription_expiry: string | null;
};

type ApiReferral = {
  id: number;
  referral_number: string | null;
  referral_code: string;
  full_name: string;
  customer_count: Num;
  total_commission: Num;
  is_active: boolean | null;
  created_at: string | null;
};

type ApiOffer = {
  id: number;
  offer_code: string | null;
  offer_name: string | null;
  description: string | null;
  discount_type: string | null;
  discount_value: Num;
  usage_limit: Num;
  valid_from: string | null;
  valid_until: string | null;
};

type ApiNotification = {
  id: number;
  notification_type: string | null;
  title: string | null;
  message: string | null;
  status: string | null;
  sent_at: string | null;
};

type ApiInvoice = {
  id: number;
  invoice_number: string | null;
  customer_name: string;
  invoice_date: string | null;
  due_date: string | null;
  grand_total: Num;
  payment_status: string | null;
};

type ApiFollowUp = {
  customer_id: number;
  customer_name: string;
  last_follow_up: string | null;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const num = (v: Num | undefined) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** "03 Aug 2026", or "—" when empty. Matches the labels the dealer screens use. */
export function dateLabel(v: string | null | undefined): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const DAY = 24 * 60 * 60 * 1000;

/** License state from the stored status and the expiry date (≤30 days = expiring soon). */
function licenseState(status: string | null, expiry: string | null): DealerLicense["status"] {
  const s = status?.toLowerCase() ?? "";
  if (s.includes("expired") || s.includes("suspend") || s.includes("revoked")) return "Expired";
  if (expiry) {
    const left = new Date(expiry).getTime() - Date.now();
    if (left < 0) return "Expired";
    if (left <= 30 * DAY) return "Expiring Soon";
  }
  return "Active";
}

function oneOf<T extends string>(
  value: string | null | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  const match = allowed.find((a) => a.toLowerCase() === value?.toLowerCase());
  return match ?? fallback;
}

const COMMISSION_STATUSES = ["Pending", "Approved", "Paid", "Rejected"] as const;
const TRANSFER_STATUSES = ["Not Initiated", "In Transit", "Settled", "Failed"] as const;
const INVOICE_STATUSES = ["Paid", "Partial", "Unpaid", "Overdue"] as const;

// ---------------------------------------------------------------------------
// Mappers: backend rows -> the dealer screen types
// ---------------------------------------------------------------------------

export function toDealerCustomer(c: ApiDealerCustomer): DealerCustomer {
  return {
    id: String(c.id),
    name: c.customer_name,
    contact: c.contact_number ?? "—",
    email: c.email ?? "—",
    plan: c.tariff_plan ?? "—",
    licenseStatus: licenseState(c.license_status, c.subscription_expiry),
    validTill: dateLabel(c.subscription_expiry),
    outstanding: num(c.outstanding),
    status: c.account_status === "Inactive" ? "Inactive" : "Active",
    lastFollowUp: dateLabel(c.last_follow_up),
  };
}

function toCommission(c: ApiCommission): DealerCommissionRow {
  const base = num(c.base_amount);
  return {
    id: String(c.id),
    reference: c.reference ?? (c.sale_id ? `SALE-${c.sale_id}` : `DCM-${c.id}`),
    customer: c.customer_name ?? "—",
    txnAmount: base,
    pct:
      c.commission_percent != null
        ? num(c.commission_percent)
        : base
          ? Math.round((num(c.gross_commission) / base) * 1000) / 10
          : 0,
    amount: num(c.net_commission),
    status: oneOf(c.status, COMMISSION_STATUSES, "Pending"),
    date: dateLabel(c.created_at),
  };
}

function toPayout(p: ApiPayout): DealerPayout {
  return {
    id: p.payout_id ?? `PO-${p.id}`,
    amount: num(p.amount),
    method: p.payment_method?.toUpperCase() === "UPI" ? "UPI" : "Bank Transfer",
    reference: p.payment_reference ?? "—",
    status: oneOf(p.payout_status, COMMISSION_STATUSES, "Pending"),
    transferStatus: oneOf(p.transfer_status, TRANSFER_STATUSES, "Not Initiated"),
    date: dateLabel(p.paid_at ?? p.created_at),
  };
}

function toLicense(l: ApiLicense): DealerLicense {
  return {
    id: String(l.id),
    customer: l.customer_name,
    key: l.license_key ?? "—",
    plan: l.tariff_plan ?? "—",
    status: licenseState(l.license_status, l.subscription_expiry),
    activated: dateLabel(l.subscription_start),
    expiry: dateLabel(l.subscription_expiry),
  };
}

function toReferral(r: ApiReferral): DealerReferral {
  return {
    id: r.referral_number ?? String(r.id),
    name: r.full_name,
    code: r.referral_code,
    customers: num(r.customer_count),
    commission: num(r.total_commission),
    status: r.is_active === false ? "Inactive" : "Active",
    joined: dateLabel(r.created_at),
  };
}

function toOffer(o: ApiOffer): DealerOffer {
  const from = o.valid_from ? new Date(o.valid_from).getTime() : null;
  const until = o.valid_until ? new Date(o.valid_until).getTime() : null;
  const now = Date.now();
  const value = num(o.discount_value);
  const isPct = o.discount_type?.toLowerCase().includes("percent");
  return {
    id: o.offer_code ?? String(o.id),
    name: o.offer_name ?? "Offer",
    discount:
      o.description ||
      (isPct ? `${value}% discount` : `₹${value.toLocaleString("en-IN")} discount`),
    validity: `${dateLabel(o.valid_from)} – ${dateLabel(o.valid_until)}`,
    // The API has no per-dealer progress yet; usage limit is shown as the target.
    target: num(o.usage_limit),
    achieved: 0,
    status:
      until !== null && until < now
        ? "Expired"
        : from !== null && from > now
          ? "Upcoming"
          : "Active",
  };
}

function toNotification(n: ApiNotification): DealerNotification {
  const type = (n.notification_type ?? "").toLowerCase();
  const category: DealerNotification["category"] = type.includes("commission")
    ? "Commission Update"
    : type.includes("payout")
      ? "Payout Update"
      : type.includes("licen")
        ? "License Expiry"
        : type.includes("follow")
          ? "Follow-up Reminder"
          : type.includes("offer")
            ? "Offer Notification"
            : "System Announcement";
  return {
    id: String(n.id),
    category,
    title: n.title ?? n.message ?? "Notification",
    time: dateLabel(n.sent_at),
    read: n.status?.toLowerCase() === "read",
    tone:
      category === "License Expiry"
        ? "warning"
        : category === "Commission Update"
          ? "success"
          : "info",
  };
}

function toInvoice(i: ApiInvoice): DealerInvoice {
  const paid = oneOf(i.payment_status, INVOICE_STATUSES, "Unpaid");
  const overdue = paid !== "Paid" && i.due_date && new Date(i.due_date).getTime() < Date.now();
  return {
    id: i.invoice_number ?? `INV-${i.id}`,
    customer: i.customer_name,
    amount: num(i.grand_total),
    status: overdue ? "Overdue" : paid,
    date: dateLabel(i.invoice_date),
  };
}

/** The API only stores each customer's last follow-up date; shown as completed follow-ups. */
function toFollowUp(f: ApiFollowUp): DealerFollowUp | null {
  if (!f.last_follow_up) return null;
  const when = new Date(f.last_follow_up);
  const today = new Date();
  const sameDay = when.toDateString() === today.toDateString();
  return {
    id: `FU-${f.customer_id}`,
    customer: f.customer_name,
    date: dateLabel(f.last_follow_up),
    type: "Call",
    status: "Completed",
    bucket: sameDay ? "Today" : when > today ? "Upcoming" : "Overdue",
    remarks: "Last recorded follow-up",
  };
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

const ENDPOINTS = [
  "dashboard",
  "profile",
  "customers",
  "commissions",
  "payouts",
  "licenses",
  "referrals",
  "offers",
  "notifications",
  "sales-billing",
  "follow-ups",
] as const;
type Endpoint = (typeof ENDPOINTS)[number];

export const dealerQueryKey = (dealerId: number | null, endpoint?: Endpoint) =>
  endpoint ? ["dealer", dealerId, endpoint] : ["dealer", dealerId];

/**
 * Everything the dealer screens show, for the signed-in dealer. Values are
 * empty (not demo data) until loaded; `isLoading` / `error` report progress.
 */
export function useDealerData() {
  const { portal } = useAuth();
  const dealerId = portal.dealerId;

  const results = useQueries({
    queries: ENDPOINTS.map((endpoint) => ({
      queryKey: dealerQueryKey(dealerId, endpoint),
      queryFn: () => api<Record<string, unknown>>(`/api/dealers/${dealerId}/${endpoint}`),
      enabled: dealerId !== null,
      staleTime: 30_000,
    })),
  });
  const get = <T>(endpoint: Endpoint) => results[ENDPOINTS.indexOf(endpoint)].data as T | undefined;

  const dash = get<ApiDashboard>("dashboard");
  const profileRow = get<ApiProfile>("profile")?.dealer;
  const d = dash?.dealer;
  const bank = dash?.bank_payout;
  const sales = dash?.sales_billing;

  const dealerProfile: DealerProfile = {
    dealerName: d?.dealer_name ?? profileRow?.owner_name ?? "—",
    dealerCode: d?.dealer_code ?? "—",
    companyName: d?.company_name ?? "—",
    contactPerson: profileRow?.owner_name ?? d?.dealer_name ?? "—",
    email: d?.email ?? "—",
    mobile: d?.mobile ?? "—",
    address: d?.address ?? "—",
    branch: d?.branch ?? "—",
    territory: "—",
    status: oneOf(d?.account_status, ["Active", "Inactive", "Suspended"] as const, "Active"),
    commissionRate: num(d?.commission_rate),
    creditLimit: num(d?.credit_limit),
    creditUsed: num(d?.credit_utilized),
    memberSince: dateLabel(profileRow?.created_at),
  };

  const payoutsResponse = get<{ payouts: ApiPayout[]; eligible_amount?: Num }>("payouts");
  const payouts = (payoutsResponse?.payouts ?? []).map(toPayout);
  /** Approved commission not yet requested; the most a new payout request may ask for. */
  const eligiblePayout = num(payoutsResponse?.eligible_amount);
  const lastPaid = payouts.find((p) => p.status === "Paid");
  const dealerBank = {
    accountName: d?.company_name ?? "—",
    bankName: bank?.bank_name ?? "—",
    accountNumber: bank?.account_number ? `XXXX ${bank.account_number.slice(-4)}` : "—",
    ifsc: bank?.ifsc_code ?? "—",
    branch: d?.branch ?? "—",
    upi: bank?.upi_id ?? "—",
    kycStatus: oneOf(
      bank?.kyc_status ?? d?.kyc_status,
      ["Verified", "Pending", "Rejected"] as const,
      "Pending",
    ),
    pendingPayout: num(bank?.pending_payout),
    lastPayout: num(bank?.last_payout),
    lastPayoutDate: lastPaid?.date ?? "—",
  };

  const dealerCustomers = (
    get<{ customers: ApiDealerCustomer[] }>("customers")?.customers ?? []
  ).map(toDealerCustomer);
  const dealerCommissions = (
    get<{ commissions: ApiCommission[] }>("commissions")?.commissions ?? []
  ).map(toCommission);
  const dealerLedger: DealerLedgerRow[] = buildDealerLedger(dealerCommissions);
  const dealerLicenses = (get<{ licenses: ApiLicense[] }>("licenses")?.licenses ?? []).map(
    toLicense,
  );
  const dealerReferrals = (get<{ referrals: ApiReferral[] }>("referrals")?.referrals ?? []).map(
    toReferral,
  );
  const dealerOffers = (get<{ offers: ApiOffer[] }>("offers")?.offers ?? []).map(toOffer);
  const dealerNotifications = (
    get<{ notifications: ApiNotification[] }>("notifications")?.notifications ?? []
  ).map(toNotification);
  const dealerInvoices = (get<{ invoices: ApiInvoice[] }>("sales-billing")?.invoices ?? []).map(
    toInvoice,
  );
  const dealerFollowUps = (get<{ followUps: ApiFollowUp[] }>("follow-ups")?.followUps ?? [])
    .map(toFollowUp)
    .filter((f): f is DealerFollowUp => f !== null);

  const dealerSales = {
    today: num(sales?.todays_sales),
    monthly: num(sales?.monthly_sales),
    pendingPayments: num(sales?.pending_payments),
    monthlyTarget: num(sales?.monthly_target),
  };

  const sum = (rows: DealerCommissionRow[], status: DealerCommissionRow["status"]) =>
    rows.filter((c) => c.status === status).reduce((s, c) => s + c.amount, 0);
  const metrics = {
    totalCustomers: dealerCustomers.length,
    activeCustomers: dealerCustomers.filter((c) => c.status === "Active").length,
    totalCommission:
      sum(dealerCommissions, "Paid") +
      sum(dealerCommissions, "Pending") +
      sum(dealerCommissions, "Approved"),
    pendingCommission: sum(dealerCommissions, "Pending"),
    approvedCommission: sum(dealerCommissions, "Approved"),
    paidCommission: sum(dealerCommissions, "Paid"),
    monthlySales: dealerSales.monthly,
    activeReferrals: dealerReferrals.filter((r) => r.status === "Active").length,
    activeLicenses: dealerLicenses.filter((l) => l.status === "Active").length,
    expiringLicenses: dealerLicenses.filter((l) => l.status === "Expiring Soon").length,
    expiredLicenses: dealerLicenses.filter((l) => l.status === "Expired").length,
    pendingFollowUps: num(dash?.summary?.pending_followups),
    outstanding:
      num(sales?.customer_outstanding) || dealerCustomers.reduce((s, c) => s + c.outstanding, 0),
  };

  const planCounts = new Map<string, number>();
  dealerLicenses.forEach((l) => planCounts.set(l.plan, (planCounts.get(l.plan) ?? 0) + 1));
  const planDistribution = [...planCounts.entries()].map(([plan, count]) => ({ plan, count }));

  return {
    dealerId,
    isLoading: dealerId !== null && results.some((r) => r.isLoading),
    error:
      dealerId === null
        ? "No dealer profile is linked to this account."
        : (results.find((r) => r.error)?.error?.message ?? null),
    dealerProfile,
    dealerBank,
    dealerCustomers,
    dealerCommissions,
    dealerLedger,
    dealerPayouts: payouts,
    eligiblePayout,
    dealerReferrals,
    dealerInvoices,
    dealerSales,
    dealerFollowUps,
    dealerLicenses,
    dealerOffers,
    dealerNotifications,
    metrics,
    planDistribution,
  };
}

// ---------------------------------------------------------------------------
// Customers page: full customer record
// ---------------------------------------------------------------------------

/** yyyy-mm-dd for <input type="date">, or "" when empty. */
export function isoDate(v: string | null | undefined): string {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Days from today to `iso` (negative when past), or null. */
export function daysUntil(iso: string): number | null {
  if (!iso) return null;
  const t = new Date(`${iso}T00:00:00`).getTime();
  if (Number.isNaN(t)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((t - today.getTime()) / DAY);
}

const SUBSCRIPTION_STATUSES = ["Active", "Trial", "Expiring Soon", "Expired", "Cancelled"] as const;

/**
 * Customers page record. Dates are yyyy-mm-dd (for date inputs); show them
 * with `dateLabel`. `id` is the database id, `code` the DC-xxxx customer code.
 */
export function toDealerCustomerRecord(
  c: ApiDealerCustomer,
): DealerCustomerRecord & { code: string } {
  const expiry = isoDate(c.subscription_expiry);
  const license = licenseState(c.license_status, c.subscription_expiry);
  const structure =
    typeof c.commission_structure === "string"
      ? c.commission_structure
      : c.commission_structure?.name;
  // Expired/expiring is derived from the expiry date unless the stored status says otherwise.
  const storedSub = oneOf(c.subscription_status, SUBSCRIPTION_STATUSES, "Active");
  const subscriptionStatus =
    storedSub === "Trial" || storedSub === "Cancelled"
      ? storedSub
      : license === "Active"
        ? storedSub
        : license;
  return {
    id: String(c.id),
    code: c.customer_code ?? `#${c.id}`,
    name: c.customer_name,
    businessName: c.business_name ?? "",
    contact: c.contact_number ?? "",
    email: c.email ?? "",
    address: c.address ?? "",
    gstin: c.gstin ?? "",
    regNumber: c.business_registration_number ?? "",
    plan: c.tariff_plan ?? "",
    licenseKey: c.license_key ?? "",
    licenseStatus: license,
    subscriptionStart: isoDate(c.subscription_start),
    subscriptionExpiry: expiry,
    subscriptionStatus: subscriptionStatus as DealerCustomerRecord["subscriptionStatus"],
    commissionStructure: structure ?? "",
    commissionPct: num(c.commission_percentage),
    outstanding: num(c.outstanding),
    creditLimit: num(c.credit_limit),
    parentMapping: c.parent_dealer_mapping ?? "",
    status: c.account_status === "Inactive" ? "Inactive" : "Active",
  };
}

/** Request body for POST/PUT /api/dealers/:dealerId/customers from a page record. */
export function toCustomerPayload(r: DealerCustomerRecord): DealerCustomerInput {
  const opt = (v: string) => (v.trim() ? v.trim() : undefined);
  return {
    customer_name: r.name.trim(),
    contact_number: r.contact.trim(),
    business_name: opt(r.businessName),
    email: opt(r.email),
    address: opt(r.address),
    gstin: opt(r.gstin.replace(/\s/g, "").toUpperCase()),
    business_registration_number: opt(r.regNumber),
    tariff_plan: opt(r.plan),
    license_key: opt(r.licenseKey),
    license_status: r.licenseStatus,
    subscription_start: opt(r.subscriptionStart),
    subscription_expiry: opt(r.subscriptionExpiry),
    subscription_status: r.subscriptionStatus,
    commission_structure: r.commissionStructure ? { name: r.commissionStructure } : undefined,
    commission_percentage: r.commissionPct,
    credit_limit: r.creditLimit,
    parent_dealer_mapping: opt(r.parentMapping),
    account_status: r.status,
  };
}

/** The signed-in dealer's customers as page records (shares the dashboard's cache). */
export function useDealerCustomerRecords() {
  const { portal } = useAuth();
  const dealerId = portal.dealerId;
  const query = useQuery({
    queryKey: dealerQueryKey(dealerId, "customers"),
    queryFn: () => api<Record<string, unknown>>(`/api/dealers/${dealerId}/customers`),
    enabled: dealerId !== null,
    staleTime: 30_000,
  });
  const rows = (
    (query.data as { customers?: ApiDealerCustomer[] } | undefined)?.customers ?? []
  ).map(toDealerCustomerRecord);
  return {
    rows,
    isLoading: dealerId !== null && query.isLoading,
    error:
      dealerId === null
        ? "No dealer profile is linked to this account."
        : (query.error?.message ?? null),
  };
}

// ---------------------------------------------------------------------------
// Customer mutations
// ---------------------------------------------------------------------------

export type DealerCustomerInput = {
  customer_name: string;
  contact_number: string;
  business_name?: string;
  email?: string;
  address?: string;
  gstin?: string;
  business_registration_number?: string;
  tariff_plan?: string;
  license_key?: string;
  license_status?: string;
  subscription_start?: string;
  subscription_expiry?: string;
  subscription_status?: string;
  commission_structure?: { name: string };
  commission_percentage?: number;
  credit_limit?: number;
  parent_dealer_mapping?: string;
  account_status?: string;
};

/** Change some fields of one of the dealer's customers (e.g. license key and dates), then refresh. */
export function useUpdateDealerCustomer() {
  const { portal } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: Partial<DealerCustomerInput> }) =>
      api(`/api/dealers/${portal.dealerId}/customers/${id}`, { method: "PUT", body: fields }),
    onSuccess: () => qc.invalidateQueries({ queryKey: dealerQueryKey(portal.dealerId) }),
  });
}

export type PayoutRequestInput = {
  amount: number;
  method: "Bank Transfer" | "UPI";
  details: string;
  remarks?: string;
};

/** Ask for a payout of approved commission. The server checks the eligible balance. */
export function useRequestPayout() {
  const { portal } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PayoutRequestInput) =>
      api<{ payout: { payout_id: string } }>(`/api/dealers/${portal.dealerId}/payout-requests`, {
        method: "POST",
        body,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: dealerQueryKey(portal.dealerId) }),
  });
}

/** Create (no id) or update (with id) one of the dealer's customers, then refresh. */
export function useSaveDealerCustomer() {
  const { portal } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: DealerCustomerInput & { id?: string }) =>
      api(`/api/dealers/${portal.dealerId}/customers${id ? `/${id}` : ""}`, {
        method: id ? "PUT" : "POST",
        body,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: dealerQueryKey(portal.dealerId) }),
  });
}
