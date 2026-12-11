const supabase = require("../config/db");

/**
 * Create forecast results (from external ML service)
 * @route POST /api/forecast
 * @param {string} product_id - Product ID
 * @param {string} forecast_date - Forecast date
 * @param {number} predicted_quantity - Predicted quantity demand
 * @param {number} confidence_interval - Confidence interval percentage
 * @param {string} forecast_model - Model used (Prophet, ARIMA, etc.)
 */
exports.createForecast = async (req, res) => {
    try {
        const { product_id, forecast_date, predicted_quantity, confidence_interval, forecast_model } = req.body;

        // Validate input
        if (!product_id || !forecast_date || !predicted_quantity) {
            return res.status(400).json({
                message: "❌ Missing required fields: product_id, forecast_date, predicted_quantity"
            });
        }

        // Verify product exists
        const { data: product, error: productError } = await supabase
            .from("products")
            .select("*")
            .eq("product_id", product_id)
            .single();

        if (productError || !product) {
            return res.status(404).json({ message: "❌ Product not found" });
        }

        // Create forecast record
        const { data, error } = await supabase
            .from("forecast_results")
            .insert([
                {
                    product_id,
                    forecast_date,
                    predicted_quantity: parseInt(predicted_quantity),
                    confidence_interval: parseFloat(confidence_interval) || 95,
                    forecast_model: forecast_model || "Prophet",
                    created_at: new Date().toISOString(),
                    status: "pending" // pending, approved, implemented, archived
                }
            ])
            .select();

        if (error) {
            return res.status(400).json({ message: "❌ Error creating forecast", error: error.message });
        }

        res.status(201).json({
            message: "✅ Forecast created successfully",
            forecast: data[0]
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Get forecast results by product ID
 * @route GET /api/forecast/product/:product_id
 * @param {string} product_id - Product ID
 * @param {number} limit - Number of forecasts to return (default 10)
 */
exports.getForecastByProduct = async (req, res) => {
    try {
        const { product_id } = req.params;
        const { limit = 10 } = req.query;

        const { data, error } = await supabase
            .from("forecast_results")
            .select("*")
            .eq("product_id", product_id)
            .order("forecast_date", { ascending: false })
            .limit(parseInt(limit));

        if (error) {
            return res.status(400).json({ message: "❌ Error fetching forecasts", error: error.message });
        }

        if (data.length === 0) {
            return res.status(404).json({ message: "ℹ️ No forecasts found for this product" });
        }

        res.status(200).json({
            message: "✅ Forecasts retrieved",
            product_id,
            count: data.length,
            forecasts: data
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Get all pending forecasts (for admin review)
 * @route GET /api/forecast/pending
 */
exports.getPendingForecasts = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("forecast_results")
            .select("*, products(product_id, product_name, stock_quantity, reorder_level)")
            .eq("status", "pending")
            .order("created_at", { ascending: false });

        if (error) {
            return res.status(400).json({ message: "❌ Error fetching pending forecasts", error: error.message });
        }

        res.status(200).json({
            message: "✅ Pending forecasts retrieved",
            count: data.length,
            forecasts: data
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Suggest reorder quantity based on forecast
 * @route GET /api/forecast/suggest-reorder/:product_id
 * @param {string} product_id - Product ID
 */
exports.suggestReorderQuantity = async (req, res) => {
    try {
        const { product_id } = req.params;

        // Get product details
        const { data: product, error: productError } = await supabase
            .from("products")
            .select("*")
            .eq("product_id", product_id)
            .single();

        if (productError || !product) {
            return res.status(404).json({ message: "❌ Product not found" });
        }

        // Get latest forecast
        const { data: forecasts, error: forecastError } = await supabase
            .from("forecast_results")
            .select("*")
            .eq("product_id", product_id)
            .eq("status", "approved")
            .order("forecast_date", { ascending: false })
            .limit(1);

        if (forecastError) {
            return res.status(400).json({ message: "❌ Error fetching forecast", error: forecastError.message });
        }

        const currentStock = product.stock_quantity || 0;
        const reorderLevel = product.reorder_level || 0;
        const predictedDemand = forecasts.length > 0 ? forecasts[0].predicted_quantity : 0;

        // Reorder quantity calculation
        let reorderQuantity = 0;
        let recommendation = "No action needed";
        let severity = "low";

        if (currentStock <= reorderLevel) {
            // Calculate optimal order quantity (1.5x predicted demand + buffer)
            reorderQuantity = Math.ceil(predictedDemand * 1.5) || Math.ceil(reorderLevel * 2);
            recommendation = `Order ${reorderQuantity} units`;
            severity = currentStock < reorderLevel / 2 ? "critical" : "medium";
        } else if (predictedDemand > currentStock) {
            reorderQuantity = Math.ceil(predictedDemand * 0.5); // Half buffer
            recommendation = `Stock running low for predicted demand. Consider ordering ${reorderQuantity} additional units`;
            severity = "medium";
        }

        res.status(200).json({
            message: "✅ Reorder suggestion generated",
            product_id,
            productName: product.product_name,
            currentStock,
            reorderLevel,
            predictedDemand,
            suggestedReorderQuantity: reorderQuantity,
            recommendation,
            severity,
            forecastAccuracy: forecasts.length > 0 ? forecasts[0].confidence_interval : "N/A"
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Get forecast analytics dashboard
 * @route GET /api/forecast/analytics
 * @param {string} status - Filter by status (pending, approved, implemented)
 */
exports.getForecastAnalytics = async (req, res) => {
    try {
        const { status } = req.query;

        // Get all forecasts (optionally filtered by status)
        let query = supabase
            .from("forecast_results")
            .select("*, products(product_id, product_name, category_id, stock_quantity)");

        if (status) {
            query = query.eq("status", status);
        }

        const { data: forecasts, error } = await query;

        if (error) {
            return res.status(400).json({ message: "❌ Error fetching forecasts", error: error.message });
        }

        // Analytics calculations
        const totalForecasts = forecasts.length;
        const statusBreakdown = {
            pending: forecasts.filter(f => f.status === "pending").length,
            approved: forecasts.filter(f => f.status === "approved").length,
            implemented: forecasts.filter(f => f.status === "implemented").length,
            archived: forecasts.filter(f => f.status === "archived").length
        };

        const totalPredictedDemand = forecasts.reduce((sum, f) => sum + (f.predicted_quantity || 0), 0);
        const avgConfidenceInterval = forecasts.length > 0
            ? forecasts.reduce((sum, f) => sum + (f.confidence_interval || 95), 0) / forecasts.length
            : 0;

        // Products needing urgent reorder
        const urgentReorders = forecasts
            .filter(f => f.products && f.products.stock_quantity <= f.products.reorder_level)
            .map(f => ({
                product_id: f.product_id,
                productName: f.products.product_name,
                currentStock: f.products.stock_quantity,
                predictedDemand: f.predicted_quantity,
                urgency: f.products.stock_quantity < (f.products.reorder_level / 2) ? "critical" : "high"
            }));

        res.status(200).json({
            message: "✅ Forecast analytics retrieved",
            analytics: {
                totalForecasts,
                statusBreakdown,
                totalPredictedDemand,
                avgConfidenceInterval: avgConfidenceInterval.toFixed(2),
                urgentReorders,
                urgentCount: urgentReorders.length
            }
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Update forecast status (approve, implement, archive)
 * @route PUT /api/forecast/:forecast_id/status
 * @param {string} forecast_id - Forecast ID
 * @param {string} status - New status (approved, implemented, archived)
 */
exports.updateForecastStatus = async (req, res) => {
    try {
        const { forecast_id } = req.params;
        const { status } = req.body;

        if (!["pending", "approved", "implemented", "archived"].includes(status)) {
            return res.status(400).json({ message: "❌ Invalid status value" });
        }

        const { data, error } = await supabase
            .from("forecast_results")
            .update({
                status,
                updated_at: new Date().toISOString()
            })
            .eq("forecast_id", forecast_id)
            .select();

        if (error) {
            return res.status(400).json({ message: "❌ Error updating forecast", error: error.message });
        }

        if (data.length === 0) {
            return res.status(404).json({ message: "❌ Forecast not found" });
        }

        res.status(200).json({
            message: "✅ Forecast status updated",
            forecast: data[0]
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Get forecast comparison between multiple products
 * @route GET /api/forecast/compare
 * @param {string} product_ids - Comma-separated product IDs
 */
exports.compareForecast = async (req, res) => {
    try {
        const { product_ids } = req.query;

        if (!product_ids) {
            return res.status(400).json({ message: "❌ product_ids parameter required" });
        }

        const ids = product_ids.split(",");

        const { data, error } = await supabase
            .from("forecast_results")
            .select("*, products(product_id, product_name, category_id)")
            .in("product_id", ids)
            .order("forecast_date", { ascending: false });

        if (error) {
            return res.status(400).json({ message: "❌ Error fetching forecasts", error: error.message });
        }

        // Group by product
        const comparison = {};
        data.forEach(forecast => {
            if (!comparison[forecast.product_id]) {
                comparison[forecast.product_id] = {
                    productName: forecast.products.product_name,
                    forecasts: []
                };
            }
            comparison[forecast.product_id].forecasts.push(forecast);
        });

        res.status(200).json({
            message: "✅ Forecast comparison retrieved",
            comparison
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};
