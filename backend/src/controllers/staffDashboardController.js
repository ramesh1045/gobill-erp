const db = require('../config/db');

const getStaffDashboard = async (req, res) => {
    try {
        const [
            leadsResult,
            followUpsResult,
            tasksResult,
            dealsResult,
            pendingResult,
            activityResult
        ] = await Promise.all([

            // Assigned Leads
            db.query(`
                SELECT COUNT(*) AS total
                FROM staff_leads
            `),

            // Active Follow-ups
            db.query(`
                SELECT COUNT(*) AS total
                FROM follow_up_tasks
                WHERE LOWER(status) IN (
                    'to do',
                    'in progress',
                    'overdue'
                )
            `),

            // Open Tasks
            db.query(`
                SELECT COUNT(*) AS total
                FROM follow_up_tasks
                WHERE LOWER(status) IN (
                    'to do',
                    'in progress',
                    'overdue'
                )
            `),

            // Deals in Progress
            db.query(`
                SELECT
                    COUNT(*) AS total,
                    COALESCE(SUM(deal_value), 0) AS value
                FROM staff_leads
                WHERE LOWER(stage) = 'negotiation'
            `),

            // Pending Actions
            db.query(`
                SELECT
                    task_id,
                    title AS task,
                    customer_name AS customer,
                    due_at AS due,
                    status
                FROM follow_up_tasks
                WHERE LOWER(status) IN (
                    'to do',
                    'in progress',
                    'overdue'
                )
                ORDER BY due_at ASC NULLS LAST
                LIMIT 10
            `),

            // Recent Activity
            db.query(`
                SELECT
                    a.activity_type AS type,
                    COALESCE(
                        l.customer_name,
                        sl.contact_name,
                        'Unknown'
                    ) AS contact,
                    (a.activity_date + a.activity_time) AS "when",
                    a.outcome
                FROM staff_call_activities a
                LEFT JOIN leads l
                    ON l.id = a.lead_id
                LEFT JOIN staff_leads sl
                    ON sl.id = a.lead_id
                ORDER BY
                    a.activity_date DESC,
                    a.activity_time DESC
                LIMIT 10
            `)
        ]);

        const deal = dealsResult.rows[0];

        res.json({
            assignedLeads: Number(
                leadsResult.rows[0].total
            ),

            activeFollowUps: Number(
                followUpsResult.rows[0].total
            ),

            openTasks: Number(
                tasksResult.rows[0].total
            ),

            dealsInProgress: {
                count: Number(deal.total),
                value: Number(deal.value)
            },

            pendingActions: pendingResult.rows,

            recentActivity: activityResult.rows
        });

    } catch (error) {
        console.error('Staff dashboard error:', error);

        res.status(500).json({
            message: 'Failed to fetch staff dashboard'
        });
    }
};

module.exports = {
    getStaffDashboard
};