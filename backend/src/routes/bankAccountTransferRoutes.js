const express = require('express');
const router = express.Router();

const controller = require('../controllers/bankAccountTransfer');

router.get('/summary', controller.getSummary);

router.get('/accounts', controller.getBankAccounts);
router.post('/accounts', controller.createBankAccount);
router.put('/accounts/:id', controller.updateBankAccount);
router.patch('/accounts/:id/verify-kyc', controller.verifyKyc);

router.get('/transfers', controller.getTransfers);
router.patch('/transfers/:id/complete', controller.markTransferComplete);

router.get('/payouts', controller.getPayouts);
router.patch('/payouts/:id/status', controller.updatePayoutStatus);

router.get('/beneficiaries', controller.getBeneficiaries);

module.exports = router;