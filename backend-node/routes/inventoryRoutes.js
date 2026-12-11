const express = require("express");
const router = express.Router();
const {
  updateInventory,
  getLowStockAlerts,
  logInventoryAction,
  getInventoryLogs,
  getInventory,
  createInventory,
} = require("../controllers/inventoryController");
const verifyToken = require("../middleware/verifyToken");
const roleMiddleware = require("../middleware/roleMiddleware");

// Get all inventory (inventory_manager and admin only)
router.get("/", verifyToken, roleMiddleware(["admin", "inventory_manager"]), getInventory);

// Get inventory logs
router.get("/logs", verifyToken, roleMiddleware(["admin", "inventory_manager"]), getInventoryLogs);

// Get low stock alerts (inventory_manager and admin only)
router.get("/low-stock", verifyToken, roleMiddleware(["admin", "inventory_manager"]), getLowStockAlerts);

// Create inventory (inventory_manager and admin only)
router.post("/", verifyToken, roleMiddleware(["admin", "inventory_manager"]), createInventory);

// Update inventory (inventory_manager and admin only)
router.put("/:id", verifyToken, roleMiddleware(["admin", "inventory_manager"]), updateInventory);

// Log inventory action (inventory_manager and admin only)
router.post("/log", verifyToken, roleMiddleware(["admin", "inventory_manager"]), logInventoryAction);

module.exports = router;
