const db = require('../config/db');


// ========================================
// CREATE TASK
// ========================================
const createTask = async (req, res) => {
    try {

        const {
            title,
            description,
            assigned_staff_id,
            created_by,
            due_date,
            priority
        } = req.body;

        // Required fields
        if (!title || !due_date) {
            return res.status(400).json({
                message: 'Title and due_date are required'
            });
        }

        // Validate priority
        const allowedPriorities = [
            'LOW',
            'MEDIUM',
            'HIGH',
            'URGENT'
        ];

        const selectedPriority = priority || 'MEDIUM';

        if (!allowedPriorities.includes(selectedPriority)) {
            return res.status(400).json({
                message: 'Invalid priority'
            });
        }

        // Validate due date
        const dueDate = new Date(due_date);

        if (isNaN(dueDate.getTime())) {
            return res.status(400).json({
                message: 'Invalid due_date'
            });
        }

        // Generate task number
        const year = new Date().getFullYear();

        const randomNumber = Math.floor(
            10000 + Math.random() * 90000
        );

        const task_number =
            `TSK-${year}-${randomNumber}`;

        const result = await db.query(
            `
            INSERT INTO tasks (
                task_number,
                title,
                description,
                assigned_staff_id,
                created_by,
                due_date,
                priority,
                status,
                completion_percentage
            )
            VALUES (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                $7,
                'PENDING',
                0
            )
            RETURNING *
            `,
            [
                task_number,
                title,
                description || null,
                assigned_staff_id || null,
                created_by || null,
                due_date,
                selectedPriority
            ]
        );

        res.status(201).json({
            message: 'Task created successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error('Create task error:', error);

        res.status(500).json({
            message: 'Failed to create task',
            error: error.message
        });
    }
};


// ========================================
// GET ALL TASKS
// ========================================
const getAllTasks = async (req, res) => {
    try {

        const result = await db.query(
            `
            SELECT *
            FROM tasks
            ORDER BY id DESC
            `
        );

        res.status(200).json({
            message: 'Tasks fetched successfully',
            count: result.rows.length,
            tasks: result.rows
        });

    } catch (error) {

        console.error('Get tasks error:', error);

        res.status(500).json({
            message: 'Failed to fetch tasks',
            error: error.message
        });
    }
};


// ========================================
// GET TASK BY ID
// ========================================
const getTaskById = async (req, res) => {
    try {

        const { id } = req.params;

        const result = await db.query(
            `
            SELECT *
            FROM tasks
            WHERE id = $1
            `,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json({
            message: 'Task fetched successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error('Get task error:', error);

        res.status(500).json({
            message: 'Failed to fetch task',
            error: error.message
        });
    }
};


// ========================================
// ASSIGN STAFF
// ========================================
const assignStaff = async (req, res) => {
    try {

        const { id } = req.params;
        const { assigned_staff_id } = req.body;

        if (!assigned_staff_id) {
            return res.status(400).json({
                message: 'assigned_staff_id is required'
            });
        }

        const result = await db.query(
            `
            UPDATE tasks
            SET
                assigned_staff_id = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING *
            `,
            [assigned_staff_id, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json({
            message: 'Staff assigned successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error('Assign staff error:', error);

        res.status(500).json({
            message: 'Failed to assign staff',
            error: error.message
        });
    }
};


// ========================================
// UPDATE PRIORITY
// ========================================
const updatePriority = async (req, res) => {
    try {

        const { id } = req.params;
        const { priority } = req.body;

        const allowedPriorities = [
            'LOW',
            'MEDIUM',
            'HIGH',
            'URGENT'
        ];

        if (!allowedPriorities.includes(priority)) {
            return res.status(400).json({
                message: 'Invalid priority'
            });
        }

        const result = await db.query(
            `
            UPDATE tasks
            SET
                priority = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING *
            `,
            [priority, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json({
            message: 'Priority updated successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error('Update priority error:', error);

        res.status(500).json({
            message: 'Failed to update priority',
            error: error.message
        });
    }
};


// ========================================
// UPDATE TASK STATUS
// ========================================
const updateStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'PENDING',
            'IN_PROGRESS',
            'COMPLETED',
            'CANCELLED'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid status'
            });
        }

        let completionPercentage = 0;

        if (status === 'IN_PROGRESS') {
            completionPercentage = 50;
        }

        if (status === 'COMPLETED') {
            completionPercentage = 100;
        }

        if (status === 'CANCELLED') {
            completionPercentage = 0;
        }

        let query = `
            UPDATE tasks
            SET
                status = $1,
                completion_percentage = $2,
                updated_at = CURRENT_TIMESTAMP
        `;

        const values = [
            status,
            completionPercentage
        ];

        if (status === 'COMPLETED') {
            query += `,
                completed_at = CURRENT_TIMESTAMP
            `;
        } else {
            query += `,
                completed_at = NULL
            `;
        }

        query += `
            WHERE id = $3
            RETURNING *
        `;

        values.push(id);

        const result = await db.query(
            query,
            values
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json({
            message: 'Task status updated successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error('Update status error:', error);

        res.status(500).json({
            message: 'Failed to update task status',
            error: error.message
        });
    }
};


// ========================================
// UPDATE COMPLETION PERCENTAGE
// ========================================
const updateCompletion = async (req, res) => {
    try {

        const { id } = req.params;
        const { completion_percentage } = req.body;

        const percentage =
            Number(completion_percentage);

        if (
            isNaN(percentage) ||
            percentage < 0 ||
            percentage > 100
        ) {
            return res.status(400).json({
                message:
                    'Completion percentage must be between 0 and 100'
            });
        }

        let status = 'IN_PROGRESS';

        if (percentage === 0) {
            status = 'PENDING';
        }

        if (percentage === 100) {
            status = 'COMPLETED';
        }

        let query = `
            UPDATE tasks
            SET
                completion_percentage = $1,
                status = $2,
                updated_at = CURRENT_TIMESTAMP
        `;

        const values = [
            percentage,
            status
        ];

        if (percentage === 100) {
            query += `,
                completed_at = CURRENT_TIMESTAMP
            `;
        } else {
            query += `,
                completed_at = NULL
            `;
        }

        query += `
            WHERE id = $3
            RETURNING *
        `;

        values.push(id);

        const result = await db.query(
            query,
            values
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json({
            message: 'Task completion updated successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error(
            'Update completion error:',
            error
        );

        res.status(500).json({
            message: 'Failed to update task completion',
            error: error.message
        });
    }
};


// ========================================
// UPDATE TASK
// ========================================
const updateTask = async (req, res) => {
    try {

        const { id } = req.params;

        const {
            title,
            description,
            due_date
        } = req.body;

        const result = await db.query(
            `
            UPDATE tasks
            SET
                title = COALESCE($1, title),
                description = COALESCE($2, description),
                due_date = COALESCE($3, due_date),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $4
            RETURNING *
            `,
            [
                title,
                description,
                due_date,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json({
            message: 'Task updated successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error('Update task error:', error);

        res.status(500).json({
            message: 'Failed to update task',
            error: error.message
        });
    }
};


// ========================================
// DELETE TASK
// ========================================
const deleteTask = async (req, res) => {
    try {

        const { id } = req.params;

        const result = await db.query(
            `
            DELETE FROM tasks
            WHERE id = $1
            RETURNING *
            `,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json({
            message: 'Task deleted successfully',
            task: result.rows[0]
        });

    } catch (error) {

        console.error('Delete task error:', error);

        res.status(500).json({
            message: 'Failed to delete task',
            error: error.message
        });
    }
};


module.exports = {
    createTask,
    getAllTasks,
    getTaskById,
    assignStaff,
    updatePriority,
    updateStatus,
    updateCompletion,
    updateTask,
    deleteTask
};