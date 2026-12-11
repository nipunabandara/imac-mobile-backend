const express = require("express");
const router = express.Router();
const {
  createStripeSession,
  handleStripeSuccess
} = require("../controllers/paymentController");
const verifyToken = require("../middleware/verifyToken");

// Endpoint to generate Stripe checkout session
router.post("/stripe-session", verifyToken, createStripeSession);

// Endpoint for Stripe checkout redirection callback (Public)
router.get("/stripe-success", handleStripeSuccess);

module.exports = router;
