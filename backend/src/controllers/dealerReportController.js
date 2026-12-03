const pool = require('../config/db');

exports.getCommissionLedger = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT

                dct.id,

                dct.dealer_id,

                dct.reference_type,

                dct.reference_id,

                dct.commission_amount,

                dct.tds_amount,

                dct.net_amount,

                dct.status,

                dct.created_at

            FROM dealer_commission_transactions dct

            ORDER BY
                dct.created_at DESC
        `);


        res.json({

            message:
                'Dealer commission ledger fetched successfully',

            ledger:
                result.rows

        });

    } catch (err) {

        console.error(
            'Commission ledger error:',
            err
        );

        res.status(500).json({

            message:
                'Failed to fetch commission ledger',

            error:
                err.message

        });

    }

};

exports.getPendingPayouts = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT

                id,

                dealer_id,

                amount,

                payout_status,

                payment_reference,

                created_at

            FROM dealer_payouts

            WHERE payout_status = 'Pending'

            ORDER BY created_at DESC
        `);


        res.json({

            message:
                'Pending payouts fetched successfully',

            payouts:
                result.rows

        });

    } catch (err) {

        console.error(
            'Pending payout error:',
            err
        );

        res.status(500).json({

            message:
                'Failed to fetch pending payouts',

            error:
                err.message

        });

    }

};

exports.getPaidPayouts = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT

                id,

                dealer_id,

                amount,

                payout_status,

                payment_reference,

                paid_at,

                created_at

            FROM dealer_payouts

            WHERE payout_status = 'Paid'

            ORDER BY paid_at DESC
        `);


        res.json({

            message:
                'Paid payouts fetched successfully',

            payouts:
                result.rows

        });

    } catch (err) {

        console.error(
            'Paid payout error:',
            err
        );

        res.status(500).json({

            message:
                'Failed to fetch paid payouts',

            error:
                err.message

        });

    }

};

exports.getDealerCommissionSummary = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT

                COUNT(*) AS total_transactions,

                COALESCE(
                    SUM(commission_amount),
                    0
                ) AS total_commission,

                COALESCE(
                    SUM(tds_amount),
                    0
                ) AS total_tds,

                COALESCE(
                    SUM(net_amount),
                    0
                ) AS total_net_commission,

                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'Pending'
                            THEN net_amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS pending_amount,

                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'Paid'
                            THEN net_amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS paid_amount

            FROM dealer_commission_transactions
        `);


        res.json({

            message:
                'Dealer commission summary fetched successfully',

            summary:
                result.rows[0]

        });

    } catch (err) {

        console.error(
            'Dealer summary error:',
            err
        );

        res.status(500).json({

            message:
                'Failed to fetch dealer summary',

            error:
                err.message

        });

    }

};