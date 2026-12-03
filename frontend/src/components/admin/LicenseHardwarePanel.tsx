import { useState } from "react";
import { toast } from "sonner";
import { Link2, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Mono, Pill, SectionCard } from "@/components/admin/parts";
import type { License } from "@/lib/license-data";
import { requestMachineChange } from "@/lib/license-hardware-service";

/**
 * Hardware / machine binding section of the License detail view.
 * The machine ID and fingerprint come from the licence record when the backend
 * supplies them; until then the UI says "Not reported" rather than inventing a value.
 */
export function LicenseHardwarePanel({ license }: { license: License }) {
  const l = license as License & {
    fingerprint?: string;
    lastSeen?: string;
    lastValidation?: string;
  };
  const [kind, setKind] = useState<"Unbind" | "Re-link" | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const bound = !!l.deviceId;

  const confirm = () => {
    if (!kind) return;
    const res = requestMachineChange({ licenseId: l.id, kind, reason });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setPending(`${kind} request ${res.id} — awaiting backend processing`);
    toast.success(`${kind} request ${res.id} submitted`);
    setKind(null);
    setReason("");
  };

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );

  return (
    <SectionCard
      title="Hardware / machine"
      description="Values are reported by the GoBill client; not verified in this preview."
    >
      {row("Current machine ID", bound ? <Mono>{l.deviceId}</Mono> : "Not bound")}
      {row(
        "Device fingerprint / hash",
        l.fingerprint ? <Mono>{l.fingerprint}</Mono> : "Not reported",
      )}
      {row("Last seen", l.lastSeen ?? "Not reported")}
      {row("Last validation", l.lastValidation ?? "Not reported")}
      {row("Device status", <Pill value={bound ? "Active" : "Pending"} />)}
      {pending && <p className="text-xs text-warning mt-2">{pending}</p>}
      <div className="flex flex-wrap gap-2 mt-3">
        <Button
          size="sm"
          variant="outline"
          className="rounded-full gap-1.5"
          disabled={!bound}
          onClick={() => setKind("Unbind")}
        >
          <Unlink className="h-3.5 w-3.5" />
          Machine Unbind Request
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full gap-1.5"
          onClick={() => setKind("Re-link")}
        >
          <Link2 className="h-3.5 w-3.5" />
          Device Re-link Request
        </Button>
      </div>

      <AlertDialog open={!!kind} onOpenChange={(o) => !o && setKind(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {kind === "Unbind" ? "Unbind machine from" : "Re-link device for"} {l.id}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {kind === "Unbind"
                ? "The current machine will lose access once the request is processed."
                : "The licence will be moved to a new device once the request is processed."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            placeholder="Reason (required)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full"
              onClick={(e) => {
                e.preventDefault();
                confirm();
              }}
            >
              Submit request
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SectionCard>
  );
}
