const express = require("express");
const router = express.Router();
const { addToCart, getCart, removeFromCart, clearCart, updateCartQuantity } = require("../controllers/cartController");
const verifyToken = require("../middleware/verifyToken");

router.post("/", verifyToken, addToCart);
router.get("/", verifyToken, getCart);
router.delete("/:cartId", verifyToken, removeFromCart);
router.put("/:cartId", verifyToken, updateCartQuantity);
router.delete("/", verifyToken, clearCart);

module.exports = router;
