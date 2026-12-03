/**
 * Staff area layout — /dashboard/staff/*
 *
 * Staff-only shell.
 * Other roles never see this UI — `RoleGuard` blocks them.
 */
import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import {
  BarChart3,
  Users,
  PhoneCall,
  ListChecks,
  Handshake,
  CalendarCheck,
  TrendingUp,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { ROLE_LOGIN_PATH } from "@/lib/auth/roles";
import { staffProfile } from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff")({
  head: () => ({
    meta: [
      { title: "Staff Console — GoBill ERP" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: StaffLayoutRoute,
});

const nav = [
  { to: "/dashboard/staff", label: "Dashboard", icon: BarChart3 },
  { to: "/dashboard/staff/leads", label: "Leads & Customers", icon: Users },
  { to: "/dashboard/staff/call-logs", label: "Calls & Activity", icon: PhoneCall },
  { to: "/dashboard/staff/follow-ups", label: "Follow-up Tasks", icon: ListChecks },
  { to: "/dashboard/staff/deals", label: "Deals", icon: Handshake },
  { to: "/dashboard/staff/attendance", label: "Attendance", icon: CalendarCheck },
  { to: "/dashboard/staff/performance", label: "Performance", icon: TrendingUp },
  { to: "/dashboard/staff/settings", label: "Settings", icon: Settings },
] as const;

function StaffLayoutRoute() {
  return (
    <RoleGuard allow="STAFF">
      <StaffShell />
    </RoleGuard>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <ul className="space-y-0.5">
      {nav.map((it) => {
        const active =
          pathname === it.to || (it.to !== "/dashboard/staff" && pathname.startsWith(it.to));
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
    </ul>
  );
}

function StaffShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    navigate({ to: ROLE_LOGIN_PATH.STAFF as never, replace: true });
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
                Staff Member
              </div>
              <div className="text-sm font-semibold mt-0.5 truncate">{staffProfile.name}</div>
              <div className="text-xs text-muted-foreground">{staffProfile.code}</div>
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <div className="px-2 mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
              Staff Console
            </div>
            <NavList />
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
                  <NavList onNavigate={() => setMobileOpen(false)} />
                </nav>
                <div className="p-3 border-t border-sidebar-border">
                  <Button
                    variant="outline"
                    className="w-full rounded-xl gap-2"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </Button>
                </div>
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
            <div className="font-semibold truncate">Staff Console</div>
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
            <Toaster position="top-right" richColors />
          </main>
        </div>
      </div>
    </div>
  );
}
