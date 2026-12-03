/**
 * Admin approval of dealer commissions and payout requests.
 *
 * Commission: Pending -> Approved | Rejected, Approved -> Rejected
 * Payout:     Pending -> Approved | Rejected, Approved -> Paid | Rejected
 *
 * Every change locks the dealer row (as the dealer's payout request does), so
 * two people clicking at once cannot both act on the same balance.
 */
const pool = require('../config/db');
const auditLogsController = require('./auditLogsController');

const COMMISSION_STEPS = { Pending: ['Approved', 'Rejected'], Approved: ['Rejected'] };
const PAYOUT_STEPS = { Pending: ['Approved', 'Rejected'], Approved: ['Paid', 'Rejected'] };

class UserError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

/** Earned (approved or paid) commission minus payouts that are open or paid. */
async function dealerBalance(db, dealerId) {
    const { rows } = await db.query(
        `SELECT
            COALESCE((SELECT SUM(net_commission) FROM dealer_commissions
                       WHERE dealer_id = $1 AND status IN ('Approved', 'Paid')), 0)
          - COALESCE((SELECT SUM(amount) FROM payouts
                       WHERE dealer_id = $1
                         AND COALESCE(payout_status, 'Pending') IN ('Pending', 'Approved', 'Paid')), 0)
          AS balance`,
        [dealerId]
    );
    return Number(rows[0].balance) || 0;
}

/** Marks the oldest approved commissions Paid, as far as paid payouts cover them. */
async function settleCommissions(db, dealerId) {
    await db.query(
        `UPDATE dealer_commissions dc SET status = 'Paid', updated_at = NOW()
           FROM (
                SELECT id, SUM(net_commission) OVER (ORDER BY (status = 'Paid') DESC, created_at, id) AS running
                  FROM dealer_commissions
                 WHERE dealer_id = $1 AND status IN ('Approved', 'Paid')
           ) c
          WHERE dc.id = c.id AND dc.status = 'Approved'
            AND c.running <= (SELECT COALESCE(SUM(amount), 0) FROM payouts
                               WHERE dealer_id = $1 AND payout_status = 'Paid')`,
        [dealerId]
    );
}

/** Runs `work(client, row)` in a transaction with the row and its dealer locked. */
async function changeRow(req, res, { table, statusColumn, label, steps, work }) {
    const id = Number(req.params.id);
    const next = req.body.status;
    const client = await pool.connect();
    try {
        if (!Number.isInteger(id)) throw new UserError(400, 'Invalid id');
        await client.query('BEGIN');

        const found = await client.query(`SELECT dealer_id FROM ${table} WHERE id = $1`, [id]);
        if (!found.rowCount) throw new UserError(404, `${label} not found`);
        const dealerId = found.rows[0].dealer_id;
        if (!dealerId) throw new UserError(400, `This ${label.toLowerCase()} is not linked to a dealer`);

        await client.query('SELECT id FROM dealers WHERE id = $1 FOR UPDATE', [dealerId]);
        const { rows } = await client.query(`SELECT * FROM ${table} WHERE id = $1 FOR UPDATE`, [id]);
        const row = rows[0];
        const current = row?.[statusColumn] || 'Pending';
        if (!(steps[current] || []).includes(next)) {
            throw new UserError(409, `Cannot change from ${current} to ${next || 'an empty status'}`);
        }

        const updated = await work(client, row, next);
        await client.query('COMMIT');

        await auditLogsController.createAuditLog({
            user_id: req.user.id,
            user_name: req.user.email,
            action_type: 'UPDATE',
            module_name: `Dealer ${label}`,
            record_id: id,
            description: `${label} ${id}: ${current} -> ${next}`,
            ip_address: req.ip,
            user_agent: req.get('user-agent')
        });
        return res.json({ success: true, message: `${label} ${next.toLowerCase()}`, data: updated });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        if (error instanceof UserError) {
            return res.status(error.status).json({ success: false, message: error.message });
        }
        console.error(`${label} status error:`, error);
        return res.status(500).json({ success: false, message: `Failed to update ${label.toLowerCase()}` });
    } finally {
        client.release();
    }
}

exports.list = async (req, res) => {
    try {
        const commissions = await pool.query(
            `SELECT dc.id, dc.dealer_id, d.company_name AS dealer_name, dc.reference, dc.customer_name,
                    dc.base_amount, dc.commission_percent, dc.gross_commission, dc.tds_amount,
                    dc.net_commission, dc.status, dc.created_at
               FROM dealer_commissions dc
               JOIN dealers d ON d.id = dc.dealer_id
              ORDER BY (dc.status = 'Pending') DESC, dc.created_at DESC`
        );
        const payouts = await pool.query(
            `SELECT p.id, COALESCE(p.payout_id, 'PO-' || p.id) AS payout_id, p.dealer_id,
                    d.company_name AS dealer_name, p.amount, p.payment_method, p.notes,
                    p.payment_reference, COALESCE(p.payout_status, 'Pending') AS payout_status,
                    p.paid_at, p.created_at
               FROM payouts p
               JOIN dealers d ON d.id = p.dealer_id
              ORDER BY (COALESCE(p.payout_status, 'Pending') IN ('Pending', 'Approved')) DESC, p.created_at DESC`
        );
        res.json({ success: true, commissions: commissions.rows, payouts: payouts.rows });
    } catch (error) {
        console.error('Dealer approvals list error:', error);
        res.status(500).json({ success: false, message: 'Failed to load dealer approvals' });
    }
};

exports.setCommissionStatus = (req, res) =>
    changeRow(req, res, {
        table: 'dealer_commissions',
        statusColumn: 'status',
        label: 'Commission',
        steps: COMMISSION_STEPS,
        work: async (db, row, next) => {
            const updated = await db.query(
                'UPDATE dealer_commissions SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *',
                [row.id, next]
            );
            if (row.status === 'Approved' && (await dealerBalance(db, row.dealer_id)) < 0) {
                throw new UserError(409, 'The dealer has already requested this money. Reject the payout first.');
            }
            return updated.rows[0];
        }
    });

exports.setPayoutStatus = (req, res) =>
    changeRow(req, res, {
        table: 'payouts',
        statusColumn: 'payout_status',
        label: 'Payout',
        steps: PAYOUT_STEPS,
        work: async (db, row, next) => {
            const reference = String(req.body.reference ?? '').trim();
            if (next === 'Paid') {
                if (!reference) throw new UserError(400, 'Enter the bank or UPI reference number');
                const used = await db.query(
                    'SELECT 1 FROM payouts WHERE lower(payment_reference) = lower($1) AND id <> $2',
                    [reference, row.id]
                );
                if (used.rowCount) throw new UserError(409, 'That reference number is already used on another payout');
            }
            if (next !== 'Rejected' && (await dealerBalance(db, row.dealer_id)) < 0) {
                throw new UserError(409, 'This dealer does not have enough approved commission');
            }
            const paid = next === 'Paid';
            const updated = await db.query(
                `UPDATE payouts
                    SET payout_status = $2,
                        payment_reference = CASE WHEN $3::boolean THEN $4 ELSE payment_reference END,
                        transfer_status = CASE WHEN $3::boolean THEN 'Settled' ELSE 'Not Initiated' END,
                        paid_at = CASE WHEN $3::boolean THEN NOW() ELSE paid_at END,
                        payout_date = CASE WHEN $3::boolean THEN CURRENT_DATE ELSE payout_date END,
                        updated_at = NOW()
                  WHERE id = $1 RETURNING *`,
                [row.id, next, paid, reference]
            );
            if (paid) await settleCommissions(db, row.dealer_id);
            return updated.rows[0];
        }
    });

/** Older edit routes must not skip the steps above. */
exports.noStatusChange = (req, res, next) => {
    const blocked = ['status', 'payout_status', 'amount', 'dealer_id', 'payment_reference', 'transfer_status']
        .filter((f) => req.body?.[f] !== undefined);
    if (blocked.length) {
        return res.status(400).json({
            success: false,
            message: `Use the dealer approvals screen to change: ${blocked.join(', ')}`
        });
    }
    return next();
};

/** Only a commission that is still Pending may be edited or deleted. */
exports.pendingCommissionOnly = async (req, res, next) => {
    try {
        const { rows } = await pool.query('SELECT status FROM dealer_commissions WHERE id::text = $1', [req.params.id]);
        if (rows.length && rows[0].status !== 'Pending') {
            return res.status(409).json({ success: false, message: `A commission that is ${rows[0].status} cannot be changed` });
        }
        return next();
    } catch (error) {
        return next(error);
    }
};

/** New commissions and payouts always start as Pending. */
exports.startPending = (req, res, next) => {
    if (req.body) {
        req.body.status = 'Pending';
        req.body.payout_status = 'Pending';
        req.body.transfer_status = 'Not Initiated';
    }
    return next();
};
