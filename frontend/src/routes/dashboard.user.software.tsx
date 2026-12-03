/**
 * End-User Software Downloads — /dashboard/user/software
 *
 * Lists only the packages authorized by THIS company's licence/plan. Dealer,
 * admin, referral and staff distribution data is never read here. Downloads are
 * demo-safe: a text manifest is produced, no binary is fetched or executed.
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Download, Eye, Search, Lock, PackageX } from "lucide-react";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  getUserSoftware,
  userCompany,
  userLicense,
  type UserSoftwarePackage,
} from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/software")({
  head: () => ({
    meta: [
      { title: "Software Downloads — GoBill ERP" },
      {
        name: "description",
        content:
          "Download the GoBill desktop, agent, mobile and plug-in builds authorized by your licence.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserSoftwarePage,
});

function accessBadge(p: UserSoftwarePackage) {
  if (p.access === "Authorized")
    return (
      <Badge className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-0">
        Authorized
      </Badge>
    );
  if (p.access === "Inactive")
    return (
      <Badge variant="outline" className="rounded-full">
        Inactive
      </Badge>
    );
  return (
    <Badge variant="secondary" className="rounded-full">
      Not in your plan
    </Badge>
  );
}

function UserSoftwarePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<UserSoftwarePackage[]>([]);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState("all");
  const [detail, setDetail] = useState<UserSoftwarePackage | null>(null);
  const [downloaded, setDownloaded] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      if (!alive) return;
      try {
        setRows(getUserSoftware());
        setError(null);
      } catch {
        setError("We could not load your software list. Please try again.");
      }
      setLoading(false);
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter((p) => {
        const hay =
          `${p.name} ${p.version} ${p.platform} ${p.packageType} ${p.requires}`.toLowerCase();
        if (q.trim() && !hay.includes(q.trim().toLowerCase())) return false;
        if (typeFilter !== "all" && p.packageType !== typeFilter) return false;
        if (accessFilter !== "all" && p.access !== accessFilter) return false;
        return true;
      }),
    [rows, q, typeFilter, accessFilter],
  );

  const authorized = rows.filter((p) => p.access === "Authorized");
  const hasFilters = !!q.trim() || typeFilter !== "all" || accessFilter !== "all";

  const download = (p: UserSoftwarePackage) => {
    if (p.access !== "Authorized") {
      toast.error(`${p.name} is not included in your ${userLicense.plan} licence.`);
      return;
    }
    if (!p.downloadAvailable) {
      toast.error(`No download package is published yet for ${p.name} v${p.version}.`);
      return;
    }
    const manifest = [
      "GoBill demo download manifest",
      `Company: ${userCompany.name} (${userCompany.code})`,
      `Licence: ${userLicense.key} — ${userLicense.plan}`,
      `Package: ${p.name}`,
      `Version: ${p.version}`,
      `Platform: ${p.platform}`,
      `Type: ${p.packageType}`,
      `Released: ${p.releasedOn}`,
      `Size: ${p.size}`,
      "",
      "Demo mode — no executable content is included or run.",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([manifest], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.name.replace(/\s+/g, "-").toLowerCase()}-${p.version}-manifest.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded((prev) => (prev.includes(p.id) ? prev : [...prev, p.id]));
    toast.success(`${p.name} v${p.version} manifest downloaded (demo).`);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Software Downloads"
          subtitle="Loading your authorized builds…"
          actions={<></>}
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Software Downloads" actions={<></>} />
        <DataCard className="p-8 text-center space-y-3">
          <PackageX className="h-6 w-6 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button className="rounded-full" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </DataCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Software Downloads"
        subtitle={`Builds authorized under your ${userLicense.plan} licence (${userLicense.key}).`}
        actions={<></>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Authorized Packages" value={String(authorized.length)} i={0} />
        <KpiCard
          label="Ready to Download"
          value={String(authorized.filter((p) => p.downloadAvailable).length)}
          i={1}
        />
        <KpiCard label="Downloaded (session)" value={String(downloaded.length)} i={2} />
        <KpiCard
          label="Not in Your Plan"
          value={String(rows.filter((p) => p.access !== "Authorized").length)}
          i={3}
        />
      </div>

      <DataCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search software or platform"
              className="pl-9 h-10 rounded-full"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-10 rounded-full w-[150px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              {["all", "Installer", "Update", "Plug-in", "Mobile App"].map((t) => (
                <SelectItem key={t} value={t}>
                  {t === "all" ? "All types" : t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={accessFilter} onValueChange={setAccessFilter}>
            <SelectTrigger className="h-10 rounded-full w-[170px]">
              <SelectValue placeholder="Access" />
            </SelectTrigger>
            <SelectContent>
              {["all", "Authorized", "Inactive", "Not in your plan"].map((t) => (
                <SelectItem key={t} value={t}>
                  {t === "all" ? "All access" : t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button
              variant="ghost"
              className="rounded-full"
              onClick={() => {
                setQ("");
                setTypeFilter("all");
                setAccessFilter("all");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Software</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Requires</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Size</TableHead>
                <TableHead>Access</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id} className={p.access === "Authorized" ? "" : "opacity-70"}>
                  <TableCell className="font-medium min-w-[220px]">
                    {p.name}
                    <div className="text-xs text-muted-foreground">{p.platform}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 max-w-[320px]">
                      {p.description}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    v{p.version}
                    {p.channel === "Beta" && (
                      <Badge variant="outline" className="ml-1.5 rounded-full text-[10px]">
                        Beta
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap">{p.packageType}</TableCell>
                  <TableCell className="text-xs">{p.requires}</TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {p.releasedOn}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">{p.size}</TableCell>
                  <TableCell>{accessBadge(p)}</TableCell>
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
                      disabled={p.access !== "Authorized" || !p.downloadAvailable}
                      onClick={() => download(p)}
                    >
                      {p.access === "Authorized" ? (
                        <Download className="h-4 w-4" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    {rows.length
                      ? "No software matches the current filters."
                      : "No software is available for your licence yet."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <p className="text-xs text-muted-foreground">
          Demo downloads produce a text manifest only — no installer is fetched or executed.
          Packages outside your plan stay locked; contact support to add them.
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
                  ["Platform", detail.platform],
                  ["Type", detail.packageType],
                  ["Last updated", detail.releasedOn],
                  ["Size", detail.size],
                  ["Access", detail.access],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl border bg-muted/30 p-3">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      {k}
                    </div>
                    <div className="text-sm font-semibold mt-1">{v}</div>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">{detail.description}</p>
              <div className="text-xs text-muted-foreground">Included with: {detail.requires}</div>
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
                      {detail.history.map((h) => (
                        <TableRow key={h.version}>
                          <TableCell className="font-medium whitespace-nowrap">
                            v{h.version}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {h.releasedOn}
                          </TableCell>
                          <TableCell className="text-xs">{h.notes}</TableCell>
                        </TableRow>
                      ))}
                      {!detail.history.length && (
                        <TableRow>
                          <TableCell
                            colSpan={3}
                            className="py-6 text-center text-sm text-muted-foreground"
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
              disabled={!detail || detail.access !== "Authorized" || !detail.downloadAvailable}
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
