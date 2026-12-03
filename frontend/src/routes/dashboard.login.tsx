import { createFileRoute, redirect } from "@tanstack/react-router";

// Old Dealer login URL — kept working, now served by /login/dealer.
export const Route = createFileRoute("/dashboard/login")({
  beforeLoad: () => {
    throw redirect({ to: "/login/dealer", replace: true });
  },
});
