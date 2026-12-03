import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/app/ModulePage";
import { Cog, Factory, Workflow } from "lucide-react";

export const Route = createFileRoute("/app/manufacturing")({
  component: () => (
    <ModulePage
      title="Manufacturing"
      subtitle="Bill of Materials, work orders and MRP planning."
      kpis={[
        { label: "Work orders", value: "0" },
        { label: "WIP value", value: "—" },
        { label: "Yield", value: "—" },
        { label: "Downtime", value: "—" },
      ]}
      cards={[
        { icon: Workflow, title: "BOM", desc: "Multi-level bill of materials with versions." },
        { icon: Factory, title: "Work Orders", desc: "Route, station and operator tracking." },
        { icon: Cog, title: "MRP", desc: "Demand-driven planning and reorder." },
      ]}
      columns={["WO ID", "Product", "Qty", "Status", "Due"]}
      rows={[]}
    />
  ),
});
