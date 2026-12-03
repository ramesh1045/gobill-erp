const db = require('../config/db');

const validStages = ['Negotiation', 'Closed Won', 'Closed Lost'];

const getDeals = async (req, res) => {
    try {
        const {
            search = '',
            stage = 'All',
            period = 'This month'
        } = req.query;

        const conditions = [];
        const values = [];
        let index = 1;

        if (search.trim()) {
            conditions.push(`(
                company ILIKE $${index}
                OR contact_name ILIKE $${index}
                OR remarks ILIKE $${index}
                OR lead_code ILIKE $${index}
            )`);
            values.push(`%${search.trim()}%`);
            index++;
        }

        if (stage !== 'All') {
            if (!validStages.includes(stage)) {
                return res.status(400).json({
                    message: 'Invalid stage'
                });
            }

            conditions.push(`stage = $${index}`);
            values.push(stage);
            index++;
        }

        let dateCondition = '';

        if (period === 'Today') {
            dateCondition = `updated_at::date = CURRENT_DATE`;
        } else if (period === 'This week') {
            dateCondition = `updated_at >= date_trunc('week', CURRENT_DATE)`;
        } else if (period === 'This month') {
            dateCondition = `updated_at >= date_trunc('month', CURRENT_DATE)`;
        } else if (period === 'This quarter') {
            dateCondition = `updated_at >= date_trunc('quarter', CURRENT_DATE)`;
        } else if (period === 'This year') {
            dateCondition = `updated_at >= date_trunc('year', CURRENT_DATE)`;
        } else if (period !== 'All time') {
            return res.status(400).json({
                message: 'Invalid period'
            });
        }

        if (dateCondition) {
            conditions.push(dateCondition);
        }

        const where = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        const result = await db.query(`
            SELECT
                id,
                lead_code,
                contact_name,
                company,
                mobile,
                email,
                stage,
                deal_value,
                next_follow_up,
                remarks,
                created_at,
                updated_at
            FROM staff_leads
            ${where}
            ORDER BY updated_at DESC NULLS LAST, id DESC
        `, values);

        const totalsResult = await db.query(`
            SELECT
                COALESCE(SUM(deal_value) FILTER (
                    WHERE stage = 'Negotiation'
                ), 0) AS negotiation_total,

                COALESCE(SUM(deal_value) FILTER (
                    WHERE stage = 'Closed Won'
                ), 0) AS won_total,

                COALESCE(SUM(deal_value) FILTER (
                    WHERE stage = 'Closed Lost'
                ), 0) AS lost_total
            FROM staff_leads
            ${where}
        `, values);

        res.json({
            success: true,
            totals: {
                negotiation: Number(totalsResult.rows[0].negotiation_total),
                closedWon: Number(totalsResult.rows[0].won_total),
                closedLost: Number(totalsResult.rows[0].lost_total)
            },
            deals: result.rows
        });
    } catch (error) {
        console.error('Get deals error:', error.message);
        res.status(500).json({
            message: 'Failed to fetch deals'
        });
    }
};

const updateDealStage = async (req, res) => {
    try {
        const { id } = req.params;
        const { stage } = req.body;

        if (!validStages.includes(stage)) {
            return res.status(400).json({
                message: 'Stage must be Negotiation, Closed Won, or Closed Lost'
            });
        }

        const result = await db.query(`
            UPDATE staff_leads
            SET stage = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING
                id,
                lead_code,
                contact_name,
                company,
                deal_value,
                stage,
                remarks,
                updated_at
        `, [stage, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Deal not found'
            });
        }

        res.json({
            success: true,
            message: 'Deal stage updated successfully',
            deal: result.rows[0]
        });
    } catch (error) {
        console.error('Update deal stage error:', error.message);
        res.status(500).json({
            message: 'Failed to update deal stage'
        });
    }
};

module.exports = {
    getDeals,
    updateDealStage
};