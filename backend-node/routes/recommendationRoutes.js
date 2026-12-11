const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const {
    getPopularProducts,
    getMostPurchasedProducts,
    getPersonalizedRecommendations,
    getCategoryRecommendations,
    getTrendingProducts
} = require("../controllers/recommendationController");

// Public routes
router.get("/popular", getPopularProducts);
router.get("/most-purchased", getMostPurchasedProducts);
router.get("/category/:category_id", getCategoryRecommendations);
router.get("/trending", getTrendingProducts);

// Protected routes (requires login)
router.get("/personalized", verifyToken, getPersonalizedRecommendations);

module.exports = router;
