const supabase = require("../config/db");

// Get Stripe Secret Key safely
const getStripeSecretKey = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured in environment variables.");
  }

  return secretKey;
};

// Direct Stripe REST API request
const stripeRequest = async (method, endpoint, body = null) => {
  const secretKey = getStripeSecretKey();

  const options = {
    method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
  };

  if (body) {
    options.body = new URLSearchParams(body).toString();
  }

  const response = await fetch(`https://api.stripe.com${endpoint}`, options);

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      data?.error?.message || `Stripe API request failed with status ${response.status}`;

    const error = new Error(errorMessage);
    error.type = data?.error?.type || "StripeAPIError";
    error.code = data?.error?.code || null;
    error.statusCode = response.status;

    throw error;
  }

  return data;
};

// Create Stripe Checkout Session
const createStripeSession = async (req, res) => {
  try {
    const { order_id, amount, currency = "LKR" } = req.body;

    if (!order_id || !amount) {
      return res.status(400).json({
        error: "order_id and amount are required",
      });
    }

    const secretKey = getStripeSecretKey();

    const frontendUrl =
      process.env.FRONTEND_URL || "http://localhost:3000";

    const backendUrl =
      process.env.BACKEND_URL || "http://localhost:5000";

    const amountInSmallestUnit = Math.round(parseFloat(amount) * 100);

    if (!Number.isFinite(amountInSmallestUnit) || amountInSmallestUnit <= 0) {
      return res.status(400).json({
        error: "Invalid payment amount",
      });
    }

    console.log("=== Stripe Checkout Request ===");
    console.log("Stripe key configured:", !!secretKey);
    console.log(
      "Stripe key type:",
      secretKey.startsWith("sk_test_")
        ? "TEST"
        : secretKey.startsWith("sk_live_")
          ? "LIVE"
          : "UNKNOWN"
    );
    console.log("Order ID:", order_id);
    console.log("Currency:", currency.toLowerCase());
    console.log("Amount:", amountInSmallestUnit);

    const stripeData = {
      "payment_method_types[0]": "card",

      "line_items[0][price_data][currency]": currency.toLowerCase(),
      "line_items[0][price_data][product_data][name]":
        `iMac Mobile Order #${order_id.substring(0, 8)}`,
      "line_items[0][price_data][product_data][description]":
        `Payment for Order ID: ${order_id}`,
      "line_items[0][price_data][unit_amount]":
        String(amountInSmallestUnit),
      "line_items[0][quantity]": "1",

      mode: "payment",

      success_url:
        `${backendUrl}/api/payment/stripe-success` +
        `?order_id=${encodeURIComponent(order_id)}` +
        `&session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${frontendUrl}/payment-cancel?order_id=${encodeURIComponent(order_id)}`,

      "metadata[order_id]": order_id,
    };

    console.log("Sending Checkout Session request directly to Stripe...");

    const session = await stripeRequest(
      "POST",
      "/v1/checkout/sessions",
      stripeData
    );

    console.log("✅ Stripe Checkout Session created successfully");
    console.log("Stripe Session ID:", session.id);

    return res.json({
      session_id: session.id,
      session_url: session.url,
    });
  } catch (error) {
    console.error("❌ Error creating Stripe Session:");
    console.error("Stripe Error Type:", error.type || "N/A");
    console.error("Stripe Error Code:", error.code || "N/A");
    console.error(
      "Stripe Error StatusCode:",
      error.statusCode || error.status || "N/A"
    );
    console.error("Stripe Error Message:", error.message || "N/A");

    return res.status(500).json({
      error: error.message || "Unable to create Stripe Checkout Session",
    });
  }
};

// Handle Stripe Success Callback Redirect
const handleStripeSuccess = async (req, res) => {
  try {
    const { order_id, session_id } = req.query;

    if (!order_id || !session_id) {
      return res.status(400).send("Missing order_id or session_id");
    }

    console.log("Retrieving Stripe Checkout Session:", session_id);

    // Retrieve Checkout Session directly from Stripe REST API
    const session = await stripeRequest(
      "GET",
      `/v1/checkout/sessions/${encodeURIComponent(session_id)}`
    );

    if (session.payment_status === "paid") {
      console.log(
        `✅ Stripe Payment succeeded for Order ID: ${order_id}`
      );

      const { error } = await supabase
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("order_id", order_id);

      if (error) {
        console.error(
          "❌ Error updating payment_status to 'paid' in Supabase:",
          error.message
        );

        return res.status(500).send("Database update failed");
      }

      console.log(
        `🎉 Order payment_status updated to 'paid' for Order ID: ${order_id} via Stripe`
      );

      // Payment notification
      try {
        const {
          createNotificationForRoles,
        } = require("./notificationController");

        const amountPaid = session.amount_total
          ? (session.amount_total / 100).toFixed(2)
          : "0.00";

        const currency = session.currency
          ? session.currency.toUpperCase()
          : "LKR";

        await createNotificationForRoles(
          ["admin", "sales_manager"],
          "Payment Received",
          `Payment of ${currency} ${amountPaid} received for order #${order_id} via Stripe`
        );
      } catch (notifErr) {
        console.error(
          "⚠️ Error generating payment notification:",
          notifErr.message
        );
      }

      // Order confirmation email
      try {
        const {
          sendOrderConfirmationEmail,
        } = require("../services/emailService");

        await sendOrderConfirmationEmail(order_id);
      } catch (emailErr) {
        console.error(
          "⚠️ Error triggering order confirmation email for Stripe:",
          emailErr
        );
      }
    } else {
      console.warn(
        `⚠️ Stripe Payment status not paid: ${session.payment_status} for Order ID: ${order_id}`
      );
    }

    const frontendUrl =
      (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

    return res.redirect(`${frontendUrl}/profile?tab=orders`);
  } catch (error) {
    console.error("❌ Stripe success verification error:");
    console.error("Error Type:", error.type || "N/A");
    console.error("Error Code:", error.code || "N/A");
    console.error("Error Status:", error.statusCode || "N/A");
    console.error("Error Message:", error.message || "N/A");

    return res.status(500).send(
      "Verification error: " + error.message
    );
  }
};

module.exports = {
  createStripeSession,
  handleStripeSuccess,
};
