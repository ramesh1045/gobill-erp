const pool = require('../config/db');


// ======================================================
// GET BANK DETAILS PAGE
// ======================================================

const getBankDetails = async (req, res) => {

    try {

        const { referrerId } = req.params;


        if (!referrerId) {

            return res.status(400).json({
                success: false,
                message: 'referrerId is required'
            });

        }


        // ==================================================
        // REFERRAL PROFILE
        // ==================================================

        const profileResult = await pool.query(
            `
            SELECT
                id,
                referral_code,
                full_name,
                email
            FROM referral_profiles
            WHERE id = $1
            `,
            [referrerId]
        );


        if (profileResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Referral profile not found'
            });

        }


        const profile = profileResult.rows[0];


        // ==================================================
        // BANK DETAILS
        // ==================================================

        const bankResult = await pool.query(
            `
            SELECT
                id,
                referrer_id,
                account_holder_name,
                bank_name,
                account_number,
                ifsc,
                branch,
                upi_id,
                verification_status,
                payout_method,
                registered_to,
                kyc_status,
                payout_readiness,
                created_at,
                updated_at
            FROM referral_bank_details
            WHERE referrer_id = $1
            ORDER BY id DESC
            LIMIT 1
            `,
            [referrerId]
        );


        // ==================================================
        // PAYOUT SUMMARY
        // ==================================================

        const summaryResult = await pool.query(
            `
            SELECT

                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(status) = 'pending'
                            THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS pending_payout,

                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(status) = 'paid'
                            THEN amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS total_settled

            FROM referral_payouts
            WHERE referrer_id = $1
            `,
            [referrerId]
        );


        const summary = summaryResult.rows[0];


        // ==================================================
        // PAYOUT HISTORY
        // ==================================================

        const payoutResult = await pool.query(
            `
            SELECT
                id,
                payout_reference,
                amount,
                requested_at,
                processed_at,
                method,
                reference,
                status
            FROM referral_payouts
            WHERE referrer_id = $1
            ORDER BY requested_at DESC, id DESC
            `,
            [referrerId]
        );


        // ==================================================
        // BANK DATA
        // ==================================================

        const bank =
            bankResult.rows.length > 0
                ? bankResult.rows[0]
                : null;


        // ==================================================
        // RESPONSE
        // ==================================================

        return res.status(200).json({

            success: true,

            message:
                'Referral bank details fetched successfully',


            profile: {

                referralId:
                    profile.id,

                fullName:
                    profile.full_name,

                referralCode:
                    profile.referral_code,

                email:
                    profile.email

            },


            summary: {

                kycStatus:
                    bank
                        ? bank.kyc_status
                        : 'Pending',

                payoutReadiness:
                    bank
                        ? bank.payout_readiness
                        : 'Not Ready',

                pendingPayout:
                    Number(summary.pending_payout),

                totalSettled:
                    Number(summary.total_settled)

            },


            bankAccount: bank
                ? {

                    id:
                        bank.id,

                    accountHolderName:
                        bank.account_holder_name,

                    bankName:
                        bank.bank_name,

                    accountNumber:
                        bank.account_number,

                    ifsc:
                        bank.ifsc,

                    branch:
                        bank.branch,

                    upiId:
                        bank.upi_id,

                    verificationStatus:
                        bank.verification_status,

                    payoutMethod:
                        bank.payout_method,

                    registeredTo:
                        bank.registered_to

                }
                : null,


            payoutHistory:
                payoutResult.rows.map(row => ({

                    id:
                        row.id,

                    payout:
                        row.payout_reference,

                    amount:
                        Number(row.amount),

                    requested:
                        row.requested_at,

                    processed:
                        row.processed_at,

                    method:
                        row.method,

                    reference:
                        row.reference,

                    status:
                        row.status

                }))

        });

    } catch (error) {

        console.error(
            'Get referral bank details error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Server error'

        });

    }

};


// ======================================================
// ADD / UPDATE BANK DETAILS
// ======================================================

const updateBankDetails = async (req, res) => {

    try {

        const { referrerId } = req.params;


        const {
            accountHolderName,
            bankName,
            accountNumber,
            ifsc,
            branch,
            upiId,
            verificationStatus,
            payoutMethod,
            registeredTo,
            kycStatus,
            payoutReadiness
        } = req.body;


        // ==================================================
        // REQUIRED FIELDS
        // ==================================================

        if (!accountHolderName) {

            return res.status(400).json({
                success: false,
                message: 'Account holder name is required'
            });

        }


        if (!bankName) {

            return res.status(400).json({
                success: false,
                message: 'Bank name is required'
            });

        }


        if (!accountNumber) {

            return res.status(400).json({
                success: false,
                message: 'Account number is required'
            });

        }


        if (!ifsc) {

            return res.status(400).json({
                success: false,
                message: 'IFSC is required'
            });

        }


        if (!branch) {

            return res.status(400).json({
                success: false,
                message: 'Branch is required'
            });

        }


        if (!upiId) {

            return res.status(400).json({
                success: false,
                message: 'UPI ID is required'
            });

        }


        // ==================================================
        // CHECK REFERRAL PROFILE
        // ==================================================

        const profileResult = await pool.query(
            `
            SELECT
                id,
                full_name,
                referral_code
            FROM referral_profiles
            WHERE id = $1
            `,
            [referrerId]
        );


        if (profileResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Referral profile not found'
            });

        }


        const profile = profileResult.rows[0];


        // ==================================================
        // CHECK EXISTING BANK DETAILS
        // ==================================================

        const existingResult = await pool.query(
            `
            SELECT id
            FROM referral_bank_details
            WHERE referrer_id = $1
            LIMIT 1
            `,
            [referrerId]
        );


        let result;


        // ==================================================
        // UPDATE
        // ==================================================

        if (existingResult.rows.length > 0) {

            result = await pool.query(
                `
                UPDATE referral_bank_details

                SET
                    account_holder_name = $1,
                    bank_name = $2,
                    account_number = $3,
                    ifsc = $4,
                    branch = $5,
                    upi_id = $6,
                    verification_status = $7,
                    payout_method = $8,
                    registered_to = $9,
                    kyc_status = $10,
                    payout_readiness = $11,
                    updated_at = NOW()

                WHERE referrer_id = $12

                RETURNING *
                `,
                [
                    accountHolderName,
                    bankName,
                    accountNumber,
                    ifsc,
                    branch,
                    upiId,
                    verificationStatus || 'Verified',
                    payoutMethod || 'Bank Transfer / UPI',
                    registeredTo ||
                        `${profile.full_name} · ${profile.referral_code}`,
                    kycStatus || 'Verified',
                    payoutReadiness || 'Ready',
                    referrerId
                ]
            );


            return res.status(200).json({

                success: true,

                message:
                    'Bank details updated successfully',

                bankAccount: {

                    id:
                        result.rows[0].id,

                    accountHolderName:
                        result.rows[0].account_holder_name,

                    bankName:
                        result.rows[0].bank_name,

                    accountNumber:
                        result.rows[0].account_number,

                    ifsc:
                        result.rows[0].ifsc,

                    branch:
                        result.rows[0].branch,

                    upiId:
                        result.rows[0].upi_id,

                    verificationStatus:
                        result.rows[0].verification_status,

                    payoutMethod:
                        result.rows[0].payout_method,

                    registeredTo:
                        result.rows[0].registered_to

                }

            });

        }


        // ==================================================
        // CREATE
        // ==================================================

        result = await pool.query(
            `
            INSERT INTO referral_bank_details
            (
                referrer_id,
                account_holder_name,
                bank_name,
                account_number,
                ifsc,
                branch,
                upi_id,
                verification_status,
                payout_method,
                registered_to,
                kyc_status,
                payout_readiness,
                created_at,
                updated_at
            )

            VALUES
            (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                $7,
                $8,
                $9,
                $10,
                $11,
                $12,
                NOW(),
                NOW()
            )

            RETURNING *
            `,
            [
                referrerId,
                accountHolderName,
                bankName,
                accountNumber,
                ifsc,
                branch,
                upiId,
                verificationStatus || 'Verified',
                payoutMethod || 'Bank Transfer / UPI',
                registeredTo ||
                    `${profile.full_name} · ${profile.referral_code}`,
                kycStatus || 'Verified',
                payoutReadiness || 'Ready'
            ]
        );


        return res.status(201).json({

            success: true,

            message:
                'Bank details created successfully',

            bankAccount: {

                id:
                    result.rows[0].id,

                accountHolderName:
                    result.rows[0].account_holder_name,

                bankName:
                    result.rows[0].bank_name,

                accountNumber:
                    result.rows[0].account_number,

                ifsc:
                    result.rows[0].ifsc,

                branch:
                    result.rows[0].branch,

                upiId:
                    result.rows[0].upi_id,

                verificationStatus:
                    result.rows[0].verification_status,

                payoutMethod:
                    result.rows[0].payout_method,

                registeredTo:
                    result.rows[0].registered_to

            }

        });

    } catch (error) {

        console.error(
            'Update referral bank details error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Server error'

        });

    }

};


// ======================================================
// EXPORT
// ======================================================

module.exports = {

    getBankDetails,

    updateBankDetails

};