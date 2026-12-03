import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Activity,
  ArrowUpCircle,
  BadgeCheck,
  BellRing,
  Ban,
  CalendarClock,
  Copy,
  Eye,
  History,
  KeyRound,
  Link2,
  MoreHorizontal,
  Pencil,
  PauseCircle,
  PlayCircle,
  PowerOff,
  RefreshCw,
  ShieldAlert,
  Timer,
} from "lucide-react";
import { AdminPage, AdminTabs, Field, Mono, SectionCard } from "@/components/admin/parts";
import {
  CommissionTable,
  DateRange,
  FilterSelect,
  type CommissionColumn,
} from "@/components/admin/commission-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LicenseHardwarePanel } from "@/components/admin/LicenseHardwarePanel";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { inr, useCollection } from "@/lib/admin-store";
import { licenseApi } from "@/lib/license-api";
import {
  ALERT_BUCKETS,
  ALLOWED_TRANSITIONS,
  DISPLAY_STATUSES,
  DISPLAY_STATUS_TONE,
  EXPIRING_SOON_DAYS,
  LICENSE_ADDONS,
  LICENSE_BRANCHES,
  LICENSE_DEALERS,
  LICENSE_MODULES,
  LICENSE_PLANS,
  LICENSE_PRODUCTS,
  LICENSE_TYPES,
  addMonthsIso,
  buildExpiryNotification,
  canTransition,
  daysUntil,
  displayStatus,
  generateLicenseKey,
  inAlertBucket,
  isActivatedToday,
  isExpiringSoon,
  maskKey,
  remainingDays,
  seedLicenses,
  todayIso,
  type AlertBucket,
  type DisplayStatus,
  type License,
  type LicenseStatus,
  type LicenseType,
} from "@/lib/license-data";

export const Route = createFileRoute("/app/admin/licenses")({
  head: () => ({
    meta: [
      { title: "License Key Management — GoBill ERP" },
      {
        name: "description",
        content:
          "Generate, assign, activate, renew, upgrade, suspend and revoke GoBill ERP license keys with full lifecycle history and expiry alerts.",
      },
      { property: "og:title", content: "License Key Management — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Generate, assign, activate, renew, upgrade, suspend and revoke GoBill ERP license keys with full lifecycle history and expiry alerts.",
      },
    ],
  }),
  component: LicensePage,
});

/* ------------------------------- primitives ------------------------------ */

function StatusTag({ value }: { value: DisplayStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${DISPLAY_STATUS_TONE[value]}`}
    >
      {value}
    </span>
  );
}

function ExpiryCell({ license }: { license: License }) {
  const days = daysUntil(license.expiryDate);
  const warn = license.status === "Active" && days >= 0 && days <= EXPIRING_SOON_DAYS;
  const gone = days < 0;
  return (
    <div className="leading-tight">
      <div>{license.expiryDate}</div>
      <div
        className={`text-[11px] ${warn ? "text-warning" : gone ? "text-destructive" : "text-muted-foreground"}`}
      >
        {gone ? `Expired ${Math.abs(days)}d ago` : `${days}d remaining`}
      </div>
    </div>
  );
}

function RemainingCell({ license }: { license: License }) {
  const days = remainingDays(license);
  const tone =
    days < 0
      ? "text-destructive"
      : days <= 7
        ? "text-warning"
        : days <= EXPIRING_SOON_DAYS
          ? "text-warning"
          : "text-foreground";
  return (
    <span className={`font-medium ${tone}`}>
      {days < 0 ? `${Math.abs(days)}d overdue` : `${days} days`}
      {(license.graceDays ?? 0) > 0 && (
        <span className="ml-1 text-[11px] text-muted-foreground">
          (+{license.graceDays}d grace)
        </span>
      )}
    </span>
  );
}

function useConfirm() {
  const [state, setState] = useState<{ title: string; body: string; action: () => void } | null>(
    null,
  );
  const node = (
    <AlertDialog open={!!state} onOpenChange={(o) => !o && setState(null)}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{state?.title}</AlertDialogTitle>
          <AlertDialogDescription>{state?.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              state?.action();
              setState(null);
            }}
          >
            Confirm
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return {
    confirm: (title: string, body: string, action: () => void) => setState({ title, body, action }),
    node,
  };
}

const copyKey = async (key: string) => {
  try {
    await navigator.clipboard.writeText(key);
    toast.success("License key copied to clipboard");
  } catch {
    toast.error("Clipboard unavailable in this browser");
  }
};

/* --------------------------------- form ---------------------------------- */

type FormState = {
  key: string;
  customer: string;
  customerEmail: string;
  customerMobile: string;
  dealer: string;
  product: string;
  plan: string;
  type: LicenseType;
  branch: string;
  startDate: string;
  expiryDate: string;
  modules: string[];
  addons: string[];
  deviceId: string;
  deviceLimit: string;
  amount: string;
  notes: string;
};

const emptyForm = (key: string): FormState => ({
  key,
  customer: "",
  customerEmail: "",
  customerMobile: "",
  dealer: LICENSE_DEALERS[0].name,
  product: LICENSE_PRODUCTS[0],
  plan: LICENSE_PLANS[1],
  type: "Subscription",
  branch: LICENSE_BRANCHES[0],
  startDate: todayIso(),
  expiryDate: addMonthsIso(todayIso(), 12),
  modules: ["Sales & Billing", "Inventory"],
  addons: [],
  deviceId: "",
  deviceLimit: "5",
  amount: "",
  notes: "",
});

function LicenseDialog({
  open,
  onOpenChange,
  editing,
  existingKeys,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: License | null;
  existingKeys: string[];
  onSave: (values: FormState, editing: License | null, approve: boolean) => void;
}) {
  const [f, setF] = useState<FormState>(() => emptyForm(generateLicenseKey(existingKeys)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));

  const [lastKey, setLastKey] = useState("");
  const stateKey = `${open}-${editing?.id ?? "new"}`;
  if (stateKey !== lastKey) {
    setLastKey(stateKey);
    if (open) {
      setErrors({});
      setF(
        editing
          ? {
              key: editing.key,
              customer: editing.customer,
              customerEmail: editing.customerEmail,
              customerMobile: editing.customerMobile,
              dealer: editing.dealer,
              product: editing.product,
              plan: editing.plan,
              type: editing.type,
              branch: editing.branch,
              startDate: editing.startDate,
              expiryDate: editing.expiryDate,
              modules: editing.modules,
              addons: editing.addons ?? [],
              deviceId: editing.deviceId ?? "",
              deviceLimit: String(editing.deviceLimit),
              amount: String(editing.amount),
              notes: editing.notes,
            }
          : emptyForm(generateLicenseKey(existingKeys)),
      );
    }
  }

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.customer.trim()) e.customer = "Customer is required";
    if (!f.key.trim()) e.key = "License key is required";
    else if (!/^GBL-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(f.key.trim()))
      e.key = "Use the format GBL-XXXX-XXXX-XXXX";
    else if (licenseApi.isDuplicateKey(f.key, existingKeys, editing?.key))
      e.key = "This license key already exists";
    if (f.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.customerEmail))
      e.customerEmail = "Enter a valid email";
    if (!f.startDate) e.startDate = "Start date is required";
    if (!f.expiryDate) e.expiryDate = "Expiry date is required";
    if (f.startDate && f.expiryDate && f.expiryDate <= f.startDate)
      e.expiryDate = "Expiry must be after the start date";
    const limit = Number(f.deviceLimit);
    if (!f.deviceLimit || !Number.isInteger(limit) || limit < 1 || limit > 500)
      e.deviceLimit = "Device limit must be 1–500";
    if (!f.modules.length) e.modules = "Select at least one module";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (approve: boolean) => {
    if (!validate()) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    onSave({ ...f, key: f.key.trim().toUpperCase() }, editing, approve);
  };

  const toggleModule = (m: string) =>
    set("modules", f.modules.includes(m) ? f.modules.filter((x) => x !== m) : [...f.modules, m]);

  const toggleAddon = (a: string) =>
    set("addons", f.addons.includes(a) ? f.addons.filter((x) => x !== a) : [...f.addons, a]);

  const regenerate = () => {
    const res = licenseApi.generateKey(existingKeys);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    set("key", res.data);
    toast.success("New unique key generated");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Edit license ${editing.id}` : "Generate new license"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="License key *">
              <div className="flex gap-2">
                <Input
                  value={f.key}
                  onChange={(e) => set("key", e.target.value)}
                  className="font-mono"
                  placeholder="GBL-XXXX-XXXX-XXXX"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full shrink-0"
                  onClick={regenerate}
                >
                  <RefreshCw className="h-4 w-4 mr-1.5" /> Regenerate
                </Button>
              </div>
              {errors.key && <p className="text-xs text-destructive mt-1">{errors.key}</p>}
            </Field>
          </div>

          <Field label="Customer *">
            <Input
              value={f.customer}
              onChange={(e) => set("customer", e.target.value)}
              placeholder="Company / customer name"
            />
            {errors.customer && <p className="text-xs text-destructive mt-1">{errors.customer}</p>}
          </Field>
          <Field label="Dealer">
            <Select value={f.dealer} onValueChange={(v) => set("dealer", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_DEALERS.map((d) => (
                  <SelectItem key={d.code} value={d.name}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Customer email">
            <Input
              value={f.customerEmail}
              onChange={(e) => set("customerEmail", e.target.value)}
              placeholder="accounts@company.in"
            />
            {errors.customerEmail && (
              <p className="text-xs text-destructive mt-1">{errors.customerEmail}</p>
            )}
          </Field>
          <Field label="Customer mobile">
            <Input
              value={f.customerMobile}
              onChange={(e) => set("customerMobile", e.target.value)}
              placeholder="+91 98400 00000"
            />
          </Field>

          <Field label="Product">
            <Select value={f.product} onValueChange={(v) => set("product", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_PRODUCTS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Tariff plan">
            <Select value={f.plan} onValueChange={(v) => set("plan", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_PLANS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="License type">
            <Select value={f.type} onValueChange={(v) => set("type", v as LicenseType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Branch">
            <Select value={f.branch} onValueChange={(v) => set("branch", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_BRANCHES.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Start date *">
            <Input
              type="date"
              value={f.startDate}
              onChange={(e) => set("startDate", e.target.value)}
            />
            {errors.startDate && (
              <p className="text-xs text-destructive mt-1">{errors.startDate}</p>
            )}
          </Field>
          <Field label="Expiry date *">
            <Input
              type="date"
              value={f.expiryDate}
              onChange={(e) => set("expiryDate", e.target.value)}
            />
            {errors.expiryDate && (
              <p className="text-xs text-destructive mt-1">{errors.expiryDate}</p>
            )}
          </Field>
          <Field label="Device limit *">
            <Input
              type="number"
              min={1}
              max={500}
              value={f.deviceLimit}
              onChange={(e) => set("deviceLimit", e.target.value)}
            />
            {errors.deviceLimit && (
              <p className="text-xs text-destructive mt-1">{errors.deviceLimit}</p>
            )}
          </Field>
          <Field label="Device / installation ID">
            <Input
              value={f.deviceId}
              onChange={(e) => set("deviceId", e.target.value)}
              placeholder="DESKTOP-ACC01-4F21"
            />
          </Field>
          <Field label="License value (₹)">
            <Input
              type="number"
              min={0}
              value={f.amount}
              onChange={(e) => set("amount", e.target.value)}
              placeholder="0"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Allowed modules *">
              <div className="flex flex-wrap gap-1.5">
                {LICENSE_MODULES.map((m) => {
                  const on = f.modules.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleModule(m)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${on ? "bg-gradient-primary text-primary-foreground border-transparent" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
              {errors.modules && <p className="text-xs text-destructive mt-1">{errors.modules}</p>}
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field label="Custom add-ons">
              <div className="flex flex-wrap gap-1.5">
                {LICENSE_ADDONS.map((a) => {
                  const on = f.addons.includes(a.name);
                  return (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => toggleAddon(a.name)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${on ? "bg-primary/15 text-primary border-primary/30" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
                    >
                      {a.name} · {inr(a.price)}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field label="Notes">
              <Textarea
                value={f.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Internal notes about this license…"
              />
            </Field>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="outline" className="rounded-full" onClick={() => submit(false)}>
            Save as draft
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => submit(true)}
          >
            {editing ? "Save changes" : "Save & generate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- assignment ------------------------------ */

function AssignDialog({
  license,
  onOpenChange,
  onConfirm,
}: {
  license: License | null;
  onOpenChange: (v: boolean) => void;
  onConfirm: (values: {
    customer: string;
    dealer: string;
    product: string;
    plan: string;
    addons: string[];
    note: string;
  }) => void;
}) {
  const [customer, setCustomer] = useState("");
  const [dealer, setDealer] = useState(LICENSE_DEALERS[0].name);
  const [product, setProduct] = useState(LICENSE_PRODUCTS[0]);
  const [plan, setPlan] = useState(LICENSE_PLANS[0]);
  const [addons, setAddons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);

  if (license && license.id !== lastId) {
    setLastId(license.id);
    setCustomer(license.customer);
    setDealer(license.dealer);
    setProduct(license.product);
    setPlan(license.plan);
    setAddons(license.addons ?? []);
    setNote("");
  }

  const toggle = (a: string) =>
    setAddons((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a]));

  return (
    <Dialog open={!!license} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assign license {license?.id}</DialogTitle>
        </DialogHeader>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Customer *">
            <Input
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="Company / customer name"
            />
          </Field>
          <Field label="Dealer">
            <Select value={dealer} onValueChange={setDealer}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_DEALERS.map((d) => (
                  <SelectItem key={d.code} value={d.name}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Software / product">
            <Select value={product} onValueChange={setProduct}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_PRODUCTS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Tariff plan">
            <Select value={plan} onValueChange={setPlan}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_PLANS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Custom add-ons">
              <div className="flex flex-wrap gap-1.5">
                {LICENSE_ADDONS.map((a) => {
                  const on = addons.includes(a.name);
                  return (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => toggle(a.name)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${on ? "bg-primary/15 text-primary border-primary/30" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
                    >
                      {a.name}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Assignment note">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Reason for re-assignment…"
              />
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              if (!customer.trim()) {
                toast.error("Customer is required");
                return;
              }
              onConfirm({
                customer: customer.trim(),
                dealer,
                product,
                plan,
                addons,
                note: note.trim() || "Assignment updated by admin.",
              });
            }}
          >
            Save assignment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- activation ------------------------------ */

function ActivateDialog({
  license,
  onOpenChange,
  onConfirm,
}: {
  license: License | null;
  onOpenChange: (v: boolean) => void;
  onConfirm: (device: string, reference: string) => void;
}) {
  const [device, setDevice] = useState("");
  const [reference, setReference] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);
  if (license && license.id !== lastId) {
    setLastId(license.id);
    setDevice(license.deviceId ?? "");
    setReference("");
  }

  const guard = license ? licenseApi.canActivate(license) : null;

  return (
    <Dialog open={!!license} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>Activate license {license?.id}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Activating <Mono>{license ? maskKey(license.key) : ""}</Mono> for {license?.customer}.
            This records today&apos;s date as the activation date.
          </p>
          <Field label="Device / installation ID *">
            <Input
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              placeholder="DESKTOP-ACC01"
            />
          </Field>
          <Field label="Installation reference">
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="INST-80231"
            />
          </Field>
          {guard && !guard.ok && <p className="text-xs text-destructive">{guard.error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              if (!device.trim()) {
                toast.error("Device / installation ID is required");
                return;
              }
              if (guard && !guard.ok) {
                toast.error(guard.error);
                return;
              }
              onConfirm(
                device.trim(),
                reference.trim() || `INST-${Date.now().toString().slice(-5)}`,
              );
            }}
          >
            Confirm activation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------- renewal -------------------------------- */

function RenewDialog({
  license,
  onOpenChange,
  onConfirm,
}: {
  license: License | null;
  onOpenChange: (v: boolean) => void;
  onConfirm: (months: number, newExpiry: string, amount: number, grace: number) => void;
}) {
  const [months, setMonths] = useState("12");
  const [amount, setAmount] = useState("");
  const [grace, setGrace] = useState("0");
  const [lastId, setLastId] = useState<string | null>(null);
  if (license && license.id !== lastId) {
    setLastId(license.id);
    setMonths("12");
    setAmount(String(license.amount));
    setGrace(String(license.graceDays ?? 0));
  }

  const base = license
    ? daysUntil(license.expiryDate) < 0
      ? todayIso()
      : license.expiryDate
    : todayIso();
  const newExpiry = addMonthsIso(base, Number(months) || 0);

  return (
    <Dialog open={!!license} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>Renew license {license?.id}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Current plan</div>
              {license?.plan}
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Renewal date</div>
              {todayIso()}
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Previous expiry</div>
              {license?.expiryDate}
            </div>
            <div>
              <div className="text-xs text-muted-foreground">New expiry</div>
              <span className="text-success font-medium">{newExpiry}</span>
            </div>
          </div>
          <Field label="Extend validity by (months) *">
            <Select value={months} onValueChange={setMonths}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["1", "3", "6", "12", "24", "36"].map((m) => (
                  <SelectItem key={m} value={m}>
                    {m} months
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Renewal amount (₹)">
            <Input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="Grace period (days)">
            <Input
              type="number"
              min={0}
              max={90}
              value={grace}
              onChange={(e) => setGrace(e.target.value)}
            />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              const m = Number(months);
              const g = Number(grace);
              if (!m || m < 1) {
                toast.error("Select a valid renewal period");
                return;
              }
              if (newExpiry <= todayIso()) {
                toast.error("New expiry must be a future date");
                return;
              }
              if (!Number.isInteger(g) || g < 0 || g > 90) {
                toast.error("Grace period must be 0–90 days");
                return;
              }
              onConfirm(m, newExpiry, Number(amount) || 0, g);
            }}
          >
            Confirm renewal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------- upgrade / downgrade ------------------------- */

function UpgradeDialog({
  license,
  onOpenChange,
  onConfirm,
}: {
  license: License | null;
  onOpenChange: (v: boolean) => void;
  onConfirm: (plan: string, amount: number, newExpiry: string, addons: string[]) => void;
}) {
  const [plan, setPlan] = useState(LICENSE_PLANS[0]);
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState("0");
  const [addons, setAddons] = useState<string[]>([]);
  const [lastId, setLastId] = useState<string | null>(null);
  if (license && license.id !== lastId) {
    setLastId(license.id);
    setPlan(license.plan);
    setAmount("");
    setMonths("0");
    setAddons(license.addons ?? []);
  }

  const currentIndex = license ? LICENSE_PLANS.indexOf(license.plan) : 0;
  const nextIndex = LICENSE_PLANS.indexOf(plan);
  const direction =
    nextIndex > currentIndex ? "Upgrade" : nextIndex < currentIndex ? "Downgrade" : "No change";
  const newExpiry = license ? addMonthsIso(license.expiryDate, Number(months) || 0) : todayIso();
  const toggle = (a: string) =>
    setAddons((p) => (p.includes(a) ? p.filter((x) => x !== a) : [...p, a]));

  return (
    <Dialog open={!!license} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Change plan · {license?.id}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Previous plan</div>
              {license?.plan}
            </div>
            <div>
              <div className="text-xs text-muted-foreground">New plan</div>
              <span
                className={
                  direction === "Downgrade"
                    ? "text-warning font-medium"
                    : "text-success font-medium"
                }
              >
                {plan} · {direction}
              </span>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Expiry date</div>
              {newExpiry}
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Change date</div>
              {todayIso()}
            </div>
          </div>
          <Field label="Target tariff plan *">
            <Select value={plan} onValueChange={setPlan}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LICENSE_PLANS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Extend validity by (months)">
            <Select value={months} onValueChange={setMonths}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["0", "1", "3", "6", "12", "24"].map((m) => (
                  <SelectItem key={m} value={m}>
                    {m === "0" ? "Keep current expiry" : `${m} months`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Difference amount (₹)">
            <Input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field label="Add-ons on the new plan">
            <div className="flex flex-wrap gap-1.5">
              {LICENSE_ADDONS.map((a) => {
                const on = addons.includes(a.name);
                return (
                  <button
                    key={a.name}
                    type="button"
                    onClick={() => toggle(a.name)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition ${on ? "bg-primary/15 text-primary border-primary/30" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
                  >
                    {a.name}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-full bg-gradient-primary text-primary-foreground"
            onClick={() => {
              if (!license) return;
              if (
                plan === license.plan &&
                Number(months) === 0 &&
                addons.join() === (license.addons ?? []).join()
              ) {
                toast.error("Select a different plan, validity or add-on set");
                return;
              }
              onConfirm(plan, Number(amount) || 0, newExpiry, addons);
            }}
          >
            Apply plan change
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------- details view ----------------------------- */

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value || "—"}</span>
    </div>
  );
}

function LicenseSheet({
  license,
  onOpenChange,
}: {
  license: License | null;
  onOpenChange: (v: boolean) => void;
}) {
  return (
    <Sheet open={!!license} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        {license && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                {license.id} <StatusTag value={displayStatus(license)} />
              </SheetTitle>
              <SheetDescription>
                <Mono>{license.key}</Mono>
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 space-y-6">
              <SectionCard title="License information">
                <DetailRow
                  label="License key"
                  value={
                    <span className="inline-flex items-center gap-2">
                      <Mono>{license.key}</Mono>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 rounded-full"
                        onClick={() => copyKey(license.key)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </span>
                  }
                />
                <DetailRow label="License type" value={license.type} />
                <DetailRow label="Branch" value={license.branch} />
                <DetailRow label="Created" value={license.createdDate} />
                <DetailRow label="License value" value={inr(license.amount)} />
                <DetailRow label="Notes" value={license.notes} />
              </SectionCard>

              <SectionCard title="Customer information">
                <DetailRow label="Customer" value={license.customer} />
                <DetailRow label="Email" value={license.customerEmail} />
                <DetailRow label="Mobile" value={license.customerMobile} />
              </SectionCard>

              <SectionCard title="Dealer information">
                <DetailRow label="Dealer" value={license.dealer} />
                <DetailRow label="Dealer code" value={license.dealerCode} />
                <DetailRow label="Contact person" value={license.dealerContact} />
              </SectionCard>

              <SectionCard title="Plan information">
                <DetailRow label="Product / software" value={license.product} />
                <DetailRow label="Current plan" value={license.plan} />
                <DetailRow
                  label="Device limit"
                  value={`${license.devicesUsed} / ${license.deviceLimit} devices`}
                />
                <DetailRow
                  label="Device / installation ID"
                  value={license.deviceId ? <Mono>{license.deviceId}</Mono> : "Not recorded"}
                />
                <div className="pt-2">
                  <div className="text-xs text-muted-foreground mb-1.5">Enabled modules</div>
                  <div className="flex flex-wrap gap-1.5">
                    {license.modules.map((m) => (
                      <span
                        key={m}
                        className="px-2.5 py-1 rounded-full text-[11px] bg-primary/10 text-primary"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="pt-3">
                  <div className="text-xs text-muted-foreground mb-1.5">Assigned add-ons</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(license.addons ?? []).length === 0 && (
                      <span className="text-sm text-muted-foreground">No add-ons assigned.</span>
                    )}
                    {(license.addons ?? []).map((a) => (
                      <span
                        key={a}
                        className="px-2.5 py-1 rounded-full text-[11px] bg-muted text-muted-foreground"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              </SectionCard>

              <LicenseHardwarePanel license={license} />

              <SectionCard title="Activation & expiry">
                <DetailRow label="Start date" value={license.startDate} />
                <DetailRow
                  label="Activation date"
                  value={license.activationDate ?? "Not activated"}
                />
                <DetailRow label="Expiry date" value={license.expiryDate} />
                <DetailRow
                  label="Validity"
                  value={license.validityDays ? `${license.validityDays} days` : "—"}
                />
                <DetailRow label="Grace period" value={`${license.graceDays ?? 0} days`} />
                <DetailRow
                  label="Remaining days"
                  value={
                    remainingDays(license) < 0 ? (
                      <span className="text-destructive">
                        Expired {Math.abs(remainingDays(license))} days ago
                      </span>
                    ) : (
                      `${remainingDays(license)} days`
                    )
                  }
                />
                <div className="pt-2 space-y-2">
                  <div className="text-xs text-muted-foreground">Activation history</div>
                  {license.activations.length === 0 && (
                    <div className="text-sm text-muted-foreground">No activations recorded.</div>
                  )}
                  {license.activations.map((a) => (
                    <div key={a.id} className="rounded-xl border p-3 text-sm">
                      <div className="font-medium">{a.device}</div>
                      <div className="text-xs text-muted-foreground">
                        {a.date} · {a.reference} · by {a.by}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="Assignment history">
                {(license.assignments ?? []).length === 0 && (
                  <div className="text-sm text-muted-foreground">No assignment records.</div>
                )}
                <div className="space-y-2">
                  {(license.assignments ?? []).map((a) => (
                    <div key={a.id} className="rounded-xl border p-3 text-sm">
                      <div className="font-medium">
                        {a.customer} · {a.plan}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {a.dealer} · {a.product}
                        {a.addons.length ? ` · ${a.addons.join(", ")}` : ""}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {a.at ?? a.date} · by {a.by} · {a.note}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="Plan change history">
                {(license.planChanges ?? []).length === 0 && (
                  <div className="text-sm text-muted-foreground">No plan changes yet.</div>
                )}
                <div className="space-y-2">
                  {(license.planChanges ?? []).map((p) => (
                    <div key={p.id} className="rounded-xl border p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {p.previousPlan} → {p.newPlan}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${p.direction === "Upgrade" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}
                        >
                          {p.direction}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {p.date} · expiry {p.newExpiry} · {inr(p.amount)} · by {p.by}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="Renewal history">
                {license.renewals.length === 0 && (
                  <div className="text-sm text-muted-foreground">No renewals yet.</div>
                )}
                <div className="space-y-2">
                  {license.renewals.map((r) => (
                    <div key={r.id} className="rounded-xl border p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {r.previousExpiry} → {r.newExpiry}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-success/15 text-success">
                          {r.status}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {r.date} · {r.months} months · {inr(r.amount)} · by {r.by}
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="License history">
                <div className="space-y-3">
                  {license.timeline.map((t) => (
                    <div key={t.id} className="flex gap-3">
                      <div className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                      <div>
                        <div className="text-sm font-medium">{t.action}</div>
                        <div className="text-xs text-muted-foreground">{t.note}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {(t.at ?? t.date).replace("T", " ")} · {t.by}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* --------------------------------- page ---------------------------------- */

function LicensePage() {
  const seed = useMemo(() => seedLicenses(), []);
  const { rows, setRows, add, update } = useCollection<License>("gobill.licenses", seed);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<License | null>(null);
  const [viewing, setViewing] = useState<License | null>(null);
  const [activating, setActivating] = useState<License | null>(null);
  const [renewing, setRenewing] = useState<License | null>(null);
  const [assigning, setAssigning] = useState<License | null>(null);
  const [upgrading, setUpgrading] = useState<License | null>(null);
  const { confirm, node: confirmNode } = useConfirm();

  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [plan, setPlan] = useState("all");
  const [dealer, setDealer] = useState("all");
  const [product, setProduct] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const keys = rows.map((r) => r.key);

  const log = (l: License, action: string, note: string): License["timeline"] => [
    {
      id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: todayIso(),
      at: new Date().toISOString().slice(0, 16),
      action,
      note,
      by: "Admin",
    },
    ...l.timeline,
  ];

  const move = (l: License, next: LicenseStatus, note: string, label = next) => {
    if (!canTransition(l.status, next)) {
      toast.error(`Cannot move a ${l.status} license to ${label}`);
      return;
    }
    update(l.id, {
      status: next,
      timeline: log(l, `License ${label.toLowerCase()}`, note),
    } as Partial<License>);
    toast.success(`${l.id} is now ${label}`);
  };

  const handleSave = (v: FormState, target: License | null, generate: boolean) => {
    if (licenseApi.isDuplicateKey(v.key, keys, target?.key)) {
      toast.error("A license with this key already exists");
      return;
    }
    if (target) {
      update(target.id, {
        ...target,
        key: v.key,
        customer: v.customer,
        customerEmail: v.customerEmail,
        customerMobile: v.customerMobile,
        dealer: v.dealer,
        dealerCode: LICENSE_DEALERS.find((d) => d.name === v.dealer)?.code ?? "—",
        dealerContact: LICENSE_DEALERS.find((d) => d.name === v.dealer)?.contact ?? "—",
        product: v.product,
        plan: v.plan,
        type: v.type,
        branch: v.branch,
        startDate: v.startDate,
        expiryDate: v.expiryDate,
        modules: v.modules,
        addons: v.addons,
        deviceId: v.deviceId,
        deviceLimit: Number(v.deviceLimit),
        amount: Number(v.amount) || 0,
        notes: v.notes,
        timeline: log(target, "License updated", "License details edited by admin."),
      } as Partial<License>);
      toast.success(`License ${target.id} updated`);
    } else {
      const dealerInfo = LICENSE_DEALERS.find((d) => d.name === v.dealer);
      const id = `LIC-${1001 + rows.length + Math.floor(Math.random() * 900)}`;
      const created: License = {
        id,
        key: v.key,
        customer: v.customer,
        customerEmail: v.customerEmail,
        customerMobile: v.customerMobile,
        dealer: v.dealer,
        dealerCode: dealerInfo?.code ?? "—",
        dealerContact: dealerInfo?.contact ?? "—",
        product: v.product,
        plan: v.plan,
        type: v.type,
        branch: v.branch,
        createdDate: todayIso(),
        startDate: v.startDate,
        activationDate: null,
        expiryDate: v.expiryDate,
        status: generate ? "Generated" : "Draft",
        modules: v.modules,
        deviceLimit: Number(v.deviceLimit),
        devicesUsed: 0,
        amount: Number(v.amount) || 0,
        notes: v.notes,
        activations: [],
        renewals: [],
        addons: v.addons,
        deviceId: v.deviceId,
        graceDays: 0,
        validityDays: Math.max(
          1,
          Math.round(
            (new Date(v.expiryDate).getTime() - new Date(v.startDate).getTime()) / 86_400_000,
          ),
        ),
        assignments: [
          {
            id: `ASG-${Date.now()}`,
            date: todayIso(),
            at: new Date().toISOString().slice(0, 16),
            customer: v.customer,
            dealer: v.dealer,
            product: v.product,
            plan: v.plan,
            addons: v.addons,
            by: "Admin",
            note: "Assigned at license creation.",
          },
        ],
        planChanges: [],
        timeline: [
          {
            id: `LOG-${Date.now()}`,
            date: todayIso(),
            at: new Date().toISOString().slice(0, 16),
            action: generate ? "Key generated" : "License created",
            note: generate ? "Unique license key issued." : "Saved as draft.",
            by: "Admin",
          },
        ],
      };
      add(created);
      toast.success(generate ? `License ${id} generated` : `Draft ${id} saved`);
    }
    setDialogOpen(false);
    setEditing(null);
  };

  const handleRegenerate = (l: License) => {
    const res = licenseApi.generateKey(keys);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    update(l.id, {
      key: res.data,
      timeline: log(
        l,
        "Key regenerated",
        `Key replaced (${maskKey(l.key)} → ${maskKey(res.data)}).`,
      ),
    } as Partial<License>);
    toast.success(`New key issued for ${l.id}`);
  };

  const handleAssign = (values: {
    customer: string;
    dealer: string;
    product: string;
    plan: string;
    addons: string[];
    note: string;
  }) => {
    const l = assigning;
    if (!l) return;
    const dealerInfo = LICENSE_DEALERS.find((d) => d.name === values.dealer);
    update(l.id, {
      customer: values.customer,
      dealer: values.dealer,
      dealerCode: dealerInfo?.code ?? "—",
      dealerContact: dealerInfo?.contact ?? "—",
      product: values.product,
      plan: values.plan,
      addons: values.addons,
      assignments: [
        {
          id: `ASG-${Date.now()}`,
          date: todayIso(),
          at: new Date().toISOString().slice(0, 16),
          customer: values.customer,
          dealer: values.dealer,
          product: values.product,
          plan: values.plan,
          addons: values.addons,
          by: "Admin",
          note: values.note,
        },
        ...(l.assignments ?? []),
      ],
      timeline: log(
        l,
        "License assigned",
        `Assigned to ${values.customer} via ${values.dealer} on the ${values.plan} plan.`,
      ),
    } as Partial<License>);
    toast.success(`${l.id} assigned to ${values.customer}`);
    setAssigning(null);
  };

  const handleActivate = (device: string, reference: string) => {
    const l = activating;
    if (!l) return;
    const guard = licenseApi.canActivate(l);
    if (!guard.ok) {
      toast.error(guard.error);
      return;
    }
    if (!canTransition(l.status, "Active")) {
      toast.error(`Cannot activate a ${l.status} license`);
      return;
    }
    update(l.id, {
      status: "Active",
      activationDate: l.activationDate ?? todayIso(),
      deviceId: device,
      devicesUsed: l.devicesUsed + 1,
      activations: [
        { id: `ACT-${Date.now()}`, date: todayIso(), device, reference, by: "Admin" },
        ...l.activations,
      ],
      timeline: log(l, "License activated", `Activated on ${device} (${reference}).`),
    } as Partial<License>);
    toast.success(`${l.id} activated on ${device}`);
    setActivating(null);
  };

  const handleDeactivate = (l: License) => {
    update(l.id, {
      status: "Generated",
      devicesUsed: Math.max(0, l.devicesUsed - 1),
      timeline: log(
        l,
        "License deactivated",
        "Device released — license returned to Generated state.",
      ),
    } as Partial<License>);
    toast.success(`${l.id} deactivated`);
  };

  const handleRenew = (months: number, newExpiry: string, amount: number, grace: number) => {
    const l = renewing;
    if (!l) return;
    update(l.id, {
      status: l.status === "Expired" || l.status === "Generated" ? "Active" : l.status,
      expiryDate: newExpiry,
      graceDays: grace,
      renewals: [
        {
          id: `RNW-${Date.now()}`,
          date: todayIso(),
          previousExpiry: l.expiryDate,
          newExpiry,
          months,
          amount,
          status: "Completed",
          by: "Admin",
        },
        ...l.renewals,
      ],
      timeline: log(
        l,
        "License renewed",
        `Expiry extended from ${l.expiryDate} to ${newExpiry}${grace ? ` with a ${grace}-day grace period` : ""}. Renewal amount ${inr(amount)}.`,
      ),
    } as Partial<License>);
    toast.success(`${l.id} renewed until ${newExpiry}`);
    setRenewing(null);
  };

  const handleUpgrade = (nextPlan: string, amount: number, newExpiry: string, addons: string[]) => {
    const l = upgrading;
    if (!l) return;
    const direction =
      LICENSE_PLANS.indexOf(nextPlan) >= LICENSE_PLANS.indexOf(l.plan) ? "Upgrade" : "Downgrade";
    update(l.id, {
      plan: nextPlan,
      addons,
      expiryDate: newExpiry,
      amount: l.amount + amount,
      planChanges: [
        {
          id: `PLN-${Date.now()}`,
          date: todayIso(),
          previousPlan: l.plan,
          newPlan: nextPlan,
          direction,
          amount,
          newExpiry,
          by: "Admin",
        },
        ...(l.planChanges ?? []),
      ],
      timeline: log(
        l,
        `Plan ${direction.toLowerCase()}d`,
        `${l.plan} → ${nextPlan}. Expiry ${newExpiry}. Difference ${inr(amount)}.`,
      ),
    } as Partial<License>);
    toast.success(`${l.id} moved to the ${nextPlan} plan`);
    setUpgrading(null);
  };

  const queueNotification = (l: License) => {
    const res = licenseApi.notify(buildExpiryNotification(l));
    if (res.ok) toast.success(`Expiry reminder queued for ${l.customer}`);
    else toast.error(res.error);
  };

  /* ------------------------------- filtering ------------------------------ */

  const filtered = useMemo(
    () =>
      rows.filter((l) => {
        if (status !== "all" && displayStatus(l) !== status) return false;
        if (type !== "all" && l.type !== type) return false;
        if (plan !== "all" && l.plan !== plan) return false;
        if (dealer !== "all" && l.dealer !== dealer) return false;
        if (product !== "all" && l.product !== product) return false;
        if (from && l.expiryDate < from) return false;
        if (to && l.expiryDate > to) return false;
        return true;
      }),
    [rows, status, type, plan, dealer, product, from, to],
  );

  const activeList = filtered.filter((l) => l.status === "Active");
  const soonList = filtered.filter(isExpiringSoon);
  const expiredList = filtered.filter((l) => l.status === "Expired" || daysUntil(l.expiryDate) < 0);

  const kpis = [
    { label: "Total Licenses", value: String(rows.length) },
    { label: "Active Licenses", value: String(rows.filter((l) => l.status === "Active").length) },
    {
      label: "Expiring Soon",
      value: String(rows.filter(isExpiringSoon).length),
      delta: `≤ ${EXPIRING_SOON_DAYS} days`,
      trend: "down" as const,
    },
    {
      label: "Expired Licenses",
      value: String(rows.filter((l) => displayStatus(l) === "Expired").length),
    },
    {
      label: "Suspended Licenses",
      value: String(rows.filter((l) => l.status === "Suspended").length),
    },
    { label: "Trial Licenses", value: String(rows.filter((l) => l.type === "Trial").length) },
    { label: "Activated Today", value: String(rows.filter(isActivatedToday).length) },
    {
      label: "Generated Licenses",
      value: String(rows.filter((l) => l.status === "Generated").length),
    },
  ];

  /* -------------------------------- columns ------------------------------ */

  const columns: CommissionColumn<License>[] = [
    { key: "key", label: "License Key", render: (l) => <Mono>{maskKey(l.key)}</Mono> },
    { key: "customer", label: "Customer" },
    { key: "dealer", label: "Dealer" },
    {
      key: "plan",
      label: "Plan",
      render: (l) => (
        <div className="leading-tight">
          <div>{l.plan}</div>
          <div className="text-[11px] text-muted-foreground">{l.product}</div>
        </div>
      ),
    },
    {
      key: "activationDate",
      label: "Activation Date",
      value: (l) => l.activationDate ?? "",
      render: (l) => l.activationDate ?? "—",
    },
    { key: "expiryDate", label: "Expiry Date", render: (l) => <ExpiryCell license={l} /> },
    {
      key: "remaining",
      label: "Remaining Days",
      value: (l) => remainingDays(l),
      render: (l) => <RemainingCell license={l} />,
    },
    {
      key: "status",
      label: "Status",
      value: (l) => displayStatus(l),
      render: (l) => <StatusTag value={displayStatus(l)} />,
    },
  ];

  const exportRow = (l: License) => ({
    "License ID": l.id,
    "License Key": l.key,
    Customer: l.customer,
    Dealer: l.dealer,
    Product: l.product,
    Plan: l.plan,
    Type: l.type,
    Branch: l.branch,
    Created: l.createdDate,
    "Activation Date": l.activationDate ?? "—",
    "Expiry Date": l.expiryDate,
    "Remaining Days": remainingDays(l),
    Validity: l.validityDays ?? "—",
    Status: displayStatus(l),
    "Device / Installation ID": l.deviceId || "—",
    "Assigned Add-ons": (l.addons ?? []).join(" | ") || "—",
    Devices: `${l.devicesUsed}/${l.deviceLimit}`,
    Value: l.amount,
  });

  const actions = (l: License) => {
    const allowed = ALLOWED_TRANSITIONS[l.status];
    return (
      <>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-full"
          title="View"
          onClick={() => setViewing(l)}
        >
          <Eye className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-full"
          title="Copy key"
          onClick={() => copyKey(l.key)}
        >
          <Copy className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 rounded-full"
          title="Edit"
          onClick={() => {
            setEditing(l);
            setDialogOpen(true);
          }}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        {allowed.includes("Active") && (
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 rounded-full text-success"
            title="Activate"
            onClick={() =>
              l.status === "Suspended"
                ? confirm("Reactivate license?", `${l.id} will be moved back to Active.`, () =>
                    move(l, "Active", "License reactivated by admin."),
                  )
                : setActivating(l)
            }
          >
            <PlayCircle className="h-4 w-4" />
          </Button>
        )}
        {l.status !== "Revoked" && (
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 rounded-full text-info"
            title="Renew"
            onClick={() => setRenewing(l)}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-full"
              title="More actions"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-2xl w-52">
            <DropdownMenuItem onClick={() => setAssigning(l)}>
              <Link2 className="h-4 w-4 mr-2" /> Assign license
            </DropdownMenuItem>
            {l.status !== "Revoked" && (
              <DropdownMenuItem onClick={() => setUpgrading(l)}>
                <ArrowUpCircle className="h-4 w-4 mr-2" /> Upgrade / downgrade
              </DropdownMenuItem>
            )}
            {l.status === "Active" && (
              <DropdownMenuItem
                onClick={() =>
                  confirm(
                    "Deactivate license?",
                    `${l.id} will stop working on ${l.deviceId || "the activated device"} until it is activated again.`,
                    () => handleDeactivate(l),
                  )
                }
              >
                <PowerOff className="h-4 w-4 mr-2" /> Deactivate
              </DropdownMenuItem>
            )}
            {allowed.includes("Suspended") && (
              <DropdownMenuItem
                className="text-warning"
                onClick={() =>
                  confirm(
                    "Suspend license?",
                    `${l.id} for ${l.customer} will stop working until reactivated.`,
                    () => move(l, "Suspended", "Suspended by admin."),
                  )
                }
              >
                <PauseCircle className="h-4 w-4 mr-2" /> Suspend
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() =>
                confirm(
                  "Regenerate license key?",
                  `A new unique key will replace ${maskKey(l.key)} for ${l.customer}.`,
                  () => handleRegenerate(l),
                )
              }
            >
              <KeyRound className="h-4 w-4 mr-2" /> Regenerate key
            </DropdownMenuItem>
            {allowed.includes("Revoked") && (
              <DropdownMenuItem
                className="text-destructive"
                onClick={() =>
                  confirm(
                    "Revoke license?",
                    `${l.id} will be permanently revoked. This cannot be undone.`,
                    () => move(l, "Revoked", "Revoked by admin."),
                  )
                }
              >
                <Ban className="h-4 w-4 mr-2" /> Revoke
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </>
    );
  };

  const filterBar = (
    <>
      <FilterSelect
        label="All statuses"
        value={status}
        options={[...DISPLAY_STATUSES]}
        onChange={setStatus}
      />
      <FilterSelect
        label="All types"
        value={type}
        options={[...LICENSE_TYPES]}
        onChange={setType}
      />
      <FilterSelect label="All plans" value={plan} options={LICENSE_PLANS} onChange={setPlan} />
      <FilterSelect
        label="All products"
        value={product}
        options={LICENSE_PRODUCTS}
        onChange={setProduct}
      />
      <FilterSelect
        label="All dealers"
        value={dealer}
        options={LICENSE_DEALERS.map((d) => d.name)}
        onChange={setDealer}
      />
      <DateRange label="Expiry between" from={from} to={to} onFrom={setFrom} onTo={setTo} />
      <Button
        variant="ghost"
        className="rounded-full h-10"
        onClick={() => {
          setStatus("all");
          setType("all");
          setPlan("all");
          setDealer("all");
          setProduct("all");
          setFrom("");
          setTo("");
        }}
      >
        Reset
      </Button>
    </>
  );

  const table = (data: License[], name: string, empty: string) => (
    <CommissionTable
      columns={columns}
      rows={data}
      exportName={name}
      exportRow={exportRow}
      actions={actions}
      filters={filterBar}
      searchPlaceholder="Search by license key, customer or dealer…"
      empty={empty}
      pageSize={8}
    />
  );

  const warnings = rows
    .filter(isExpiringSoon)
    .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));

  const alertRows = (bucket: AlertBucket) => rows.filter((l) => inAlertBucket(l, bucket));

  const history = rows
    .flatMap((l) => l.timeline.map((t) => ({ l, t })))
    .sort((x, y) => ((x.t.at ?? x.t.date) < (y.t.at ?? y.t.date) ? 1 : -1))
    .slice(0, 60);

  return (
    <AdminPage
      title="License Key Management"
      subtitle="Generate, assign, activate, renew, upgrade and revoke GoBill ERP license keys with a complete lifecycle audit trail."
      kpis={kpis}
      actions={
        <Button
          className="rounded-full bg-gradient-primary text-primary-foreground"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <KeyRound className="h-4 w-4 mr-1.5" /> New License
        </Button>
      }
    >
      <AdminTabs
        tabs={[
          {
            value: "all",
            label: "All Licenses",
            icon: KeyRound,
            content: table(filtered, "licenses", "No licenses match these filters"),
          },
          {
            value: "active",
            label: "Active",
            icon: BadgeCheck,
            content: table(activeList, "licenses-active", "No active licenses"),
          },
          {
            value: "soon",
            label: "Expiring Soon",
            icon: Timer,
            content: (
              <div className="space-y-4">
                {warnings.length > 0 && (
                  <SectionCard
                    title="Expiry warnings"
                    description={`Licenses expiring within ${EXPIRING_SOON_DAYS} days need renewal action.`}
                  >
                    <div className="space-y-2">
                      {warnings.slice(0, 5).map((l) => (
                        <div
                          key={l.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                        >
                          <div className="flex items-center gap-2 text-sm">
                            <ShieldAlert className="h-4 w-4 text-warning" />
                            <span className="font-medium">{l.customer}</span>
                            <Mono>{l.id}</Mono>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span>
                              Expires {l.expiryDate} · {daysUntil(l.expiryDate)} days left
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-full h-8"
                              onClick={() => setRenewing(l)}
                            >
                              Renew
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </SectionCard>
                )}
                {table(soonList, "licenses-expiring-soon", "Nothing expiring in the next 30 days")}
              </div>
            ),
          },
          {
            value: "alerts",
            label: "Expiry Alerts",
            icon: BellRing,
            content: (
              <div className="space-y-4">
                {ALERT_BUCKETS.map((b) => {
                  const list = alertRows(b.key);
                  return (
                    <SectionCard
                      key={b.key}
                      title={`${b.label} · ${list.length}`}
                      description={b.description}
                    >
                      {list.length === 0 && (
                        <div className="text-sm text-muted-foreground">Nothing in this window.</div>
                      )}
                      <div className="space-y-2">
                        {list.map((l) => (
                          <div
                            key={l.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                          >
                            <div className="text-sm">
                              <div className="font-medium">
                                {l.customer} · <Mono>{maskKey(l.key)}</Mono>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {l.dealer} · {l.plan} · expires {l.expiryDate} · {remainingDays(l)}{" "}
                                days remaining
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-full h-8"
                                onClick={() => queueNotification(l)}
                              >
                                <BellRing className="h-3.5 w-3.5 mr-1.5" /> Notify
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-full h-8"
                                onClick={() => setRenewing(l)}
                              >
                                Renew
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </SectionCard>
                  );
                })}
                <p className="text-xs text-muted-foreground px-1">
                  Notification triggers are queued locally today and will post to the Notification
                  Center API once it is wired up.
                </p>
              </div>
            ),
          },
          {
            value: "expired",
            label: "Expired",
            icon: CalendarClock,
            content: table(expiredList, "licenses-expired", "No expired licenses"),
          },
          {
            value: "assignments",
            label: "Assignments",
            icon: Link2,
            content: (
              <SectionCard
                title="Assignment history"
                description="Customer, dealer, product, plan and add-on mapping across every license."
              >
                <div className="space-y-2">
                  {rows
                    .flatMap((l) => (l.assignments ?? []).map((a) => ({ l, a })))
                    .sort((x, y) => ((x.a.at ?? x.a.date) < (y.a.at ?? y.a.date) ? 1 : -1))
                    .slice(0, 30)
                    .map(({ l, a }) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
                      >
                        <div>
                          <div className="font-medium">
                            {a.customer} · <Mono>{l.id}</Mono>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {a.dealer} · {a.product} · {a.plan}
                            {a.addons.length ? ` · ${a.addons.join(", ")}` : ""}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {a.note} · by {a.by}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {(a.at ?? a.date).replace("T", " ")}
                        </div>
                      </div>
                    ))}
                  {rows.every((l) => (l.assignments ?? []).length === 0) && (
                    <div className="text-sm text-muted-foreground">
                      No assignments recorded yet.
                    </div>
                  )}
                </div>
              </SectionCard>
            ),
          },
          {
            value: "activations",
            label: "Activations",
            icon: Activity,
            content: (
              <SectionCard
                title="Activation history"
                description="Every recorded installation across all licenses."
              >
                <div className="space-y-2">
                  {rows
                    .flatMap((l) => l.activations.map((a) => ({ l, a })))
                    .sort((x, y) => (x.a.date < y.a.date ? 1 : -1))
                    .slice(0, 25)
                    .map(({ l, a }) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
                      >
                        <div>
                          <div className="font-medium">
                            {l.customer} · <Mono>{l.id}</Mono>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {a.device} · {a.reference} · by {a.by}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">{a.date}</div>
                      </div>
                    ))}
                  {rows.every((l) => l.activations.length === 0) && (
                    <div className="text-sm text-muted-foreground">
                      No activations recorded yet.
                    </div>
                  )}
                </div>
              </SectionCard>
            ),
          },
          {
            value: "renewals",
            label: "Renewals & Upgrades",
            icon: RefreshCw,
            content: (
              <div className="space-y-4">
                <SectionCard
                  title="Renewal history"
                  description="Previous and new expiry dates for every renewal."
                >
                  <div className="space-y-2">
                    {rows
                      .flatMap((l) => l.renewals.map((r) => ({ l, r })))
                      .sort((x, y) => (x.r.date < y.r.date ? 1 : -1))
                      .map(({ l, r }) => (
                        <div
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
                        >
                          <div>
                            <div className="font-medium">
                              {l.customer} · <Mono>{l.id}</Mono>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Renewed {r.date} · {r.previousExpiry} → {r.newExpiry} · {r.months}{" "}
                              months · {inr(r.amount)}
                            </div>
                          </div>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-success/15 text-success">
                            {r.status}
                          </span>
                        </div>
                      ))}
                    {rows.every((l) => l.renewals.length === 0) && (
                      <div className="text-sm text-muted-foreground">No renewals recorded yet.</div>
                    )}
                  </div>
                </SectionCard>
                <SectionCard
                  title="Plan changes"
                  description="Upgrades and downgrades with the previous and new plan."
                >
                  <div className="space-y-2">
                    {rows
                      .flatMap((l) => (l.planChanges ?? []).map((p) => ({ l, p })))
                      .sort((x, y) => (x.p.date < y.p.date ? 1 : -1))
                      .map(({ l, p }) => (
                        <div
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
                        >
                          <div>
                            <div className="font-medium">
                              {l.customer} · <Mono>{l.id}</Mono>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {p.previousPlan} → {p.newPlan} · {p.date} · expiry {p.newExpiry} ·{" "}
                              {inr(p.amount)}
                            </div>
                          </div>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${p.direction === "Upgrade" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}
                          >
                            {p.direction}
                          </span>
                        </div>
                      ))}
                    {rows.every((l) => (l.planChanges ?? []).length === 0) && (
                      <div className="text-sm text-muted-foreground">
                        No plan changes recorded yet.
                      </div>
                    )}
                  </div>
                </SectionCard>
              </div>
            ),
          },
          {
            value: "history",
            label: "History",
            icon: History,
            content: (
              <SectionCard
                title="License history"
                description="Generated, assigned, activated, renewed, upgraded, suspended and revoked events."
              >
                <div className="space-y-2">
                  {history.map(({ l, t }) => (
                    <div
                      key={`${l.id}-${t.id}`}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-xl border p-3 text-sm"
                    >
                      <div>
                        <div className="font-medium">
                          {t.action} · <Mono>{l.id}</Mono>
                        </div>
                        <div className="text-xs text-muted-foreground">{t.note}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {l.customer} · performed by {t.by}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {(t.at ?? t.date).replace("T", " ")}
                      </div>
                    </div>
                  ))}
                  {history.length === 0 && (
                    <div className="text-sm text-muted-foreground">No history recorded yet.</div>
                  )}
                </div>
              </SectionCard>
            ),
          },
        ]}
      />

      <LicenseDialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        editing={editing}
        existingKeys={keys}
        onSave={handleSave}
      />
      <AssignDialog
        license={assigning}
        onOpenChange={(o) => !o && setAssigning(null)}
        onConfirm={handleAssign}
      />
      <ActivateDialog
        license={activating}
        onOpenChange={(o) => !o && setActivating(null)}
        onConfirm={handleActivate}
      />
      <RenewDialog
        license={renewing}
        onOpenChange={(o) => !o && setRenewing(null)}
        onConfirm={handleRenew}
      />
      <UpgradeDialog
        license={upgrading}
        onOpenChange={(o) => !o && setUpgrading(null)}
        onConfirm={handleUpgrade}
      />
      <LicenseSheet license={viewing} onOpenChange={(o) => !o && setViewing(null)} />
      {confirmNode}
      <button type="button" className="sr-only" onClick={() => setRows(seed)}>
        Reset demo licenses
      </button>
    </AdminPage>
  );
}
