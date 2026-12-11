const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  registerUser,
  loginUser,
  logoutUser,
  getUserProfile,
  updateUserProfile,
  updatePassword,
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  deleteUser,
  verifyEmail,
  getDeliveryManagers,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/verify-email", verifyEmail);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Protected routes (require JWT token)
router.post("/logout", verifyToken, logoutUser);
router.get("/profile", verifyToken, getUserProfile);
router.put("/profile", verifyToken, updateUserProfile);
router.put("/update-password", verifyToken, updatePassword);
router.get("/delivery-managers", verifyToken, roleMiddleware(["admin", "sales_manager"]), getDeliveryManagers);

// Admin & Sales Manager routes (require JWT token and appropriate role)
router.get("/users", verifyToken, roleMiddleware(["admin", "sales_manager"]), getAllUsers);
router.put("/users/:user_id/role", verifyToken, roleMiddleware(["admin", "sales_manager"]), updateUserRole);
router.put("/users/:user_id/status", verifyToken, roleMiddleware(["admin", "sales_manager"]), updateUserStatus);
router.delete("/users/:user_id", verifyToken, roleMiddleware(["admin", "sales_manager"]), deleteUser);

module.exports = router;