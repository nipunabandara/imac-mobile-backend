const jwt = require("jsonwebtoken");
const supabase = require("../config/db");

const verifyToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if the user is deactivated in the database
    const { data: user, error } = await supabase
      .from("users")
      .select("status")
      .eq("user_id", decoded.user_id)
      .single();

    if (error || !user) {
      return res.status(401).json({ message: "User not found or database error" });
    }

    if (user.status === "inactive") {
      return res.status(403).json({ message: "❌ Your account has been deactivated. Access denied." });
    }

    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = verifyToken;
