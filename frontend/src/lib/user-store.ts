// Persisted (localStorage) customer state for tickets and add-on requests.
// Seeds from user-portal-data so there is one source of demo data.
import { useCallback, useEffect, useState } from "react";
import {
  userAddonList,
  userTickets,
  type UserAddonRow,
  type UserTicket,
} from "@/lib/user-portal-data";

export type TicketMessage = { from: "You" | "GoBill Support"; text: string; at: string };
export type StoredTicket = UserTicket & {
  description?: string;
  module?: string;
  messages: TicketMessage[];
};
export type StoredAddon = UserAddonRow & {
  requestedOn?: string;
  timeline?: { label: string; at: string }[];
};

export const todayLabel = () =>
  new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

function usePersisted<T>(key: string, seed: () => T) {
  const [value, setValue] = useState<T>(seed);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [key]);
  const update = useCallback(
    (fn: (prev: T) => T) =>
      setValue((prev) => {
        const next = fn(prev);
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      }),
    [key],
  );
  return [value, update] as const;
}

export function useUserTickets() {
  return usePersisted<StoredTicket[]>("gobill.user.tickets.v1", () =>
    userTickets.map((t) => ({
      ...t,
      messages: [{ from: "You", text: t.subject, at: t.createdOn }],
    })),
  );
}

export function useUserAddons() {
  return usePersisted<StoredAddon[]>("gobill.user.addons.v1", () =>
    userAddonList.map((a) => ({
      ...a,
      timeline:
        a.state === "Requested"
          ? [
              { label: "Requested", at: "—" },
              ...(a.requestStatus === "Reviewing" ? [{ label: "Under review", at: "—" }] : []),
            ]
          : a.activatedOn
            ? [{ label: "Activated", at: a.activatedOn }]
            : [],
    })),
  );
}
