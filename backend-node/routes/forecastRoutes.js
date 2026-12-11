const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
    createForecast,
    getForecastByProduct,
    getPendingForecasts,
    suggestReorderQuantity,
    getForecastAnalytics,
    updateForecastStatus,
    compareForecast
} = require("../controllers/forecastController");

// Public routes (product forecasts)
router.get("/product/:product_id", getForecastByProduct);
router.get("/suggest-reorder/:product_id", suggestReorderQuantity);

// Manager/Admin routes
router.get("/pending", verifyToken, roleMiddleware(["admin", "manager"]), getPendingForecasts);
router.get("/analytics", verifyToken, roleMiddleware(["admin", "manager"]), getForecastAnalytics);
router.get("/compare", verifyToken, roleMiddleware(["admin", "manager"]), compareForecast);

// Admin only routes
router.post("/", verifyToken, roleMiddleware(["admin"]), createForecast);
router.put("/:forecast_id/status", verifyToken, roleMiddleware(["admin"]), updateForecastStatus);

module.exports = router;
