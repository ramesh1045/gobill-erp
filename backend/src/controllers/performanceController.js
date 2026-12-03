const db = require('../config/db');

// GET /api/staff/performance
const getPerformance = async (req, res) => {
    try {
        const summaryResult = await db.query(`
            SELECT
                (SELECT COUNT(*) FROM leads) AS total_leads,

                (SELECT COUNT(*)
                 FROM leads
                 WHERE LOWER(lead_stage) IN (
                     'converted',
                     'closed won',
                     'won'
                 )) AS converted_leads,

                (SELECT COUNT(*)
                 FROM follow_up_tasks
                 WHERE LOWER(status) = 'completed') AS completed_tasks,

                (SELECT COUNT(*)
                 FROM follow_up_tasks) AS total_tasks,

                (SELECT COUNT(*)
                 FROM staff_call_activities) AS activities_logged,

                (SELECT COUNT(*)
                 FROM leads
                 WHERE LOWER(lead_stage) IN (
                     'closed won',
                     'won'
                 )) AS deals_won
        `);

        const summary = summaryResult.rows[0];

        const totalLeads = Number(summary.total_leads);
        const convertedLeads = Number(summary.converted_leads);
        const totalTasks = Number(summary.total_tasks);
        const completedTasks = Number(summary.completed_tasks);

        const conversionRate = totalLeads > 0
            ? Math.round((convertedLeads / totalLeads) * 100)
            : 0;

        const taskCompletion = totalTasks > 0
            ? Math.round((completedTasks / totalTasks) * 100)
            : 0;

        const monthlyResult = await db.query(`
            WITH months AS (
                SELECT generate_series(
                    date_trunc('month', CURRENT_DATE) - INTERVAL '5 months',
                    date_trunc('month', CURRENT_DATE),
                    INTERVAL '1 month'
                ) AS month_start
            )
            SELECT
                TO_CHAR(m.month_start, 'Mon') AS month,

                (
                    SELECT COUNT(*)
                    FROM leads l
                    WHERE l.created_at >= m.month_start
                      AND l.created_at < m.month_start + INTERVAL '1 month'
                ) AS leads,

                (
                    SELECT COUNT(*)
                    FROM leads l
                    WHERE LOWER(l.lead_stage) IN (
                        'converted',
                        'closed won',
                        'won'
                    )
                      AND l.created_at >= m.month_start
                      AND l.created_at < m.month_start + INTERVAL '1 month'
                ) AS converted,

                (
                    SELECT COUNT(*)
                    FROM staff_call_activities a
                    WHERE a.activity_date >= m.month_start::date
                      AND a.activity_date < (m.month_start + INTERVAL '1 month')::date
                ) AS calls,

                (
                    SELECT COUNT(*)
                    FROM follow_up_tasks t
                    WHERE t.created_at >= m.month_start
                      AND t.created_at < m.month_start + INTERVAL '1 month'
                ) AS follow_ups,

                0::numeric AS value

            FROM months m
            ORDER BY m.month_start
        `);

        res.json({
            conversionRate,
            taskCompletion,
            activitiesLogged: Number(summary.activities_logged),
            dealsWon: Number(summary.deals_won),
            monthlyHistory: monthlyResult.rows.map(row => ({
                month: row.month,
                leads: Number(row.leads),
                converted: Number(row.converted),
                calls: Number(row.calls),
                followUps: Number(row.follow_ups),
                value: Number(row.value)
            }))
        });
    } catch (error) {
        console.error('Performance error:', error);

        res.status(500).json({
            message: 'Failed to fetch performance'
        });
    }
};

module.exports = {
    getPerformance
};