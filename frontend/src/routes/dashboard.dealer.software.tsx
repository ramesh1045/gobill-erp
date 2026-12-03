/**
 * Dealer Software Distribution Hub — /dashboard/dealer/software
 *
 * Lists the packages the dealership is authorized to distribute, package
 * details, version history and a SAFE demo download (a generated text
 * manifest — no real binaries are fetched or executed).
 */
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download, Eye, Search } from "lucide-react";
import {
  softwarePackages,
  softwareVersionHistory,
  type SoftwarePackage,
} from "@/lib/dealer-portal-data";

export const Route = createFileRoute("/dashboard/dealer/software")({
  head: () => ({
    meta: [
      { title: "Software Distribution — GoBill ERP" },
      {
        name: "description",
        content: "Authorized GoBill packages, versions and demo downloads for your dealership.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: DealerSoftwarePage,
});

function DealerSoftwarePage() {
  const [rows, setRows] = useState<SoftwarePackage[]>(softwarePackages);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [detail, setDetail] = useState<SoftwarePackage | null>(null);

  const filtered = useMemo(
    () =>
      rows.filter((p) => {
        const hay = `${p.name} ${p.version} ${p.packageType} ${p.compatiblePlan}`.toLowerCase();
        if (q.trim() && !hay.includes(q.trim().toLowerCase())) return false;
        if (typeFilter !== "all" && p.packageType !== typeFilter) return false;
        return true;
      }),
    [rows, q, typeFilter],
  );

  const download = (p: SoftwarePackage) => {
    if (p.downloadStatus === "Restricted") {
      toast.error("This package is not authorized for your dealership");
      return;
    }
    const manifest = [
      `GoBill demo download manifest`,
      `Package: ${p.name}`,
      `Version: ${p.version}`,
      `Type: ${p.packageType}`,
      `Released: ${p.releaseDate}`,
      `Compatible plan: ${p.compatiblePlan}`,
      `Size: ${p.sizeMb} MB`,
      ``,
      `Demo mode — no executable content is included or run.`,
    ].join("\n");
    const url = URL.createObjectURL(new Blob([manifest], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.name.replace(/\s+/g, "-").toLowerCase()}-${p.version}-manifest.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setRows((prev) =>
      prev.map((r) => (r.id === p.id ? { ...r, downloadStatus: "Downloaded" } : r)),
    );
    toast.success(`${p.name} v${p.version} manifest downloaded (demo)`);
  };

  const authorized = rows.filter((p) => p.downloadStatus !== "Restricted");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Software"
        subtitle="Authorized GoBill packages, versions and demo downloads."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Authorized Packages" value={String(authorized.length)} i={0} />
        <KpiCard
          label="Installers"
          value={String(rows.filter((p) => p.packageType === "Installer").length)}
          i={1}
        />
        <KpiCard
          label="Downloaded"
          value={String(rows.filter((p) => p.downloadStatus === "Downloaded").length)}
          i={2}
        />
        <KpiCard
          label="Restricted"
          value={String(rows.filter((p) => p.downloadStatus === "Restricted").length)}
          trend="down"
          i={3}
        />
      </div>

      <DataCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search packages"
              className="pl-9 h-10 rounded-full"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-10 rounded-full w-[160px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              {["all", "Installer", "Update", "Plug-in", "Patch"].map((t) => (
                <SelectItem key={t} value={t}>
                  {t === "all" ? "All types" : t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Package</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Released</TableHead>
                <TableHead className="text-right">Size</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {p.name}
                    <div className="text-xs text-muted-foreground">{p.id}</div>
                  </TableCell>
                  <TableCell>v{p.version}</TableCell>
                  <TableCell>{p.packageType}</TableCell>
                  <TableCell className="text-xs">{p.compatiblePlan}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{p.releaseDate}</TableCell>
                  <TableCell className="text-right">{p.sizeMb} MB</TableCell>
                  <TableCell>
                    <StatusBadge status={p.downloadStatus} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`View ${p.name}`}
                      onClick={() => setDetail(p)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Download ${p.name}`}
                      disabled={p.downloadStatus === "Restricted"}
                      onClick={() => download(p)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">
                    No packages match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">
          Demo downloads produce a text manifest only. No installer is fetched or executed from the
          dealer console.
        </p>
      </DataCard>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {detail?.name} · v{detail?.version}
            </DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Package ID", detail.id],
                  ["Type", detail.packageType],
                  ["Released", detail.releaseDate],
                  ["Compatible plan", detail.compatiblePlan],
                  ["Size", `${detail.sizeMb} MB`],
                  ["Download status", detail.downloadStatus],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl border bg-muted/30 p-3">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      {k}
                    </div>
                    <div className="text-sm font-semibold mt-1">{v}</div>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">{detail.notes}</p>
              {!!detail.addons.length && (
                <div className="flex flex-wrap gap-1.5">
                  {detail.addons.map((a) => (
                    <Badge key={a} variant="secondary" className="rounded-full text-[11px]">
                      {a}
                    </Badge>
                  ))}
                </div>
              )}
              <div>
                <div className="text-sm font-semibold mb-2">Version History</div>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Version</TableHead>
                        <TableHead>Released</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(softwareVersionHistory[detail.name] ?? []).map((v) => (
                        <TableRow key={v.version}>
                          <TableCell className="font-medium">v{v.version}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {v.releaseDate}
                          </TableCell>
                          <TableCell className="text-xs">{v.notes}</TableCell>
                        </TableRow>
                      ))}
                      {!(softwareVersionHistory[detail.name] ?? []).length && (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className="text-center text-sm text-muted-foreground py-6"
                          >
                            No previous versions recorded.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-full" onClick={() => setDetail(null)}>
              Close
            </Button>
            <Button
              className="rounded-full bg-gradient-primary text-primary-foreground"
              disabled={detail?.downloadStatus === "Restricted"}
              onClick={() => detail && download(detail)}
            >
              Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
