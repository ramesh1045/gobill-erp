import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias for the existing Admin page (no duplicate module).
export const Route = createFileRoute("/admin/audit-logs")({
  beforeLoad: () => {
    throw redirect({ to: "/app/audit" });
  },
});
