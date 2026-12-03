const db = require('../config/db');

// GET STAFF SETTINGS
const getStaffSettings = async (req, res) => {
    try {
        // Logged-in staff code அல்லது ID இருந்தால் அதைப் பயன்படுத்தலாம்.
        const staffCode = req.user?.staff_code;
        const staffId = req.user?.staff_id || req.user?.id;

        let result;

        if (staffCode) {
            result = await db.query(
                `SELECT
                    full_name,
                    email,
                    phone,
                    staff_code,
                    designation,
                    department,
                    joining_date,
                    is_active
                 FROM staff
                 WHERE staff_code = $1
                 LIMIT 1`,
                [staffCode]
            );
        } else if (staffId) {
            result = await db.query(
                `SELECT
                    full_name,
                    email,
                    phone,
                    staff_code,
                    designation,
                    department,
                    joining_date,
                    is_active
                 FROM staff
                 WHERE id = $1
                 LIMIT 1`,
                [staffId]
            );
        } else {
            return res.status(401).json({
                success: false,
                message: 'Logged-in staff ID or staff code not found'
            });
        }

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Staff not found'
            });
        }

        const staff = result.rows[0];

        res.json({
            success: true,
            staff: {
                name: staff.full_name,
                email: staff.email,
                phone: staff.phone,
                staffCode: staff.staff_code,
                designation: staff.designation,
                branch: staff.department,
                joined: staff.joining_date,
                status: staff.is_active ? 'Active' : 'Inactive'
            }
        });
    } catch (error) {
        console.error('Get staff settings error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch staff settings'
        });
    }
};

module.exports = {
    getStaffSettings
};