import { createFileRoute, redirect } from "@tanstack/react-router";

// Alias to the existing Tariff & Dunning page (no duplicate module).
export const Route = createFileRoute("/app/admin/license/tariff-dunning")({
  beforeLoad: () => {
    throw redirect({ to: "/app/admin/tariff-dunning" });
  },
});
