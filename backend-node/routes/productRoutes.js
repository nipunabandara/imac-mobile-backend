const express = require("express");
const router = express.Router();
const {
  addProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  logProductView,
} = require("../controllers/productController");
const verifyToken = require("../middleware/verifyToken");
const roleMiddleware = require("../middleware/roleMiddleware");
const optionalAuth = require("../middleware/optionalAuth");

router.post("/", verifyToken, roleMiddleware(["admin"]), addProduct);
router.get("/", getProducts);
router.get("/:id", getProduct);
router.post("/:id/view", optionalAuth, logProductView); // Log product view (optional auth)
router.put("/:id", verifyToken, roleMiddleware(["admin"]), updateProduct);
router.delete("/:id", verifyToken, roleMiddleware(["admin"]), deleteProduct);

module.exports = router;