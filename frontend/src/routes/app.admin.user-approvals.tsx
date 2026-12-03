import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, History, UserCheck, XCircle } from "lucide-react";
import {
  AdminPage,
  AdminTabs,
  Mono,
  Pill,
  RecordTable,
  SearchFilterBar,
  useSearch,
} from "@/components/admin/parts";
import { useCollection, useFiltered, today } from "@/lib/admin-store";

export const Route = createFileRoute("/app/admin/user-approvals")({
  head: () => ({
    meta: [
      { title: "User Activation Approval — GoBill ERP" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UserApprovalsPage,
});

type Request = {
  id: string;
  name: string;
  email: string;
  company: string;
  role: string;
  requested: string;
  status: "Pending" | "Approved" | "Rejected";
  decidedOn?: string;
  decidedBy?: string;
  reason?: string;
};

const SEED: Request[] = [
  {
    id: "UA-1041",
    name: "Ritu Sharma",
    email: "ritu@aarvitraders.in",
    company: "Aarvi Traders",
    role: "Billing Staff",
    requested: "2026-07-28",
    status: "Pending",
  },
  {
    id: "UA-1040",
    name: "Mohit Verma",
    email: "mohit@snsretail.com",
    company: "SNS Retail",
    role: "Branch Manager",
    requested: "2026-07-28",
    status: "Pending",
  },
  {
    id: "UA-1039",
    name: "Kavya Nair",
    email: "kavya@zenithtech.co",
    company: "Zenith Tech",
    role: "Accountant",
    requested: "2026-07-27",
    status: "Pending",
  },
  {
    id: "UA-1038",
    name: "Arjun Patel",
    email: "arjun@patelagro.in",
    company: "Patel Agro",
    role: "Sales Executive",
    requested: "2026-07-26",
    status: "Approved",
    decidedOn: "2026-07-26",
    decidedBy: "Admin",
  },
  {
    id: "UA-1037",
    name: "Neha Joshi",
    email: "neha@fakemail.xyz",
    company: "—",
    role: "Owner",
    requested: "2026-07-25",
    status: "Rejected",
    decidedOn: "2026-07-25",
    decidedBy: "Admin",
    reason: "Unverified business details",
  },
];

function UserApprovalsPage() {
  const { rows, update } = useCollection<Request>("user-approvals", SEED);
  const search = useSearch();

  const pending = useMemo(() => rows.filter((r) => r.status === "Pending"), [rows]);
  const history = useMemo(() => rows.filter((r) => r.status !== "Pending"), [rows]);

  const filteredPending = useFiltered(pending, search.q);
  const filteredHistory = useFiltered(history, search.q, "status", search.filter);

  const decide = (row: Request, status: "Approved" | "Rejected") => {
    update(row.id, { status, decidedOn: today(), decidedBy: "Admin" });
    toast.success(`${row.name} ${status.toLowerCase()}`);
  };

  const baseColumns = [
    { key: "id", label: "Request", render: (r: Request) => <Mono>{r.id}</Mono> },
    {
      key: "name",
      label: "User",
      render: (r: Request) => (
        <div>
          <div className="font-medium">{r.name}</div>
          <div className="text-xs text-muted-foreground">{r.email}</div>
        </div>
      ),
    },
    { key: "company", label: "Company" },
    { key: "role", label: "Requested role" },
    { key: "requested", label: "Requested on" },
  ];

  const toolbar = (
    <SearchFilterBar
      q={search.q}
      onQ={search.setQ}
      placeholder="Search by name, email or company…"
      filters={[
        { label: "All", value: "all" },
        { label: "Approved", value: "Approved" },
        { label: "Rejected", value: "Rejected" },
      ]}
      filter={search.filter}
      onFilter={search.setFilter}
    />
  );

  return (
    <AdminPage
      title="User Activation Approval"
      subtitle="Review, approve or reject new user activation requests."
      kpis={[
        { label: "Pending approvals", value: String(pending.length) },
        { label: "Approved", value: String(rows.filter((r) => r.status === "Approved").length) },
        { label: "Rejected", value: String(rows.filter((r) => r.status === "Rejected").length) },
        { label: "Total requests", value: String(rows.length) },
      ]}
    >
      <AdminTabs
        tabs={[
          {
            value: "queue",
            label: "Pending queue",
            icon: Clock,
            content: (
              <RecordTable
                toolbar={toolbar}
                columns={baseColumns}
                rows={filteredPending}
                empty="No pending activation requests"
                actions={(r) => (
                  <>
                    <Button
                      size="sm"
                      className="rounded-full h-8 bg-gradient-primary text-primary-foreground"
                      onClick={() => decide(r, "Approved")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full h-8"
                      onClick={() => decide(r, "Rejected")}
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Reject
                    </Button>
                  </>
                )}
              />
            ),
          },
          {
            value: "history",
            label: "Approval history",
            icon: History,
            content: (
              <RecordTable
                toolbar={toolbar}
                columns={[
                  ...baseColumns,
                  {
                    key: "status",
                    label: "Status",
                    render: (r: Request) => <Pill value={r.status} />,
                  },
                  { key: "decidedOn", label: "Decided on" },
                  { key: "decidedBy", label: "Decided by" },
                  { key: "reason", label: "Reason", render: (r: Request) => r.reason ?? "—" },
                ]}
                rows={filteredHistory}
                empty="No approval history yet"
                actions={(r) => (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-full h-8"
                    onClick={() => {
                      update(r.id, {
                        status: "Pending",
                        decidedOn: undefined,
                        decidedBy: undefined,
                      });
                      toast.success("Moved back to pending");
                    }}
                  >
                    <UserCheck className="h-3.5 w-3.5 mr-1" />
                    Reopen
                  </Button>
                )}
              />
            ),
          },
        ]}
      />
    </AdminPage>
  );
}
