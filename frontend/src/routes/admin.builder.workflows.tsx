import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias for the existing Admin builder page (no duplicate module).
export const Route = createFileRoute("/admin/builder/workflows")({
  beforeLoad: () => {
    throw redirect({ to: "/app/workflow" });
  },
});
