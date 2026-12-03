const pool = require('../config/db');

const BRANCHES = [
    'Chennai HQ',
    'Coimbatore',
    'Madurai',
    'Bengaluru',
    'Hyderabad',
    'Kochi'
];

const FOLLOWUP_TYPES = [
    'Phone Call',
    'WhatsApp',
    'Email',
    'Meeting',
    'Site Visit',
    'Other'
];

const STATUSES = [
    'Pending',
    'Scheduled',
    'In Progress',
    'Completed',
    'Overdue',
    'Cancelled'
];

const PRIORITIES = ['High', 'Medium', 'Low'];

const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);


// --------------------------------------------------
// DROPDOWN DATA
// --------------------------------------------------

exports.getDropdowns = async (req, res) => {
    const result = await pool.query(`
        SELECT id, full_name
        FROM staff
        WHERE is_active = true
        ORDER BY full_name ASC
    `);

    res.json({
        success: true,
        branches: BRANCHES,
        staff: result.rows,
        followupTypes: FOLLOWUP_TYPES,
        statuses: STATUSES,
        priorities: PRIORITIES
    });
};


// --------------------------------------------------
// DASHBOARD COUNTS
// --------------------------------------------------

exports.getDashboard = async (req, res) => {
    const result = await pool.query(`
        SELECT
            COUNT(*)::int AS total_followups,

            COUNT(*) FILTER (
                WHERE next_followup_date = CURRENT_DATE
                AND status NOT IN ('Completed', 'Cancelled')
            )::int AS today_followups,

            COUNT(*) FILTER (
                WHERE next_followup_date > CURRENT_DATE
                AND status NOT IN ('Completed', 'Cancelled')
            )::int AS upcoming_followups,

            COUNT(*) FILTER (
                WHERE next_followup_date < CURRENT_DATE
                AND status NOT IN ('Completed', 'Cancelled')
            )::int AS overdue_followups,

            COUNT(*) FILTER (
                WHERE status = 'Completed'
            )::int AS completed_followups,

            COUNT(*) FILTER (
                WHERE status NOT IN ('Completed', 'Cancelled')
                AND next_followup_date >= CURRENT_DATE
            )::int AS pending_followups

        FROM customer_followups
    `);

    res.json({
        success: true,
        dashboard: result.rows[0]
    });
};


// --------------------------------------------------
// COMMON LIST QUERY
// --------------------------------------------------

const getListQuery = (req) => {
    const {
        tab,
        search,
        status,
        type,
        priority,
        branch,
        staff_id,
        date_from,
        date_to
    } = req.query;

    const conditions = [];
    const values = [];

    const addCondition = (condition, value) => {
        values.push(value);
        conditions.push(condition.replace('?', `$${values.length}`));
    };

    // Search customer, company, contact, staff and remarks.
    if (search && search.trim()) {
        values.push(`%${search.trim()}%`);
        const p = `$${values.length}`;

        conditions.push(`
            (
                cf.customer_name ILIKE ${p}
                OR COALESCE(cf.company, '') ILIKE ${p}
                OR cf.contact_number ILIKE ${p}
                OR COALESCE(cf.remarks, '') ILIKE ${p}
                OR COALESCE(s.full_name, '') ILIKE ${p}
                OR cf.id::text ILIKE ${p}
            )
        `);
    }

    // Status filter. Overdue is calculated from date.
    if (status && status !== 'All statuses') {
        if (status === 'Overdue') {
            conditions.push(`
                cf.next_followup_date < CURRENT_DATE
                AND cf.status NOT IN ('Completed', 'Cancelled')
            `);
        } else {
            addCondition('cf.status = ?', status);
        }
    }

    if (type && type !== 'All types') {
        addCondition('cf.followup_type = ?', type);
    }

    if (priority && priority !== 'All priorities') {
        addCondition('cf.priority = ?', priority);
    }

    if (branch && branch !== 'All branches') {
        addCondition('cf.branch = ?', branch);
    }

    if (staff_id && staff_id !== 'All staff') {
        addCondition('cf.assigned_staff_id = ?', staff_id);
    }

    if (date_from) {
        addCondition('cf.next_followup_date >= ?::date', date_from);
    }

    if (date_to) {
        addCondition('cf.next_followup_date <= ?::date', date_to);
    }

    // Tabs
    if (tab === 'today') {
        conditions.push(`
            cf.next_followup_date = CURRENT_DATE
            AND cf.status NOT IN ('Completed', 'Cancelled')
        `);
    } else if (tab === 'upcoming') {
        conditions.push(`
            cf.next_followup_date > CURRENT_DATE
            AND cf.status NOT IN ('Completed', 'Cancelled')
        `);
    } else if (tab === 'overdue') {
        conditions.push(`
            cf.next_followup_date < CURRENT_DATE
            AND cf.status NOT IN ('Completed', 'Cancelled')
        `);
    } else if (tab === 'completed') {
        conditions.push(`cf.status = 'Completed'`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    return { where, values };
};


// --------------------------------------------------
// GET ALL FOLLOW-UPS / FILTERS / TABS
// --------------------------------------------------

exports.getFollowups = async (req, res) => {
    const { where, values } = getListQuery(req);

    const result = await pool.query(`
        SELECT
            cf.id,
            cf.customer_name,
            cf.company,
            cf.contact_number,
            cf.email,
            cf.city,
            cf.branch,

            cf.assigned_staff_id,
            s.full_name AS assigned_staff,

            cf.followup_type,
            cf.last_contact_date,
            cf.next_followup_date,
            cf.next_followup_time,

            CASE
                WHEN cf.next_followup_date < CURRENT_DATE
                AND cf.status NOT IN ('Completed', 'Cancelled')
                THEN 'Overdue'
                ELSE cf.status
            END AS status,

            cf.priority,
            cf.deal_value,
            cf.remarks,
            cf.created_at,
            cf.updated_at

        FROM customer_followups cf
        LEFT JOIN staff s
            ON s.id = cf.assigned_staff_id

        ${where}

        ORDER BY
            cf.next_followup_date ASC,
            cf.next_followup_time ASC NULLS LAST,
            cf.id DESC
    `, values);

    res.json({
        success: true,
        count: result.rows.length,
        followups: result.rows
    });
};


// --------------------------------------------------
// CREATE FOLLOW-UP
// --------------------------------------------------

exports.createFollowup = async (req, res) => {
    const {
        customer_name,
        company,
        contact_number,
        email,
        city,
        branch,
        assigned_staff_id,
        followup_type,
        last_contact_date,
        next_followup_date,
        next_followup_time,
        status,
        priority,
        deal_value,
        remarks
    } = req.body;

    if (!customer_name || !contact_number || !branch ||
        !followup_type || !next_followup_date) {
        return res.status(400).json({
            success: false,
            message: 'Customer name, contact number, branch, follow-up type and next follow-up date are required'
        });
    }

    if (!BRANCHES.includes(branch)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid branch'
        });
    }

    if (!FOLLOWUP_TYPES.includes(followup_type)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid follow-up type'
        });
    }

    if (status && !STATUSES.includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid status'
        });
    }

    if (status === 'Overdue') {
        return res.status(400).json({
            success: false,
            message: 'Overdue is calculated automatically from the follow-up date'
        });
    }

    if (priority && !PRIORITIES.includes(priority)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid priority'
        });
    }

    if (assigned_staff_id) {
        const staffResult = await pool.query(
            `SELECT id FROM staff WHERE id = $1 AND is_active = true`,
            [assigned_staff_id]
        );

        if (staffResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Selected staff is not active or does not exist'
            });
        }
    }

    const result = await pool.query(`
        INSERT INTO customer_followups (
            customer_name,
            company,
            contact_number,
            email,
            city,
            branch,
            assigned_staff_id,
            followup_type,
            last_contact_date,
            next_followup_date,
            next_followup_time,
            status,
            priority,
            deal_value,
            remarks
        )
        VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15
        )
        RETURNING *
    `, [
        customer_name.trim(),
        company || null,
        contact_number.trim(),
        email || null,
        city || null,
        branch,
        assigned_staff_id || null,
        followup_type,
        last_contact_date || null,
        next_followup_date,
        next_followup_time || null,
        status || 'Scheduled',
        priority || 'Medium',
        deal_value || 0,
        remarks || null
    ]);

    res.status(201).json({
        success: true,
        message: 'Follow-up created successfully',
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// VIEW SINGLE FOLLOW-UP
// --------------------------------------------------

exports.getFollowupById = async (req, res) => {
    const { id } = req.params;

    const result = await pool.query(`
        SELECT
            cf.*,
            s.full_name AS assigned_staff,

            CASE
                WHEN cf.next_followup_date < CURRENT_DATE
                AND cf.status NOT IN ('Completed', 'Cancelled')
                THEN 'Overdue'
                ELSE cf.status
            END AS display_status

        FROM customer_followups cf
        LEFT JOIN staff s
            ON s.id = cf.assigned_staff_id
        WHERE cf.id = $1
    `, [id]);

    if (result.rows.length === 0) {
        return res.status(404).json({
            success: false,
            message: 'Follow-up not found'
        });
    }

    res.json({
        success: true,
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// EDIT FOLLOW-UP
// --------------------------------------------------

exports.updateFollowup = async (req, res) => {
    const { id } = req.params;

    const allowedFields = [
        'customer_name',
        'company',
        'contact_number',
        'email',
        'city',
        'branch',
        'assigned_staff_id',
        'followup_type',
        'last_contact_date',
        'next_followup_date',
        'next_followup_time',
        'status',
        'priority',
        'deal_value',
        'remarks'
    ];

    const updates = [];
    const values = [];

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
            const value = req.body[field] === '' ? null : req.body[field];

            if (field === 'branch' && !BRANCHES.includes(value)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid branch'
                });
            }

            if (field === 'followup_type' && !FOLLOWUP_TYPES.includes(value)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid follow-up type'
                });
            }

            if (field === 'status' &&
                (!STATUSES.includes(value) || value === 'Overdue')) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid status'
                });
            }

            if (field === 'priority' && !PRIORITIES.includes(value)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid priority'
                });
            }

            values.push(value);
            updates.push(`${field} = $${values.length}`);
        }
    }

    if (updates.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'No fields provided for update'
        });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const result = await pool.query(`
        UPDATE customer_followups
        SET ${updates.join(', ')}
        WHERE id = $${values.length}
        RETURNING *
    `, values);

    if (result.rows.length === 0) {
        return res.status(404).json({
            success: false,
            message: 'Follow-up not found'
        });
    }

    res.json({
        success: true,
        message: 'Follow-up updated successfully',
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// RESCHEDULE FOLLOW-UP
// --------------------------------------------------

exports.rescheduleFollowup = async (req, res) => {
    const { id } = req.params;
    const { next_followup_date, next_followup_time } = req.body;

    if (!next_followup_date) {
        return res.status(400).json({
            success: false,
            message: 'Next follow-up date is required'
        });
    }

    const result = await pool.query(`
        UPDATE customer_followups
        SET
            next_followup_date = $1,
            next_followup_time = $2,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING *
    `, [
        next_followup_date,
        next_followup_time || null,
        id
    ]);

    if (!result.rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Follow-up not found'
        });
    }

    res.json({
        success: true,
        message: 'Follow-up rescheduled successfully',
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// ASSIGN STAFF
// --------------------------------------------------

exports.assignStaff = async (req, res) => {
    const { id } = req.params;
    const { assigned_staff_id } = req.body;

    if (!assigned_staff_id) {
        return res.status(400).json({
            success: false,
            message: 'Assigned staff is required'
        });
    }

    const staffResult = await pool.query(`
        SELECT id
        FROM staff
        WHERE id = $1 AND is_active = true
    `, [assigned_staff_id]);

    if (!staffResult.rows.length) {
        return res.status(400).json({
            success: false,
            message: 'Selected staff is not active or does not exist'
        });
    }

    const result = await pool.query(`
        UPDATE customer_followups
        SET
            assigned_staff_id = $1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
    `, [assigned_staff_id, id]);

    if (!result.rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Follow-up not found'
        });
    }

    res.json({
        success: true,
        message: 'Staff assigned successfully',
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// ADD NOTE
// --------------------------------------------------

exports.addNote = async (req, res) => {
    const { id } = req.params;
    const { note } = req.body;

    if (!note || !note.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Note is required'
        });
    }

    const result = await pool.query(`
        UPDATE customer_followups
        SET
            remarks = CASE
                WHEN remarks IS NULL OR remarks = ''
                THEN $1
                ELSE remarks || E'\\n' || $1
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
    `, [note.trim(), id]);

    if (!result.rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Follow-up not found'
        });
    }

    res.json({
        success: true,
        message: 'Note added successfully',
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// MARK COMPLETE
// --------------------------------------------------

exports.completeFollowup = async (req, res) => {
    const { id } = req.params;

    const result = await pool.query(`
        UPDATE customer_followups
        SET
            status = 'Completed',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING *
    `, [id]);

    if (!result.rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Follow-up not found'
        });
    }

    res.json({
        success: true,
        message: 'Follow-up completed successfully',
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// CANCEL FOLLOW-UP
// --------------------------------------------------

exports.cancelFollowup = async (req, res) => {
    const { id } = req.params;

    const result = await pool.query(`
        UPDATE customer_followups
        SET
            status = 'Cancelled',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING *
    `, [id]);

    if (!result.rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Follow-up cancelled or not found'
        });
    }

    res.json({
        success: true,
        message: 'Follow-up cancelled successfully',
        followup: result.rows[0]
    });
};


// --------------------------------------------------
// REMINDERS
// --------------------------------------------------

exports.getReminders = async (req, res) => {
    const result = await pool.query(`
        SELECT
            cf.id,
            cf.customer_name,
            cf.company,
            cf.followup_type,
            cf.next_followup_date,
            cf.next_followup_time,
            cf.priority,
            cf.remarks,
            s.full_name AS assigned_staff,

            CASE
                WHEN cf.next_followup_date < CURRENT_DATE
                    THEN 'Overdue'
                WHEN cf.next_followup_date = CURRENT_DATE
                    THEN 'Due Today'
                ELSE 'Upcoming'
            END AS reminder_group

        FROM customer_followups cf
        LEFT JOIN staff s
            ON s.id = cf.assigned_staff_id

        WHERE
            cf.status NOT IN ('Completed', 'Cancelled')

        ORDER BY
            cf.next_followup_date ASC,
            cf.next_followup_time ASC NULLS LAST
    `);

    const reminders = {
        due_today: [],
        upcoming: [],
        overdue: []
    };

    for (const row of result.rows) {
        if (row.reminder_group === 'Due Today') {
            reminders.due_today.push(row);
        } else if (row.reminder_group === 'Upcoming') {
            reminders.upcoming.push(row);
        } else {
            reminders.overdue.push(row);
        }
    }

    res.json({
        success: true,
        reminders
    });
};


// --------------------------------------------------
// EXPORT CSV
// --------------------------------------------------

exports.exportFollowups = async (req, res) => {
    const { where, values } = getListQuery(req);

    const result = await pool.query(`
        SELECT
            cf.customer_name,
            cf.company,
            cf.contact_number,
            s.full_name AS assigned_staff,
            cf.branch,
            cf.followup_type,
            cf.last_contact_date,
            cf.next_followup_date,
            cf.next_followup_time,

            CASE
                WHEN cf.next_followup_date < CURRENT_DATE
                AND cf.status NOT IN ('Completed', 'Cancelled')
                THEN 'Overdue'
                ELSE cf.status
            END AS status,

            cf.priority,
            cf.remarks

        FROM customer_followups cf
        LEFT JOIN staff s
            ON s.id = cf.assigned_staff_id

        ${where}

        ORDER BY cf.next_followup_date ASC
    `, values);

    const headers = [
        'Customer',
        'Company',
        'Contact',
        'Assigned Staff',
        'Branch',
        'Type',
        'Last Contact',
        'Next Follow-up Date',
        'Next Follow-up Time',
        'Status',
        'Priority',
        'Remarks'
    ];

    const escapeCsv = (value) => {
        if (value === null || value === undefined) return '""';
        return `"${String(value).replace(/"/g, '""')}"`;
    };

    const csvRows = [
        headers.map(escapeCsv).join(','),
        ...result.rows.map(row => [
            row.customer_name,
            row.company,
            row.contact_number,
            row.assigned_staff,
            row.branch,
            row.followup_type,
            row.last_contact_date,
            row.next_followup_date,
            row.next_followup_time,
            row.status,
            row.priority,
            row.remarks
        ].map(escapeCsv).join(','))
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
        'Content-Disposition',
        'attachment; filename="customer-followups.csv"'
    );

    res.send('\uFEFF' + csvRows.join('\n'));
};