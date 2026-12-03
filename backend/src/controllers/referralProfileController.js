const pool = require("../config/db");

// ======================================================
// CREATE REFERRAL PROFILE
// POST /api/referrals/profile
// ======================================================
const createReferralProfile = async (req, res) => {
    try {
        const {
            referral_code,
            referral_code_uses,
            active_customers,
            conversion_rate,
            plans_covered,

            full_name,
            email,
            mobile_number,
            address,

            profession,
            organisation,
            experience,
            territory,

            dealer_id,
            branch,
            commission_rate,
            account_status,
            joined_on
        } = req.body;

        // ------------------------------------------
        // REQUIRED VALIDATION
        // ------------------------------------------

        if (!referral_code) {
            return res.status(400).json({
                success: false,
                message: "Referral Code is required"
            });
        }

        if (!full_name) {
            return res.status(400).json({
                success: false,
                message: "Full Name is required"
            });
        }

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        // ------------------------------------------
        // ONE PROFILE PER ACCOUNT
        // ------------------------------------------

        const own = await pool.query(
            `SELECT id FROM referral_profiles WHERE user_id = $1`,
            [req.user.id]
        );

        if (own.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "A referral profile already exists for this account",
                id: own.rows[0].id
            });
        }

        // ------------------------------------------
        // CHECK REFERRAL CODE
        // ------------------------------------------

        const existing = await pool.query(
            `
            SELECT id
            FROM referral_profiles
            WHERE referral_code = $1
            `,
            [referral_code]
        );

        if (existing.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Referral code already exists"
            });
        }

        // ------------------------------------------
        // CHECK DEALER
        // ------------------------------------------

        if (dealer_id) {
            const dealer = await pool.query(
                `
                SELECT
                    id,
                    dealer_code,
                    company_name
                FROM dealers
                WHERE id = $1
                `,
                [dealer_id]
            );

            if (dealer.rows.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Dealer not found"
                });
            }
        }

        // ------------------------------------------
        // INSERT
        // ------------------------------------------

        const result = await pool.query(
            `
            INSERT INTO referral_profiles
            (
                referral_code,
                referral_code_uses,
                active_customers,
                conversion_rate,
                plans_covered,

                full_name,
                email,
                mobile_number,
                address,

                profession,
                organisation,
                experience,
                territory,

                dealer_id,
                branch,
                commission_rate,
                account_status,
                joined_on,

                user_id,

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
                $13,

                $14,
                $15,
                $16,
                $17,
                $18,

                $19,

                NOW(),
                NOW()
            )
            RETURNING *
            `,
            // Usage stats start at zero and commission rate / status are set by
            // an Admin; the request body cannot set them.
            [
                referral_code,
                0,
                0,
                0,
                plans_covered || 0,

                full_name,
                email,
                mobile_number || null,
                address || null,

                profession || null,
                organisation || null,
                experience || null,
                territory || null,

                dealer_id || null,
                branch || null,
                0,
                "Active",
                joined_on || null,
                req.user.id
            ]
        );

        const profile = result.rows[0];

        return res.status(201).json({
            success: true,
            message: "Referral profile created successfully",

            profile: {
                id: profile.id,

                referralCode: profile.referral_code,

                referralUrl:
                    `https://gobillerp.com/signup?ref=${profile.referral_code}`,

                referralCodeUses:
                    Number(profile.referral_code_uses),

                activeCustomers:
                    Number(profile.active_customers),

                conversionRate:
                    Number(profile.conversion_rate),

                plansCovered:
                    Number(profile.plans_covered),

                accountStatus:
                    profile.account_status,

                dealerId:
                    profile.dealer_id,

                branch:
                    profile.branch,

                commissionRate:
                    Number(profile.commission_rate),

                joinedOn:
                    profile.joined_on,

                personalDetails: {
                    fullName: profile.full_name,
                    email: profile.email,
                    mobileNumber: profile.mobile_number,
                    address: profile.address
                },

                professionalDetails: {
                    profession: profile.profession,
                    organisation: profile.organisation,
                    experience: profile.experience,
                    territory: profile.territory
                }
            }
        });

    } catch (error) {

        console.error(
            "Create referral profile error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to create referral profile",
            error: error.message
        });
    }
};


// ======================================================
// GET REFERRAL PROFILE
// GET /api/referrals/:referralId/profile
// ======================================================
const getReferralProfile = async (req, res) => {

    try {

        const referralId = req.params.referralId;

        const result = await pool.query(
            `
            SELECT
                rp.id,
                rp.referral_code,
                rp.referral_code_uses,
                rp.active_customers,
                rp.conversion_rate,
                rp.plans_covered,

                rp.full_name,
                rp.email,
                rp.mobile_number,
                rp.address,

                rp.profession,
                rp.organisation,
                rp.experience,
                rp.territory,

                rp.dealer_id,
                d.dealer_code,
                d.company_name AS dealer_name,

                rp.branch,
                rp.commission_rate,
                rp.account_status,
                rp.joined_on,

                rp.created_at,
                rp.updated_at

            FROM referral_profiles rp

            LEFT JOIN dealers d
                ON d.id = rp.dealer_id

            WHERE rp.id = $1
            `,
            [referralId]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Referral profile not found"
            });
        }

        const profile = result.rows[0];

        const referralUrl =
            `https://gobillerp.com/signup?ref=${profile.referral_code}`;

        return res.json({

            success: true,

            message:
                "Referral profile fetched successfully",

            profile: {

                id: profile.id,

                referralCode:
                    profile.referral_code,

                referralUrl:

                    referralUrl,

                // TOP STATISTICS

                referralCodeUses:
                    Number(profile.referral_code_uses),

                activeCustomers:
                    Number(profile.active_customers),

                conversionRate:
                    Number(profile.conversion_rate),

                plansCovered:
                    Number(profile.plans_covered),

                // ACCOUNT INFORMATION

                accountStatus:
                    profile.account_status,

                assignedDealer: {

                    id:
                        profile.dealer_id,

                    dealerCode:
                        profile.dealer_code,

                    companyName:
                        profile.dealer_name

                },

                branch:
                    profile.branch,

                commissionRate:
                    Number(profile.commission_rate),

                joinedOn:
                    profile.joined_on,

                // PERSONAL DETAILS

                personalDetails: {

                    fullName:
                        profile.full_name,

                    email:
                        profile.email,

                    mobileNumber:
                        profile.mobile_number,

                    address:
                        profile.address

                },

                // PROFESSIONAL DETAILS

                professionalDetails: {

                    profession:
                        profile.profession,

                    organisation:
                        profile.organisation,

                    experience:
                        profile.experience,

                    territory:
                        profile.territory

                }
            }
        });

    } catch (error) {

        console.error(
            "Get referral profile error:",
            error
        );

        return res.status(500).json({

            success: false,

            message:
                "Failed to fetch referral profile",

            error:
                error.message

        });
    }
};


// ======================================================
// UPDATE REFERRAL PROFILE
// PUT /api/referrals/:referralId/profile
// ======================================================
const updateReferralProfile = async (req, res) => {

    try {

        const referralId =
            req.params.referralId;

        const {

            referralCode,

            fullName,
            email,
            mobileNumber,
            address,

            profession,
            organisation,
            experience,
            territory,

            branch,
            commissionRate,
            accountStatus,

            dealerId

        } = req.body;

        // ------------------------------------------
        // VALIDATION
        // ------------------------------------------

        if (!fullName) {

            return res.status(400).json({

                success: false,

                message:
                    "Full Name is required"

            });
        }

        if (!email) {

            return res.status(400).json({

                success: false,

                message:
                    "Email is required"

            });
        }

        if (!referralCode) {

            return res.status(400).json({

                success: false,

                message:
                    "Referral Code is required"

            });
        }

        // ------------------------------------------
        // CHECK PROFILE
        // ------------------------------------------

        const existing =
            await pool.query(
                `
                SELECT id, referral_code, commission_rate, account_status, dealer_id
                FROM referral_profiles
                WHERE id = $1
                `,
                [referralId]
            );

        if (existing.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    "Referral profile not found"

            });
        }

        // Code, commission rate, status and dealer mapping are set by an
        // Admin. A Referral editing their own profile keeps the stored values.
        const current = existing.rows[0];
        const managed = req.user?.role === 'Admin'
            ? {
                referralCode,
                commissionRate: commissionRate || 0,
                accountStatus: accountStatus || "Active",
                dealerId: dealerId || null
            }
            : {
                referralCode: current.referral_code,
                commissionRate: current.commission_rate,
                accountStatus: current.account_status,
                dealerId: current.dealer_id
            };

        // ------------------------------------------
        // CHECK REFERRAL CODE
        // ------------------------------------------

        const duplicate =
            await pool.query(
                `
                SELECT id
                FROM referral_profiles
                WHERE referral_code = $1
                AND id <> $2
                `,
                [
                    managed.referralCode,
                    referralId
                ]
            );

        if (duplicate.rows.length > 0) {

            return res.status(400).json({

                success: false,

                message:
                    "Referral code already exists"

            });
        }

        // ------------------------------------------
        // UPDATE
        // ------------------------------------------

        const result =
            await pool.query(
                `
                UPDATE referral_profiles

                SET

                    referral_code = $1,

                    full_name = $2,

                    email = $3,

                    mobile_number = $4,

                    address = $5,

                    profession = $6,

                    organisation = $7,

                    experience = $8,

                    territory = $9,

                    branch = $10,

                    commission_rate = $11,

                    account_status = $12,

                    dealer_id = $13,

                    updated_at = NOW()

                WHERE id = $14

                RETURNING *
                `,
                [
                    managed.referralCode,

                    fullName,

                    email,

                    mobileNumber || null,

                    address || null,

                    profession || null,

                    organisation || null,

                    experience || null,

                    territory || null,

                    branch || null,

                    managed.commissionRate,

                    managed.accountStatus,

                    managed.dealerId,

                    referralId
                ]
            );

        const profile =
            result.rows[0];

        return res.json({

            success: true,

            message:
                "Referral profile updated successfully",

            profile: {

                id:
                    profile.id,

                referralCode:
                    profile.referral_code,

                referralUrl:
                    `https://gobillerp.com/signup?ref=${profile.referral_code}`,

                fullName:
                    profile.full_name,

                email:
                    profile.email,

                mobileNumber:
                    profile.mobile_number,

                address:
                    profile.address,

                profession:
                    profile.profession,

                organisation:
                    profile.organisation,

                experience:
                    profile.experience,

                territory:
                    profile.territory,

                branch:
                    profile.branch,

                commissionRate:
                    Number(profile.commission_rate),

                accountStatus:
                    profile.account_status,

                dealerId:
                    profile.dealer_id,

                joinedOn:
                    profile.joined_on

            }
        });

    } catch (error) {

        console.error(
            "Update referral profile error:",
            error
        );

        return res.status(500).json({

            success: false,

            message:
                "Failed to update referral profile",

            error:
                error.message

        });
    }
};


// ======================================================
// GET REFERRAL PROFILE BY CODE
// GET /api/referrals/code/:referralCode
// ======================================================
const getReferralProfileByCode = async (req, res) => {

    try {

        const referralCode =
            req.params.referralCode;

        const result =
            await pool.query(
                `
                SELECT

                    rp.id,
                    rp.referral_code,
                    rp.full_name,
                    rp.email,
                    rp.mobile_number,
                    rp.address,

                    rp.profession,
                    rp.organisation,
                    rp.experience,
                    rp.territory,

                    rp.branch,
                    rp.commission_rate,
                    rp.account_status,
                    rp.joined_on,

                    d.id AS dealer_id,
                    d.dealer_code,
                    d.company_name AS dealer_name

                FROM referral_profiles rp

                LEFT JOIN dealers d
                    ON d.id = rp.dealer_id

                WHERE rp.referral_code = $1
                `,
                [referralCode]
            );

        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    "Referral code not found"

            });
        }

        const profile =
            result.rows[0];

        return res.json({

            success: true,

            message:
                "Referral profile fetched successfully",

            profile: {

                id:
                    profile.id,

                referralCode:
                    profile.referral_code,

                referralUrl:
                    `https://gobillerp.com/signup?ref=${profile.referral_code}`,

                fullName:
                    profile.full_name,

                email:
                    profile.email,

                mobileNumber:
                    profile.mobile_number,

                address:
                    profile.address,

                profession:
                    profile.profession,

                organisation:
                    profile.organisation,

                experience:
                    profile.experience,

                territory:
                    profile.territory,

                assignedDealer: {

                    id:
                        profile.dealer_id,

                    dealerCode:
                        profile.dealer_code,

                    companyName:
                        profile.dealer_name

                },

                branch:
                    profile.branch,

                commissionRate:
                    Number(profile.commission_rate),

                accountStatus:
                    profile.account_status,

                joinedOn:
                    profile.joined_on

            }
        });

    } catch (error) {

        console.error(
            "Referral code error:",
            error
        );

        return res.status(500).json({

            success: false,

            message:
                "Failed to fetch referral profile",

            error:
                error.message

        });
    }
};


// ======================================================
// EXPORT
// ======================================================
module.exports = {

    createReferralProfile,

    getReferralProfile,

    updateReferralProfile,

    getReferralProfileByCode

};