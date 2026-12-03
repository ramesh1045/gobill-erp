import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ROLES, ROLE_LABEL, ROLE_LOGIN_PATH } from "@/lib/auth/roles";

export const Route = createFileRoute("/login/")({
  head: () => ({
    meta: [
      { title: "Choose your portal — GoBill ERP" },
      { name: "description", content: "Select your GoBill portal to sign in." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: LoginSelect,
});

function LoginSelect() {
  return (
    <AuthShell
      badge="GoBill ERP"
      title="Choose your portal"
      subtitle="Select how you want to sign in."
    >
      <div className="grid gap-2">
        {ROLES.map((r) => (
          <Link
            key={r}
            to={ROLE_LOGIN_PATH[r] as never}
            className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium hover:bg-accent/60 transition"
          >
            {ROLE_LABEL[r]} <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </AuthShell>
  );
}
