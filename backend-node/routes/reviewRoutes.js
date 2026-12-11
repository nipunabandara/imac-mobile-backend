const express = require("express");
const router = express.Router();
const { addReview, getProductReviews } = require("../controllers/reviewController");
const verifyToken = require("../middleware/verifyToken");

router.post("/", verifyToken, addReview);
router.get("/:productId", getProductReviews);

module.exports = router;
