import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias for the existing Workflow Builder page (no duplicate module).
export const Route = createFileRoute("/app/admin/builder/workflows")({
  beforeLoad: () => {
    throw redirect({ to: "/app/workflow" });
  },
});
