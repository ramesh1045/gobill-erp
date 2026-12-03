import { createFileRoute } from "@tanstack/react-router";
import { RoleLoginPage } from "@/components/auth/RoleLoginPage";
import { ROLE_PORTAL } from "@/lib/auth/roles";

export const Route = createFileRoute("/login/admin")({
  head: () => ({
    meta: [
      { title: `Login — ${ROLE_PORTAL.ADMIN}` },
      { name: "description", content: `Sign in to the ${ROLE_PORTAL.ADMIN}.` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: () => <RoleLoginPage role="ADMIN" />,
});
