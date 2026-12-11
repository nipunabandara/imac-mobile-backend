/**
 * Role-based access control middleware
 * @param {string[]} allowedRoles - Array of roles allowed to access the route
 * @returns {function} Express middleware function
 */
const roleMiddleware = (allowedRoles = []) => {
  return (req, res, next) => {
    try {
      // Get user from JWT token (set by verifyToken middleware)
      const user = req.user;

      if (!user) {
        return res.status(401).json({ message: "❌ Unauthorized: No user found" });
      }

      // Check if user's role is in allowed roles
      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ 
          message: `❌ Forbidden: You don't have permission to access this resource. Required role(s): ${allowedRoles.join(", ")}` 
        });
      }

      // User has the required role, proceed to next middleware
      next();
    } catch (error) {
      res.status(500).json({ message: "❌ Server error", error: error.message });
    }
  };
};

module.exports = roleMiddleware;
