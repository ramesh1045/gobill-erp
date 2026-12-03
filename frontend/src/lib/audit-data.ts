// Audit Logs — local demo data + helpers.
// Frontend-only for now; the shape mirrors the future `audit_logs` API payload
// so the module can be switched to a backend source without UI changes.

export type AuditAction =
  | "Login"
  | "Logout"
  | "Create"
  | "Update"
  | "Delete"
  | "Export"
  | "Approve"
  | "Reject"
  | "Activate"
  | "Deactivate"
  | "Permission Change"
  | "License Change"
  | "Configuration Change";

export type AuditStatus = "Success" | "Failed" | "Warning";

export type AuditLog = {
  id: string;
  log_id: string;
  user_name: string;
  user_email: string;
  role: string;
  action: AuditAction;
  module: string;
  record_id: string | null;
  branch: string;
  ip_address: string;
  created_at: string;
  status: AuditStatus;
  description: string;
  previous_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
};

export const AUDIT_ACTIONS: AuditAction[] = [
  "Login",
  "Logout",
  "Create",
  "Update",
  "Delete",
  "Export",
  "Approve",
  "Reject",
  "Activate",
  "Deactivate",
  "Permission Change",
  "License Change",
  "Configuration Change",
];

export const AUDIT_STATUSES: AuditStatus[] = ["Success", "Failed", "Warning"];

export const AUDIT_MODULES = [
  "Authentication",
  "Sales / Billing",
  "Purchase",
  "Inventory",
  "Products",
  "Customers",
  "Suppliers",
  "User Management",
  "Permissions",
  "License Keys",
  "Company Settings",
  "Backup Center",
  "Notification Center",
  "Custom Add-ons",
];

export const AUDIT_BRANCHES = ["Main Branch", "Pune Branch", "Delhi Branch", "Bengaluru Branch"];

export const AUDIT_ROLES = [
  "Super Admin",
  "Owner",
  "Manager",
  "Sales",
  "Accounts",
  "Inventory",
  "Support",
];

const USERS: { name: string; email: string; role: string }[] = [
  { name: "Rahul Mehta", email: "rahul.mehta@gobillerp.com", role: "Super Admin" },
  { name: "Anita Sharma", email: "anita.sharma@gobillerp.com", role: "Owner" },
  { name: "Vikram Nair", email: "vikram.nair@gobillerp.com", role: "Manager" },
  { name: "Priya Iyer", email: "priya.iyer@gobillerp.com", role: "Sales" },
  { name: "Sandeep Rao", email: "sandeep.rao@gobillerp.com", role: "Accounts" },
  { name: "Neha Kulkarni", email: "neha.kulkarni@gobillerp.com", role: "Inventory" },
  { name: "Imran Qureshi", email: "imran.qureshi@gobillerp.com", role: "Support" },
];

type Blueprint = {
  action: AuditAction;
  module: string;
  description: string;
  prev?: Record<string, unknown> | null;
  next?: Record<string, unknown> | null;
  recordPrefix?: string;
  status?: AuditStatus;
};

const BLUEPRINTS: Blueprint[] = [
  { action: "Login", module: "Authentication", description: "Signed in to the GoBill console" },
  { action: "Logout", module: "Authentication", description: "Signed out of the GoBill console" },
  {
    action: "Login",
    module: "Authentication",
    description: "Failed sign-in attempt — invalid password",
    status: "Failed",
  },
  {
    action: "Create",
    module: "Sales / Billing",
    description: "Created sales invoice",
    recordPrefix: "INV",
    next: { invoice_no: "INV-1043", amount: 18240, customer: "Acme Traders" },
  },
  {
    action: "Update",
    module: "Sales / Billing",
    description: "Updated invoice discount",
    recordPrefix: "INV",
    prev: { discount: 0, total: 18240 },
    next: { discount: 500, total: 17740 },
  },
  {
    action: "Delete",
    module: "Purchase",
    description: "Deleted draft purchase bill",
    recordPrefix: "PUR",
    prev: { bill_no: "PUR-2291", status: "draft", total: 42300 },
  },
  {
    action: "Update",
    module: "Inventory",
    description: "Adjusted stock quantity after cycle count",
    recordPrefix: "STK",
    prev: { quantity: 42 },
    next: { quantity: 38 },
  },
  {
    action: "Create",
    module: "Products",
    description: "Added new product to the catalogue",
    recordPrefix: "PRD",
    next: { name: "HDMI Cable 2m", sku: "HDMI-2M", selling_price: 349 },
  },
  {
    action: "Approve",
    module: "User Management",
    description: "Approved pending user registration",
    recordPrefix: "USR",
    prev: { status: "pending" },
    next: { status: "approved" },
  },
  {
    action: "Reject",
    module: "User Management",
    description: "Rejected dealer access request",
    recordPrefix: "USR",
    prev: { status: "pending" },
    next: { status: "rejected" },
    status: "Warning",
  },
  {
    action: "Permission Change",
    module: "Permissions",
    description: "Updated role permission matrix",
    recordPrefix: "ROL",
    prev: { role: "Sales", can_export: false },
    next: { role: "Sales", can_export: true },
  },
  {
    action: "License Change",
    module: "License Keys",
    description: "Extended license validity",
    recordPrefix: "LIC",
    prev: { plan: "Standard", valid_till: "2026-03-31" },
    next: { plan: "Premium", valid_till: "2027-03-31" },
  },
  {
    action: "Activate",
    module: "Custom Add-ons",
    description: "Activated add-on for customer account",
    recordPrefix: "ADD",
    prev: { status: "inactive" },
    next: { status: "active" },
  },
  {
    action: "Deactivate",
    module: "Custom Add-ons",
    description: "Deactivated expired add-on subscription",
    recordPrefix: "ADD",
    prev: { status: "active" },
    next: { status: "inactive" },
  },
  {
    action: "Configuration Change",
    module: "Company Settings",
    description: "Changed default GST rate",
    recordPrefix: "CFG",
    prev: { default_tax: 12 },
    next: { default_tax: 18 },
  },
  {
    action: "Configuration Change",
    module: "Backup Center",
    description: "Updated automatic backup schedule",
    recordPrefix: "BKP",
    prev: { frequency: "weekly", backup_time: "23:00" },
    next: { frequency: "daily", backup_time: "02:00" },
  },
  {
    action: "Update",
    module: "Notification Center",
    description: "Edited WhatsApp notification template",
    recordPrefix: "TPL",
    prev: { channel: "sms" },
    next: { channel: "whatsapp" },
  },
  {
    action: "Delete",
    module: "Customers",
    description: "Attempted to delete customer with open invoices",
    recordPrefix: "CUS",
    status: "Failed",
  },
  {
    action: "Update",
    module: "Suppliers",
    description: "Updated supplier GSTIN",
    recordPrefix: "SUP",
    prev: { gstin: "27AABCU9603R1Z1" },
    next: { gstin: "27AABCU9603R1ZM" },
  },
];

const pad = (n: number, len = 4) => String(n).padStart(len, "0");

/** Deterministic pseudo-random so demo data stays stable per index. */
const pick = <T>(list: T[], seed: number) => list[seed % list.length];

/** Builds a realistic audit trail spread across the last 14 days. */
export function seedAuditLogs(count = 96): AuditLog[] {
  const out: AuditLog[] = [];
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const bp = pick(BLUEPRINTS, i * 7 + (i % 3));
    const user = pick(USERS, i * 3 + 1);
    const minutesAgo = Math.round((i * 197) % (14 * 24 * 60));
    const created = new Date(now - minutesAgo * 60_000);
    const isSecurity = bp.module === "Authentication" || bp.action === "Permission Change";
    out.push({
      id: `audit-${i}`,
      log_id: `LOG-${pad(count - i, 5)}`,
      user_name: user.name,
      user_email: user.email,
      role: user.role,
      action: bp.action,
      module: bp.module,
      record_id: bp.recordPrefix ? `${bp.recordPrefix}-${pad(1000 + ((i * 37) % 900))}` : null,
      branch: pick(AUDIT_BRANCHES, i * 5 + 2),
      ip_address: `${isSecurity ? 103 : 49}.${(i * 13) % 250}.${(i * 29) % 250}.${(i * 7) % 250}`,
      created_at: created.toISOString(),
      status: bp.status ?? (i % 17 === 0 ? "Failed" : i % 11 === 0 ? "Warning" : "Success"),
      description: bp.description,
      previous_value: bp.prev ?? null,
      new_value: bp.next ?? null,
    });
  }
  return out.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export const SECURITY_ACTIONS: AuditAction[] = [
  "Login",
  "Logout",
  "Permission Change",
  "License Change",
];

export const DATA_CHANGE_ACTIONS: AuditAction[] = [
  "Create",
  "Update",
  "Delete",
  "Activate",
  "Deactivate",
  "Configuration Change",
];

export function auditStats(logs: AuditLog[]) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    total: logs.length,
    today: logs.filter((l) => l.created_at.slice(0, 10) === today).length,
    logins: logs.filter((l) => l.action === "Login" || l.action === "Logout").length,
    dataChanges: logs.filter((l) => DATA_CHANGE_ACTIONS.includes(l.action)).length,
    failed: logs.filter((l) => l.status === "Failed").length,
    security: logs.filter(
      (l) =>
        SECURITY_ACTIONS.includes(l.action) || l.module === "Permissions" || l.status === "Failed",
    ).length,
  };
}

export const formatAuditTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const valueToText = (v: Record<string, unknown> | null) =>
  v
    ? Object.entries(v)
        .map(([k, val]) => `${k}: ${String(val)}`)
        .join(", ")
    : "—";

/** Deterministic device fingerprint shown in the Audit table until the backend supplies one. */
export function deviceHash(l: Pick<AuditLog, "user_email" | "ip_address">): string {
  let h = 2166136261;
  for (const c of `${l.user_email}|${l.ip_address}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0").toUpperCase();
}
