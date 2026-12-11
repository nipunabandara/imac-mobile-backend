const express = require("express");
const cors = require("cors");
require("dotenv").config({ override: true });
const supabase = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const chatbotRoutes = require("./routes/chatbotRoutes");
const forecastRoutes = require("./routes/forecastRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const verifyToken = require("./middleware/verifyToken");
const app = express();

// Configure CORS allowed origins
const defaultAllowedOrigins = [
  "https://imac-mobile-frontend.vercel.app",
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:5000",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
];

// Helper to sanitize origin URLs
const sanitizeUrl = (urlStr) => {
  if (!urlStr) return "";
  return urlStr.trim().toLowerCase().replace(/\/$/, "");
};

// Build allowed origins set
const allowedOriginsSet = new Set(defaultAllowedOrigins.map(sanitizeUrl));

// Add FRONTEND_URL from environment variable if configured (support comma-separated)
if (process.env.FRONTEND_URL) {
  const envUrls = process.env.FRONTEND_URL.split(",");
  envUrls.forEach((url) => {
    const sanitized = sanitizeUrl(url);
    if (sanitized) {
      allowedOriginsSet.add(sanitized);
    }
  });
}

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g., mobile apps, curl, Postman, server-to-server)
    if (!origin) return callback(null, true);

    const cleanOrigin = sanitizeUrl(origin);

    // Check exact match in allowed origins set
    if (allowedOriginsSet.has(cleanOrigin)) {
      return callback(null, true);
    }

    // Check domain patterns (e.g. Vercel deployment URLs or localhost)
    try {
      const parsedUrl = new URL(cleanOrigin);
      const hostname = parsedUrl.hostname.toLowerCase();

      if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname.endsWith(".vercel.app")
      ) {
        return callback(null, true);
      }
    } catch (e) {
      console.warn(`[CORS Warning] Failed to parse origin URL: ${origin}`);
    }

    console.warn(`[CORS Blocked] Request from unauthorized origin: ${origin}`);
    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
    "Access-Control-Allow-Origin",
    "Access-Control-Request-Headers",
    "Access-Control-Request-Method",
  ],
  exposedHeaders: ["Authorization", "Content-Type"],
  credentials: true,
  optionsSuccessStatus: 200,
};

// 1. Apply CORS middleware BEFORE all routes
app.use(cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/forecast", forecastRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/payment", paymentRoutes);

app.get("/", (req, res) => {
    res.send("Backend Running Successfully");
});

// Protected route - Test JWT token
app.get("/api/protected", verifyToken, (req, res) => {
    res.json({
        message: "✅ JWT token verified!",
        user: req.user,
    });
});

// Test Supabase connection
app.get("/api/test-db", async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("products")
            .select("product_id")
            .limit(1);

        if (error) {
            throw error;
        }
        
        res.status(200).json({
            message: "✅ Supabase connected successfully!",
            connection: "Active",
            ready: "Ready for queries",
            sampleRows: data?.length || 0,
        });
    } catch (error) {
        res.status(500).json({
            message: "❌ Supabase connection failed",
            error: error.message
        });
    }
});

// Global Express error handler to preserve CORS headers on unexpected errors
app.use((err, req, res, next) => {
  console.error("❌ Express unhandled error:", err);
  if (!res.headersSent) {
    res.status(err.status || 500).json({
      error: err.message || "Internal Server Error",
    });
  }
});

if (require.main === module) {
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

// Handle unhandled errors
process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});

module.exports = app;