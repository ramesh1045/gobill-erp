import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  Receipt,
  ShoppingBag,
  Boxes,
  Users,
  Building2,
  Settings,
  Search,
  Bell,
  Plus,
  ChevronDown,
  Warehouse,
  Menu,
  X,
  LogOut,
  Loader2,
  FileBarChart2,
  ShieldCheck,
  Wallet,
  Factory,
  Store,
  Handshake,
  ClipboardList,
  Truck,
  FileText,
  UserCheck,
  Workflow,
  FormInput,
  LayoutDashboard,
  BadgeCheck,
  Percent,
  Landmark,
  CalendarClock,
  KeyRound,
  Tag,
  Ticket,
  Layers,
  Puzzle,
  ScrollText,
  DatabaseBackup,
  BellRing,
  Gauge,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { notifications } from "@/lib/demo-data";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QuickCreateDialog } from "@/components/app/QuickCreateDialog";
import { RoleGuard } from "@/components/auth/RoleGuard";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [{ title: "GoBill ERP — Console" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminConsoleRoute,
});

/** The ERP console is Admin-only. Dealers are sent to /dashboard/dealer. */
function AdminConsoleRoute() {
  return (
    <RoleGuard allow="ADMIN">
      <AppLayout />
    </RoleGuard>
  );
}

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
};
type NavGroup = { label: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { to: "/app", label: "Dashboard", icon: BarChart3 },
      { to: "/app/my-dashboard", label: "My Dashboard", icon: Gauge },
      { to: "/app/referral-dashboard", label: "Referral Dashboard", icon: Handshake },
      { to: "/app/reports", label: "Reports", icon: FileBarChart2 },
    ],
  },
  {
    label: "Sales & Customers",
    items: [
      { to: "/app/sales", label: "Sales / Billing", icon: Receipt },
      { to: "/app/customers", label: "Customers", icon: Users },
      { to: "/app/retailers", label: "Retailers", icon: Store },
    ],
  },
  { label: "Sales Team", items: [{ to: "/app/sales-team", label: "Sales Team", icon: UserCheck }] },
  {
    label: "Automation",
    items: [
      { to: "/app/workflow", label: "Workflow Builder", icon: Workflow },
      { to: "/app/form-builder", label: "Form Builder", icon: FormInput },
      { to: "/app/dashboard-builder", label: "Dashboard Builder", icon: LayoutDashboard },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/app/purchase", label: "Purchase", icon: ShoppingBag },
      { to: "/app/suppliers", label: "Suppliers", icon: Building2 },
      { to: "/app/inventory", label: "Inventory", icon: Warehouse },
      { to: "/app/products", label: "Products", icon: Boxes },
      { to: "/app/production", label: "Production", icon: Factory },
    ],
  },
  { label: "Finance", items: [{ to: "/app/accounts", label: "Accounts", icon: Wallet }] },
  {
    label: "Vendor Portal",
    items: [
      { to: "/app/vendor-orders", label: "Purchase Orders", icon: ClipboardList },
      { to: "/app/vendor-delivery", label: "Delivery", icon: Truck },
      { to: "/app/vendor-payments", label: "Payments", icon: Handshake },
      { to: "/app/vendor-statements", label: "Statements", icon: FileText },
    ],
  },
  {
    label: "Admin",
    items: [
      { to: "/app/admin/activation-center", label: "Activation Center", icon: BadgeCheck },
      { to: "/app/admin/signups", label: "New Sign-ups", icon: BadgeCheck },
      { to: "/app/admin/dealer-approvals", label: "Dealer Approvals", icon: BadgeCheck },
      { to: "/app/admin/commission", label: "Commission Management", icon: Percent },
      { to: "/app/admin/banking", label: "Bank & Transfers", icon: Landmark },
      { to: "/app/admin/followups", label: "Follow-up Tracking", icon: CalendarClock },
      { to: "/app/admin/licenses", label: "License Keys", icon: KeyRound },
      { to: "/app/admin/offers", label: "Offer Management", icon: Tag },
      { to: "/app/admin/codes", label: "Dealer & Referral Codes", icon: Ticket },
      { to: "/app/admin/tariffs", label: "Tariff Plans & Validity", icon: Layers },
      { to: "/app/admin/tariff-dunning", label: "Tariff & Dunning", icon: BellRing },
      { to: "/app/admin/addons", label: "Custom Add-ons", icon: Puzzle },
      { to: "/app/notification-center", label: "Notification Center", icon: BellRing },
      { to: "/app/audit", label: "Audit Logs", icon: ScrollText },
      { to: "/app/backup", label: "Backup Center", icon: DatabaseBackup },
    ],
  },
  {
    label: "System",
    items: [
      { to: "/app/settings", label: "Company Settings", icon: Settings },
      { to: "/app/branches", label: "Branches", icon: Building2 },
      { to: "/app/users", label: "User Management", icon: Users },
      { to: "/app/permissions", label: "Permissions", icon: ShieldCheck },
      { to: "/app/profile", label: "User Profile", icon: Users },
    ],
  },
];

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading || !user) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="flex items-center gap-3 text-muted-foreground text-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Verifying session…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 xl:w-72 h-screen sticky top-0 border-r bg-sidebar text-sidebar-foreground">
          <div className="h-16 flex items-center px-5 border-b border-sidebar-border">
            <Logo />
          </div>
          <div className="p-3">
            <CompanySwitcher />
          </div>
          <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-5">
            {groups.map((g) => (
              <div key={g.label}>
                <div className="px-2 mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
                  {g.label}
                </div>
                <ul className="space-y-0.5">
                  {g.items.map((it) => {
                    const active =
                      pathname === it.to || (it.to !== "/app" && pathname.startsWith(it.to));
                    return (
                      <li key={it.to}>
                        <Link
                          to={it.to}
                          className={`group flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-all ${
                            active
                              ? "bg-gradient-primary text-primary-foreground shadow-glow"
                              : "hover:bg-sidebar-accent text-sidebar-foreground/85"
                          }`}
                        >
                          <it.icon
                            className={`h-4 w-4 ${active ? "" : "text-muted-foreground group-hover:text-foreground"}`}
                          />
                          <span className="flex-1 truncate">{it.label}</span>
                          {it.badge && (
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? "bg-white/25" : "bg-primary/15 text-primary"}`}
                            >
                              {it.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Mobile sidebar */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-black/40"
                onClick={() => setMobileOpen(false)}
              />
              <motion.aside
                initial={{ x: -320 }}
                animate={{ x: 0 }}
                exit={{ x: -320 }}
                transition={{ type: "spring", damping: 25 }}
                className="lg:hidden fixed z-50 top-0 left-0 h-screen w-72 bg-sidebar border-r flex flex-col"
              >
                <div className="h-16 flex items-center justify-between px-5 border-b border-sidebar-border">
                  <Logo />
                  <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                  {groups.map((g) => (
                    <div key={g.label}>
                      <div className="px-2 mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
                        {g.label}
                      </div>
                      <ul className="space-y-0.5">
                        {g.items.map((it) => (
                          <li key={it.to}>
                            <Link
                              to={it.to}
                              onClick={() => setMobileOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-sidebar-accent"
                            >
                              <it.icon className="h-4 w-4 text-muted-foreground" />
                              {it.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main */}
        <div className="flex-1 min-w-0">
          <Topbar onMenu={() => setMobileOpen(true)} />
          <main className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

function CompanySwitcher() {
  const { company, branch, memberships, switchCompany } = useAuth();
  const initials =
    (company?.name ?? "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "?";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="w-full flex items-center gap-2.5 rounded-xl border bg-card/60 hover:bg-card px-3 py-2 text-left transition">
          <div className="h-8 w-8 rounded-lg bg-gradient-primary text-primary-foreground grid place-items-center text-xs font-bold">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate">{company?.name ?? "No company"}</div>
            <div className="text-[11px] text-muted-foreground truncate">
              {[branch?.name, company?.city].filter(Boolean).join(" · ") || "Set up your workspace"}
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 rounded-2xl">
        <DropdownMenuLabel>Switch company</DropdownMenuLabel>
        {memberships.length === 0 && <DropdownMenuItem disabled>No memberships</DropdownMenuItem>}
        {memberships.map((m) => (
          <DropdownMenuItem key={m.id} onClick={() => switchCompany(m.company_id)}>
            {m.company?.name ?? "Unnamed company"}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/app/branches">
            <Plus className="h-4 w-4 mr-2" /> Manage companies
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [quickOpen, setQuickOpen] = useState(false);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "Admin";
  const initials = useMemo(() => {
    const source = (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "A";
    return (
      source
        .split(/[.\s@]/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase())
        .join("") || "A"
    );
  }, [user]);

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    toast.success("Signed out");
    navigate({ to: "/login/admin", replace: true });
  };

  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/70 border-b border-border/60">
      <div className="h-16 px-4 sm:px-6 lg:px-8 flex items-center gap-3">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu}>
          <Menu className="h-4 w-4" />
        </Button>
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search invoices, products, customers…"
            className="pl-9 h-10 rounded-full bg-muted/60 border-transparent focus-visible:bg-card"
          />
          <kbd className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 text-[10px] px-1.5 py-0.5 rounded-md border bg-muted text-muted-foreground">
            ⌘K
          </kbd>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            className="hidden md:inline-flex rounded-full h-10 gap-1.5"
            onClick={() => setQuickOpen(true)}
          >
            <Plus className="h-4 w-4" />
            New
          </Button>
          <QuickCreateDialog open={quickOpen} onOpenChange={setQuickOpen} />

          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full relative">
                <Bell className="h-4 w-4" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 rounded-2xl">
              <DropdownMenuLabel className="flex items-center justify-between">
                Notifications <Badge variant="secondary">{notifications.length}</Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.map((n) => (
                <DropdownMenuItem key={n.title} className="py-3 gap-3">
                  <span
                    className={`h-2 w-2 mt-1 rounded-full ${n.type === "success" ? "bg-success" : n.type === "warning" ? "bg-warning" : "bg-info"}`}
                  />
                  <div>
                    <div className="text-sm">{n.title}</div>
                    <div className="text-xs text-muted-foreground">{n.time}</div>
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="ml-1 flex items-center gap-2 rounded-full border pl-1 pr-3 py-1 hover:bg-accent/40 transition">
                <div className="h-7 w-7 rounded-full bg-gradient-primary grid place-items-center text-primary-foreground text-[11px] font-bold">
                  {initials}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-medium truncate max-w-[140px]">{displayName}</div>
                  <div className="text-[10px] text-muted-foreground">Administrator</div>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-2xl">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuItem asChild>
                <Link to="/app/profile">Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/app/settings">Company Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
