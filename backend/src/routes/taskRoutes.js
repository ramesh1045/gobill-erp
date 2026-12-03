const express = require('express');

const router = express.Router();

const taskController =
    require('../controllers/taskController');


// Create task
router.post(
    '/',
    taskController.createTask
);


// Get all tasks
router.get(
    '/',
    taskController.getAllTasks
);


// Assign staff
router.patch(
    '/:id/assign',
    taskController.assignStaff
);


// Update priority
router.patch(
    '/:id/priority',
    taskController.updatePriority
);


// Update status
router.patch(
    '/:id/status',
    taskController.updateStatus
);


// Update completion
router.patch(
    '/:id/completion',
    taskController.updateCompletion
);


// Update task
router.put(
    '/:id',
    taskController.updateTask
);


// Delete task
router.delete(
    '/:id',
    taskController.deleteTask
);


// Get by ID
router.get(
    '/:id',
    taskController.getTaskById
);


module.exports = router;