import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { toast } from "sonner";

export const Route = createFileRoute("/app/crm")({ component: CRM });

type Deal = { id: string; c: string; v: number; o: string; stage: string };

const stages: { name: string; color: string }[] = [
  { name: "Lead", color: "bg-info/15 text-info" },
  { name: "Qualified", color: "bg-primary/15 text-primary" },
  { name: "Proposal", color: "bg-warning/15 text-warning" },
  { name: "Won", color: "bg-success/15 text-success" },
];

const fields = (stage: string): FieldDef[] => [
  { name: "c", label: "Company / contact", type: "text", required: true },
  { name: "v", label: "Deal value (₹)", type: "number", required: true, step: "1" },
  { name: "o", label: "Owner", type: "text", required: true },
  {
    name: "stage",
    label: "Stage",
    type: "select",
    required: true,
    options: stages.map((s) => ({ label: s.name, value: s.name })),
  },
];

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function CRM() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [dialogStage, setDialogStage] = useState<string | null>(null);

  const totals = useMemo(() => {
    const open = deals.filter((d) => d.stage !== "Won");
    const won = deals.filter((d) => d.stage === "Won");
    return {
      pipeline: open.reduce((s, d) => s + d.v, 0),
      count: deals.length,
      winRate: deals.length ? Math.round((won.length / deals.length) * 100) : 0,
      avg: deals.length ? Math.round(deals.reduce((s, d) => s + d.v, 0) / deals.length) : 0,
    };
  }, [deals]);

  const move = (id: string, dir: 1 | -1) => {
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const i = stages.findIndex((s) => s.name === d.stage);
        const next = stages[Math.min(stages.length - 1, Math.max(0, i + dir))];
        return { ...d, stage: next.name };
      }),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM"
        subtitle="Pipeline, deals and campaigns."
        newLabel="New Deal"
        onNew={() => setDialogStage("Lead")}
        exportRows={() =>
          deals.map((d) => ({ Company: d.c, Value: d.v, Owner: d.o, Stage: d.stage }))
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Open pipeline" value={totals.pipeline ? inr(totals.pipeline) : "—"} i={0} />
        <KpiCard label="Deals in play" value={String(totals.count)} i={1} />
        <KpiCard label="Win rate" value={totals.count ? `${totals.winRate}%` : "—"} i={2} />
        <KpiCard label="Avg deal size" value={totals.avg ? inr(totals.avg) : "—"} i={3} />
      </div>

      <div className="overflow-x-auto -mx-4 px-4 pb-2">
        <div className="grid grid-cols-4 gap-4 min-w-[900px]">
          {stages.map((s, si) => {
            const items = deals.filter((d) => d.stage === s.name);
            return (
              <div key={s.name}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] ${s.color}`}>
                      {s.name}
                    </span>
                    <span className="text-muted-foreground text-xs">{items.length}</span>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 rounded-full"
                    onClick={() => setDialogStage(s.name)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="space-y-2">
                  {items.map((it, i) => (
                    <motion.div
                      key={it.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: si * 0.05 + i * 0.03 }}
                    >
                      <DataCard className="p-4 hover:shadow-glow hover:-translate-y-0.5 transition">
                        <div className="font-medium text-sm">{it.c}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">Owner · {it.o}</div>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="font-bold text-primary">{inr(it.v)}</div>
                          <div className="h-6 w-6 rounded-full bg-gradient-primary text-[10px] text-primary-foreground grid place-items-center font-semibold">
                            {it.o.charAt(0)}
                          </div>
                        </div>
                        <div className="mt-3 flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-full h-7 text-xs"
                            onClick={() => move(it.id, -1)}
                          >
                            ←
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-full h-7 text-xs"
                            onClick={() => move(it.id, 1)}
                          >
                            →
                          </Button>
                        </div>
                      </DataCard>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <CrudDialog
        open={!!dialogStage}
        onOpenChange={(o) => !o && setDialogStage(null)}
        title="New deal"
        fields={fields(dialogStage ?? "Lead")}
        initial={{ stage: dialogStage ?? "Lead" }}
        onSubmit={(values) => {
          setDeals((prev) => [
            {
              id: crypto.randomUUID(),
              c: String(values.c ?? ""),
              v: Number(values.v ?? 0),
              o: String(values.o ?? ""),
              stage: String(values.stage ?? "Lead"),
            },
            ...prev,
          ]);
          setDialogStage(null);
          toast.success("Deal added to pipeline");
        }}
      />
    </div>
  );
}
