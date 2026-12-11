const supabase = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// REGISTER
const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, role } = req.body;

    // Validate input
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "❌ All fields are required: name, email, phone, password" });
    }

    // Validate phone number format (exactly 10 digits starting with 0)
    const phoneRegex = /^0\d{9}$/;
    if (!phoneRegex.test(phone.trim())) {
      return res.status(400).json({ message: "❌ Phone number must be exactly 10 digits and start with 0 (e.g., 0771234567)" });
    }

    // Check if user already exists
    const { data: existingUser, error: checkError } = await supabase
      .from("users")
      .select("user_id, email")
      .eq("email", email);

    // If error other than "no rows", throw it
    if (checkError && checkError.code !== "PGRST116") {
      return res.status(500).json({ message: "❌ Error checking user", error: checkError.message });
    }

    // If user exists (data array has items), return error
    if (existingUser && existingUser.length > 0) {
      return res.status(400).json({ message: "❌ Email already registered" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const { data: newUser, error: insertError } = await supabase
      .from("users")
      .insert([{
        name,
        email,
        phone,
        password: hashedPassword,
        role: role || "customer",
        status: "pending_verification",
        created_at: new Date().toISOString()
      }])
      .select("user_id, name, email, phone, role, created_at")
      .single();

    if (insertError) {
      return res.status(400).json({ message: "❌ Registration failed", error: insertError.message });
    }

    // Generate Email Verification JWT token
    const verificationToken = jwt.sign(
      {
        user_id: newUser.user_id,
        email: newUser.email,
        purpose: "email_verification"
      },
      process.env.JWT_SECRET || "mysecretkey",
      { expiresIn: "1h" }
    );

    // Send verification email
    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
    const verificationLink = `${frontendUrl}/verify-email?token=${verificationToken}`;
    const emailSubject = "Verify your account - iMac Mobile System";
    const emailText = `Please verify your account by clicking the following link: ${verificationLink}`;

    const { getVerificationEmailTemplate } = require("../services/emailTemplates");
    const emailHtml = getVerificationEmailTemplate(newUser.name, verificationLink);

    const { sendEmail } = require("../services/emailService");
    await sendEmail(newUser.email, emailSubject, emailText, emailHtml);

    res.status(201).json({
      message: "✅ Registration successful. Please check your email to verify your account. If you don't see it, check your spam or junk folder.",
      user: {
        user_id: newUser.user_id,
        name: newUser.name,
        email: newUser.email,
        status: "pending_verification",
      },
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// LOGIN
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "❌ Email and password are required" });
    }

    // Fetch user by email
    const { data: users, error: selectError } = await supabase
      .from("users")
      .select("*")
      .eq("email", email);

    if (selectError) {
      return res.status(500).json({ message: "❌ Database error", error: selectError.message });
    }

    // Check if user exists
    if (!users || users.length === 0) {
      return res.status(401).json({ message: "❌ Invalid email or password" });
    }

    const user = users[0];

    // Check if user is verified
    if (user.status === "pending_verification") {
      return res.status(403).json({ message: "❌ Please verify your email before logging in." });
    }

    // Check if user is deactivated
    if (user.status === "inactive") {
      return res.status(403).json({ message: "❌ Your account has been deactivated. Please contact support." });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "❌ Invalid email or password" });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET || "mysecretkey",
      { expiresIn: "24h" }
    );

    res.status(200).json({
      message: "✅ Login successful",
      token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// LOGOUT
const logoutUser = async (req, res) => {
  try {
    // Logout is typically handled client-side by removing the JWT token from localStorage
    // This endpoint can be used for server-side token blacklisting if needed

    res.status(200).json({
      message: "✅ Logout successful"
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Logout failed", error: error.message });
  }
};

// GET USER PROFILE (Protected route - requires JWT)
const getUserProfile = async (req, res) => {
  try {
    const { user_id } = req.user; // From JWT token

    const { data: user, error } = await supabase
      .from("users")
      .select("user_id, name, email, phone, role, status, created_at")
      .eq("user_id", user_id)
      .single();

    if (error || !user) {
      return res.status(404).json({ message: "❌ User not found" });
    }

    res.status(200).json({
      message: "✅ User profile retrieved",
      user
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// UPDATE USER PROFILE (Protected route - requires JWT)
const updateUserProfile = async (req, res) => {
  try {
    const { user_id } = req.user; // From JWT token
    const { name, phone } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ message: "❌ Name and phone are required" });
    }

    // Validate phone number format (exactly 10 digits starting with 0)
    const phoneRegex = /^0\d{9}$/;
    if (!phoneRegex.test(phone.trim())) {
      return res.status(400).json({ message: "❌ Phone number must be exactly 10 digits and start with 0 (e.g., 0771234567)" });
    }

    const { data: updatedUser, error } = await supabase
      .from("users")
      .update({
        name,
        phone
      })
      .eq("user_id", user_id)
      .select("user_id, name, email, phone, role, status")
      .single();

    if (error) {
      return res.status(400).json({ message: "❌ Update failed", error: error.message });
    }

    res.status(200).json({
      message: "✅ Profile updated successfully",
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// UPDATE PASSWORD (Protected route - requires JWT)
const updatePassword = async (req, res) => {
  try {
    const { user_id } = req.user; // From JWT token
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "❌ Current password and new password are required" });
    }

    // Fetch user details including password
    const { data: user, error: fetchError } = await supabase
      .from("users")
      .select("user_id, name, email, password")
      .eq("user_id", user_id)
      .single();

    if (fetchError || !user) {
      return res.status(404).json({ message: "❌ User not found" });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "❌ Incorrect current password" });
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password in db
    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("user_id", user_id);

    if (updateError) {
      return res.status(400).json({ message: "❌ Failed to update password", error: updateError.message });
    }

    // Send confirmation email
    try {
      const { sendPasswordUpdatedEmail } = require("../services/emailService");
      await sendPasswordUpdatedEmail(user.email, user.name);
    } catch (emailErr) {
      console.error("❌ Error sending password update email confirmation:", emailErr);
    }

    res.status(200).json({ message: "✅ Password updated successfully!" });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// GET ALL USERS (Admin only - for role assignment)
const getAllUsers = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from("users")
      .select(`
        user_id, name, email, phone, role, status, created_at,
        orders (count)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(400).json({ message: "❌ Failed to fetch users", error: error.message });
    }

    res.status(200).json({
      message: "✅ Users retrieved successfully",
      users: users || []
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// UPDATE USER ROLE (Admin only - for role assignment)
const updateUserRole = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { role } = req.body;

    if (!user_id || !role) {
      return res.status(400).json({ message: "❌ User ID and role are required" });
    }

    // Validate role
    const validRoles = ['customer', 'admin', 'sales_manager', 'inventory_manager', 'delivery_manager'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: `❌ Invalid role. Must be one of: ${validRoles.join(', ')}` });
    }

    const { data: updatedUser, error } = await supabase
      .from("users")
      .update({
        role
      })
      .eq("user_id", user_id)
      .select("user_id, name, email, phone, role, status, created_at")
      .single();

    if (error) {
      return res.status(400).json({ message: "❌ Failed to update user role", error: error.message });
    }

    res.status(200).json({
      message: "✅ User role updated successfully",
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// UPDATE USER STATUS (Admin only)
const updateUserStatus = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { status } = req.body;

    if (!user_id || !status) {
      return res.status(400).json({ message: "❌ User ID and status are required" });
    }

    const { data: updatedUser, error } = await supabase
      .from("users")
      .update({
        status
      })
      .eq("user_id", user_id)
      .select("user_id, name, email, phone, role, status, created_at")
      .single();

    if (error) {
      return res.status(400).json({ message: "❌ Failed to update user status", error: error.message });
    }

    res.status(200).json({
      message: "✅ User status updated successfully",
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// DELETE USER (Admin only)
const deleteUser = async (req, res) => {
  try {
    const { user_id } = req.params;

    if (!user_id) {
      return res.status(400).json({ message: "❌ User ID is required" });
    }

    // Check if user is trying to delete themselves
    if (user_id === req.user.user_id) {
      return res.status(400).json({ message: "❌ You cannot delete your own account" });
    }

    const { error } = await supabase
      .from("users")
      .delete()
      .eq("user_id", user_id);

    if (error) {
      return res.status(400).json({ message: "❌ Failed to delete user", error: error.message });
    }

    res.status(200).json({
      message: "✅ User deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// VERIFY EMAIL
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ message: "❌ Verification token is missing." });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "mysecretkey");

    if (decoded.purpose !== "email_verification") {
      return res.status(400).json({ message: "❌ Invalid token purpose." });
    }

    // Update user status
    const { data: updatedUser, error } = await supabase
      .from("users")
      .update({ status: "active" })
      .eq("user_id", decoded.user_id)
      .select("user_id, status")
      .single();

    if (error) {
      return res.status(500).json({ message: "❌ Database error during verification.", error: error.message });
    }

    res.status(200).json({ message: "✅ Email verified successfully! You can now log in." });

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(400).json({ message: "❌ Verification link has expired. Please register again or request a new link." });
    }
    return res.status(400).json({ message: "❌ Invalid or expired token.", error: error.message });
  }
};

// GET DELIVERY MANAGERS
const getDeliveryManagers = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from("users")
      .select("user_id, name, email, phone, role")
      .eq("role", "delivery_manager");

    if (error) {
      return res.status(400).json({ message: "❌ Failed to fetch delivery managers", error: error.message });
    }

    res.status(200).json(users || []);
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "❌ Email is required" });
    }

    // Check if user exists
    const { data: user, error: fetchError } = await supabase
      .from("users")
      .select("user_id, name, email")
      .eq("email", email)
      .single();

    if (fetchError || !user) {
      // Return a successful generic message to prevent email enumeration attacks
      return res.status(200).json({
        message: "✅ If that email exists in our system, we've sent a link to reset your password."
      });
    }

    // Generate password reset JWT token (expires in 1 hour)
    const resetToken = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        purpose: "password_reset"
      },
      process.env.JWT_SECRET || "mysecretkey",
      { expiresIn: "1h" }
    );

    // Send reset email
    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;
    const { sendPasswordResetEmail } = require("../services/emailService");

    await sendPasswordResetEmail(user.email, user.name, resetLink);

    res.status(200).json({
      message: "✅ If that email exists in our system, we've sent a link to reset your password."
    });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

// RESET PASSWORD
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "❌ Token and new password are required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "❌ Password must be at least 6 characters long" });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || "mysecretkey");
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(400).json({ message: "❌ Reset link has expired. Please request a new link." });
      }
      return res.status(400).json({ message: "❌ Invalid or expired token.", error: err.message });
    }

    if (decoded.purpose !== "password_reset") {
      return res.status(400).json({ message: "❌ Invalid token purpose." });
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password in database
    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("user_id", decoded.user_id);

    if (updateError) {
      return res.status(400).json({ message: "❌ Reset password failed", error: updateError.message });
    }

    // Send confirmation email
    try {
      const { sendPasswordUpdatedEmail } = require("../services/emailService");
      await sendPasswordUpdatedEmail(decoded.email, "User");
    } catch (emailErr) {
      console.error("❌ Error sending password update email confirmation:", emailErr);
    }

    res.status(200).json({ message: "✅ Password reset successfully! You can now log in." });
  } catch (error) {
    res.status(500).json({ message: "❌ Server error", error: error.message });
  }
};

module.exports = {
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
};