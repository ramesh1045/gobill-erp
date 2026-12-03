import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { DataCard, PageHeader } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { staffMeta } from "@/components/staff/parts";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_LOGIN_PATH } from "@/lib/auth/roles";
import { staffProfile } from "@/lib/staff-dashboard-data";

export const Route = createFileRoute("/dashboard/staff/settings")({
  head: () => staffMeta("Settings", "Your staff account information."),
  component: StaffSettings,
});

function StaffSettings() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const rows: [string, string][] = [
    ["Name", profile?.full_name ?? staffProfile.name],
    ["Email", profile?.email ?? staffProfile.email],
    ["Phone", profile?.phone ?? staffProfile.mobile],
    ["Staff code", staffProfile.code],
    ["Designation", staffProfile.role],
    ["Branch", staffProfile.branch],
    ["Reporting to", staffProfile.reportingTo],
    ["Joined", staffProfile.joined],
    ["Status", staffProfile.status],
  ];
  return (
    <div>
      <PageHeader title="Settings" subtitle="Your staff account" actions={<span />} />
      <DataCard className="p-6 max-w-2xl">
        <dl className="grid sm:grid-cols-2 gap-4">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <Button
          variant="outline"
          className="mt-6 rounded-xl gap-2"
          onClick={async () => {
            await signOut();
            navigate({ to: ROLE_LOGIN_PATH.STAFF as never, replace: true });
          }}
        >
          <LogOut className="h-4 w-4" /> Logout
        </Button>
      </DataCard>
    </div>
  );
}
