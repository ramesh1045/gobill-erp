/** Small presentational helpers shared by the Referral portal pages. */
import type { ReactNode } from "react";

const TONE: Record<string, string> = {
  Active: "bg-success/15 text-success",
  Approved: "bg-success/15 text-success",
  Paid: "bg-success/15 text-success",
  Verified: "bg-success/15 text-success",
  Healthy: "bg-success/15 text-success",
  Completed: "bg-success/15 text-success",
  Pending: "bg-warning/15 text-warning",
  "In Review": "bg-primary/15 text-primary",
  Processing: "bg-primary/15 text-primary",
  "Expiring Soon": "bg-warning/15 text-warning",
  Delayed: "bg-warning/15 text-warning",
  Trial: "bg-primary/15 text-primary",
  Rejected: "bg-destructive/15 text-destructive",
  Failed: "bg-destructive/15 text-destructive",
  Expired: "bg-destructive/15 text-destructive",
  Lapsed: "bg-destructive/15 text-destructive",
  "Not Configured": "bg-muted text-muted-foreground",
};

export function RefBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
        TONE[status] ?? "bg-muted text-muted-foreground"
      }`}
    >
      {status}
    </span>
  );
}

export function Field({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-muted/30 p-3">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className="text-sm font-semibold mt-1 break-words">{v}</div>
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="py-14 text-center">
      <div className="text-sm font-semibold">{title}</div>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}
