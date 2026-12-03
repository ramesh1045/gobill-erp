import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/app/gst")({ component: GST });

type Filing = { form: string; period: string; due: string; status: string };

const seedFilings: Filing[] = [
  { form: "GSTR-1", period: "Nov 2025", due: "11 Dec", status: "Filed" },
  { form: "GSTR-2B", period: "Nov 2025", due: "14 Dec", status: "Ready" },
  { form: "GSTR-3B", period: "Nov 2025", due: "20 Dec", status: "Pending" },
  { form: "GSTR-9", period: "FY 24-25", due: "31 Dec", status: "Draft" },
];

function GST() {
  const [filings, setFilings] = useState<Filing[]>(seedFilings);
  const [review, setReview] = useState<Filing | null>(null);

  const fileReturn = (form: string) => {
    const target = filings.find((f) => f.form === form);
    if (!target) {
      toast.error(`${form} is not in the current calendar`);
      return;
    }
    if (target.status === "Filed") {
      toast.error(`${form} is already filed`);
      return;
    }
    setFilings((prev) => prev.map((f) => (f.form === form ? { ...f, status: "Filed" } : f)));
    toast.success(`${form} filed for ${target.period}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="GST Billing & Compliance"
        subtitle="E-Invoicing, e-Way Bills and GSTR filings — all in one place."
        newLabel="File Return"
        onNew={() => fileReturn("GSTR-3B")}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Output GST" value="₹5.42L" delta="+8.9%" i={0} />
        <KpiCard label="Input GST" value="₹3.18L" delta="+6.2%" i={1} />
        <KpiCard label="Net Payable" value="₹2.24L" i={2} />
        <KpiCard label="ITC balance" value="₹1.02L" delta="+2.1%" i={3} />
      </div>

      <DataCard>
        <div className="p-5 flex items-center justify-between">
          <div>
            <div className="font-semibold">Filing Calendar</div>
            <div className="text-xs text-muted-foreground">Upcoming GST returns</div>
          </div>
          <Button
            onClick={() => fileReturn("GSTR-3B")}
            className="rounded-full bg-gradient-primary text-primary-foreground shadow-glow"
          >
            File GSTR-3B
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Form</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Due date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filings.map((f) => (
              <TableRow key={f.form}>
                <TableCell className="flex items-center gap-2 font-medium">
                  <FileText className="h-4 w-4 text-primary" />
                  {f.form}
                </TableCell>
                <TableCell>{f.period}</TableCell>
                <TableCell className="text-sm">{f.due}</TableCell>
                <TableCell>
                  <Badge
                    className={`${f.status === "Filed" ? "bg-success/15 text-success" : f.status === "Ready" ? "bg-info/15 text-info" : f.status === "Pending" ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground"} border-0 rounded-full`}
                  >
                    {f.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => setReview(f)}
                  >
                    Review
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>

      <div className="grid lg:grid-cols-3 gap-4">
        {[
          ["e-Invoicing", "IRP integrated"],
          ["e-Way Bills", "Auto-generate"],
          ["GSTR-2B Match", "One-click reconciliation"],
        ].map(([t, s]) => (
          <DataCard key={t} className="p-5">
            <div className="h-10 w-10 rounded-xl bg-success/15 text-success grid place-items-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="mt-3 font-semibold">{t}</div>
            <div className="text-sm text-muted-foreground">{s}</div>
          </DataCard>
        ))}
      </div>

      <Dialog open={!!review} onOpenChange={(o) => !o && setReview(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Review {review?.form}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            {review &&
              (
                [
                  ["Form", review.form],
                  ["Period", review.period],
                  ["Due date", review.due],
                  ["Status", review.status],
                ] as const
              ).map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between border-b border-border/60 py-2 last:border-0"
                >
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setReview(null)}>
              Close
            </Button>
            {review && review.status !== "Filed" && (
              <Button
                className="rounded-full bg-gradient-primary text-primary-foreground"
                onClick={() => {
                  fileReturn(review.form);
                  setReview(null);
                }}
              >
                File now
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
