
const db = require('../config/db');

// GET /api/staff/attendance?month=2026-08
const getAttendance = async (req, res) => {
    try {
        const month = req.query.month || new Date().toISOString().slice(0, 7);

        if (!/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({
                message: 'Month must be in YYYY-MM format'
            });
        }

        const result = await db.query(
            `SELECT
                attendance_date,
                status
             FROM attendance
             WHERE attendance_date >= $1::date
               AND attendance_date < ($1::date + INTERVAL '1 month')
             ORDER BY attendance_date DESC`,
            [`${month}-01`]
        );

        const summaryResult = await db.query(
            `SELECT
                COUNT(*) FILTER (WHERE status = 'Present') AS present,
                COUNT(*) FILTER (WHERE status = 'Half Day') AS half_days,
                COUNT(*) FILTER (WHERE status = 'Leave') AS leaves
             FROM attendance
             WHERE attendance_date >= $1::date
               AND attendance_date < ($1::date + INTERVAL '1 month')`,
            [`${month}-01`]
        );

        res.json({
            month,
            summary: {
                present: Number(summaryResult.rows[0].present),
                halfDays: Number(summaryResult.rows[0].half_days),
                leaves: Number(summaryResult.rows[0].leaves)
            },
            attendance: result.rows
        });
    } catch (error) {
        console.error('Get attendance error:', error.message);
        res.status(500).json({ message: 'Failed to fetch attendance' });
    }
};

// POST /api/staff/attendance
// Body: { "staff_id": 1, "attendance_date": "2026-08-26", "status": "Present" }
const markAttendance = async (req, res) => {
    try {
        const { staff_id, attendance_date, status } = req.body;
        const allowedStatuses = [
            'Present',
            'Half Day',
            'Leave',
            'Week Off'
        ];

        if (!staff_id || !attendance_date || !status) {
            return res.status(400).json({
                message: 'staff_id, attendance_date and status are required'
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid attendance status'
            });
        }

        const result = await db.query(
            `INSERT INTO attendance (staff_id, attendance_date, status)
             VALUES ($1, $2, $3)
             RETURNING id, staff_id, attendance_date, status, created_at`,
            [staff_id, attendance_date, status]
        );

        res.status(201).json({
            message: 'Attendance saved successfully',
            attendance: result.rows[0]
        });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Attendance already exists for this staff member and date'
            });
        }

        console.error('Mark attendance error:', error.message);
        res.status(500).json({ message: 'Failed to save attendance' });
    }
};

module.exports = {
    getAttendance,
    markAttendance
};
