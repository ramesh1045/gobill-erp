// Isolated dunning / grace-period service. Frontend-only: results apply to the
// current view only. Replace these bodies with the billing backend calls later.
export type GraceSettings = {
  enabled: boolean;
  days: number;
  before: number;
  after: number;
  autoSuspend: boolean;
};

type Result = { ok: true } | { ok: false; error: string };

export function saveGraceSettings(s: GraceSettings): Result {
  if ([s.days, s.before, s.after].some((n) => !Number.isFinite(n) || n < 0 || n > 365))
    return { ok: false, error: "Day values must be between 0 and 365" };
  if (s.enabled && s.days < 1) return { ok: false, error: "Grace period must be at least 1 day" };
  return { ok: true };
}

export function sendDunningReminder(subscriptionId: string, stage: string): Result {
  if (!subscriptionId || !stage) return { ok: false, error: "Missing subscription" };
  return { ok: true };
}

export function suspendSubscription(subscriptionId: string): Result {
  return subscriptionId ? { ok: true } : { ok: false, error: "Missing subscription" };
}
