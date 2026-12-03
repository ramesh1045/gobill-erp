import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { ADMIN_LOGIN_PATH, ROLE_HOME } from "@/lib/auth/roles";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Admin Console — GoBill ERP" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminEntry,
});

/** /admin entry: admins go to the console, everyone else to their own area. */
function AdminEntry() {
  const navigate = useNavigate();
  const { user, role, loading } = useAuth();
  useEffect(() => {
    if (loading) return;
    const to =
      !user || !role ? ADMIN_LOGIN_PATH : role === "ADMIN" ? "/admin/dashboard" : ROLE_HOME[role];
    navigate({ to: to as never, replace: true });
  }, [loading, user, role, navigate]);
  return (
    <div className="min-h-screen grid place-items-center text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
    </div>
  );
}
