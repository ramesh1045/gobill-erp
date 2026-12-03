import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, PageHeader } from "@/components/app/parts";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { userCompany } from "@/lib/user-portal-data";

export const Route = createFileRoute("/dashboard/user/settings")({
  head: () => ({
    meta: [
      { title: "Settings — GoBill ERP" },
      {
        name: "description",
        content: "Notification and account preferences for your GoBill company.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UserSettingsPage,
});

const prefs = [
  {
    key: "expiry",
    label: "License expiry reminders",
    detail: "Email me before my licence expires.",
  },
  {
    key: "invoices",
    label: "Invoice & payment alerts",
    detail: "Notify me about new and overdue invoices.",
  },
  { key: "backup", label: "Backup alerts", detail: "Notify me if a backup fails." },
  { key: "tickets", label: "Support ticket updates", detail: "Email me when a ticket is updated." },
  {
    key: "product",
    label: "Product announcements",
    detail: "New releases and maintenance windows.",
  },
] as const;

function UserSettingsPage() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    expiry: true,
    invoices: true,
    backup: true,
    tickets: true,
    product: false,
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle={`Preferences for ${userCompany.name}.`} />
      <DataCard className="p-5">
        <div className="text-sm font-semibold mb-4">Notification preferences</div>
        <div className="space-y-4">
          {prefs.map((p) => (
            <div key={p.key} className="flex items-center gap-4 rounded-2xl border bg-muted/30 p-3">
              <div className="min-w-0 flex-1">
                <Label htmlFor={p.key} className="text-sm font-medium">
                  {p.label}
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">{p.detail}</p>
              </div>
              <Switch
                id={p.key}
                checked={enabled[p.key]}
                onCheckedChange={(v) => setEnabled((s) => ({ ...s, [p.key]: v }))}
              />
            </div>
          ))}
        </div>
      </DataCard>
    </div>
  );
}
