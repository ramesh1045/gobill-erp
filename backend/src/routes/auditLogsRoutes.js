const express = require("express");

const router = express.Router();

const {
  getFilterOptions,
  getStatistics,
  getAuditLogs,
  getAuditLogById,
  exportAuditLogs,
} = require("../controllers/auditLogsController");

/*
 * Filter dropdown values
 */
router.get("/filters", getFilterOptions);

/*
 * Top cards
 */
router.get("/statistics", getStatistics);

/*
 * Export
 */
router.get("/export", exportAuditLogs);

/*
 * Audit log list
 */
router.get("/", getAuditLogs);

/*
 * View single audit event
 */
router.get("/:id", getAuditLogById);

module.exports = router;