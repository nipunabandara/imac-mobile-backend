const express = require("express");
const router = express.Router();
const { 
  getSalesAnalytics, 
  getProductAnalytics,
  getInventoryAnalytics,
  getCustomerAnalytics
} = require("../controllers/analyticsController");
const verifyToken = require("../middleware/verifyToken");

router.get("/sales", verifyToken, getSalesAnalytics);
router.get("/products", verifyToken, getProductAnalytics);
router.get("/inventory", verifyToken, getInventoryAnalytics);
router.get("/customers", verifyToken, getCustomerAnalytics);

module.exports = router;
