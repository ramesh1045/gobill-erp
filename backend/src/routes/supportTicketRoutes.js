const express = require("express");

const router = express.Router();

const supportTicketController = require(
    "../controllers/supportTicketController"
);


// Get all support tickets
router.get(
    "/",
    supportTicketController.getSupportTickets
);


// Create support ticket
router.post(
    "/",
    supportTicketController.createSupportTicket
);


// Get single support ticket
router.get(
    "/:id",
    supportTicketController.getSupportTicketById
);


module.exports = router;