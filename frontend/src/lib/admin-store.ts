import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Lightweight persisted collection store for the Admin Management modules.
 * Data lives in localStorage so admin workflows survive reloads without
 * touching any of the existing ERP modules or their backend tables.
 */

const PREFIX = "gobill.admin.";

function read<T>(key: string, seed: T[]): T[] {
  if (typeof window === "undefined") return seed;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return seed;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : seed;
  } catch {
    return seed;
  }
}

function write<T>(key: string, rows: T[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(rows));
  } catch {
    /* storage full or unavailable — keep in-memory state */
  }
}

export type WithId = { id: string };

export function useCollection<T extends WithId>(key: string, seed: T[]) {
  const [rows, setRows] = useState<T[]>(seed);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setRows(read<T>(key, seed));
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const persist = useCallback(
    (next: T[]) => {
      setRows(next);
      if (hydrated) write(key, next);
    },
    [key, hydrated],
  );

  const add = useCallback((row: T) => persist([row, ...rows]), [persist, rows]);
  const update = useCallback(
    (id: string, patch: Partial<T>) =>
      persist(rows.map((r) => (r.id === id ? { ...r, ...patch } : r))),
    [persist, rows],
  );
  const remove = useCallback(
    (id: string) => persist(rows.filter((r) => r.id !== id)),
    [persist, rows],
  );
  const reset = useCallback(() => persist(seed), [persist, seed]);

  return { rows, setRows: persist, add, update, remove, reset };
}

/** Case-insensitive multi-field search + optional status filter. */
export function useFiltered<T extends Record<string, unknown>>(
  rows: T[],
  q: string,
  statusKey?: keyof T,
  status?: string,
) {
  return useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesTerm = !term || Object.values(r).join(" ").toLowerCase().includes(term);
      const matchesStatus =
        !statusKey ||
        !status ||
        status === "all" ||
        String(r[statusKey] ?? "").toLowerCase() === status.toLowerCase();
      return matchesTerm && matchesStatus;
    });
  }, [rows, q, statusKey, status]);
}

export const uid = (prefix = "REC") =>
  `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}${Date.now().toString().slice(-4)}`;

export const today = () => new Date().toISOString().slice(0, 10);

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export const randomCode = (prefix: string, len = 6) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${out}`;
};

export const licenseKey = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  const block = () =>
    Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${block()}-${block()}-${block()}-${block()}`;
};

export const addDays = (days: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
