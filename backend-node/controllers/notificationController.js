const supabase = require("../config/db");

// Get notifications
const getNotifications = async (req, res) => {
  try {
    const { user_id, role } = req.user;

    let query = supabase.from("notifications").select("*");

    if (role === 'admin' || role === 'sales_manager') {
      // Admins and Sales Managers see all system notifications for management
      query = query.order("created_at", { ascending: false });
    } else {
      query = query.eq("user_id", user_id).order("created_at", { ascending: false });
    }

    const { data, error } = await query;

    if (error) throw error;

    const unreadCount = (data || []).filter(n => !n.is_read).length;

    res.json({
      notifications: data || [],
      unreadCount,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Mark notification as read
const markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("notification_id", notificationId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: "Notification marked as read",
      notification: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Create notification (internal use)
const createNotification = async (user_id, title, message) => {
  try {
    const { error } = await supabase
      .from("notifications")
      .insert([{ user_id, title, message }]);

    if (error) throw error;
  } catch (error) {
    console.error("Notification error:", error);
  }
};

// Create notifications for specific roles (internal use)
const createNotificationForRoles = async (roles, title, message) => {
  try {
    const { data: users, error: userError } = await supabase
      .from("users")
      .select("user_id")
      .in("role", roles);

    if (userError) throw userError;

    if (users && users.length > 0) {
      const inserts = users.map((user) => ({
        user_id: user.user_id,
        title,
        message,
        is_read: false
      }));

      const { error: insertError } = await supabase
        .from("notifications")
        .insert(inserts);

      if (insertError) throw insertError;
    }
  } catch (error) {
    console.error("Broadcast notification error:", error);
  }
};

// Delete notification
const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("notification_id", notificationId);

    if (error) throw error;

    res.json({
      message: "Notification deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  createNotification,
  createNotificationForRoles,
  deleteNotification,
};

