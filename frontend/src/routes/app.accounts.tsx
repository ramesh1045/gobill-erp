import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataCard, KpiCard, PageHeader } from "@/components/app/parts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Wallet,
  Landmark,
  BookOpen,
  BookText,
  TrendingDown,
  TrendingUp,
  PieChart,
  Scale,
} from "lucide-react";
import { CrudDialog, type FieldDef } from "@/components/app/CrudDialog";
import { formatMoney } from "@/lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/app/accounts")({
  head: () => ({
    meta: [{ title: "Accounts — GoBill ERP" }, { name: "robots", content: "noindex" }],
  }),
  component: AccountsModule,
});

/* ---------- Types ---------- */
type CashEntry = {
  id: string;
  date: string;
  type: "in" | "out";
  description: string;
  amount: number;
  ref?: string;
};
type BankTxn = {
  id: string;
  date: string;
  bank: string;
  type: "in" | "out";
  description: string;
  amount: number;
  ref?: string;
};
type JournalEntry = {
  id: string;
  date: string;
  account: string;
  narration: string;
  debit: number;
  credit: number;
};
type Expense = {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  notes?: string;
};
type Income = {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  notes?: string;
};

const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().slice(0, 10);

const OPENING_CASH = 50000;
const OPENING_BANK = 200000;

/* ---------- Component ---------- */
function AccountsModule() {
  const [cash, setCash] = useState<CashEntry[]>([
    {
      id: uid(),
      date: today(),
      type: "in",
      description: "Cash sale — Invoice #1042",
      amount: 12500,
      ref: "INV-1042",
    },
    {
      id: uid(),
      date: today(),
      type: "out",
      description: "Office stationery",
      amount: 1800,
      ref: "EXP-221",
    },
  ]);
  const [bank, setBank] = useState<BankTxn[]>([
    {
      id: uid(),
      date: today(),
      bank: "HDFC Current",
      type: "in",
      description: "NEFT from Acme Ltd",
      amount: 85000,
      ref: "NEFT-9910",
    },
    {
      id: uid(),
      date: today(),
      bank: "ICICI Current",
      type: "out",
      description: "Supplier payment",
      amount: 42000,
      ref: "TRF-5521",
    },
  ]);
  const [journal, setJournal] = useState<JournalEntry[]>([
    {
      id: uid(),
      date: today(),
      account: "Sales",
      narration: "Invoice #1042",
      debit: 0,
      credit: 12500,
    },
    {
      id: uid(),
      date: today(),
      account: "Cash",
      narration: "Invoice #1042",
      debit: 12500,
      credit: 0,
    },
  ]);
  const [expenses, setExpenses] = useState<Expense[]>([
    {
      id: uid(),
      date: today(),
      category: "Rent",
      description: "Office rent — July",
      amount: 25000,
    },
    {
      id: uid(),
      date: today(),
      category: "Utilities",
      description: "Electricity bill",
      amount: 4200,
    },
  ]);
  const [incomes, setIncomes] = useState<Income[]>([
    {
      id: uid(),
      date: today(),
      category: "Consulting",
      description: "Advisory fee",
      amount: 30000,
    },
  ]);

  /* ---------- Derived KPIs ---------- */
  const cashIn = cash.filter((c) => c.type === "in").reduce((s, c) => s + c.amount, 0);
  const cashOut = cash.filter((c) => c.type === "out").reduce((s, c) => s + c.amount, 0);
  const cashBalance = OPENING_CASH + cashIn - cashOut;

  const bankIn = bank.filter((b) => b.type === "in").reduce((s, b) => s + b.amount, 0);
  const bankOut = bank.filter((b) => b.type === "out").reduce((s, b) => s + b.amount, 0);
  const bankBalance = OPENING_BANK + bankIn - bankOut;

  const totalIncome = incomes.reduce((s, i) => s + i.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalIncome + cashIn - totalExpense - cashOut;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        subtitle="Cash, bank, journal, ledgers and financial statements."
        actions={
          <Badge variant="secondary" className="rounded-full">
            Finance
          </Badge>
        }
      />

      {/* Dashboard cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard label="Cash Balance" value={formatMoney(cashBalance)} i={0} />
        <KpiCard label="Bank Balance" value={formatMoney(bankBalance)} i={1} />
        <KpiCard label="Total Income" value={formatMoney(totalIncome)} i={2} />
        <KpiCard label="Total Expense" value={formatMoney(totalExpense)} trend="down" i={3} />
        <KpiCard
          label="Net Profit"
          value={formatMoney(netProfit)}
          trend={netProfit >= 0 ? "up" : "down"}
          i={4}
        />
      </div>

      <Tabs defaultValue="cash">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="cash">
            <Wallet className="h-4 w-4 mr-1.5" />
            Cash Book
          </TabsTrigger>
          <TabsTrigger value="bank">
            <Landmark className="h-4 w-4 mr-1.5" />
            Bank Book
          </TabsTrigger>
          <TabsTrigger value="journal">
            <BookOpen className="h-4 w-4 mr-1.5" />
            Journal
          </TabsTrigger>
          <TabsTrigger value="ledger">
            <BookText className="h-4 w-4 mr-1.5" />
            Ledger
          </TabsTrigger>
          <TabsTrigger value="income">
            <TrendingUp className="h-4 w-4 mr-1.5" />
            Income
          </TabsTrigger>
          <TabsTrigger value="expense">
            <TrendingDown className="h-4 w-4 mr-1.5" />
            Expense
          </TabsTrigger>
          <TabsTrigger value="pl">
            <PieChart className="h-4 w-4 mr-1.5" />
            Profit &amp; Loss
          </TabsTrigger>
          <TabsTrigger value="bs">
            <Scale className="h-4 w-4 mr-1.5" />
            Balance Sheet
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cash" className="mt-4">
          <CashBookTab rows={cash} setRows={setCash} opening={OPENING_CASH} closing={cashBalance} />
        </TabsContent>
        <TabsContent value="bank" className="mt-4">
          <BankBookTab rows={bank} setRows={setBank} opening={OPENING_BANK} closing={bankBalance} />
        </TabsContent>
        <TabsContent value="journal" className="mt-4">
          <JournalTab rows={journal} setRows={setJournal} />
        </TabsContent>
        <TabsContent value="ledger" className="mt-4">
          <LedgerTab cash={cash} bank={bank} journal={journal} />
        </TabsContent>
        <TabsContent value="income" className="mt-4">
          <IncomeTab rows={incomes} setRows={setIncomes} />
        </TabsContent>
        <TabsContent value="expense" className="mt-4">
          <ExpenseTab rows={expenses} setRows={setExpenses} />
        </TabsContent>
        <TabsContent value="pl" className="mt-4">
          <ProfitLossTab
            totalIncome={totalIncome}
            totalExpense={totalExpense}
            cashIn={cashIn}
            cashOut={cashOut}
          />
        </TabsContent>
        <TabsContent value="bs" className="mt-4">
          <BalanceSheetTab
            cashBalance={cashBalance}
            bankBalance={bankBalance}
            totalExpense={totalExpense}
            totalIncome={totalIncome}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------- Reusable toolbar ---------- */
function Toolbar({
  search,
  setSearch,
  onAdd,
  extra,
}: {
  search: string;
  setSearch: (s: string) => void;
  onAdd: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="p-4 flex flex-wrap items-center gap-2 border-b">
      <div className="relative flex-1 min-w-[220px]">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search..."
          className="pl-9 rounded-full"
        />
      </div>
      {extra}
      <Button
        onClick={onAdd}
        className="rounded-full gap-1.5 bg-gradient-primary text-primary-foreground"
      >
        <Plus className="h-4 w-4" />
        New
      </Button>
    </div>
  );
}

/* ---------- Cash Book ---------- */
function CashBookTab({
  rows,
  setRows,
  opening,
  closing,
}: {
  rows: CashEntry[];
  setRows: React.Dispatch<React.SetStateAction<CashEntry[]>>;
  opening: number;
  closing: number;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CashEntry | null>(null);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const filtered = rows.filter(
    (r) =>
      (!search ||
        r.description.toLowerCase().includes(search.toLowerCase()) ||
        r.ref?.toLowerCase().includes(search.toLowerCase())) &&
      (!dateFilter || r.date === dateFilter),
  );

  const fields: FieldDef[] = [
    { name: "date", label: "Date", type: "date", required: true },
    {
      name: "type",
      label: "Type",
      type: "select",
      required: true,
      options: [
        { label: "Cash In (Receipt)", value: "in" },
        { label: "Cash Out (Payment)", value: "out" },
      ],
    },
    { name: "amount", label: "Amount", type: "number", required: true, step: "0.01" },
    { name: "ref", label: "Reference #", type: "text" },
    { name: "description", label: "Description", type: "textarea", required: true },
  ];

  const save = (v: Record<string, unknown>) => {
    const amt = Number(v.amount);
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }
    if (editing) {
      setRows((rs) =>
        rs.map((r) =>
          r.id === editing.id ? { ...editing, ...(v as Partial<CashEntry>), amount: amt } : r,
        ),
      );
      toast.success("Cash entry updated");
    } else {
      setRows((rs) => [
        { id: uid(), ...(v as Omit<CashEntry, "id" | "amount">), amount: amt },
        ...rs,
      ]);
      toast.success("Cash entry added");
    }
    setOpen(false);
    setEditing(null);
  };

  return (
    <DataCard>
      <Toolbar
        search={search}
        setSearch={setSearch}
        onAdd={() => {
          setEditing(null);
          setOpen(true);
        }}
        extra={
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-[160px] rounded-full"
          />
        }
      />
      <div className="px-4 py-2 flex flex-wrap gap-6 text-sm border-b bg-muted/30">
        <span>
          Opening Balance: <strong>{formatMoney(opening)}</strong>
        </span>
        <span className="ml-auto">
          Closing Balance:{" "}
          <strong className={closing < 0 ? "text-destructive" : ""}>{formatMoney(closing)}</strong>
        </span>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Ref</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                No entries.
              </TableCell>
            </TableRow>
          )}
          {filtered.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="text-sm">{r.date}</TableCell>
              <TableCell>
                <Badge variant={r.type === "in" ? "default" : "secondary"} className="capitalize">
                  {r.type === "in" ? "Receipt" : "Payment"}
                </Badge>
              </TableCell>
              <TableCell className="font-medium">{r.description}</TableCell>
              <TableCell className="font-mono text-xs">{r.ref ?? "—"}</TableCell>
              <TableCell
                className={`text-right font-medium ${r.type === "in" ? "text-emerald-600" : "text-destructive"}`}
              >
                {r.type === "in" ? "+" : "-"}
                {formatMoney(r.amount)}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8"
                  onClick={() => {
                    setEditing(r);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8 text-destructive"
                  onClick={() => {
                    if (confirm("Delete entry?")) {
                      setRows((rs) => rs.filter((x) => x.id !== r.id));
                      toast.success("Deleted");
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Cash Entry" : "New Cash Entry"}
        fields={fields}
        initial={editing ?? { date: today(), type: "in", amount: 0 }}
        onSubmit={save}
      />
    </DataCard>
  );
}

/* ---------- Bank Book ---------- */
function BankBookTab({
  rows,
  setRows,
  opening,
  closing,
}: {
  rows: BankTxn[];
  setRows: React.Dispatch<React.SetStateAction<BankTxn[]>>;
  opening: number;
  closing: number;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BankTxn | null>(null);
  const [search, setSearch] = useState("");
  const [bankFilter, setBankFilter] = useState<string>("all");

  const banks = useMemo(() => Array.from(new Set(rows.map((r) => r.bank))), [rows]);
  const filtered = rows.filter(
    (r) =>
      (!search || r.description.toLowerCase().includes(search.toLowerCase())) &&
      (bankFilter === "all" || r.bank === bankFilter),
  );

  const fields: FieldDef[] = [
    { name: "date", label: "Date", type: "date", required: true },
    {
      name: "bank",
      label: "Bank Account",
      type: "text",
      required: true,
      placeholder: "e.g. HDFC Current",
    },
    {
      name: "type",
      label: "Type",
      type: "select",
      required: true,
      options: [
        { label: "Credit (In)", value: "in" },
        { label: "Debit (Out)", value: "out" },
      ],
    },
    { name: "amount", label: "Amount", type: "number", required: true, step: "0.01" },
    { name: "ref", label: "Reference #", type: "text" },
    { name: "description", label: "Description", type: "textarea", required: true },
  ];

  const save = (v: Record<string, unknown>) => {
    const amt = Number(v.amount);
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }
    if (editing) {
      setRows((rs) =>
        rs.map((r) =>
          r.id === editing.id ? { ...editing, ...(v as Partial<BankTxn>), amount: amt } : r,
        ),
      );
      toast.success("Transaction updated");
    } else {
      setRows((rs) => [
        { id: uid(), ...(v as Omit<BankTxn, "id" | "amount">), amount: amt },
        ...rs,
      ]);
      toast.success("Transaction added");
    }
    setOpen(false);
    setEditing(null);
  };

  return (
    <DataCard>
      <Toolbar
        search={search}
        setSearch={setSearch}
        onAdd={() => {
          setEditing(null);
          setOpen(true);
        }}
        extra={
          <Select value={bankFilter} onValueChange={setBankFilter}>
            <SelectTrigger className="w-[180px] rounded-full">
              <SelectValue placeholder="Filter by bank" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All banks</SelectItem>
              {banks.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <div className="px-4 py-2 flex flex-wrap gap-6 text-sm border-b bg-muted/30">
        <span>
          Opening Balance: <strong>{formatMoney(opening)}</strong>
        </span>
        <span className="ml-auto">
          Closing Balance:{" "}
          <strong className={closing < 0 ? "text-destructive" : ""}>{formatMoney(closing)}</strong>
        </span>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Bank</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Ref</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-10 text-sm text-muted-foreground">
                No transactions.
              </TableCell>
            </TableRow>
          )}
          {filtered.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="text-sm">{r.date}</TableCell>
              <TableCell className="font-medium">{r.bank}</TableCell>
              <TableCell>
                <Badge variant={r.type === "in" ? "default" : "secondary"}>
                  {r.type === "in" ? "Credit" : "Debit"}
                </Badge>
              </TableCell>
              <TableCell>{r.description}</TableCell>
              <TableCell className="font-mono text-xs">{r.ref ?? "—"}</TableCell>
              <TableCell
                className={`text-right font-medium ${r.type === "in" ? "text-emerald-600" : "text-destructive"}`}
              >
                {r.type === "in" ? "+" : "-"}
                {formatMoney(r.amount)}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8"
                  onClick={() => {
                    setEditing(r);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8 text-destructive"
                  onClick={() => {
                    if (confirm("Delete transaction?")) {
                      setRows((rs) => rs.filter((x) => x.id !== r.id));
                      toast.success("Deleted");
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Bank Transaction" : "New Bank Transaction"}
        fields={fields}
        initial={editing ?? { date: today(), type: "in", amount: 0, bank: "HDFC Current" }}
        onSubmit={save}
      />
    </DataCard>
  );
}

/* ---------- Journal ---------- */
function JournalTab({
  rows,
  setRows,
}: {
  rows: JournalEntry[];
  setRows: React.Dispatch<React.SetStateAction<JournalEntry[]>>;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [search, setSearch] = useState("");

  const filtered = rows.filter(
    (r) =>
      !search ||
      r.account.toLowerCase().includes(search.toLowerCase()) ||
      r.narration.toLowerCase().includes(search.toLowerCase()),
  );
  const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
  const totalCredit = rows.reduce((s, r) => s + r.credit, 0);

  const fields: FieldDef[] = [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "account", label: "Account", type: "text", required: true },
    { name: "debit", label: "Debit", type: "number", step: "0.01" },
    { name: "credit", label: "Credit", type: "number", step: "0.01" },
    { name: "narration", label: "Narration", type: "textarea", required: true },
  ];

  const save = (v: Record<string, unknown>) => {
    const debit = Number(v.debit) || 0;
    const credit = Number(v.credit) || 0;
    if (debit < 0 || credit < 0) {
      toast.error("Debit and credit cannot be negative");
      return;
    }
    if ((debit > 0 && credit > 0) || (debit === 0 && credit === 0)) {
      toast.error("Enter either debit or credit");
      return;
    }
    if (editing) {
      setRows((rs) =>
        rs.map((r) =>
          r.id === editing.id ? { ...editing, ...(v as Partial<JournalEntry>), debit, credit } : r,
        ),
      );
      toast.success("Journal updated");
    } else {
      setRows((rs) => [
        { id: uid(), ...(v as Omit<JournalEntry, "id" | "debit" | "credit">), debit, credit },
        ...rs,
      ]);
      toast.success("Journal added");
    }
    setOpen(false);
    setEditing(null);
  };

  return (
    <DataCard>
      <Toolbar
        search={search}
        setSearch={setSearch}
        onAdd={() => {
          setEditing(null);
          setOpen(true);
        }}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Narration</TableHead>
            <TableHead className="text-right">Debit</TableHead>
            <TableHead className="text-right">Credit</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">
                No journal entries.
              </TableCell>
            </TableRow>
          )}
          {filtered.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="text-sm">{r.date}</TableCell>
              <TableCell className="font-medium">{r.account}</TableCell>
              <TableCell className="text-sm">{r.narration}</TableCell>
              <TableCell className="text-right">{r.debit ? formatMoney(r.debit) : "—"}</TableCell>
              <TableCell className="text-right">{r.credit ? formatMoney(r.credit) : "—"}</TableCell>
              <TableCell className="text-right">
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8"
                  onClick={() => {
                    setEditing(r);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8 text-destructive"
                  onClick={() => {
                    if (confirm("Delete entry?")) {
                      setRows((rs) => rs.filter((x) => x.id !== r.id));
                      toast.success("Deleted");
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        {rows.length > 0 && (
          <TableBody>
            <TableRow className="bg-muted/40 font-semibold">
              <TableCell colSpan={3}>Totals</TableCell>
              <TableCell className="text-right">{formatMoney(totalDebit)}</TableCell>
              <TableCell className="text-right">{formatMoney(totalCredit)}</TableCell>
              <TableCell />
            </TableRow>
          </TableBody>
        )}
      </Table>
      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Journal Entry" : "New Journal Entry"}
        fields={fields}
        initial={editing ?? { date: today(), debit: 0, credit: 0 }}
        onSubmit={save}
      />
    </DataCard>
  );
}

/* ---------- Ledger ---------- */
function LedgerTab({
  cash,
  bank,
  journal,
}: {
  cash: CashEntry[];
  bank: BankTxn[];
  journal: JournalEntry[];
}) {
  const [account, setAccount] = useState<string>("Cash");

  const accounts = useMemo(() => {
    const set = new Set<string>(["Cash"]);
    bank.forEach((b) => set.add(b.bank));
    journal.forEach((j) => set.add(j.account));
    return Array.from(set);
  }, [bank, journal]);

  const entries = useMemo(() => {
    const list: { date: string; description: string; debit: number; credit: number }[] = [];
    if (account === "Cash") {
      cash.forEach((c) =>
        list.push({
          date: c.date,
          description: c.description,
          debit: c.type === "in" ? c.amount : 0,
          credit: c.type === "out" ? c.amount : 0,
        }),
      );
    }
    bank
      .filter((b) => b.bank === account)
      .forEach((b) =>
        list.push({
          date: b.date,
          description: b.description,
          debit: b.type === "in" ? b.amount : 0,
          credit: b.type === "out" ? b.amount : 0,
        }),
      );
    journal
      .filter((j) => j.account === account)
      .forEach((j) =>
        list.push({ date: j.date, description: j.narration, debit: j.debit, credit: j.credit }),
      );
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [account, cash, bank, journal]);

  const opening =
    account === "Cash"
      ? OPENING_CASH
      : account.toLowerCase().includes("bank") || bank.some((b) => b.bank === account)
        ? OPENING_BANK
        : 0;
  const totalDebit = entries.reduce((s, e) => s + e.debit, 0);
  const totalCredit = entries.reduce((s, e) => s + e.credit, 0);
  const closing = opening + totalDebit - totalCredit;

  return (
    <DataCard>
      <div className="p-4 flex flex-wrap items-center gap-3 border-b">
        <div className="text-sm font-medium">Account:</div>
        <Select value={account} onValueChange={setAccount}>
          <SelectTrigger className="w-[240px] rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {accounts.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto flex gap-6 text-sm">
          <span>
            Opening: <strong>{formatMoney(opening)}</strong>
          </span>
          <span>
            Closing:{" "}
            <strong className={closing < 0 ? "text-destructive" : ""}>
              {formatMoney(closing)}
            </strong>
          </span>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="text-right">Debit</TableHead>
            <TableHead className="text-right">Credit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="text-center py-10 text-sm text-muted-foreground">
                No transactions.
              </TableCell>
            </TableRow>
          )}
          {entries.map((e, i) => (
            <TableRow key={i}>
              <TableCell className="text-sm">{e.date}</TableCell>
              <TableCell>{e.description}</TableCell>
              <TableCell className="text-right">{e.debit ? formatMoney(e.debit) : "—"}</TableCell>
              <TableCell className="text-right">{e.credit ? formatMoney(e.credit) : "—"}</TableCell>
            </TableRow>
          ))}
          {entries.length > 0 && (
            <TableRow className="bg-muted/40 font-semibold">
              <TableCell colSpan={2}>Totals</TableCell>
              <TableCell className="text-right">{formatMoney(totalDebit)}</TableCell>
              <TableCell className="text-right">{formatMoney(totalCredit)}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </DataCard>
  );
}

/* ---------- Income ---------- */
function IncomeTab({
  rows,
  setRows,
}: {
  rows: Income[];
  setRows: React.Dispatch<React.SetStateAction<Income[]>>;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);
  const [search, setSearch] = useState("");
  const filtered = rows.filter(
    (r) =>
      !search ||
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase()),
  );

  const fields: FieldDef[] = [
    { name: "date", label: "Date", type: "date", required: true },
    {
      name: "category",
      label: "Category",
      type: "select",
      required: true,
      options: ["Sales", "Consulting", "Interest", "Rental", "Other"].map((v) => ({
        label: v,
        value: v,
      })),
    },
    { name: "amount", label: "Amount", type: "number", required: true, step: "0.01" },
    { name: "description", label: "Description", type: "text", required: true },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  const save = (v: Record<string, unknown>) => {
    const amt = Number(v.amount);
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }
    if (editing) {
      setRows((rs) =>
        rs.map((r) =>
          r.id === editing.id ? { ...editing, ...(v as Partial<Income>), amount: amt } : r,
        ),
      );
      toast.success("Income updated");
    } else {
      setRows((rs) => [{ id: uid(), ...(v as Omit<Income, "id" | "amount">), amount: amt }, ...rs]);
      toast.success("Income added");
    }
    setOpen(false);
    setEditing(null);
  };

  return (
    <DataCard>
      <Toolbar
        search={search}
        setSearch={setSearch}
        onAdd={() => {
          setEditing(null);
          setOpen(true);
        }}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-10 text-sm text-muted-foreground">
                No income entries.
              </TableCell>
            </TableRow>
          )}
          {filtered.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="text-sm">{r.date}</TableCell>
              <TableCell>
                <Badge variant="secondary">{r.category}</Badge>
              </TableCell>
              <TableCell className="font-medium">{r.description}</TableCell>
              <TableCell className="text-right font-medium text-emerald-600">
                {formatMoney(r.amount)}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8"
                  onClick={() => {
                    setEditing(r);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8 text-destructive"
                  onClick={() => {
                    if (confirm("Delete income?")) {
                      setRows((rs) => rs.filter((x) => x.id !== r.id));
                      toast.success("Deleted");
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Income" : "New Income"}
        fields={fields}
        initial={editing ?? { date: today(), category: "Sales", amount: 0 }}
        onSubmit={save}
      />
    </DataCard>
  );
}

/* ---------- Expense ---------- */
function ExpenseTab({
  rows,
  setRows,
}: {
  rows: Expense[];
  setRows: React.Dispatch<React.SetStateAction<Expense[]>>;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [search, setSearch] = useState("");
  const filtered = rows.filter(
    (r) =>
      !search ||
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase()),
  );

  const fields: FieldDef[] = [
    { name: "date", label: "Date", type: "date", required: true },
    {
      name: "category",
      label: "Category",
      type: "select",
      required: true,
      options: ["Rent", "Utilities", "Salaries", "Travel", "Marketing", "Supplies", "Other"].map(
        (v) => ({ label: v, value: v }),
      ),
    },
    { name: "amount", label: "Amount", type: "number", required: true, step: "0.01" },
    { name: "description", label: "Description", type: "text", required: true },
    { name: "notes", label: "Notes / Attach Bill Ref", type: "textarea" },
  ];

  const save = (v: Record<string, unknown>) => {
    const amt = Number(v.amount);
    if (!amt || amt <= 0) {
      toast.error("Amount must be positive");
      return;
    }
    if (editing) {
      setRows((rs) =>
        rs.map((r) =>
          r.id === editing.id ? { ...editing, ...(v as Partial<Expense>), amount: amt } : r,
        ),
      );
      toast.success("Expense updated");
    } else {
      setRows((rs) => [
        { id: uid(), ...(v as Omit<Expense, "id" | "amount">), amount: amt },
        ...rs,
      ]);
      toast.success("Expense added");
    }
    setOpen(false);
    setEditing(null);
  };

  return (
    <DataCard>
      <Toolbar
        search={search}
        setSearch={setSearch}
        onAdd={() => {
          setEditing(null);
          setOpen(true);
        }}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-10 text-sm text-muted-foreground">
                No expenses.
              </TableCell>
            </TableRow>
          )}
          {filtered.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="text-sm">{r.date}</TableCell>
              <TableCell>
                <Badge variant="secondary">{r.category}</Badge>
              </TableCell>
              <TableCell className="font-medium">{r.description}</TableCell>
              <TableCell className="text-right font-medium text-destructive">
                {formatMoney(r.amount)}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8"
                  onClick={() => {
                    setEditing(r);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full h-8 w-8 text-destructive"
                  onClick={() => {
                    if (confirm("Delete expense?")) {
                      setRows((rs) => rs.filter((x) => x.id !== r.id));
                      toast.success("Deleted");
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CrudDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(null);
        }}
        title={editing ? "Edit Expense" : "New Expense"}
        fields={fields}
        initial={editing ?? { date: today(), category: "Rent", amount: 0 }}
        onSubmit={save}
      />
    </DataCard>
  );
}

/* ---------- Profit & Loss ---------- */
function ProfitLossTab({
  totalIncome,
  totalExpense,
  cashIn,
  cashOut,
}: {
  totalIncome: number;
  totalExpense: number;
  cashIn: number;
  cashOut: number;
}) {
  // Approximate: use cash in as sales proxy, cash out as purchase proxy for demo.
  const totalSales = cashIn;
  const totalPurchase = cashOut;
  const grossProfit = totalSales - totalPurchase;
  const netProfit = grossProfit + totalIncome - totalExpense;
  const rows: [string, number, "pos" | "neg" | "neu"][] = [
    ["Total Sales", totalSales, "pos"],
    ["Total Purchase", totalPurchase, "neg"],
    ["Gross Profit", grossProfit, grossProfit >= 0 ? "pos" : "neg"],
    ["Total Income (Other)", totalIncome, "pos"],
    ["Total Expense", totalExpense, "neg"],
    ["Net Profit", netProfit, netProfit >= 0 ? "pos" : "neg"],
  ];
  return (
    <DataCard>
      <div className="p-5 border-b">
        <h3 className="font-semibold">Profit &amp; Loss Statement</h3>
        <p className="text-sm text-muted-foreground">Current period summary</p>
      </div>
      <Table>
        <TableBody>
          {rows.map(([label, val, tone]) => (
            <TableRow
              key={label}
              className={
                label === "Net Profit" || label === "Gross Profit"
                  ? "bg-muted/40 font-semibold"
                  : ""
              }
            >
              <TableCell>{label}</TableCell>
              <TableCell
                className={`text-right font-medium ${tone === "pos" ? "text-emerald-600" : tone === "neg" ? "text-destructive" : ""}`}
              >
                {formatMoney(val)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DataCard>
  );
}

/* ---------- Balance Sheet ---------- */
function BalanceSheetTab({
  cashBalance,
  bankBalance,
  totalExpense,
  totalIncome,
}: {
  cashBalance: number;
  bankBalance: number;
  totalExpense: number;
  totalIncome: number;
}) {
  const currentAssets = cashBalance + bankBalance;
  const receivables = 45000; // demo static
  const totalAssets = currentAssets + receivables;
  const currentLiabilities = totalExpense * 0.3; // demo
  const payables = 25000;
  const totalLiabilities = currentLiabilities + payables;
  const equity = totalAssets - totalLiabilities;

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <DataCard>
        <div className="p-5 border-b">
          <h3 className="font-semibold">Assets</h3>
        </div>
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>Cash</TableCell>
              <TableCell className="text-right">{formatMoney(cashBalance)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Bank</TableCell>
              <TableCell className="text-right">{formatMoney(bankBalance)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Accounts Receivable</TableCell>
              <TableCell className="text-right">{formatMoney(receivables)}</TableCell>
            </TableRow>
            <TableRow className="bg-muted/40 font-semibold">
              <TableCell>Current Assets</TableCell>
              <TableCell className="text-right">
                {formatMoney(currentAssets + receivables)}
              </TableCell>
            </TableRow>
            <TableRow className="font-semibold">
              <TableCell>Total Assets</TableCell>
              <TableCell className="text-right">{formatMoney(totalAssets)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </DataCard>
      <DataCard>
        <div className="p-5 border-b">
          <h3 className="font-semibold">Liabilities &amp; Equity</h3>
        </div>
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>Accounts Payable</TableCell>
              <TableCell className="text-right">{formatMoney(payables)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Accrued Expenses</TableCell>
              <TableCell className="text-right">{formatMoney(currentLiabilities)}</TableCell>
            </TableRow>
            <TableRow className="bg-muted/40 font-semibold">
              <TableCell>Current Liabilities</TableCell>
              <TableCell className="text-right">{formatMoney(totalLiabilities)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Equity</TableCell>
              <TableCell className="text-right">{formatMoney(equity)}</TableCell>
            </TableRow>
            <TableRow className="font-semibold">
              <TableCell>Total Liabilities &amp; Equity</TableCell>
              <TableCell className="text-right">{formatMoney(totalLiabilities + equity)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="text-xs text-muted-foreground">
                Closing Balance (Net Worth)
              </TableCell>
              <TableCell className="text-right text-xs text-muted-foreground">
                {formatMoney(equity)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}
