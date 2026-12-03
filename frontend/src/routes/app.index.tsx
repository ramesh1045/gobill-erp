import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DataCard, ExportMenu, KpiCard, PageHeader, StatusBadge } from "@/components/app/parts";
import {
  kpis,
  recentInvoices,
  revenueSeries,
  revenueQuarterly,
  revenueYearly,
  topProducts,
  categoryShare,
  recentPurchases,
  topSelling,
  lowStock,
  branches,
  pendingApprovals,
  recentActivities,
  followUps,
  notifications,
  aiInsights,
} from "@/lib/demo-data";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ArrowUpRight,
  Sparkles,
  Plus,
  Receipt,
  ShoppingBag,
  Users,
  Boxes,
  Eye,
  Building2,
  FileText,
  BellRing,
  CheckCircle2,
  Clock,
  LogIn,
  IndianRupee,
  UserPlus,
  PackageSearch,
  AlertTriangle,
  TrendingUp,
  Store,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { QuickCreateDialog } from "@/components/app/QuickCreateDialog";

export const Route = createFileRoute("/app/")({
  component: Dashboard,
});

const COLORS = [
  "oklch(0.62 0.22 27)",
  "oklch(0.72 0.19 30)",
  "oklch(0.66 0.14 245)",
  "oklch(0.72 0.16 155)",
];

const RANGE_MONTHS: Record<string, number> = { "1M": 1, "3M": 3, "6M": 6, "1Y": 12 };

const inr = (n: number) => `₹${(n / 100000).toFixed(1)} L`;

const activityIcon = {
  login: LogIn,
  invoice: Receipt,
  payment: IndianRupee,
  customer: UserPlus,
  product: PackageSearch,
} as const;

function Dashboard() {
  const { profile, company } = useAuth();
  const navigate = useNavigate();
  const [range, setRange] = useState<"1M" | "3M" | "6M" | "1Y">("1Y");
  const [period, setPeriod] = useState<"Monthly" | "Quarterly" | "Yearly">("Monthly");
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const [quickOpen, setQuickOpen] = useState(false);

  const series = useMemo(() => {
    if (period === "Quarterly") return revenueQuarterly;
    if (period === "Yearly") return revenueYearly;
    return revenueSeries.slice(-RANGE_MONTHS[range]);
  }, [period, range]);

  const rankedBranches = useMemo(() => [...branches].sort((a, b) => b.sales - a.sales), []);
  const maxBranchSales = rankedBranches[0]?.sales ?? 1;

  const firstName = (profile?.full_name ?? "").split(" ")[0] || "there";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good morning, ${firstName} 👋`}
        subtitle={
          company
            ? `Here's what's happening across ${company.name} today.`
            : "Set up your company to start tracking activity."
        }
        newLabel="New"
        onNew={() => setQuickOpen(true)}
      />
      <QuickCreateDialog open={quickOpen} onOpenChange={setQuickOpen} />

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { i: Receipt, t: "New Invoice", d: "GST + POS", to: "/app/sales" },
          { i: Users, t: "New Customer", d: "B2B / Retail", to: "/app/customers" },
          { i: Store, t: "New Dealer", d: "Channel partner", to: "/app/dealers" },
          { i: Boxes, t: "New Product", d: "Variants / Batch", to: "/app/products" },
          { i: ShoppingBag, t: "New Purchase", d: "PO / GRN", to: "/app/purchase" },
          { i: FileText, t: "Generate Report", d: "Sales / GST", to: "/app/reports" },
        ].map((a, i) => (
          <motion.button
            key={a.t}
            onClick={() => navigate({ to: a.to })}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="text-left rounded-3xl border p-4 bg-card hover:shadow-glow hover:-translate-y-0.5 transition group"
          >
            <div className="h-10 w-10 rounded-xl bg-gradient-primary text-primary-foreground grid place-items-center shadow-glow group-hover:scale-105 transition">
              <a.i className="h-5 w-5" />
            </div>
            <div className="mt-3 font-semibold text-sm">{a.t}</div>
            <div className="text-xs text-muted-foreground">{a.d}</div>
          </motion.button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} {...k} trend={k.trend as "up" | "down"} i={i} />
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="lg:col-span-2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="text-sm font-semibold">Revenue vs Expense</div>
              <div className="text-xs text-muted-foreground">
                {period === "Monthly"
                  ? "Monthly (₹ Lakhs)"
                  : period === "Quarterly"
                    ? "Quarterly (₹ Lakhs)"
                    : "Financial years (₹ Lakhs)"}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {(["Monthly", "Quarterly", "Yearly"] as const).map((p) => (
                <Button
                  key={p}
                  onClick={() => setPeriod(p)}
                  variant={p === period ? "default" : "ghost"}
                  size="sm"
                  className={`rounded-full h-8 ${p === period ? "bg-gradient-primary text-primary-foreground" : ""}`}
                >
                  {p}
                </Button>
              ))}
              <span className="mx-1 h-5 w-px bg-border" />
              <Button
                onClick={() => setChartType(chartType === "area" ? "bar" : "area")}
                variant="outline"
                size="sm"
                className="rounded-full h-8"
              >
                {chartType === "area" ? "Bar view" : "Line view"}
              </Button>
            </div>
          </div>
          {period === "Monthly" && (
            <div className="flex gap-1 mb-2">
              {(["1M", "3M", "6M", "1Y"] as const).map((t) => (
                <Button
                  key={t}
                  onClick={() => setRange(t)}
                  variant={t === range ? "default" : "ghost"}
                  size="sm"
                  className={`rounded-full h-8 ${t === range ? "bg-gradient-primary text-primary-foreground" : ""}`}
                >
                  {t}
                </Button>
              ))}
            </div>
          )}
          <div className="h-72">
            <ResponsiveContainer>
              {chartType === "area" ? (
                <AreaChart data={series}>
                  <defs>
                    <linearGradient id="r" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.62 0.22 27)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="oklch(0.62 0.22 27)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="e" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.72 0.19 30)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="oklch(0.72 0.19 30)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="m" stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                  <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    name="Revenue"
                    type="monotone"
                    dataKey="revenue"
                    stroke="oklch(0.62 0.22 27)"
                    strokeWidth={2.5}
                    fill="url(#r)"
                  />
                  <Area
                    name="Expense"
                    type="monotone"
                    dataKey="expense"
                    stroke="oklch(0.72 0.19 30)"
                    strokeWidth={2}
                    fill="url(#e)"
                  />
                </AreaChart>
              ) : (
                <BarChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="m" stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                  <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    name="Revenue"
                    dataKey="revenue"
                    radius={[8, 8, 0, 0]}
                    fill="oklch(0.62 0.22 27)"
                  />
                  <Bar
                    name="Expense"
                    dataKey="expense"
                    radius={[8, 8, 0, 0]}
                    fill="oklch(0.72 0.19 30)"
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="text-sm font-semibold">Sales by Channel</div>
          <div className="text-xs text-muted-foreground mb-4">Share of total</div>
          <div className="h-52">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={categoryShare}
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {categoryShare.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {categoryShare.map((c, i) => (
              <div key={c.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i] }} />
                  {c.name}
                </div>
                <div className="font-medium">{c.value}%</div>
              </div>
            ))}
          </div>
        </DataCard>
      </div>

      {/* AI Insight */}
      <div className="rounded-3xl p-5 bg-gradient-primary text-primary-foreground shadow-glow space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-white/20 grid place-items-center">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-[220px]">
            <div className="text-sm opacity-90">GoBill AI Insight</div>
            <div className="font-semibold text-lg">
              Revenue is trending 18% above last quarter. Top driver: boAt Airdopes 191G (+34%
              units).
            </div>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {aiInsights.map((a) => (
            <div key={a.tag} className="rounded-2xl bg-white/10 p-4">
              <div className="text-[11px] uppercase tracking-wide opacity-80">{a.tag}</div>
              <div className="mt-1 text-sm font-semibold">{a.title}</div>
              <div className="mt-1 text-xs opacity-90 leading-relaxed">{a.body}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent invoices + top selling chart */}
      <div className="grid lg:grid-cols-3 gap-4">
        <DataCard className="lg:col-span-2">
          <div className="p-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold">Recent invoices</div>
              <div className="text-xs text-muted-foreground">Latest sales activity</div>
            </div>
            <div className="flex items-center gap-2">
              <ExportMenu
                name="Recent invoices"
                rows={() => recentInvoices.map((r) => ({ ...r }))}
                variant="ghost"
              />
              <Button
                onClick={() => navigate({ to: "/app/sales" })}
                variant="outline"
                size="sm"
                className="rounded-full gap-1.5 h-9"
              >
                <Plus className="h-4 w-4" />
                Invoice
              </Button>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice No</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentInvoices.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">{r.id}</TableCell>
                  <TableCell className="font-medium">{r.customer}</TableCell>
                  <TableCell>{r.amount}</TableCell>
                  <TableCell>
                    <StatusBadge status={r.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{r.date}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      onClick={() => navigate({ to: "/app/sales" })}
                      variant="ghost"
                      size="sm"
                      className="rounded-full h-8 gap-1.5"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        <DataCard className="p-5">
          <div className="text-sm font-semibold">Top selling products</div>
          <div className="text-xs text-muted-foreground mb-4">This month</div>
          <div className="h-52">
            <ResponsiveContainer>
              <BarChart
                data={topProducts.map((p) => ({ name: p.name.split(" ")[0], sold: p.sold }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} />
                <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                  }}
                />
                <Bar dataKey="sold" radius={[8, 8, 0, 0]} fill="oklch(0.62 0.22 27)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {topProducts.slice(0, 3).map((p) => (
              <div
                key={p.sku}
                className="flex items-center justify-between text-sm py-2 border-b last:border-0"
              >
                <div className="truncate">
                  <div className="font-medium truncate">{p.name}</div>
                  <div className="text-[11px] text-muted-foreground font-mono">{p.sku}</div>
                </div>
                <div className="font-semibold">{p.sold} sold</div>
              </div>
            ))}
          </div>
        </DataCard>
      </div>

      {/* Recent purchases + top selling table */}
      <div className="grid lg:grid-cols-2 gap-4">
        <DataCard>
          <div className="p-5 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">Recent purchases</div>
              <div className="text-xs text-muted-foreground">Purchase orders raised</div>
            </div>
            <ExportMenu
              name="Recent purchases"
              rows={() => recentPurchases.map((r) => ({ ...r }))}
              variant="ghost"
            />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO Number</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentPurchases.map((p) => (
                <TableRow key={p.po}>
                  <TableCell className="font-mono text-xs">{p.po}</TableCell>
                  <TableCell className="font-medium">{p.supplier}</TableCell>
                  <TableCell>{p.amount}</TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{p.date}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        <DataCard>
          <div className="p-5 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">Top selling products</div>
              <div className="text-xs text-muted-foreground">Ranked by units sold</div>
            </div>
            <ExportMenu
              name="Top selling products"
              rows={() => topSelling.map((r) => ({ ...r }))}
              variant="ghost"
            />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Qty Sold</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Stock Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topSelling.map((p) => (
                <TableRow key={p.sku}>
                  <TableCell>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">{p.sku}</div>
                  </TableCell>
                  <TableCell>{p.qty.toLocaleString("en-IN")}</TableCell>
                  <TableCell className="font-semibold">{p.revenue}</TableCell>
                  <TableCell>
                    <StatusBadge status={p.stockStatus} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>
      </div>

      {/* Low stock + branch performance */}
      <div className="grid lg:grid-cols-2 gap-4">
        <DataCard>
          <div className="p-5 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                Low stock products
              </div>
              <div className="text-xs text-muted-foreground">Below reorder level</div>
            </div>
            <Button
              onClick={() => navigate({ to: "/app/inventory" })}
              variant="outline"
              size="sm"
              className="rounded-full h-9"
            >
              Inventory
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Current Stock</TableHead>
                <TableHead>Reorder Level</TableHead>
                <TableHead>Alert</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lowStock.map((p) => (
                <TableRow key={p.sku}>
                  <TableCell>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">{p.sku}</div>
                  </TableCell>
                  <TableCell className="font-semibold">{p.stock}</TableCell>
                  <TableCell className="text-muted-foreground">{p.reorder}</TableCell>
                  <TableCell>
                    <StatusBadge
                      status={
                        p.stock === 0
                          ? "Out of Stock"
                          : p.stock < p.reorder / 2
                            ? "Low Stock"
                            : "Pending"
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        <DataCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Branch performance
              </div>
              <div className="text-xs text-muted-foreground">This month vs last month</div>
            </div>
            <ExportMenu
              name="Branch performance"
              rows={() =>
                rankedBranches.map((b, i) => ({
                  Rank: i + 1,
                  Branch: b.branch,
                  City: b.city,
                  Sales: b.sales,
                  "Last month": b.lastMonth,
                  Target: b.target,
                }))
              }
              variant="ghost"
            />
          </div>
          <div className="space-y-4">
            {rankedBranches.map((b, i) => {
              const growth = ((b.sales - b.lastMonth) / b.lastMonth) * 100;
              return (
                <div key={b.branch} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-6 w-6 shrink-0 rounded-full bg-muted grid place-items-center text-[11px] font-bold">
                        {i + 1}
                      </span>
                      <span className="font-medium truncate">{b.branch}</span>
                      <span className="text-xs text-muted-foreground truncate hidden sm:inline">
                        {b.city}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold">{inr(b.sales)}</span>
                      <span
                        className={`text-[11px] font-medium ${growth >= 0 ? "text-success" : "text-destructive"}`}
                      >
                        {growth >= 0 ? "+" : ""}
                        {growth.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <Progress value={Math.round((b.sales / maxBranchSales) * 100)} className="h-2" />
                  <div className="text-[11px] text-muted-foreground">
                    Target {inr(b.target)} · achieved {Math.round((b.sales / b.target) * 100)}%
                  </div>
                </div>
              );
            })}
          </div>
        </DataCard>
      </div>

      {/* Approvals + activity timeline */}
      <div className="grid lg:grid-cols-2 gap-4">
        <DataCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Pending approvals
              </div>
              <div className="text-xs text-muted-foreground">
                {pendingApprovals.length} requests awaiting action
              </div>
            </div>
            <Button
              onClick={() => navigate({ to: "/app/workflow" })}
              variant="outline"
              size="sm"
              className="rounded-full h-9"
            >
              Review all
            </Button>
          </div>
          <div className="space-y-3">
            {pendingApprovals.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="rounded-full text-[10px]">
                      {a.kind}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">{a.requested}</span>
                  </div>
                  <div className="mt-1 font-medium text-sm truncate">{a.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{a.detail}</div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" className="rounded-full h-8">
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    className="rounded-full h-8 bg-gradient-primary text-primary-foreground"
                  >
                    Approve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DataCard>

        <DataCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Recent activities
              </div>
              <div className="text-xs text-muted-foreground">Live audit timeline</div>
            </div>
            <Button
              onClick={() => navigate({ to: "/app/audit" })}
              variant="outline"
              size="sm"
              className="rounded-full h-9"
            >
              Audit log
            </Button>
          </div>
          <ol className="relative space-y-4 pl-6 before:absolute before:left-2.5 before:top-1 before:bottom-1 before:w-px before:bg-border">
            {recentActivities.map((a, i) => {
              const Icon = activityIcon[a.kind];
              return (
                <li key={i} className="relative">
                  <span className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-muted grid place-items-center">
                    <Icon className="h-3 w-3" />
                  </span>
                  <div className="text-sm">
                    <span className="font-medium">{a.who}</span> {a.text}
                  </div>
                  <div className="text-[11px] text-muted-foreground">{a.time}</div>
                </li>
              );
            })}
          </ol>
        </DataCard>
      </div>

      {/* Follow-ups + notifications */}
      <div className="grid lg:grid-cols-2 gap-4">
        <DataCard>
          <div className="p-5 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Upcoming follow-ups
              </div>
              <div className="text-xs text-muted-foreground">CRM tasks this week</div>
            </div>
            <Button
              onClick={() => navigate({ to: "/app/crm" })}
              variant="outline"
              size="sm"
              className="rounded-full h-9"
            >
              Open CRM
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Assigned Staff</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {followUps.map((f) => (
                <TableRow key={f.customer}>
                  <TableCell className="font-medium">{f.customer}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{f.due}</TableCell>
                  <TableCell>{f.staff}</TableCell>
                  <TableCell>
                    <StatusBadge status={f.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        <DataCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                <BellRing className="h-4 w-4" />
                Notifications
              </div>
              <div className="text-xs text-muted-foreground">Alerts across modules</div>
            </div>
            <Button
              onClick={() => navigate({ to: "/app/notification-center" })}
              variant="outline"
              size="sm"
              className="rounded-full h-9"
            >
              View all
            </Button>
          </div>
          <div className="space-y-2">
            {notifications.map((n, i) => (
              <div key={i} className="flex items-start gap-3 rounded-2xl border p-3">
                <span
                  className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${n.type === "success" ? "bg-success" : n.type === "warning" ? "bg-warning" : "bg-primary"}`}
                />
                <div className="min-w-0">
                  <div className="text-sm">{n.title}</div>
                  <div className="text-[11px] text-muted-foreground">{n.time}</div>
                </div>
              </div>
            ))}
          </div>
        </DataCard>
      </div>

      {/* Export options */}
      <DataCard className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Export dashboard data</div>
          <div className="text-xs text-muted-foreground">
            Download KPIs, invoices, purchases and branch performance
          </div>
        </div>
        <ExportMenu
          name="Dashboard summary"
          label="Export (PDF · Excel · CSV)"
          rows={() => [
            ...kpis.map((k) => ({
              Section: "KPI",
              Name: k.label,
              Value: k.value,
              Change: k.delta ?? "",
            })),
            ...recentInvoices.map((r) => ({
              Section: "Invoice",
              Name: r.id,
              Value: r.amount,
              Change: `${r.customer} · ${r.status}`,
            })),
            ...recentPurchases.map((p) => ({
              Section: "Purchase",
              Name: p.po,
              Value: p.amount,
              Change: `${p.supplier} · ${p.status}`,
            })),
            ...branches.map((b) => ({
              Section: "Branch",
              Name: b.branch,
              Value: inr(b.sales),
              Change: `Target ${inr(b.target)}`,
            })),
          ]}
        />
      </DataCard>
    </div>
  );
}
