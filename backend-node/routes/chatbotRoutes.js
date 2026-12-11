const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
    getFAQAnswer,
    getFAQsByCategory,
    getFAQCategories,
    getAllFAQs,
    createFAQ,
    updateFAQ,
    deleteFAQ
} = require("../controllers/chatbotController");

// Public routes
router.get("/faq", getFAQAnswer);
router.get("/faqs", getAllFAQs);
router.get("/categories", getFAQCategories);
router.get("/faqs/category/:category", getFAQsByCategory);

// Admin only routes
router.post("/faqs", verifyToken, roleMiddleware(["admin"]), createFAQ);
router.put("/faqs/:faq_id", verifyToken, roleMiddleware(["admin"]), updateFAQ);
router.delete("/faqs/:faq_id", verifyToken, roleMiddleware(["admin"]), deleteFAQ);

module.exports = router;
