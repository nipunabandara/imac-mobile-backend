const express = require("express");
const router = express.Router();
const { getNotifications, markAsRead, deleteNotification } = require("../controllers/notificationController");
const verifyToken = require("../middleware/verifyToken");

router.get("/", verifyToken, getNotifications);
router.put("/:notificationId", verifyToken, markAsRead);
router.put("/:notificationId/read", verifyToken, markAsRead);
router.delete("/:notificationId", verifyToken, deleteNotification);

module.exports = router;

