import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias for the existing Admin builder page (no duplicate module).
export const Route = createFileRoute("/admin/builder/forms")({
  beforeLoad: () => {
    throw redirect({ to: "/app/form-builder" });
  },
});
