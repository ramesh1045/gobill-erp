const express = require('express');
const router = express.Router();

const followUpController = require('../controllers/followUpController');

// Async error handler
const wrap = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

// Dropdowns
router.get(
    '/dropdowns',
    wrap(followUpController.getDropdowns)
);

// Dashboard cards
router.get(
    '/dashboard',
    wrap(followUpController.getDashboard)
);

// Reminders tab
router.get(
    '/reminders',
    wrap(followUpController.getReminders)
);

// Export
router.get(
    '/export',
    wrap(followUpController.exportFollowups)
);

// List, filters and tabs
router.get(
    '/',
    wrap(followUpController.getFollowups)
);

// Create
router.post(
    '/',
    wrap(followUpController.createFollowup)
);

// View
router.get(
    '/:id',
    wrap(followUpController.getFollowupById)
);

// Edit
router.put(
    '/:id',
    wrap(followUpController.updateFollowup)
);

// Reschedule
router.patch(
    '/:id/reschedule',
    wrap(followUpController.rescheduleFollowup)
);

// Assign staff
router.patch(
    '/:id/assign',
    wrap(followUpController.assignStaff)
);

// Add note
router.patch(
    '/:id/note',
    wrap(followUpController.addNote)
);

// Complete
router.patch(
    '/:id/complete',
    wrap(followUpController.completeFollowup)
);

// Cancel
router.patch(
    '/:id/cancel',
    wrap(followUpController.cancelFollowup)
);

module.exports = router;