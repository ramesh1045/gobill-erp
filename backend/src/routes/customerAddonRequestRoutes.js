const express = require('express');

const router = express.Router();

const controller =
    require('../controllers/customerAddonRequestController');

// Reads and creates are limited by the controller to the customers the caller
// may see (portalScope.visibleCustomersSql). Approving is Admin/Staff only.
const authorizeRoles = require('../middlewares/roleMiddleware');


// =====================================================
// SUMMARY
// GET /api/customer-addon-requests/summary
// =====================================================

router.get(
    '/summary',
    controller.getRequestSummary
);


// =====================================================
// CUSTOMER DROPDOWN
// GET /api/customer-addon-requests/customers
// =====================================================

router.get(
    '/customers',
    controller.getCustomersForRequest
);


// =====================================================
// ADD-ON DROPDOWN
// GET /api/customer-addon-requests/addons
// =====================================================

router.get(
    '/addons',
    controller.getAddonsForRequest
);


// =====================================================
// CREATE REQUEST
// POST /api/customer-addon-requests
// =====================================================

router.post(
    '/',
    controller.createCustomerAddonRequest
);


// =====================================================
// GET ALL REQUESTS
// =====================================================

router.get(
    '/',
    controller.getAllCustomerAddonRequests
);


// =====================================================
// GET REQUEST BY ID
// GET /api/customer-addon-requests/1
// =====================================================

router.get(
    '/:id',
    controller.getCustomerAddonRequestById
);


// =====================================================
// UPDATE STATUS
// PATCH /api/customer-addon-requests/1/status
// =====================================================

router.patch(
    '/:id/status',
    authorizeRoles('Admin', 'Staff'),
    controller.updateCustomerAddonRequestStatus
);


module.exports = router;