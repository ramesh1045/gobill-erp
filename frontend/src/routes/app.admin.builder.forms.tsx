import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias for the existing Form Builder page (no duplicate module).
export const Route = createFileRoute("/app/admin/builder/forms")({
  beforeLoad: () => {
    throw redirect({ to: "/app/form-builder" });
  },
});
