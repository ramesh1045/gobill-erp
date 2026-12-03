/**
 * Dedicated, role-specific login screen. Every portal (/login/admin,
 * /login/dealer, ...) renders this with its own role; an account of any
 * other role is rejected. No credentials are displayed.
 */
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_HOME, ROLE_LABEL, ROLE_PORTAL, type Role } from "@/lib/auth/roles";

/**
 * Local demo sign-in hint. Shown only in `vite dev` and only when
 * VITE_DEMO_PASSWORD is set in frontend/.env.local (never committed), so no
 * password lives in the source and production builds never show it.
 * The accounts come from `npm run seed-dev-users` in ../backend.
 */
const DEMO_PASSWORD: string | undefined = import.meta.env.DEV
  ? import.meta.env.VITE_DEMO_PASSWORD
  : undefined;
const DEMO_LOGIN: Record<Role, string> = {
  ADMIN: "admin",
  DEALER: "dealer",
  REFERRAL: "referral",
  STAFF: "staff",
  USER: "user",
};

export function RoleLoginPage({ role }: { role: Role }) {
  const navigate = useNavigate();
  const { user, role: current, loading, signIn, signOut } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in with this role? Skip the login screen.
  useEffect(() => {
    if (!loading && user && current === role) {
      navigate({ to: ROLE_HOME[role] as never, replace: true });
    }
  }, [loading, user, current, role, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const result = await signIn(identifier, password, remember);
    if (result.error || !result.role) {
      setSubmitting(false);
      toast.error(result.error ?? "Unable to sign in");
      return;
    }
    if (result.role !== role) {
      await signOut();
      setSubmitting(false);
      toast.error(`Invalid credentials for the ${ROLE_PORTAL[role]}.`);
      return;
    }
    setSubmitting(false);
    toast.success("Welcome back");
    navigate({ to: ROLE_HOME[role] as never, replace: true });
  };

  return (
    <AuthShell
      badge={ROLE_PORTAL[role]}
      title={ROLE_PORTAL[role]}
      subtitle={`Sign in with your ${ROLE_LABEL[role]} account.`}
    >
      {DEMO_PASSWORD && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/40 px-3 py-2.5 text-sm">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Local demo login
            </div>
            <div className="font-mono">
              {DEMO_LOGIN[role]} / {DEMO_PASSWORD}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => {
              setIdentifier(DEMO_LOGIN[role]);
              setPassword(DEMO_PASSWORD);
            }}
          >
            Fill
          </Button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="identifier">Email or username</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="identifier"
              type="text"
              autoComplete="username"
              required
              placeholder="you@company.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="pl-10 h-11 rounded-xl"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10 pr-10 h-11 rounded-xl"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
            <Checkbox checked={remember} onCheckedChange={(v) => setRemember(Boolean(v))} />
            Remember me
          </label>
          <button
            type="button"
            onClick={() =>
              toast.info("Password reset will be available once real authentication is connected.")
            }
            className="text-sm font-medium text-primary hover:underline"
          >
            Forgot password?
          </button>
        </div>
        <Button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-gradient-primary text-primary-foreground shadow-glow font-semibold"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Login"}
        </Button>
      </form>
    </AuthShell>
  );
}
