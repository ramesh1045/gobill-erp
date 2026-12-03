import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias for the existing Admin page (no duplicate module).
export const Route = createFileRoute("/admin/backup")({
  beforeLoad: () => {
    throw redirect({ to: "/app/backup" });
  },
});
