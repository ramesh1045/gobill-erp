/**
 * Legacy customer downloads URL — kept working, now served by
 * /dashboard/user/software (the single software downloads module).
 */
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/user/downloads")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard/user/software", replace: true });
  },
});
