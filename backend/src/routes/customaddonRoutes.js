const express = require("express");

const router = express.Router();

const controller =
    require("../controllers/customaddonController");


// ============================================================
// DASHBOARD
// ============================================================

router.get(
    "/dashboard",
    controller.getDashboard
);


// ============================================================
// DROPDOWNS
// ============================================================

router.get(
    "/dropdowns",
    controller.getDropdowns
);


// ============================================================
// ADD-ONS
// ============================================================

router.get(
    "/addons",
    controller.getAddons
);

router.get(
    "/addons/export",
    controller.exportAddons
);

router.get(
    "/addons/:id",
    controller.getAddonById
);

router.post(
    "/addons",
    controller.createAddon
);

router.put(
    "/addons/:id",
    controller.updateAddon
);

router.post(
    "/addons/:id/duplicate",
    controller.duplicateAddon
);

router.patch(
    "/addons/:id/toggle",
    controller.toggleAddon
);

router.delete(
    "/addons/:id",
    controller.deleteAddon
);


// ============================================================
// ASSIGNMENTS
// ============================================================

router.get(
    "/assignments",
    controller.getAssignments
);

router.get(
    "/assignments/export",
    controller.exportAssignments
);

router.post(
    "/assignments",
    controller.createAssignment
);

router.patch(
    "/assignments/:id/toggle",
    controller.disableAssignment
);

router.delete(
    "/assignments/:id",
    controller.deleteAssignment
);


// ============================================================
// REQUESTS
// ============================================================

router.get(
    "/requests",
    controller.getRequests
);

router.get(
    "/requests/export",
    controller.exportRequests
);

router.post(
    "/requests",
    controller.createRequest
);

router.patch(
    "/requests/:id/status",
    controller.updateRequestStatus
);


module.exports = router;