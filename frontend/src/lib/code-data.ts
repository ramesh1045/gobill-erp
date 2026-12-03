/* ---------------------------------------------------------------------------
 * Demo dataset for the Admin › Dealer & Referral Code Generation module.
 * Local-only seed data, shaped so it can be swapped for API responses later.
 * ------------------------------------------------------------------------ */

import { DEALER_NAMES, REFERRAL_NAMES } from "@/lib/commission-data";

export type CodeStatus = "Generated" | "Active" | "Assigned" | "Used" | "Inactive" | "Expired";
export type CodeType = "Dealer" | "Referral";

export const CODE_STATUSES: CodeStatus[] = [
  "Generated",
  "Active",
  "Assigned",
  "Used",
  "Inactive",
  "Expired",
];

export const CODE_YEAR = 2026;
export const DEALER_CODE_RE = /^DLR-\d{4}-[A-Z0-9]{4}$/;
export const REFERRAL_CODE_RE = /^REF-\d{4}-[A-Z0-9]{4}$/;

export type CodeHistoryEntry = { at: string; action: string; detail: string; actor: string };

export type CodeRecord = {
  id: string;
  code: string;
  type: CodeType;
  owner: string;
  company: string;
  generated: string;
  assigned: string;
  status: CodeStatus;
  usage: number;
  customers: number;
  invoices: number;
  commission: number;
  pending: number;
  paid: number;
  branch: string;
  history: CodeHistoryEntry[];
};

export const CODE_COMPANIES = [
  "Balaji Retail Pvt Ltd",
  "Nova Trade Networks",
  "Sai Power Systems",
  "Kohli Enterprises",
  "Deccan Distribution LLP",
  "Meridian Traders",
];

export const CODE_BRANCHES = ["Mumbai HQ", "Pune", "Ahmedabad", "Bengaluru", "Delhi NCR"];

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const block = (len: number) =>
  Array.from({ length: len }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join("");

/** Generates a unique code of the requested type, avoiding all `existing` codes. */
export function generateCode(type: CodeType, existing: Iterable<string>): string {
  const taken = new Set(existing);
  const prefix = type === "Dealer" ? "DLR" : "REF";
  for (let i = 0; i < 200; i++) {
    const candidate = `${prefix}-${CODE_YEAR}-${block(4)}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${prefix}-${CODE_YEAR}-${block(4)}`;
}

export const isValidCode = (type: CodeType, code: string) =>
  (type === "Dealer" ? DEALER_CODE_RE : REFERRAL_CODE_RE).test(code);

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().slice(0, 10);
};

const seededCodes = (type: CodeType, seeds: string[]) => {
  const prefix = type === "Dealer" ? "DLR" : "REF";
  return seeds.map((s, i) => `${prefix}-${CODE_YEAR}-${s}`).map((code, i) => ({ code, i }));
};

const DEALER_SEEDS = [
  "7K2M",
  "P4QX",
  "9BTR",
  "LM3C",
  "H8VZ",
  "R6DN",
  "2XKF",
  "TQ9L",
  "5NPW",
  "C3JY",
];
const REFERRAL_SEEDS = [
  "A2FH",
  "K7LP",
  "3RMD",
  "XT8Q",
  "N5CV",
  "B9WK",
  "J4ZE",
  "6HGY",
  "PD2S",
  "V7TN",
];

const STATUS_CYCLE: CodeStatus[] = [
  "Active",
  "Assigned",
  "Used",
  "Generated",
  "Inactive",
  "Active",
  "Expired",
  "Active",
  "Assigned",
  "Active",
];

function history(
  code: string,
  owner: string,
  generated: string,
  assigned: string,
  status: CodeStatus,
): CodeHistoryEntry[] {
  const rows: CodeHistoryEntry[] = [
    {
      at: generated,
      action: "Code generated",
      detail: `${code} created from the admin console`,
      actor: "System",
    },
  ];
  if (assigned) {
    rows.push({
      at: assigned,
      action: "Code assigned",
      detail: `Assigned to ${owner}`,
      actor: "Priya Menon",
    });
    rows.push({
      at: assigned,
      action: "Code activated",
      detail: `${code} marked active`,
      actor: "Priya Menon",
    });
  }
  if (status === "Used")
    rows.push({
      at: day(2),
      action: "Code used",
      detail: "Applied on a new subscription order",
      actor: "Sales",
    });
  if (status === "Inactive")
    rows.push({
      at: day(4),
      action: "Code deactivated",
      detail: "Deactivated pending KYC re-verification",
      actor: "Amit Sethi",
    });
  if (status === "Expired")
    rows.push({
      at: day(3),
      action: "Code expired",
      detail: "Validity window closed",
      actor: "System",
    });
  return rows.reverse();
}

function build(type: CodeType, seeds: string[], names: string[]): CodeRecord[] {
  return seededCodes(type, seeds).map(({ code, i }) => {
    const status = STATUS_CYCLE[i % STATUS_CYCLE.length];
    const owner =
      status === "Generated"
        ? ""
        : names[i % names.length] + (i >= names.length ? " (Zone 2)" : "");
    const generated = day(i < 2 ? 0 : 3 + i * 4);
    const assigned = owner ? day(i < 2 ? 0 : 1 + i * 3) : "";
    const customers = status === "Generated" ? 0 : 4 + ((i * 7) % 26);
    const invoices = customers ? customers * 2 + (i % 5) : 0;
    const commission = customers ? customers * 2450 + i * 1100 : 0;
    const paid = Math.round(commission * 0.62);
    return {
      id: `${type === "Dealer" ? "DC" : "RC"}-${1000 + i}`,
      code,
      type,
      owner,
      company: type === "Dealer" ? CODE_COMPANIES[i % CODE_COMPANIES.length] : "—",
      generated,
      assigned,
      status,
      usage: status === "Generated" ? 0 : 1 + ((i * 3) % 14),
      customers,
      invoices,
      commission,
      pending: commission - paid,
      paid,
      branch: CODE_BRANCHES[i % CODE_BRANCHES.length],
      history: history(code, owner || "—", generated, assigned, status),
    };
  });
}

export const DEALER_CODES: CodeRecord[] = build("Dealer", DEALER_SEEDS, DEALER_NAMES);
export const REFERRAL_CODES: CodeRecord[] = build("Referral", REFERRAL_SEEDS, REFERRAL_NAMES);

export const DEALER_OWNERS = DEALER_NAMES;
export const REFERRAL_OWNERS = REFERRAL_NAMES;

export const CODE_MONTHLY = [
  { month: "Feb", dealer: 6, referral: 9 },
  { month: "Mar", dealer: 8, referral: 12 },
  { month: "Apr", dealer: 5, referral: 15 },
  { month: "May", dealer: 11, referral: 10 },
  { month: "Jun", dealer: 9, referral: 17 },
  { month: "Jul", dealer: 13, referral: 14 },
];

export const ACTIVE_LIKE: CodeStatus[] = ["Active", "Assigned", "Used"];
