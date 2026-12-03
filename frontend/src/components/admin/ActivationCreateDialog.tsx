import { useMemo, useState } from "react";
import { BadgeCheck, Handshake, RefreshCw, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* ---------------------------------------------------------------------------
 * Manual creation dialog for the Activation Center.
 * Purely additive: renders a "+ New" entry point with three record forms.
 * ------------------------------------------------------------------------ */

export type Kind = "user" | "dealer" | "referral";

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "number" | "textarea" | "select";
  options?: string[];
  required?: boolean;
  full?: boolean;
  generate?: () => string;
  validate?: (value: string, values: Record<string, string>) => string | undefined;
};

const rand = (len: number) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join(
    "",
  );
};

const email = (v: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? undefined : "Enter a valid email address";
const mobile = (v: string) =>
  v.replace(/\D/g, "").length >= 10 ? undefined : "Enter a valid mobile number";
const pct = (v: string) => {
  const n = Number(v);
  return !v || (Number.isFinite(n) && n >= 0 && n <= 100)
    ? undefined
    : "Enter a value between 0 and 100";
};

export function ActivationCreateDialog({
  branches,
  roles,
  dealers,
  onCreate,
}: {
  branches: string[];
  roles: string[];
  dealers: string[];
  onCreate: (kind: Kind, values: Record<string, string>, approve: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const forms = useMemo<Record<Kind, { title: string; description: string; fields: Field[] }>>(
    () => ({
      user: {
        title: "New user registration",
        description: "Create a user activation request manually.",
        fields: [
          { name: "name", label: "Full name", required: true },
          { name: "username", label: "Username", required: true },
          { name: "email", label: "Email", type: "email", required: true, validate: email },
          { name: "mobile", label: "Mobile number", required: true, validate: mobile },
          {
            name: "password",
            label: "Password",
            type: "password",
            required: true,
            validate: (v) => (v.length >= 8 ? undefined : "Password must be at least 8 characters"),
          },
          {
            name: "confirmPassword",
            label: "Confirm password",
            type: "password",
            required: true,
            validate: (v, all) => (v === all.password ? undefined : "Passwords do not match"),
          },
          { name: "role", label: "Role", type: "select", options: roles, required: true },
          { name: "branch", label: "Branch", type: "select", options: branches, required: true },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: ["Pending", "Approved"],
            required: true,
          },
          { name: "remarks", label: "Remarks", type: "textarea", full: true },
        ],
      },
      dealer: {
        title: "New dealer registration",
        description: "Dealer code is auto-generated and can be overridden.",
        fields: [
          { name: "dealer", label: "Dealer name", required: true },
          { name: "code", label: "Dealer code", required: true, generate: () => `DLR-${rand(5)}` },
          {
            name: "gst",
            label: "GST number",
            required: true,
            validate: (v) =>
              /^[0-9A-Z]{15}$/.test(v.toUpperCase()) ? undefined : "GST must be 15 characters",
          },
          {
            name: "pan",
            label: "PAN number",
            required: true,
            validate: (v) =>
              /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v.toUpperCase())
                ? undefined
                : "PAN format: ABCDE1234F",
          },
          { name: "contact", label: "Contact person", required: true },
          { name: "mobile", label: "Mobile", required: true, validate: mobile },
          { name: "email", label: "Email", type: "email", required: true, validate: email },
          { name: "address", label: "Address", type: "textarea", full: true, required: true },
          { name: "city", label: "City", required: true },
          { name: "state", label: "State", required: true },
          {
            name: "pincode",
            label: "Pincode",
            required: true,
            validate: (v) => (/^\d{6}$/.test(v) ? undefined : "Pincode must be 6 digits"),
          },
          { name: "branch", label: "Branch", type: "select", options: branches, required: true },
          { name: "commission", label: "Commission %", type: "number", validate: pct },
          {
            name: "creditLimit",
            label: "Credit limit (₹)",
            type: "number",
            validate: (v) => (!v || Number(v) >= 0 ? undefined : "Credit limit cannot be negative"),
          },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: ["Pending", "Approved"],
            required: true,
          },
        ],
      },
      referral: {
        title: "New referral registration",
        description: "Referral code is auto-generated and can be overridden.",
        fields: [
          { name: "name", label: "Referral name", required: true },
          {
            name: "code",
            label: "Referral code",
            required: true,
            generate: () => `REF-${rand(6)}`,
          },
          { name: "mobile", label: "Mobile", required: true, validate: mobile },
          { name: "email", label: "Email", type: "email", required: true, validate: email },
          { name: "address", label: "Address", type: "textarea", full: true },
          {
            name: "referredBy",
            label: "Dealer mapping",
            type: "select",
            options: dealers,
            required: true,
          },
          { name: "branch", label: "Branch", type: "select", options: branches, required: true },
          { name: "commission", label: "Commission %", type: "number", validate: pct },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: ["Pending", "Approved"],
            required: true,
          },
        ],
      },
    }),
    [branches, roles, dealers],
  );

  const start = (k: Kind) => {
    const seed: Record<string, string> = { status: "Pending" };
    forms[k].fields.forEach((f) => {
      if (f.generate) seed[f.name] = f.generate();
    });
    setValues(seed);
    setErrors({});
    setKind(k);
  };

  const close = () => {
    setOpen(false);
    setKind(null);
    setValues({});
    setErrors({});
  };

  const set = (name: string, v: string) => {
    setValues((prev) => ({ ...prev, [name]: v }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const submit = (approve: boolean) => {
    if (!kind) return;
    const fields = forms[kind].fields;
    const next: Record<string, string> = {};
    fields.forEach((f) => {
      const v = (values[f.name] ?? "").trim();
      if (f.required && !v) {
        next[f.name] = `${f.label} is required`;
        return;
      }
      if (v && f.validate) {
        const msg = f.validate(v, values);
        if (msg) next[f.name] = msg;
      }
    });
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error("Please fix the highlighted fields before saving.");
      return;
    }
    try {
      const payload = Object.fromEntries(
        fields.map((f) => [f.name, (values[f.name] ?? "").trim()]),
      );
      onCreate(kind, payload, approve);
      toast.success(
        approve ? "Record created and approved" : "Record created and added to the queue",
      );
      close();
    } catch {
      toast.error("Could not save the record. Please try again.");
    }
  };

  const options: { kind: Kind; label: string; hint: string; icon: typeof UserPlus }[] = [
    { kind: "user", label: "New User", hint: "Staff or portal login request", icon: UserPlus },
    {
      kind: "dealer",
      label: "New Dealer",
      hint: "Distribution partner onboarding",
      icon: Handshake,
    },
    {
      kind: "referral",
      label: "New Referral",
      hint: "Referral partner mapped to a dealer",
      icon: BadgeCheck,
    },
  ];

  const active = kind ? forms[kind] : null;

  return (
    <>
      <Button
        className="rounded-full h-10 bg-gradient-primary text-primary-foreground"
        onClick={() => {
          setKind(null);
          setOpen(true);
        }}
      >
        + New
      </Button>

      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent className="rounded-2xl sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{active ? active.title : "Create new record"}</DialogTitle>
            <DialogDescription>
              {active
                ? active.description
                : "Choose what you would like to add to the Activation Center."}
            </DialogDescription>
          </DialogHeader>

          {!active && (
            <div className="grid sm:grid-cols-3 gap-3 py-2">
              {options.map((o) => (
                <button
                  key={o.kind}
                  type="button"
                  onClick={() => start(o.kind)}
                  className="text-left rounded-2xl border border-border/70 p-4 hover:border-primary/60 hover:shadow-soft transition-all"
                >
                  <o.icon className="h-5 w-5 text-primary mb-2" />
                  <div className="font-medium text-sm">{o.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{o.hint}</div>
                </button>
              ))}
            </div>
          )}

          {active && (
            <div className="grid sm:grid-cols-2 gap-4 py-2">
              {active.fields.map((f) => (
                <div key={f.name} className={f.full ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
                  <Label htmlFor={`f-${f.name}`} className="text-xs">
                    {f.label}
                    {f.required && <span className="text-destructive"> *</span>}
                  </Label>
                  {f.type === "select" ? (
                    <Select value={values[f.name] ?? ""} onValueChange={(v) => set(f.name, v)}>
                      <SelectTrigger id={`f-${f.name}`} className="rounded-xl h-10">
                        <SelectValue placeholder={`Select ${f.label.toLowerCase()}`} />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl">
                        {(f.options ?? []).map((o) => (
                          <SelectItem key={o} value={o}>
                            {o}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : f.type === "textarea" ? (
                    <Textarea
                      id={`f-${f.name}`}
                      value={values[f.name] ?? ""}
                      onChange={(e) => set(f.name, e.target.value)}
                      className="rounded-xl min-h-[72px]"
                    />
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        id={`f-${f.name}`}
                        type={f.type ?? "text"}
                        value={values[f.name] ?? ""}
                        onChange={(e) => set(f.name, e.target.value)}
                        className="rounded-xl h-10"
                      />
                      {f.generate && (
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-xl h-10 shrink-0"
                          onClick={() => set(f.name, f.generate!())}
                        >
                          <RefreshCw className="h-3.5 w-3.5 mr-1" />
                          Generate
                        </Button>
                      )}
                    </div>
                  )}
                  {errors[f.name] && (
                    <p className="text-[11px] text-destructive">{errors[f.name]}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {active && (
            <DialogFooter className="gap-2 sm:gap-2">
              <Button variant="ghost" className="rounded-full" onClick={close}>
                Cancel
              </Button>
              <Button variant="outline" className="rounded-full" onClick={() => submit(false)}>
                Save
              </Button>
              <Button
                className="rounded-full bg-gradient-primary text-primary-foreground"
                onClick={() => submit(true)}
              >
                Save &amp; Approve
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
