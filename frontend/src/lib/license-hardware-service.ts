// Isolated service for machine unbind / device re-link requests.
// Frontend-only: validates and returns a request ID. Replace the body with the
// real licence-server call when available; the UI contract stays the same.
export type MachineChangeRequest = {
  licenseId: string;
  kind: "Unbind" | "Re-link";
  reason: string;
};

export function requestMachineChange(
  r: MachineChangeRequest,
): { ok: true; id: string } | { ok: false; error: string } {
  if (r.reason.trim().length < 5)
    return { ok: false, error: "Please give a reason (5+ characters)" };
  return { ok: true, id: `MCR-${Date.now().toString().slice(-6)}` };
}
