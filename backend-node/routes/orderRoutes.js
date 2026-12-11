const express = require("express");
const router = express.Router();
const { placeOrder, getOrders, getAllOrders, getOrderById, updateOrderStatus } = require("../controllers/orderController");
const verifyToken = require("../middleware/verifyToken");
const roleMiddleware = require("../middleware/roleMiddleware");

router.post("/", verifyToken, placeOrder);
router.get("/admin/all", verifyToken, roleMiddleware(["admin", "sales_manager"]), getAllOrders);
router.get("/", verifyToken, getOrders);
router.get("/:orderId", verifyToken, getOrderById);
router.put("/:orderId", verifyToken, updateOrderStatus);

module.exports = router;
