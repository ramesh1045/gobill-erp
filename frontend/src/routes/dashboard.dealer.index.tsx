import { createFileRoute } from "@tanstack/react-router";
import { DealerDashboardView } from "@/components/dealer/DealerDashboardView";

export const Route = createFileRoute("/dashboard/dealer/")({
  head: () => ({
    meta: [
      { title: "Dealer Dashboard — GoBill ERP" },
      {
        name: "description",
        content:
          "Dealer-scoped overview of customers, commission, referrals, licenses, follow-ups, offers and payouts.",
      },
      { property: "og:title", content: "Dealer Dashboard — GoBill ERP" },
      {
        property: "og:description",
        content:
          "Dealer-scoped overview of customers, commission, referrals, licenses and payouts.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: () => <DealerDashboardView />,
});
