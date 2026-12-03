import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, CheckCircle2, Eye, Handshake, UserPlus, XCircle } from "lucide-react";
import {
  AdminPage,
  AdminTabs,
  Mono,
  Pill,
  RecordTable,
  SearchFilterBar,
  type Column,
} from "@/components/admin/parts";
import { ExportMenu } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCollection, today } from "@/lib/admin-store";
import { ActivationCreateDialog, type Kind } from "@/components/admin/ActivationCreateDialog";

export const Route = createFileRoute("/app/admin/activation-center")({
  head: () => ({
    meta: [
      { title: "Activation Center — GoBill ERP" },
      {
        name: "description",
        content: "Centralised approval queue for user, dealer and referral registrations.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ActivationCenterPage,
});

type Status = "Pending" | "Approved" | "Rejected";
type Base = { id: string; status: Status; registered: string; branch: string; decidedOn?: string };

type UserReq = Base & {
  name: string;
  email: string;
  mobile: string;
  username?: string;
  role?: string;
  remarks?: string;
};
type DealerReq = Base & {
  dealer: string;
  code: string;
  gst: string;
  contact: string;
  mobile: string;
  city: string;
  pan?: string;
  email?: string;
  address?: string;
  state?: string;
  pincode?: string;
  commission?: string;
  creditLimit?: string;
};
type ReferralReq = Base & {
  name: string;
  code: string;
  mobile: string;
  email: string;
  referredBy: string;
  address?: string;
  commission?: string;
};

const ROLES = [
  "Administrator",
  "Branch Manager",
  "Sales Executive",
  "Accountant",
  "Store Keeper",
  "Support Agent",
];

const BRANCHES = ["Mumbai HQ", "Pune", "Ahmedabad", "Bengaluru", "Delhi NCR"];

const USERS: UserReq[] = [
  {
    id: "ACU-2051",
    name: "Ritu Sharma",
    email: "ritu@aarvitraders.in",
    mobile: "+91 98200 41122",
    branch: "Mumbai HQ",
    registered: "2026-08-03",
    status: "Pending",
  },
  {
    id: "ACU-2050",
    name: "Mohit Verma",
    email: "mohit@snsretail.com",
    mobile: "+91 99870 22310",
    branch: "Pune",
    registered: "2026-08-03",
    status: "Pending",
  },
  {
    id: "ACU-2049",
    name: "Kavya Nair",
    email: "kavya@zenithtech.co",
    mobile: "+91 90045 77812",
    branch: "Bengaluru",
    registered: "2026-08-02",
    status: "Pending",
  },
  {
    id: "ACU-2048",
    name: "Imran Qureshi",
    email: "imran@royalsteel.in",
    mobile: "+91 93720 66401",
    branch: "Ahmedabad",
    registered: "2026-08-02",
    status: "Pending",
  },
  {
    id: "ACU-2047",
    name: "Sneha Iyer",
    email: "sneha@vertexlabs.in",
    mobile: "+91 98111 30245",
    branch: "Delhi NCR",
    registered: "2026-08-01",
    status: "Pending",
  },
  {
    id: "ACU-2046",
    name: "Arjun Patel",
    email: "arjun@patelagro.in",
    mobile: "+91 97250 18844",
    branch: "Ahmedabad",
    registered: "2026-07-31",
    status: "Approved",
    decidedOn: "2026-08-04",
  },
  {
    id: "ACU-2045",
    name: "Deepak Rao",
    email: "deepak@rkenterprise.in",
    mobile: "+91 90876 55210",
    branch: "Pune",
    registered: "2026-07-30",
    status: "Approved",
    decidedOn: "2026-08-04",
  },
  {
    id: "ACU-2044",
    name: "Neha Joshi",
    email: "neha@fakemail.xyz",
    mobile: "+91 80000 00000",
    branch: "Mumbai HQ",
    registered: "2026-07-29",
    status: "Rejected",
    decidedOn: "2026-08-04",
  },
  {
    id: "ACU-2043",
    name: "Vikram Singh",
    email: "vikram@sunrisetrade.in",
    mobile: "+91 98330 71190",
    branch: "Delhi NCR",
    registered: "2026-07-28",
    status: "Approved",
    decidedOn: "2026-07-29",
  },
  {
    id: "ACU-2042",
    name: "Pooja Menon",
    email: "pooja@greenleaf.in",
    mobile: "+91 99404 21567",
    branch: "Bengaluru",
    registered: "2026-07-27",
    status: "Rejected",
    decidedOn: "2026-07-28",
  },
  {
    id: "ACU-2041",
    name: "Sagar Kulkarni",
    email: "sagar@vistaparts.in",
    mobile: "+91 97662 40018",
    branch: "Pune",
    registered: "2026-07-26",
    status: "Approved",
    decidedOn: "2026-07-27",
  },
];

const DEALERS: DealerReq[] = [
  {
    id: "ACD-3021",
    dealer: "Shree Balaji Distributors",
    code: "DLR-SBD01",
    gst: "27AABCS1429P1ZQ",
    contact: "Rakesh Gupta",
    mobile: "+91 98201 55432",
    city: "Mumbai",
    branch: "Mumbai HQ",
    registered: "2026-08-03",
    status: "Pending",
  },
  {
    id: "ACD-3020",
    dealer: "Nova Agencies",
    code: "DLR-NOVA7",
    gst: "24AAGCN8842L1Z5",
    contact: "Hetal Shah",
    mobile: "+91 99790 11224",
    city: "Surat",
    branch: "Ahmedabad",
    registered: "2026-08-03",
    status: "Pending",
  },
  {
    id: "ACD-3019",
    dealer: "Sai Electricals",
    code: "DLR-SAI22",
    gst: "29AACCS7781K1ZT",
    contact: "Manjunath B",
    mobile: "+91 90190 33456",
    city: "Bengaluru",
    branch: "Bengaluru",
    registered: "2026-08-02",
    status: "Pending",
  },
  {
    id: "ACD-3018",
    dealer: "Kohli Traders",
    code: "DLR-KOH04",
    gst: "07AADCK5567M1ZB",
    contact: "Simran Kohli",
    mobile: "+91 98110 90876",
    city: "New Delhi",
    branch: "Delhi NCR",
    registered: "2026-08-01",
    status: "Pending",
  },
  {
    id: "ACD-3017",
    dealer: "Deccan Supplies",
    code: "DLR-DEC09",
    gst: "27AAFCD3390H1ZF",
    contact: "Pravin Jadhav",
    mobile: "+91 90280 44561",
    city: "Pune",
    branch: "Pune",
    registered: "2026-07-31",
    status: "Approved",
    decidedOn: "2026-08-04",
  },
  {
    id: "ACD-3016",
    dealer: "Metro Hardware",
    code: "DLR-MET11",
    gst: "27AACCM1123J1ZL",
    contact: "Salim Shaikh",
    mobile: "+91 98670 21134",
    city: "Thane",
    branch: "Mumbai HQ",
    registered: "2026-07-30",
    status: "Rejected",
    decidedOn: "2026-08-04",
  },
  {
    id: "ACD-3015",
    dealer: "Rajhans Enterprises",
    code: "DLR-RAJ08",
    gst: "24AAECR9987F1ZA",
    contact: "Bhavesh Patel",
    mobile: "+91 97240 66099",
    city: "Vadodara",
    branch: "Ahmedabad",
    registered: "2026-07-28",
    status: "Approved",
    decidedOn: "2026-07-29",
  },
];

const REFERRALS: ReferralReq[] = [
  {
    id: "ACR-4012",
    name: "Anup Desai",
    code: "REF-8HK2QP",
    mobile: "+91 98923 44120",
    email: "anup.desai@gmail.com",
    referredBy: "Shree Balaji Distributors",
    branch: "Mumbai HQ",
    registered: "2026-08-03",
    status: "Pending",
  },
  {
    id: "ACR-4011",
    name: "Farah Khan",
    code: "REF-2MTX90",
    mobile: "+91 90042 78811",
    email: "farah.k@outlook.com",
    referredBy: "Sai Electricals",
    branch: "Bengaluru",
    registered: "2026-08-03",
    status: "Pending",
  },
  {
    id: "ACR-4010",
    name: "Gaurav Malhotra",
    code: "REF-7QP4LZ",
    mobile: "+91 98180 33456",
    email: "gaurav.m@yahoo.in",
    referredBy: "Kohli Traders",
    branch: "Delhi NCR",
    registered: "2026-08-02",
    status: "Pending",
  },
  {
    id: "ACR-4009",
    name: "Meera Pillai",
    code: "REF-5JN1WD",
    mobile: "+91 99400 88123",
    email: "meera.pillai@gmail.com",
    referredBy: "Deccan Supplies",
    branch: "Pune",
    registered: "2026-08-01",
    status: "Approved",
    decidedOn: "2026-08-04",
  },
  {
    id: "ACR-4008",
    name: "Tarun Bhatia",
    code: "REF-3ZK8YR",
    mobile: "+91 97110 55402",
    email: "tarun.bhatia@gmail.com",
    referredBy: "Nova Agencies",
    branch: "Ahmedabad",
    registered: "2026-07-30",
    status: "Rejected",
    decidedOn: "2026-08-04",
  },
  {
    id: "ACR-4007",
    name: "Lakshmi Rao",
    code: "REF-9BC6TF",
    mobile: "+91 90350 12277",
    email: "lakshmi.rao@gmail.com",
    referredBy: "Rajhans Enterprises",
    branch: "Ahmedabad",
    registered: "2026-07-29",
    status: "Approved",
    decidedOn: "2026-07-30",
  },
];

const PAGE_SIZE = 5;

type Pending = { ids: string[]; action: "Approved" | "Rejected"; label: string } | null;

function ActivationQueue<T extends Base>({
  rows,
  setRows,
  columns,
  searchPlaceholder,
  exportName,
  detailFields,
}: {
  rows: T[];
  setRows: (next: T[]) => void;
  columns: Column<T>[];
  searchPlaceholder: string;
  exportName: string;
  detailFields: { label: string; value: (r: T) => string }[];
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [branch, setBranch] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<T | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesTerm = !term || Object.values(r).join(" ").toLowerCase().includes(term);
      const matchesStatus = status === "all" || r.status === status;
      const matchesBranch = branch === "all" || r.branch === branch;
      const matchesFrom = !from || r.registered >= from;
      const matchesTo = !to || r.registered <= to;
      return matchesTerm && matchesStatus && matchesBranch && matchesFrom && matchesTo;
    });
  }, [rows, q, status, branch, from, to]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const paged = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const resetPage =
    <V,>(fn: (v: V) => void) =>
    (v: V) => {
      fn(v);
      setPage(1);
    };

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const allOnPage = paged.length > 0 && paged.every((r) => selected.includes(r.id));
  const toggleAll = () =>
    setSelected((prev) =>
      allOnPage
        ? prev.filter((id) => !paged.some((r) => r.id === id))
        : [...new Set([...prev, ...paged.map((r) => r.id)])],
    );

  const commit = () => {
    if (!pending) return;
    const { ids, action } = pending;
    try {
      const target = new Set(ids);
      setRows(
        rows.map((r) => (target.has(r.id) ? { ...r, status: action, decidedOn: today() } : r)),
      );
      setSelected([]);
      setPending(null);
      toast.success(`${ids.length} request${ids.length > 1 ? "s" : ""} ${action.toLowerCase()}`);
    } catch {
      toast.error("Could not update the request. Please try again.");
    }
  };

  const exportRows = () =>
    filtered.map((r) => Object.fromEntries(detailFields.map((f) => [f.label, f.value(r)])));

  const toolbar = (
    <div className="space-y-3">
      <SearchFilterBar
        q={q}
        onQ={resetPage(setQ)}
        placeholder={searchPlaceholder}
        filters={[
          { label: "All statuses", value: "all" },
          { label: "Pending", value: "Pending" },
          { label: "Approved", value: "Approved" },
          { label: "Rejected", value: "Rejected" },
        ]}
        filter={status}
        onFilter={resetPage(setStatus)}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="rounded-full h-10">
                  {branch === "all" ? "All branches" : branch}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-2xl w-48">
                <DropdownMenuItem onClick={() => resetPage(setBranch)("all")}>
                  All branches
                </DropdownMenuItem>
                {BRANCHES.map((b) => (
                  <DropdownMenuItem key={b} onClick={() => resetPage(setBranch)(b)}>
                    {b}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <ExportMenu name={exportName} rows={exportRows} />
          </div>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Registered between</span>
        <Input
          type="date"
          value={from}
          onChange={(e) => resetPage(setFrom)(e.target.value)}
          className="h-10 w-[150px] rounded-full bg-muted/60 border-transparent"
        />
        <span className="text-xs text-muted-foreground">and</span>
        <Input
          type="date"
          value={to}
          onChange={(e) => resetPage(setTo)(e.target.value)}
          className="h-10 w-[150px] rounded-full bg-muted/60 border-transparent"
        />
        <div className="flex-1" />
        <Button
          size="sm"
          className="rounded-full h-9 bg-gradient-primary text-primary-foreground"
          disabled={selected.length === 0}
          onClick={() =>
            setPending({
              ids: selected,
              action: "Approved",
              label: `${selected.length} selected request(s)`,
            })
          }
        >
          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
          Bulk approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full h-9"
          disabled={selected.length === 0}
          onClick={() =>
            setPending({
              ids: selected,
              action: "Rejected",
              label: `${selected.length} selected request(s)`,
            })
          }
        >
          <XCircle className="h-3.5 w-3.5 mr-1" />
          Bulk reject
        </Button>
      </div>
    </div>
  );

  const selectColumn: Column<T> = {
    key: "select",
    label: "",
    className: "w-8",
    render: (r) => (
      <Checkbox
        checked={selected.includes(r.id)}
        onCheckedChange={() => toggle(r.id)}
        aria-label={`Select ${r.id}`}
      />
    ),
  };

  return (
    <>
      <RecordTable
        toolbar={
          <div className="space-y-3">
            {toolbar}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={allOnPage}
                onCheckedChange={toggleAll}
                aria-label="Select all on page"
              />
              Select all on this page · {selected.length} selected
            </div>
          </div>
        }
        columns={[
          selectColumn,
          ...columns,
          { key: "status", label: "Status", render: (r) => <Pill value={r.status} /> },
        ]}
        rows={paged}
        empty="No registration requests match these filters"
        actions={(r) => (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full h-8"
              onClick={() => setDetail(r)}
            >
              <Eye className="h-3.5 w-3.5 mr-1" />
              View
            </Button>
            <Button
              size="sm"
              className="rounded-full h-8 bg-gradient-primary text-primary-foreground"
              disabled={r.status === "Approved"}
              onClick={() => setPending({ ids: [r.id], action: "Approved", label: r.id })}
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full h-8"
              disabled={r.status === "Rejected"}
              onClick={() => setPending({ ids: [r.id], action: "Rejected", label: r.id })}
            >
              <XCircle className="h-3.5 w-3.5 mr-1" />
              Reject
            </Button>
          </>
        )}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="text-xs text-muted-foreground">
          Showing {paged.length} of {filtered.length} requests · page {current} of {pageCount}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full h-9"
            disabled={current <= 1}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full h-9"
            disabled={current >= pageCount}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Registration profile</SheetTitle>
            <SheetDescription>
              Complete details submitted with this activation request.
            </SheetDescription>
          </SheetHeader>
          {detail && (
            <div className="mt-6 space-y-2">
              {detailFields.map((f) => (
                <div
                  key={f.label}
                  className="flex items-start justify-between gap-4 text-sm border-b border-border/60 py-2 last:border-0"
                >
                  <span className="text-muted-foreground">{f.label}</span>
                  <span className="font-medium text-right">{f.value(detail) || "—"}</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-3">
                <Pill value={detail.status} />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="rounded-full h-9 bg-gradient-primary text-primary-foreground"
                    onClick={() => {
                      setPending({ ids: [detail.id], action: "Approved", label: detail.id });
                      setDetail(null);
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full h-9"
                    onClick={() => {
                      setPending({ ids: [detail.id], action: "Rejected", label: detail.id });
                      setDetail(null);
                    }}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.action === "Rejected" ? "Reject" : "Approve"} activation?
            </AlertDialogTitle>
            <AlertDialogDescription>
              You are about to mark {pending?.label} as {pending?.action.toLowerCase()}. This
              decision is recorded with today&apos;s date.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction className="rounded-full" onClick={commit}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ActivationCenterPage() {
  const users = useCollection<UserReq>("activation-users", USERS);
  const dealers = useCollection<DealerReq>("activation-dealers", DEALERS);
  const referrals = useCollection<ReferralReq>("activation-referrals", REFERRALS);
  const day = today();

  const all: Base[] = [...users.rows, ...dealers.rows, ...referrals.rows];
  const pendingOf = (rows: Base[]) => rows.filter((r) => r.status === "Pending").length;
  const decidedToday = (status: Status) =>
    all.filter((r) => r.status === status && r.decidedOn === day).length;

  const handleCreate = (kind: Kind, v: Record<string, string>, approve: boolean) => {
    const status: Status = approve || v.status === "Approved" ? "Approved" : "Pending";
    const base = {
      status,
      registered: day,
      branch: v.branch,
      ...(status === "Approved" ? { decidedOn: day } : {}),
    };
    const suffix = Date.now().toString().slice(-4);
    if (kind === "user") {
      users.setRows([
        {
          id: `ACU-${suffix}`,
          name: v.name,
          email: v.email,
          mobile: v.mobile,
          username: v.username,
          role: v.role,
          remarks: v.remarks,
          ...base,
        },
        ...users.rows,
      ]);
    } else if (kind === "dealer") {
      dealers.setRows([
        {
          id: `ACD-${suffix}`,
          dealer: v.dealer,
          code: v.code,
          gst: v.gst.toUpperCase(),
          contact: v.contact,
          mobile: v.mobile,
          city: v.city,
          pan: v.pan?.toUpperCase(),
          email: v.email,
          address: v.address,
          state: v.state,
          pincode: v.pincode,
          commission: v.commission,
          creditLimit: v.creditLimit,
          ...base,
        },
        ...dealers.rows,
      ]);
    } else {
      referrals.setRows([
        {
          id: `ACR-${suffix}`,
          name: v.name,
          code: v.code,
          mobile: v.mobile,
          email: v.email,
          referredBy: v.referredBy,
          address: v.address,
          commission: v.commission,
          ...base,
        },
        ...referrals.rows,
      ]);
    }
  };

  return (
    <AdminPage
      title="Activation Center"
      subtitle="Centralised approval queue for user, dealer and referral registrations."
      actions={
        <ActivationCreateDialog
          branches={BRANCHES}
          roles={ROLES}
          dealers={dealers.rows.map((d) => d.dealer)}
          onCreate={handleCreate}
        />
      }
      kpis={[
        { label: "Pending user requests", value: String(pendingOf(users.rows)) },
        { label: "Pending dealer requests", value: String(pendingOf(dealers.rows)) },
        { label: "Pending referral requests", value: String(pendingOf(referrals.rows)) },
        { label: "Approved today", value: String(decidedToday("Approved")) },
        { label: "Rejected today", value: String(decidedToday("Rejected")) },
      ]}
    >
      <AdminTabs
        tabs={[
          {
            value: "users",
            label: "User Activation",
            icon: UserPlus,
            content: (
              <ActivationQueue<UserReq>
                rows={users.rows}
                setRows={users.setRows}
                exportName="Activation Center Users"
                searchPlaceholder="Search by name, email or mobile…"
                columns={[
                  { key: "id", label: "Request", render: (r) => <Mono>{r.id}</Mono> },
                  {
                    key: "name",
                    label: "User name",
                    render: (r) => <span className="font-medium">{r.name}</span>,
                  },
                  { key: "email", label: "Email" },
                  { key: "mobile", label: "Mobile" },
                  { key: "branch", label: "Branch" },
                  { key: "registered", label: "Registration date" },
                ]}
                detailFields={[
                  { label: "Request ID", value: (r) => r.id },
                  { label: "User name", value: (r) => r.name },
                  { label: "Email", value: (r) => r.email },
                  { label: "Mobile", value: (r) => r.mobile },
                  { label: "Branch", value: (r) => r.branch },
                  { label: "Registration date", value: (r) => r.registered },
                  { label: "Status", value: (r) => r.status },
                  { label: "Decided on", value: (r) => r.decidedOn ?? "—" },
                ]}
              />
            ),
          },
          {
            value: "dealers",
            label: "Dealer Activation",
            icon: Handshake,
            content: (
              <ActivationQueue<DealerReq>
                rows={dealers.rows}
                setRows={dealers.setRows}
                exportName="Activation Center Dealers"
                searchPlaceholder="Search by dealer, code or GST…"
                columns={[
                  {
                    key: "dealer",
                    label: "Dealer name",
                    render: (r) => <span className="font-medium">{r.dealer}</span>,
                  },
                  { key: "code", label: "Dealer code", render: (r) => <Mono>{r.code}</Mono> },
                  { key: "gst", label: "GST number", render: (r) => <Mono>{r.gst}</Mono> },
                  { key: "contact", label: "Contact person" },
                  { key: "mobile", label: "Mobile" },
                  { key: "city", label: "City" },
                  { key: "registered", label: "Registration date" },
                ]}
                detailFields={[
                  { label: "Request ID", value: (r) => r.id },
                  { label: "Dealer name", value: (r) => r.dealer },
                  { label: "Dealer code", value: (r) => r.code },
                  { label: "GST number", value: (r) => r.gst },
                  { label: "Contact person", value: (r) => r.contact },
                  { label: "Mobile", value: (r) => r.mobile },
                  { label: "City", value: (r) => r.city },
                  { label: "Branch", value: (r) => r.branch },
                  { label: "Registration date", value: (r) => r.registered },
                  { label: "Status", value: (r) => r.status },
                ]}
              />
            ),
          },
          {
            value: "referrals",
            label: "Referral Activation",
            icon: BadgeCheck,
            content: (
              <ActivationQueue<ReferralReq>
                rows={referrals.rows}
                setRows={referrals.setRows}
                exportName="Activation Center Referrals"
                searchPlaceholder="Search by referral, code or referred by…"
                columns={[
                  {
                    key: "name",
                    label: "Referral name",
                    render: (r) => <span className="font-medium">{r.name}</span>,
                  },
                  { key: "code", label: "Referral code", render: (r) => <Mono>{r.code}</Mono> },
                  { key: "mobile", label: "Mobile" },
                  { key: "email", label: "Email" },
                  { key: "referredBy", label: "Referred by" },
                  { key: "registered", label: "Registration date" },
                ]}
                detailFields={[
                  { label: "Request ID", value: (r) => r.id },
                  { label: "Referral name", value: (r) => r.name },
                  { label: "Referral code", value: (r) => r.code },
                  { label: "Mobile", value: (r) => r.mobile },
                  { label: "Email", value: (r) => r.email },
                  { label: "Referred by", value: (r) => r.referredBy },
                  { label: "Branch", value: (r) => r.branch },
                  { label: "Registration date", value: (r) => r.registered },
                  { label: "Status", value: (r) => r.status },
                ]}
              />
            ),
          },
        ]}
      />
    </AdminPage>
  );
}
