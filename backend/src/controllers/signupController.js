/**
 * Admin review of public sign-ups (POST /api/auth/register). A sign-up is a
 * users row with role User and status Pending; it cannot sign in until approved.
 */
const pool = require('../config/db');
const auditLogsController = require('./auditLogsController');

const DECISIONS = ['Active', 'Rejected'];

exports.list = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, full_name, email, created_at FROM users
              WHERE role = 'User' AND status = 'Pending' ORDER BY created_at`
        );
        res.json({ success: true, signups: rows });
    } catch (error) {
        console.error('List sign-ups error:', error);
        res.status(500).json({ success: false, message: 'Failed to load sign-ups' });
    }
};

exports.decide = async (req, res) => {
    const { status } = req.body ?? {};
    if (!DECISIONS.includes(status)) {
        return res.status(400).json({ success: false, message: `Status must be one of: ${DECISIONS.join(', ')}` });
    }
    try {
        const { rows } = await pool.query(
            `UPDATE users SET status = $2, is_active = $3
              WHERE id::text = $1 AND role = 'User' AND status = 'Pending'
              RETURNING id, full_name, email, status`,
            [req.params.id, status, status === 'Active']
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Pending sign-up not found' });

        await auditLogsController.createAuditLog({
            user_id: req.user.id,
            user_name: req.user.email,
            action_type: 'UPDATE',
            module_name: 'Sign-ups',
            record_id: rows[0].id,
            description: `Sign-up ${rows[0].email}: ${status === 'Active' ? 'approved' : 'rejected'}`,
            ip_address: req.ip,
            user_agent: req.get('user-agent')
        });
        return res.json({ success: true, message: status === 'Active' ? 'Account approved' : 'Account rejected', data: rows[0] });
    } catch (error) {
        console.error('Sign-up decision error:', error);
        return res.status(500).json({ success: false, message: 'Failed to update sign-up' });
    }
};
