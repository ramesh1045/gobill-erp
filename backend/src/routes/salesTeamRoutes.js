const express = require("express");
const router = express.Router();

const c = require("../controllers/salesTeamController");

// 1. Sales Executive
router.get("/executives", c.getExecutives);
router.post("/executives", c.createExecutive);
router.put("/executives/:id", c.updateExecutive);
router.delete("/executives/:id", c.deleteExecutive);

// 2. Territory
router.get("/territories", c.getTerritories);
router.post("/territories", c.createTerritory);
router.put("/territories/:id", c.updateTerritory);
router.delete("/territories/:id", c.deleteTerritory);

// 3. Daily Plan
router.get("/plans", c.getPlans);
router.post("/plans", c.createPlan);
router.put("/plans/:id", c.updatePlan);
router.delete("/plans/:id", c.deletePlan);

// 4. GPS Attendance
router.get("/attendance", c.getAttendance);
router.post("/attendance/check-in", c.checkIn);
router.post("/attendance/:id/check-out", c.checkOut);

// 5. Target
router.get("/targets/summary", c.getTargetSummary);
router.get("/targets", c.getTargets);
router.post("/targets", c.createTarget);
router.put("/targets/:id", c.updateTarget);
router.delete("/targets/:id", c.deleteTarget);

// 6. Incentive
router.get("/incentives/summary", c.getIncentiveSummary);
router.get("/incentives", c.getIncentives);
router.post("/incentives", c.createIncentive);
router.patch("/incentives/:id/mark-paid", c.markIncentivePaid);
router.delete("/incentives/:id", c.deleteIncentive);

module.exports = router;
