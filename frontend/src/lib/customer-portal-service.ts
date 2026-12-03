// Isolated customer-portal service calls. Frontend-only for now: each function
// validates and returns a result without touching a backend, so it can later be
// swapped for the real company API without changing the UI.

export type HardwareChangeRequest = {
  reason: string;
  currentDevice: string;
  newDevice: string;
  remarks?: string;
};

export function submitHardwareChangeRequest(
  r: HardwareChangeRequest,
): { ok: true; id: string } | { ok: false; error: string } {
  if (r.reason.trim().length < 5)
    return { ok: false, error: "Please give a reason (5+ characters)" };
  if (!r.currentDevice.trim()) return { ok: false, error: "Current device details are required" };
  if (r.newDevice.trim().length < 3) return { ok: false, error: "New device details are required" };
  return { ok: true, id: `HCR-${Date.now().toString().slice(-6)}` };
}

export type RenewalRequest = { action: "Upgrade" | "Renew"; plan: string; months: number };

export function submitPlanRequest(
  r: RenewalRequest,
): { ok: true; id: string } | { ok: false; error: string } {
  if (!r.plan) return { ok: false, error: "Choose a plan" };
  if (!r.months) return { ok: false, error: "Choose a duration" };
  return { ok: true, id: `PLR-${Date.now().toString().slice(-6)}` };
}
