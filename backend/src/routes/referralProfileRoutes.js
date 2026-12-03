const express = require("express");

const router = express.Router();
// A Referral can only open their own :referralId (Admin can open any).
const { ownRecordParam } = require('../middlewares/portalScope');
router.param('referralId', ownRecordParam('referral'));

const referralProfileController =
    require("../controllers/referralProfileController");

const verifyToken =
    require("../middlewares/authMiddleware");

const authorizeRoles =
    require("../middlewares/roleMiddleware");


// ======================================================
// CREATE REFERRAL PROFILE
// POST /api/referrals/profile
// ======================================================

router.post(

    "/profile",

    verifyToken,

    authorizeRoles("Referral"),

    referralProfileController.createReferralProfile

);


// ======================================================
// GET REFERRAL PROFILE
// GET /api/referrals/:referralId/profile
// ======================================================

router.get(

    "/:referralId/profile",

    verifyToken,

    authorizeRoles("Referral", "Admin"),

    referralProfileController.getReferralProfile

);


// ======================================================
// UPDATE REFERRAL PROFILE
// PUT /api/referrals/:referralId/profile
// ======================================================

router.put(

    "/:referralId/profile",

    verifyToken,

    authorizeRoles("Referral", "Admin"),

    referralProfileController.updateReferralProfile

);


// ======================================================
// GET PROFILE BY REFERRAL CODE
// GET /api/referrals/code/:referralCode
// ======================================================

router.get(

    "/code/:referralCode",

    referralProfileController.getReferralProfileByCode

);


module.exports = router;