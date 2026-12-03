import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias for the existing Dashboard/Report Builder page (no duplicate module).
export const Route = createFileRoute("/app/admin/builder/reports")({
  beforeLoad: () => {
    throw redirect({ to: "/app/dashboard-builder" });
  },
});
