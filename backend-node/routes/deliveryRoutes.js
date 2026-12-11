const express = require("express");
const router = express.Router();
const {
  assignDelivery,
  updateDeliveryStatus,
  getDeliveries,
  getDeliveryByOrderId,
  calculateDelivery,
  autocompleteDeliveryLocation,
  getPlaceDetails,
} = require("../controllers/deliveryController");
const verifyToken = require("../middleware/verifyToken");

router.post("/", verifyToken, assignDelivery);
router.post("/calculate", verifyToken, calculateDelivery);
router.get("/autocomplete", verifyToken, autocompleteDeliveryLocation);
router.get("/place-details", verifyToken, getPlaceDetails);
router.put("/:id", verifyToken, updateDeliveryStatus);
router.get("/", verifyToken, getDeliveries);
router.get("/order/:orderId", verifyToken, getDeliveryByOrderId);

module.exports = router;
