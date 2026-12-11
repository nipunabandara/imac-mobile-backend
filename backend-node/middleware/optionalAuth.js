const jwt = require("jsonwebtoken");

const optionalAuth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
    }
    // If no token, just continue - req.user will be undefined
    next();
  } catch (error) {
    // If token is invalid, also just continue - don't fail
    next();
  }
};

module.exports = optionalAuth;
