/**
 * Role-based route protection (frontend demo auth).
 *
 * - not signed in  -> redirect to the login page
 * - wrong role     -> Access Denied screen, then redirect to the role's own home
 * - correct role   -> render children
 *
 * Session state comes from `useAuth`, so swapping in real authentication later
 * requires no changes here.
 */
import { useEffect, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { LOGIN_PATH, ROLE_HOME, ROLE_LABEL, ROLE_LOGIN_PATH, type Role } from "@/lib/auth/roles";

function FullScreen({ children }: { children: ReactNode }) {
  return <div className="min-h-screen grid place-items-center bg-background px-4">{children}</div>;
}

export function RoleGuard({ allow, children }: { allow: Role | Role[]; children: ReactNode }) {
  const allowed = Array.isArray(allow) ? allow : [allow];
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const authorized = Boolean(role && allowed.includes(role));
  // Each area sends unauthenticated visitors to its own login screen
  // (e.g. Dealer -> /login/dealer, Admin -> /login/admin).
  const loginPath = allowed[0] ? ROLE_LOGIN_PATH[allowed[0]] : LOGIN_PATH;

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: loginPath as never, replace: true });
      return;
    }

    if (!authorized && role) {
      const timer = window.setTimeout(() => {
        navigate({ to: ROLE_HOME[role] as never, replace: true });
      }, 1800);
      return () => window.clearTimeout(timer);
    }
  }, [loading, user, authorized, role, navigate, pathname, loginPath]);

  if (loading || !user) {
    return (
      <FullScreen>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Verifying session…
        </div>
      </FullScreen>
    );
  }

  if (!authorized && role) {
    return (
      <FullScreen>
        <div className="max-w-md text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">Access denied</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You are signed in as <span className="font-semibold">{ROLE_LABEL[role]}</span> and
            don&apos;t have permission to open this area. Redirecting you to your dashboard…
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Button asChild className="rounded-xl">
              <Link to={ROLE_HOME[role] as never}>Go to my dashboard</Link>
            </Button>
          </div>
        </div>
      </FullScreen>
    );
  }

  return <>{children}</>;
}
