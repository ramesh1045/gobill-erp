import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { DataCard, KpiCard, PageHeader, StatusBadge, TableToolbar } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { StaffTable, td, staffMeta } from "@/components/staff/parts";
import { todayISO, useStaffActivities, useStaffLeads } from "@/lib/staff-store";
import { inr, type StaffLead } from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff/deals")({
  head: () => staffMeta("Deals", "Your deals in negotiation and closed won."),
  component: DealsPage,
});

const DEAL_STAGES = ["Negotiation", "Closed Won", "Closed Lost"];

function DealsPage() {
  const { rows: leads, update } = useStaffLeads();
  const { rows: acts } = useStaffActivities();
  const [q, setQ] = useState("");
  const [stageF, setStageF] = useState("all");
  const deals = leads.filter((l) => DEAL_STAGES.includes(l.stage));
  const shown = deals.filter(
    (l) =>
      (stageF === "all" || l.stage === stageF) &&
      `${l.company} ${l.name} ${l.id}`.toLowerCase().includes(q.toLowerCase()),
  );
  const sum = (s: string) =>
    deals.filter((d) => d.stage === s).reduce((a, d) => a + d.dealValue, 0);
  const lastAct = (l: StaffLead) => acts.find((a) => a.contactName === l.name);

  const close = (l: StaffLead, stage: "Closed Won" | "Closed Lost") => {
    update(l.id, { stage, lastActivity: todayISO(), nextFollowUp: "—" });
    toast.success(`${l.company} marked ${stage}`);
  };

  return (
    <div>
      <PageHeader
        title="Deals"
        subtitle="Deals from your lead pipeline (Negotiation → Closed Won)"
        actions={<span />}
      />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <KpiCard i={0} label="In negotiation" value={inr(sum("Negotiation"))} />
        <KpiCard i={1} label="Closed won" value={inr(sum("Closed Won"))} />
        <KpiCard i={2} label="Closed lost" value={inr(sum("Closed Lost"))} trend="down" />
      </div>
      <TableToolbar
        placeholder="Search deals…"
        value={q}
        onChange={setQ}
        filterValue={stageF}
        onFilterChange={setStageF}
        filters={[
          { label: "All", value: "all" },
          ...DEAL_STAGES.map((s) => ({ label: s, value: s })),
        ]}
      />
      <DataCard>
        <StaffTable
          head={["Deal / customer", "Value", "Stage", "Last activity", ""]}
          empty={!shown.length}
        >
          {shown.map((l) => {
            const a = lastAct(l);
            return (
              <tr key={l.id}>
                <td className={td}>
                  <div className="font-medium">{l.company}</div>
                  <div className="text-xs text-muted-foreground">
                    {l.name} · {l.remarks}
                  </div>
                </td>
                <td className={td}>{inr(l.dealValue)}</td>
                <td className={td}>
                  <StatusBadge status={l.stage} />
                </td>
                <td className={td}>
                  {a ? `${a.kind} · ${a.date} · ${a.outcome}` : l.lastActivity}
                </td>
                <td className={td}>
                  {l.stage === "Negotiation" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="rounded-full"
                        onClick={() => close(l, "Closed Won")}
                      >
                        Mark Won
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => close(l, "Closed Lost")}
                      >
                        Lost
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </StaffTable>
      </DataCard>
    </div>
  );
}
