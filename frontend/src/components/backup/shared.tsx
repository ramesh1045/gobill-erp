// Backup Center — small shared presentational helpers.
// Reuses the existing design system (Card/Badge/Progress tokens only).

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, Loader2, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { formatBytes } from "@/lib/backup";

export function BackupStatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; icon: ReactNode; label: string }> = {
    completed: {
      cls: "bg-success/15 text-success",
      icon: <CheckCircle2 className="h-3 w-3" />,
      label: "Completed",
    },
    restored: {
      cls: "bg-success/15 text-success",
      icon: <CheckCircle2 className="h-3 w-3" />,
      label: "Restored",
    },
    running: {
      cls: "bg-primary/15 text-primary",
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
      label: "Running",
    },
    restoring: {
      cls: "bg-primary/15 text-primary",
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
      label: "Restoring",
    },
    pending: {
      cls: "bg-warning/15 text-warning",
      icon: <Clock className="h-3 w-3" />,
      label: "Pending",
    },
    failed: {
      cls: "bg-destructive/15 text-destructive",
      icon: <XCircle className="h-3 w-3" />,
      label: "Failed",
    },
    not_restored: { cls: "bg-muted text-muted-foreground", icon: null, label: "Not restored" },
  };
  const s = map[status] ?? { cls: "bg-muted text-muted-foreground", icon: null, label: status };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${s.cls}`}
    >
      {s.icon}
      {s.label}
    </span>
  );
}

export function VerificationBadge({ status }: { status: string }) {
  if (status === "verified")
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-success/15 text-success">
        <ShieldCheck className="h-3 w-3" /> Verified
      </span>
    );
  if (status === "corrupted")
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-destructive/15 text-destructive">
        <ShieldAlert className="h-3 w-3" /> Corrupted
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">
      Unverified
    </span>
  );
}

export function TypeBadge({ type }: { type: string }) {
  const label = type.charAt(0).toUpperCase() + type.slice(1);
  return (
    <Badge variant="secondary" className="rounded-full font-medium">
      {label}
    </Badge>
  );
}

export function SizeText({ bytes }: { bytes: number }) {
  return <span className="tabular-nums">{formatBytes(bytes)}</span>;
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="py-12 text-center">
      <div className="text-sm font-medium">{title}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function LoadingRows({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  );
}
