const express = require("express");
const router = express.Router();

const accounts = require("../controllers/accountsController");

router.get("/options", accounts.getOptions);
router.get("/dashboard", accounts.getDashboard);

// Expense
router.get("/expenses", accounts.getExpenses);
router.post("/expenses", accounts.createExpense);
router.put("/expenses/:id", accounts.updateExpense);
router.delete("/expenses/:id", accounts.deleteExpense);

// Income
router.get("/income", accounts.getIncome);
router.post("/income", accounts.createIncome);
router.put("/income/:id", accounts.updateIncome);
router.delete("/income/:id", accounts.deleteIncome);

// Cash Book and Bank Book
router.get("/transactions", accounts.getTransactions);
router.post("/transactions", accounts.createTransaction);

// Journal
router.get("/journals", accounts.getJournals);
router.post("/journals", accounts.createJournal);

// Ledger
router.get("/ledger", accounts.getLedger);
router.post("/ledger", accounts.createLedgerEntry);

// Statements
router.get("/profit-loss", accounts.getProfitLoss);
router.get("/balance-sheet", accounts.getBalanceSheet);

module.exports = router;