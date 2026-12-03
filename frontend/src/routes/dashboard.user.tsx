/**
 * End-User (customer) area layout — /dashboard/user/*
 *
 * Customer-only shell: customer navigation, customer session, customer sign-out.
 * Admin / Dealer / Referral / Staff users never see this UI — `RoleGuard` blocks
 * them, including on direct URL access.
 */
import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import {
  LayoutDashboard,
  UserCircle2,
  KeyRound,
  CreditCard,
  Download,
  Blocks,
  PackagePlus,
  LifeBuoy,
  DatabaseBackup,
  FolderCog,
  Settings,
  LogOut,
  Menu,
  X,
  Receipt,
  BarChart3,
  Building2,
  Bell,
  FileText,
  Boxes,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { ROLE_LOGIN_PATH } from "@/lib/auth/roles";
import { userCompany } from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user")({
  head: () => ({
    meta: [{ title: "My Account — GoBill ERP" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  component: UserLayoutRoute,
});

const navGroups = [
  {
    label: "Overview",
    items: [{ to: "/dashboard/user", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Account",
    items: [
      { to: "/dashboard/user/profile", label: "Profile", icon: UserCircle2 },
      { to: "/dashboard/user/vendors", label: "Vendors", icon: Building2 },
      { to: "/dashboard/user/notifications", label: "Notifications", icon: Bell },
      { to: "/dashboard/user/license", label: "License Status", icon: KeyRound },
      { to: "/dashboard/user/subscription", label: "Subscription & Plan", icon: CreditCard },
      { to: "/dashboard/user/invoices", label: "Invoices", icon: Receipt },
      { to: "/dashboard/user/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Business / ERP",
    items: [
      { to: "/dashboard/user/billing", label: "Billing / Invoicing", icon: FileText },
      { to: "/dashboard/user/inventory", label: "Inventory / Stock", icon: Boxes },
    ],
  },
  {
    label: "Software",
    items: [
      { to: "/dashboard/user/software", label: "Software Downloads", icon: Download },
      { to: "/dashboard/user/addons", label: "Add-ons", icon: Blocks },
      { to: "/dashboard/user/addon-requests", label: "Add-on Requests", icon: PackagePlus },
    ],
  },
  {
    label: "Support",
    items: [
      { to: "/dashboard/user/support", label: "Support Tickets", icon: LifeBuoy },
      { to: "/dashboard/user/backup", label: "Backup Status", icon: DatabaseBackup },
      { to: "/dashboard/user/backup-settings", label: "Backup Settings", icon: FolderCog },
    ],
  },
  {
    label: "System",
    items: [{ to: "/dashboard/user/settings", label: "Settings", icon: Settings }],
  },
] as const;

function UserLayoutRoute() {
  return (
    <RoleGuard allow="USER">
      <UserShell />
    </RoleGuard>
  );
}

function NavList({ onNavigate, onSignOut }: { onNavigate?: () => void; onSignOut: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="space-y-4">
      {navGroups.map((group) => (
        <div key={group.label}>
          <div className="px-2 mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
            {group.label}
          </div>
          <ul className="space-y-0.5">
            {group.items.map((it) => {
              const active =
                pathname === it.to || (it.to !== "/dashboard/user" && pathname.startsWith(it.to));
              return (
                <li key={it.to}>
                  <Link
                    to={it.to}
                    onClick={onNavigate}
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
                  </Link>
                </li>
              );
            })}
            {group.label === "System" && (
              <li>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full group flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-all hover:bg-sidebar-accent text-sidebar-foreground/85"
                >
                  <LogOut className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                  <span className="flex-1 truncate text-left">Logout</span>
                </button>
              </li>
            )}
          </ul>
        </div>
      ))}
    </div>
  );
}

function UserShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    navigate({ to: ROLE_LOGIN_PATH.USER as never, replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex">
        <aside className="hidden lg:flex flex-col w-64 xl:w-72 h-screen sticky top-0 border-r bg-sidebar text-sidebar-foreground">
          <div className="h-16 flex items-center px-5 border-b border-sidebar-border">
            <Logo />
          </div>
          <div className="px-3 pt-3">
            <div className="rounded-2xl border bg-muted/40 p-3">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                Customer
              </div>
              <div className="text-sm font-semibold mt-0.5 truncate">{userCompany.name}</div>
              <div className="text-xs text-muted-foreground">{userCompany.code}</div>
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <NavList onSignOut={handleSignOut} />
          </nav>
          <div className="p-3 border-t border-sidebar-border">
            <Button variant="outline" className="w-full rounded-xl gap-2" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" /> Logout
            </Button>
          </div>
        </aside>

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
                <nav className="flex-1 overflow-y-auto px-3 py-4">
                  <NavList onNavigate={() => setMobileOpen(false)} onSignOut={handleSignOut} />
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="flex-1 min-w-0">
          <header className="h-16 sticky top-0 z-30 border-b bg-background/85 backdrop-blur flex items-center gap-3 px-4 sm:px-6">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="font-semibold truncate">My Account</div>
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <div className="hidden sm:block text-sm text-muted-foreground truncate max-w-[220px]">
                {profile?.email}
              </div>
              <Button variant="ghost" size="icon" onClick={handleSignOut} aria-label="Logout">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </header>
          <main className="p-4 sm:p-6">
            <Outlet />
          </main>
          <Toaster position="top-right" richColors />
        </div>
      </div>
    </div>
  );
}
