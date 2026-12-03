const pool = require('../config/db');


// =====================================================
// STAFF PERFORMANCE
// =====================================================

const getStaffPerformance = async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT

                u.id AS staff_id,

                u.full_name AS staff_name,

                COUNT(DISTINCT cl.id) AS total_calls,

                COUNT(DISTINCT l.id) AS total_leads,

                COUNT(
                    DISTINCT CASE
                        WHEN LOWER(l.lead_stage) = 'closed'
                        THEN l.id
                    END
                ) AS total_closures

            FROM users u

            LEFT JOIN leads l
                ON l.assigned_staff_id = u.id

            LEFT JOIN call_logs cl
                ON cl.lead_id = l.id

            GROUP BY
                u.id,
                u.full_name

            ORDER BY total_calls DESC

        `);

        res.status(200).json({

            message:
                'Staff performance fetched successfully',

            data:
                result.rows

        });

    } catch (error) {

        console.error(
            'Staff performance error:',
            error
        );

        res.status(500).json({

            message:
                'Failed to fetch staff performance',

            error:
                error.message

        });

    }

};


// =====================================================
// STAFF CALLS
// =====================================================

const getStaffCalls = async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT

                u.id AS staff_id,

                u.full_name AS staff_name,

                COUNT(cl.id) AS total_calls,

                COALESCE(
                    SUM(cl.duration_seconds),
                    0
                ) AS total_call_duration

            FROM users u

            LEFT JOIN leads l
                ON l.assigned_staff_id = u.id

            LEFT JOIN call_logs cl
                ON cl.lead_id = l.id

            GROUP BY
                u.id,
                u.full_name

            ORDER BY total_calls DESC

        `);

        res.status(200).json({

            message:
                'Staff calls fetched successfully',

            data:
                result.rows

        });

    } catch (error) {

        console.error(
            'Staff calls error:',
            error
        );

        res.status(500).json({

            message:
                'Failed to fetch staff calls',

            error:
                error.message

        });

    }

};


// =====================================================
// STAFF CLOSURES
// =====================================================

const getStaffClosures = async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT

                u.id AS staff_id,

                u.full_name AS staff_name,

                COUNT(l.id) AS total_closures

            FROM users u

            LEFT JOIN leads l
                ON l.assigned_staff_id = u.id

                AND LOWER(l.lead_stage) = 'closed'

            GROUP BY
                u.id,
                u.full_name

            ORDER BY total_closures DESC

        `);

        res.status(200).json({

            message:
                'Staff closures fetched successfully',

            data:
                result.rows

        });

    } catch (error) {

        console.error(
            'Staff closures error:',
            error
        );

        res.status(500).json({

            message:
                'Failed to fetch staff closures',

            error:
                error.message

        });

    }

};


// =====================================================
// EXPORT ALL FUNCTIONS
// =====================================================

module.exports = {

    getStaffPerformance,

    getStaffCalls,

    getStaffClosures

};