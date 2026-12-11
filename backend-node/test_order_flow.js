const jwt = require("jsonwebtoken");
const axios = require("axios");
const path = require("path");
const supabase = require("./config/db");
require("dotenv").config({ path: path.join(__dirname, ".env") });

async function runTest() {
  console.log("🚀 Starting Order Management Flow Integration Test...");

  // 1. Fetch Sales Manager info
  const { data: salesManager, error: smError } = await supabase
    .from("users")
    .select("*")
    .eq("role", "sales_manager")
    .limit(1)
    .single();

  if (smError || !salesManager) {
    console.error("❌ Failed to fetch sales manager user:", smError?.message || "No sales manager found.");
    return;
  }
  console.log(`✅ Found Sales Manager: ${salesManager.email} (ID: ${salesManager.user_id})`);

  // 2. Generate Sales Manager JWT Token
  const secret = process.env.JWT_SECRET || "mysecretkey";
  const token = jwt.sign(
    {
      user_id: salesManager.user_id,
      email: salesManager.email,
      role: salesManager.role
    },
    secret,
    { expiresIn: "1h" }
  );
  console.log("✅ Generated Sales Manager JWT Token.");

  // 3. Fetch processing orders from database
  const { data: processingOrders, error: poError } = await supabase
    .from("orders")
    .select("*")
    .eq("order_status", "processing")
    .order("created_at", { ascending: false });

  if (poError || !processingOrders || processingOrders.length < 2) {
    console.error("❌ Need at least 2 processing orders in DB for testing. Found:", processingOrders?.length || 0);
    return;
  }
  console.log(`✅ Found ${processingOrders.length} processing orders.`);

  const approveable = processingOrders.filter(o => 
    !['card', 'stripe'].includes(o.payment_method?.toLowerCase()) || 
    ['completed', 'paid'].includes(o.payment_status?.toLowerCase())
  );
  
  const cancelable = processingOrders.filter(o => o.order_id !== approveable[0]?.order_id);

  if (approveable.length === 0 || cancelable.length === 0) {
    console.error("❌ Need both an approveable order and a cancelable order for testing.");
    return;
  }

  const orderToApprove = approveable[0];
  const orderToCancel = cancelable[0];
  console.log(`\n--- Test 1: Approving Order #${orderToApprove.order_id} ---`);
  
  try {
    const approveResponse = await axios.put(
      `http://localhost:5001/api/orders/${orderToApprove.order_id}`,
      { order_status: "approved" },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("Response status:", approveResponse.status);
    
    // Check database to verify order status update
    const { data: approvedOrder, error: fetchApproveError } = await supabase
      .from("orders")
      .select("*")
      .eq("order_id", orderToApprove.order_id)
      .single();

    if (fetchApproveError) throw fetchApproveError;
    console.log("Updated status in DB:", approvedOrder.order_status);

    if (approvedOrder.order_status !== "approved") {
      console.error("❌ Test failed: Order status is not 'approved'!");
    } else {
      console.log("✅ Order status is successfully 'approved'.");
    }

    // Check database to verify delivery assignment creation
    const { data: deliveries, error: fetchDelError } = await supabase
      .from("deliveries")
      .select("*, users(name)")
      .eq("order_id", orderToApprove.order_id);

    if (fetchDelError) throw fetchDelError;
    console.log(`Found ${deliveries.length} delivery assignments in DB.`);

    if (deliveries.length === 0) {
      console.error("❌ Test failed: No delivery assignment created!");
    } else if (deliveries.length > 1) {
      console.error("❌ Test failed: Duplicate delivery assignments created!");
    } else {
      const del = deliveries[0];
      console.log(`✅ Delivery successfully assigned to Manager: ${del.users?.name || "N/A"} (ID: ${del.delivery_manager_id})`);
      console.log(`✅ Delivery status is: ${del.delivery_status}`);
    }

    // Try approving again to verify no duplicates are created
    console.log("Submitting approve request again to check for duplicate prevention...");
    await axios.put(
      `http://localhost:5001/api/orders/${orderToApprove.order_id}`,
      { order_status: "approved" },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const { data: deliveries2 } = await supabase
      .from("deliveries")
      .select("delivery_id")
      .eq("order_id", orderToApprove.order_id);
    
    if (deliveries2.length > 1) {
      console.error("❌ Test failed: Duplicate delivery created on second approve request!");
    } else {
      console.log("✅ Duplicate prevention verified. Still only 1 delivery assignment exists.");
    }

  } catch (error) {
    console.error("❌ Error in Approve Flow testing:", error.response?.data || error.message);
  }

  console.log(`\n--- Test 2: Cancelling Order #${orderToCancel.order_id} ---`);
  
  try {
    const cancelReason = "Cancelled by integration test: Out of stock";
    const cancelResponse = await axios.put(
      `http://localhost:5001/api/orders/${orderToCancel.order_id}`,
      { 
        order_status: "cancelled",
        cancellation_reason: cancelReason
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("Response status:", cancelResponse.status);

    // Check database to verify cancel status and reason
    const { data: cancelledOrder, error: fetchCancelError } = await supabase
      .from("orders")
      .select("*")
      .eq("order_id", orderToCancel.order_id)
      .single();

    if (fetchCancelError) throw fetchCancelError;
    console.log("Updated status in DB:", cancelledOrder.order_status);
    const address = cancelledOrder.delivery_address || "";
    const hasReason = address.includes(`Cancellation Reason: ${cancelReason}`);
    console.log("Delivery Address in DB contains reason:", hasReason);

    if (cancelledOrder.order_status !== "cancelled") {
      console.error("❌ Test failed: Order status is not 'cancelled'!");
    } else if (!hasReason) {
      console.error("❌ Test failed: Cancellation reason was not saved in delivery_address!");
    } else {
      console.log("✅ Order is successfully 'cancelled' and reason is saved in database.");
    }

  } catch (error) {
    console.error("❌ Error in Cancel Flow testing:", error.response?.data || error.message);
  }

  console.log("\n🏁 Flow Integration Test Complete.");
}

runTest();
