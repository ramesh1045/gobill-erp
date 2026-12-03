import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias to the Admin console page.
export const Route = createFileRoute("/admin/license/tariff-dunning")({
  beforeLoad: () => {
    throw redirect({ to: "/app/admin/tariff-dunning" });
  },
});
