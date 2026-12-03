const pool = require("../config/db");

const EXPENSE_CATEGORIES = [
  "Rent",
  "Utilities",
  "Salary",
  "Travel",
  "Office Supplies",
  "Maintenance",
  "Other"
];

const INCOME_CATEGORIES = [
  "Interest",
  "Commission",
  "Other Income",
  "Other"
];

const PAYMENT_METHODS = [
  "Cash",
  "Bank Transfer",
  "UPI",
  "Cheque",
  "Card",
  "Other"
];

function validId(value) {
  return Number.isInteger(Number(value)) && Number(value) > 0;
}

function validAmount(value) {
  return value !== "" &&
    value !== null &&
    value !== undefined &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0;
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

function asyncHandler(fn) {
  return (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
}

// Dropdown options
exports.getOptions = asyncHandler(async (req, res) => {
  res.json({
    expenseCategories: EXPENSE_CATEGORIES,
    incomeCategories: INCOME_CATEGORIES,
    paymentMethods: PAYMENT_METHODS,
    transactionTypes: ["Cash", "Bank"],
    entryTypes: ["Deposit", "Withdrawal"]
  });
});

// Dashboard cards
exports.getDashboard = asyncHandler(async (req, res) => {
  const [cash, bank, income, expense, purchase] = await Promise.all([
    pool.query(`
      SELECT
        COALESCE(SUM(
          CASE
            WHEN entry_type = 'Deposit' THEN amount
            ELSE -amount
          END
        ), 0) AS balance
      FROM account_transactions
      WHERE transaction_type = 'Cash'
    `),

    pool.query(`
      SELECT
        COALESCE(SUM(
          CASE
            WHEN entry_type = 'Deposit' THEN amount
            ELSE -amount
          END
        ), 0) AS balance
      FROM account_transactions
      WHERE transaction_type = 'Bank'
    `),

    pool.query(`
      SELECT COALESCE(SUM(amount), 0) AS total
      FROM account_income
    `),

    pool.query(`
      SELECT COALESCE(SUM(amount), 0) AS total
      FROM account_expenses
    `),

    pool.query(`
      SELECT COALESCE(SUM(grand_total), 0) AS total
      FROM purchases
      WHERE LOWER(COALESCE(status, '')) <> 'cancelled'
    `)
  ]);

  const totalIncome = Number(income.rows[0].total);
  const totalExpense = Number(expense.rows[0].total);

  res.json({
    cashBalance: Number(cash.rows[0].balance),
    bankBalance: Number(bank.rows[0].balance),
    totalIncome,
    totalExpense,
    netProfit: totalIncome - totalExpense,
    totalPurchase: Number(purchase.rows[0].total)
  });
});

// List Expenses
exports.getExpenses = asyncHandler(async (req, res) => {
  const { search = "", fromDate, toDate } = req.query;
  const values = [];
  const conditions = [];

  if (fromDate) {
    values.push(fromDate);
    conditions.push(`expense_date >= $${values.length}`);
  }

  if (toDate) {
    values.push(toDate);
    conditions.push(`expense_date <= $${values.length}`);
  }

  if (search) {
    values.push(`%${search}%`);
    conditions.push(
      `(category ILIKE $${values.length}
        OR description ILIKE $${values.length}
        OR COALESCE(notes, '') ILIKE $${values.length})`
    );
  }

  const result = await pool.query(`
    SELECT id, expense_date AS date, category,
           amount, description, notes, created_at
    FROM account_expenses
    ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""}
    ORDER BY expense_date DESC, id DESC
  `, values);

  res.json(result.rows);
});

// Create Expense
exports.createExpense = asyncHandler(async (req, res) => {
  const {
    date,
    category,
    amount,
    description,
    notes = ""
  } = req.body;

  if (!validDate(date) || !category ||
      !validAmount(amount) || !description) {
    return res.status(400).json({
      message: "Date, Category, valid Amount and Description are required."
    });
  }

  const result = await pool.query(`
    INSERT INTO account_expenses
      (expense_date, category, amount, description, notes)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, expense_date AS date, category,
              amount, description, notes
  `, [date, category, Number(amount), description, notes]);

  res.status(201).json({
    message: "Expense saved successfully.",
    expense: result.rows[0]
  });
});

// Update Expense
exports.updateExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { date, category, amount, description, notes = "" } = req.body;

  if (!validId(id)) {
    return res.status(400).json({ message: "Invalid expense ID." });
  }

  if (!validDate(date) || !category ||
      !validAmount(amount) || !description) {
    return res.status(400).json({
      message: "Date, Category, valid Amount and Description are required."
    });
  }

  const result = await pool.query(`
    UPDATE account_expenses
    SET expense_date = $1,
        category = $2,
        amount = $3,
        description = $4,
        notes = $5
    WHERE id = $6
    RETURNING id, expense_date AS date, category,
              amount, description, notes
  `, [date, category, Number(amount), description, notes, id]);

  if (!result.rowCount) {
    return res.status(404).json({ message: "Expense not found." });
  }

  res.json({
    message: "Expense updated successfully.",
    expense: result.rows[0]
  });
});

// Delete Expense
exports.deleteExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!validId(id)) {
    return res.status(400).json({ message: "Invalid expense ID." });
  }

  const result = await pool.query(
    "DELETE FROM account_expenses WHERE id = $1 RETURNING id",
    [id]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Expense not found." });
  }

  res.json({ message: "Expense deleted successfully." });
});

// List Income
exports.getIncome = asyncHandler(async (req, res) => {
  const result = await pool.query(`
    SELECT id, income_date AS date, category,
           amount, description, notes, created_at
    FROM account_income
    ORDER BY income_date DESC, id DESC
  `);

  res.json(result.rows);
});

// Create Income
exports.createIncome = asyncHandler(async (req, res) => {
  const { date, category, amount, description, notes = "" } = req.body;

  if (!validDate(date) || !category ||
      !validAmount(amount) || !description) {
    return res.status(400).json({
      message: "Date, Category, valid Amount and Description are required."
    });
  }

  const result = await pool.query(`
    INSERT INTO account_income
      (income_date, category, amount, description, notes)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, income_date AS date, category,
              amount, description, notes
  `, [date, category, Number(amount), description, notes]);

  res.status(201).json({
    message: "Income saved successfully.",
    income: result.rows[0]
  });
});

// Update Income
exports.updateIncome = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { date, category, amount, description, notes = "" } = req.body;

  if (!validId(id)) {
    return res.status(400).json({ message: "Invalid income ID." });
  }

  if (!validDate(date) || !category ||
      !validAmount(amount) || !description) {
    return res.status(400).json({
      message: "Date, Category, valid Amount and Description are required."
    });
  }

  const result = await pool.query(`
    UPDATE account_income
    SET income_date = $1,
        category = $2,
        amount = $3,
        description = $4,
        notes = $5
    WHERE id = $6
    RETURNING id, income_date AS date, category,
              amount, description, notes
  `, [date, category, Number(amount), description, notes, id]);

  if (!result.rowCount) {
    return res.status(404).json({ message: "Income not found." });
  }

  res.json({
    message: "Income updated successfully.",
    income: result.rows[0]
  });
});

// Delete Income
exports.deleteIncome = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!validId(id)) {
    return res.status(400).json({ message: "Invalid income ID." });
  }

  const result = await pool.query(
    "DELETE FROM account_income WHERE id = $1 RETURNING id",
    [id]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Income not found." });
  }

  res.json({ message: "Income deleted successfully." });
});

// Cash Book / Bank Book list
exports.getTransactions = asyncHandler(async (req, res) => {
  const { type } = req.query;

  if (type && !["Cash", "Bank"].includes(type)) {
    return res.status(400).json({
      message: "type must be Cash or Bank."
    });
  }

  const values = [];
  let where = "";

  if (type) {
    values.push(type);
    where = "WHERE transaction_type = $1";
  }

  const result = await pool.query(`
    SELECT id, transaction_date AS date, transaction_type,
           entry_type, category, description, amount,
           payment_method, reference_number, notes
    FROM account_transactions
    ${where}
    ORDER BY transaction_date DESC, id DESC
  `, values);

  res.json(result.rows);
});

// Add Cash / Bank transaction
exports.createTransaction = asyncHandler(async (req, res) => {
  const {
    date,
    transaction_type,
    entry_type,
    category,
    description,
    amount,
    payment_method = "",
    reference_number = "",
    notes = ""
  } = req.body;

  if (!validDate(date) ||
      !["Cash", "Bank"].includes(transaction_type) ||
      !["Deposit", "Withdrawal"].includes(entry_type) ||
      !category || !description || !validAmount(amount)) {
    return res.status(400).json({
      message: "Enter valid date, transaction type, entry type, category, description and amount."
    });
  }

  const result = await pool.query(`
    INSERT INTO account_transactions
      (transaction_date, transaction_type, entry_type, category,
       description, amount, payment_method, reference_number, notes)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *
  `, [
    date, transaction_type, entry_type, category,
    description, Number(amount), payment_method, reference_number, notes
  ]);

  res.status(201).json({
    message: "Transaction saved successfully.",
    transaction: result.rows[0]
  });
});

// Journal list
exports.getJournals = asyncHandler(async (req, res) => {
  const result = await pool.query(`
    SELECT * FROM account_journals
    ORDER BY journal_date DESC, id DESC
  `);

  res.json(result.rows);
});

// Create Journal
exports.createJournal = asyncHandler(async (req, res) => {
  const {
    date,
    reference_number = "",
    description,
    debit_account,
    credit_account,
    amount,
    notes = ""
  } = req.body;

  if (!validDate(date) || !description ||
      !debit_account || !credit_account ||
      debit_account === credit_account || !validAmount(amount)) {
    return res.status(400).json({
      message: "Enter valid date, description, different debit and credit accounts, and amount."
    });
  }

  const result = await pool.query(`
    INSERT INTO account_journals
      (journal_date, reference_number, description,
       debit_account, credit_account, amount, notes)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *
  `, [
    date, reference_number, description,
    debit_account, credit_account, Number(amount), notes
  ]);

  res.status(201).json({
    message: "Journal saved successfully.",
    journal: result.rows[0]
  });
});

// Ledger by account name
exports.getLedger = asyncHandler(async (req, res) => {
  const { account_name, fromDate, toDate } = req.query;

  if (!account_name) {
    return res.status(400).json({
      message: "account_name query parameter is required."
    });
  }

  const values = [account_name];
  let where = "WHERE account_name = $1";

  if (fromDate) {
    values.push(fromDate);
    where += ` AND entry_date >= $${values.length}`;
  }

  if (toDate) {
    values.push(toDate);
    where += ` AND entry_date <= $${values.length}`;
  }

  const result = await pool.query(`
    SELECT id, entry_date AS date, account_name,
           reference_number, description, debit, credit,
           SUM(debit - credit) OVER (
             ORDER BY entry_date, id
           ) AS running_balance
    FROM account_ledger_entries
    ${where}
    ORDER BY entry_date, id
  `, values);

  res.json(result.rows);
});

// Create ledger entry
exports.createLedgerEntry = asyncHandler(async (req, res) => {
  const {
    date,
    account_name,
    reference_number = "",
    description,
    debit = 0,
    credit = 0,
    source_type = "",
    source_id = null
  } = req.body;

  const d = Number(debit);
  const c = Number(credit);

  if (!validDate(date) || !account_name || !description ||
      !Number.isFinite(d) || !Number.isFinite(c) ||
      d < 0 || c < 0 || (d > 0 && c > 0) || (d === 0 && c === 0)) {
    return res.status(400).json({
      message: "Provide a valid date, account, description, and either debit or credit."
    });
  }

  const result = await pool.query(`
    INSERT INTO account_ledger_entries
      (entry_date, account_name, reference_number,
       description, debit, credit, source_type, source_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    RETURNING *
  `, [
    date, account_name, reference_number,
    description, d, c, source_type, source_id
  ]);

  res.status(201).json({
    message: "Ledger entry saved successfully.",
    entry: result.rows[0]
  });
});

// Profit & Loss
exports.getProfitLoss = asyncHandler(async (req, res) => {
  const { fromDate, toDate } = req.query;
  const values = [];
  let expenseWhere = "";
  let incomeWhere = "";

  if (fromDate) {
    values.push(fromDate);
    expenseWhere += ` WHERE expense_date >= $${values.length}`;
    incomeWhere += ` WHERE income_date >= $${values.length}`;
  }

  if (toDate) {
    values.push(toDate);
    expenseWhere += `${expenseWhere ? " AND" : " WHERE"} expense_date <= $${values.length}`;
    incomeWhere += `${incomeWhere ? " AND" : " WHERE"} income_date <= $${values.length}`;
  }

  const [income, expense, purchases] = await Promise.all([
    pool.query(`
      SELECT COALESCE(SUM(amount), 0) AS total
      FROM account_income ${incomeWhere}
    `, values),

    pool.query(`
      SELECT COALESCE(SUM(amount), 0) AS total
      FROM account_expenses ${expenseWhere}
    `, values),

    pool.query(`
      SELECT COALESCE(SUM(grand_total), 0) AS total
      FROM purchases
      WHERE LOWER(COALESCE(status, '')) <> 'cancelled'
    `)
  ]);

  const totalIncome = Number(income.rows[0].total);
  const totalExpense = Number(expense.rows[0].total);
  const totalPurchase = Number(purchases.rows[0].total);

  res.json({
    totalSales: 0,
    totalPurchase,
    grossProfit: 0,
    totalIncomeOther: totalIncome,
    totalExpense,
    netProfit: totalIncome - totalExpense
  });
});

// Balance Sheet summary
exports.getBalanceSheet = asyncHandler(async (req, res) => {
  const [cash, bank, income, expense, purchase] = await Promise.all([
    pool.query(`
      SELECT COALESCE(SUM(
        CASE WHEN entry_type = 'Deposit' THEN amount ELSE -amount END
      ),0) AS total
      FROM account_transactions
      WHERE transaction_type = 'Cash'
    `),
    pool.query(`
      SELECT COALESCE(SUM(
        CASE WHEN entry_type = 'Deposit' THEN amount ELSE -amount END
      ),0) AS total
      FROM account_transactions
      WHERE transaction_type = 'Bank'
    `),
    pool.query(`
      SELECT COALESCE(SUM(amount),0) AS total
      FROM account_income
    `),
    pool.query(`
      SELECT COALESCE(SUM(amount),0) AS total
      FROM account_expenses
    `),
    pool.query(`
      SELECT COALESCE(SUM(grand_total),0) AS total
      FROM purchases
      WHERE LOWER(COALESCE(status, '')) <> 'cancelled'
    `)
  ]);

  const cashTotal = Number(cash.rows[0].total);
  const bankTotal = Number(bank.rows[0].total);
  const incomeTotal = Number(income.rows[0].total);
  const expenseTotal = Number(expense.rows[0].total);
  const purchaseTotal = Number(purchase.rows[0].total);

  const assets = cashTotal + bankTotal;
  const liabilities = purchaseTotal;
  const equity = incomeTotal - expenseTotal;

  res.json({
    assets: {
      cash: cashTotal,
      bank: bankTotal,
      accountsReceivable: 0,
      currentAssets: assets,
      totalAssets: assets
    },
    liabilitiesAndEquity: {
      accountsPayable: liabilities,
      accruedExpenses: 0,
      currentLiabilities: liabilities,
      equity,
      totalLiabilitiesAndEquity: liabilities + equity,
      closingBalance: liabilities + equity
    },
    note: "Summary only. Full accounting balances require opening balances and double-entry postings."
  });
});