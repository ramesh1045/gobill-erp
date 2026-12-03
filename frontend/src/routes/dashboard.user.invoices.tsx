/**
 * End-User (customer) invoices — /dashboard/user/invoices
 *
 * TENANT-SCOPED: reads only this customer's own invoices from
 * `@/lib/user-portal-data`. No admin, dealer, referral or staff financial data
 * is reachable from here, including by direct URL. Printing / PDF reuses the
 * existing shared invoice document pipeline (`invoiceToDoc` + `invoice-print`).
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, PageHeader, StatusBadge } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, Download, FileText, Printer, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { invoiceToDoc } from "@/lib/invoice-doc";
import { getInvoiceMeta } from "@/lib/billing-meta";
import { downloadInvoicePdf, printInvoice } from "@/lib/invoice-print";
import {
  getUserInvoices,
  userCompany,
  userInvoiceLineTotal,
  userInvoiceTotals,
  type UserInvoiceDetail,
} from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/invoices")({
  head: () => ({
    meta: [
      { title: "My Invoices — GoBill ERP" },
      {
        name: "description",
        content:
          "View, search, print and download the invoices raised for your GoBill subscription, add-ons and services.",
      },
      { property: "og:title", content: "My Invoices — GoBill ERP" },
      {
        property: "og:description",
        content: "Your own GoBill invoices with GST breakdown, payment status and downloads.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserInvoicesPage,
});

const inr = (n: number) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const PAYMENT_STATUSES = ["Paid", "Partial", "Pending", "Overdue"] as const;
const INVOICE_STATUSES = ["Issued", "Draft", "Cancelled"] as const;
const INVOICE_TYPES = ["Subscription", "Add-on", "Seats", "Service"] as const;

function PaymentBadge({ status }: { status: string }) {
  if (status === "Partial") {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-primary/15 text-primary">
        Partial
      </span>
    );
  }
  return <StatusBadge status={status} />;
}

function toDoc(inv: UserInvoiceDetail) {
  const t = userInvoiceTotals(inv);
  return invoiceToDoc(
    {
      invoiceNo: inv.id,
      invoiceDate: inv.invoiceDate,
      dueDate: inv.dueDate,
      customer: {
        name: userCompany.name,
        address: `${userCompany.city}, ${userCompany.state}`,
        gstin: userCompany.gstin,
        phone: userCompany.phone,
        email: userCompany.email,
      },
      shipping: "",
      meta: getInvoiceMeta(inv.id),
      items: inv.items.map((it) => {
        const net = it.quantity * (it.unit_price - it.discount);
        return {
          description: it.description,
          hsn: it.hsn,
          unit: it.unit,
          quantity: it.quantity,
          unit_price: it.unit_price,
          discount: it.discount * it.quantity,
          tax_rate: it.tax_rate,
          tax_amount: (net * it.tax_rate) / 100,
          line_total: userInvoiceLineTotal(it),
        };
      }),
      subtotal: t.subtotal,
      discount: t.discount,
      tax: t.tax,
      total: t.total,
      paid: t.paid,
      notes: inv.notes,
      roundOffEnabled: true,
      bank: { name: "", account: "", ifsc: "", holder: "", upi: "" },
      copyLabel: "Customer Copy",
    },
    null,
  );
}

function UserInvoicesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<UserInvoiceDetail[]>([]);

  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pay, setPay] = useState("all");
  const [inv, setInv] = useState("all");
  const [type, setType] = useState("all");
  const [open, setOpen] = useState<UserInvoiceDetail | null>(null);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      if (!alive) return;
      try {
        setRows(getUserInvoices());
        setError(null);
      } catch {
        setError("We couldn't load your invoices. Please try again.");
      }
      setLoading(false);
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (
        term &&
        !`${r.id} ${userCompany.name} ${r.items.map((i) => i.description).join(" ")}`
          .toLowerCase()
          .includes(term)
      )
        return false;
      if (from && r.isoDate < from) return false;
      if (to && r.isoDate > to) return false;
      if (pay !== "all" && r.paymentStatus !== pay) return false;
      if (inv !== "all" && r.invoiceStatus !== inv) return false;
      if (type !== "all" && r.type !== type) return false;
      return true;
    });
  }, [rows, q, from, to, pay, inv, type]);

  const dirty = !!q || !!from || !!to || pay !== "all" || inv !== "all" || type !== "all";
  const clear = () => {
    setQ("");
    setFrom("");
    setTo("");
    setPay("all");
    setInv("all");
    setType("all");
  };

  const doPrint = (r: UserInvoiceDetail) => {
    if (printInvoice(toDoc(r))) toast.success(`Opening print view for ${r.id}`);
    else toast.error("Allow pop-ups to print this invoice");
  };
  const doDownload = (r: UserInvoiceDetail) => {
    if (downloadInvoicePdf(toDoc(r)))
      toast.success("Choose “Save as PDF” in the dialog to download");
    else toast.error("Allow pop-ups to download this invoice");
  };

  const summary = useMemo(() => {
    let outstanding = 0;
    for (const r of filtered) outstanding += userInvoiceTotals(r).balance;
    return { count: filtered.length, outstanding };
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Invoices"
        subtitle={`Invoices raised for ${userCompany.name} (${userCompany.code})`}
        actions={
          <span className="text-sm text-muted-foreground">
            {summary.count} shown · {inr(summary.outstanding)} outstanding
          </span>
        }
      />

      <DataCard className="p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="xl:col-span-2">
            <Label className="text-xs text-muted-foreground">Search</Label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Invoice number or business name"
                className="pl-9 rounded-xl"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">From date</Label>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">To date</Label>
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Payment status</Label>
            <Select value={pay} onValueChange={setPay}>
              <SelectTrigger className="mt-1 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                {PAYMENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Invoice status</Label>
            <Select value={inv} onValueChange={setInv}>
              <SelectTrigger className="mt-1 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {INVOICE_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Invoice type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="mt-1 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {INVOICE_TYPES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              className="rounded-xl gap-1.5 w-full"
              onClick={clear}
              disabled={!dirty}
            >
              <RotateCcw className="h-4 w-4" /> Clear filters
            </Button>
          </div>
        </div>
      </DataCard>

      {loading ? (
        <DataCard className="p-5 space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-11 w-full rounded-xl" />
          ))}
        </DataCard>
      ) : error ? (
        <DataCard className="p-10 text-center">
          <AlertCircle className="h-8 w-8 mx-auto text-destructive" />
          <div className="mt-3 font-semibold">Invoices unavailable</div>
          <p className="text-sm text-muted-foreground mt-1">{error}</p>
          <Button
            className="mt-4 rounded-xl"
            onClick={() => {
              setLoading(true);
              setError(null);
              setRows(getUserInvoices());
              setLoading(false);
            }}
          >
            Try again
          </Button>
        </DataCard>
      ) : (
        <DataCard>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice No.</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead>Business</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">GST</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={11} className="py-14 text-center">
                      <FileText className="h-8 w-8 mx-auto text-muted-foreground" />
                      <div className="mt-3 font-medium">
                        {rows.length === 0 ? "No invoices yet" : "No invoices match your filters"}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {rows.length === 0
                          ? "Invoices for your subscription, add-ons and services will appear here."
                          : "Try a different date range or clear the filters."}
                      </p>
                      {rows.length > 0 && dirty && (
                        <Button variant="outline" className="mt-4 rounded-xl" onClick={clear}>
                          Clear filters
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )}
                {filtered.map((r) => {
                  const t = userInvoiceTotals(r);
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs">{r.id}</TableCell>
                      <TableCell className="whitespace-nowrap">{r.invoiceDate}</TableCell>
                      <TableCell className="whitespace-nowrap">{r.dueDate}</TableCell>
                      <TableCell className="max-w-[180px] truncate">{userCompany.name}</TableCell>
                      <TableCell>{r.type}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {inr(t.subtotal - t.discount)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">{inr(t.tax)}</TableCell>
                      <TableCell className="text-right font-semibold whitespace-nowrap">
                        {inr(t.total)}
                      </TableCell>
                      <TableCell>
                        <PaymentBadge status={r.paymentStatus} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={r.invoiceStatus === "Issued" ? "Active" : r.invoiceStatus}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-full"
                            onClick={() => setOpen(r)}
                          >
                            View
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="rounded-full"
                            aria-label={`Download ${r.id}`}
                            onClick={() => doDownload(r)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="rounded-full"
                            aria-label={`Print ${r.id}`}
                            onClick={() => doPrint(r)}
                          >
                            <Printer className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </DataCard>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
          {open &&
            (() => {
              const t = userInvoiceTotals(open);
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex flex-wrap items-center gap-2">
                      <span className="font-mono">{open.id}</span>
                      <PaymentBadge status={open.paymentStatus} />
                      <StatusBadge
                        status={open.invoiceStatus === "Issued" ? "Active" : open.invoiceStatus}
                      />
                    </DialogTitle>
                    <DialogDescription>
                      {open.type} invoice · {open.invoiceDate} · due {open.dueDate} ·{" "}
                      {open.paymentTerms}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="grid gap-4 sm:grid-cols-2 text-sm">
                    <div className="rounded-2xl border p-4">
                      <div className="text-xs uppercase tracking-widest text-muted-foreground">
                        Billed to
                      </div>
                      <div className="font-semibold mt-1">{userCompany.name}</div>
                      <div className="text-muted-foreground">
                        {userCompany.city}, {userCompany.state}
                      </div>
                      <div className="text-muted-foreground">
                        GSTIN: <span className="font-mono">{userCompany.gstin || "—"}</span>
                      </div>
                      <div className="text-muted-foreground">
                        {userCompany.phone} · {userCompany.email}
                      </div>
                    </div>
                    <div className="rounded-2xl border p-4">
                      <div className="text-xs uppercase tracking-widest text-muted-foreground">
                        Summary
                      </div>
                      <div className="mt-1 flex justify-between">
                        <span className="text-muted-foreground">Total</span>
                        <span className="font-semibold">{inr(t.total)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Paid</span>
                        <span>{inr(t.paid)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Balance due</span>
                        <span className="font-semibold">{inr(t.balance)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item / Service</TableHead>
                          <TableHead>HSN/SAC</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Rate</TableHead>
                          <TableHead className="text-right">Discount</TableHead>
                          <TableHead className="text-right">GST %</TableHead>
                          <TableHead className="text-right">Line total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {open.items.map((it, i) => (
                          <TableRow key={i}>
                            <TableCell className="max-w-[240px]">{it.description}</TableCell>
                            <TableCell className="font-mono text-xs">{it.hsn}</TableCell>
                            <TableCell className="text-right">
                              {it.quantity} {it.unit}
                            </TableCell>
                            <TableCell className="text-right">{inr(it.unit_price)}</TableCell>
                            <TableCell className="text-right">
                              {inr(it.discount * it.quantity)}
                            </TableCell>
                            <TableCell className="text-right">{it.tax_rate}%</TableCell>
                            <TableCell className="text-right font-medium">
                              {inr(userInvoiceLineTotal(it))}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="ml-auto w-full sm:w-72 text-sm space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{inr(t.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Discount</span>
                      <span>− {inr(t.discount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">CGST (9%)</span>
                      <span>{inr(t.tax / 2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">SGST (9%)</span>
                      <span>{inr(t.tax / 2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold text-base">
                      <span>Total</span>
                      <span>{inr(t.total)}</span>
                    </div>
                  </div>

                  {open.notes && <p className="text-sm text-muted-foreground">{open.notes}</p>}

                  <DialogFooter className="gap-2">
                    <Button
                      variant="outline"
                      className="rounded-xl gap-1.5"
                      onClick={() => doPrint(open)}
                    >
                      <Printer className="h-4 w-4" /> Print
                    </Button>
                    <Button className="rounded-xl gap-1.5" onClick={() => doDownload(open)}>
                      <Download className="h-4 w-4" /> Download
                    </Button>
                  </DialogFooter>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
