const supabase = require("../config/db");

const { getDeliveryCalculationsInternal } = require("./deliveryController");

let hasNewColumns = null;

const checkNewColumns = async () => {
  if (hasNewColumns !== null) return hasNewColumns;
  try {
    const { error } = await supabase
      .from("orders")
      .select('"nearestCity", "deliveryAddress", "latitude", "longitude", "distanceKm", "distanceCalculationType", "deliveryZone", "estimatedDeliveryTime", "deliveryFee", "deliveryMethod", "isUrgent", "isHighValue", "priorityLevel"')
      .limit(1);
    if (!error) {
      hasNewColumns = true;
      console.log("✅ orders table has structured delivery columns.");
    } else {
      hasNewColumns = false;
      console.log("⚠️ orders table is missing structured delivery columns. Fallback to delivery_address text dump only.");
    }
  } catch (e) {
    hasNewColumns = false;
    console.log("⚠️ Failed to check orders table columns:", e.message);
  }
  return hasNewColumns;
};

// Place order
const placeOrder = async (req, res) => {
  try {
    const { user_id } = req.user;
    const {
      recipient_name,
      street_address,
      nearestCity,
      nearest_city,
      postal_code,
      district,
      customer_phone,
      payment_method,
      orderItems,
      delivery_method,
      total_amount,
      delivery_address
    } = req.body;

    const selectedNearestCity = nearestCity || nearest_city || district || 'Kurunegala';

    let subtotal = 0;
    if (orderItems && orderItems.length > 0) {
      subtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    let finalDeliveryAddress = delivery_address;
    let finalTotalAmount = total_amount;
    let calcs = null;
    let priorityLabel = 'Normal';
    let accuracyLabel = 'Nearest City Estimate';
    let estRangeStr = '1-2 business days';

    if (recipient_name && street_address) {
      // Backend Recalculates and Recalibrates all values to ensure absolute truth
      calcs = await getDeliveryCalculationsInternal(street_address, selectedNearestCity, subtotal, delivery_method || 'standard');
      
      priorityLabel = calcs.priority === 'Highest' ? 'Urgent + High-Value' :
                      calcs.priority === 'High' ? 'Urgent' :
                      'Normal';

      accuracyLabel = calcs.calculationType === 'EXACT_LOCATION' ? 'Exact Location' : 'Nearest City Estimate';
      estRangeStr = calcs.isExpress ? calcs.expressRange : calcs.standardRange;

      finalDeliveryAddress = `Recipient Name: ${recipient_name}
Address: ${street_address}
Nearest City: ${selectedNearestCity}
Calculation: ${accuracyLabel}
District: ${district || 'N/A'}
Postal Code: ${postal_code || 'N/A'}
Place ID: ${calcs.placeId || 'N/A'}
Latitude: ${calcs.customerLocation?.lat || 'N/A'}
Longitude: ${calcs.customerLocation?.lng || 'N/A'}
Distance: ${calcs.distance} km
Delivery Zone: ${calcs.zone}
Delivery Method: ${calcs.isExpress ? 'Express' : 'Standard'}
Delivery Fee: Rs. ${calcs.fee}
Urgent Status: ${calcs.isExpress ? 'Yes' : 'No'}
High-Value Status: ${calcs.isHighValue ? 'Yes' : 'No'}
Priority: ${priorityLabel}
Estimated Delivery: ${estRangeStr}
Route Duration: ${calcs.durationText || 'N/A'}`;

      finalTotalAmount = subtotal + calcs.fee;
    } else {
      // Fallback
      finalTotalAmount = subtotal + 200;
    }

    // Check if new structured database columns exist
    const exists = await checkNewColumns();

    const insertPayload = {
      user_id,
      total_amount: finalTotalAmount,
      payment_method,
      delivery_address: finalDeliveryAddress,
      customer_phone,
      payment_status: "pending",
      order_status: "processing",
    };

    if (exists && calcs) {
      insertPayload.deliveryAddress = street_address;
      insertPayload.nearestCity = selectedNearestCity;
      insertPayload.latitude = calcs.customerLocation?.lat || null;
      insertPayload.longitude = calcs.customerLocation?.lng || null;
      insertPayload.distanceKm = calcs.distance || null;
      insertPayload.distanceCalculationType = calcs.calculationType;
      insertPayload.deliveryZone = calcs.zone;
      insertPayload.estimatedDeliveryTime = estRangeStr;
      insertPayload.deliveryFee = calcs.fee;
      insertPayload.deliveryMethod = calcs.isExpress ? 'Express' : 'Standard';
      insertPayload.isUrgent = calcs.isExpress;
      insertPayload.isHighValue = calcs.isHighValue;
      insertPayload.priorityLevel = priorityLabel;
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert([insertPayload])
      .select()
      .single();

    if (orderError) throw orderError;

    // Add order items
    if (orderItems && orderItems.length > 0) {
      const items = orderItems.map(item => ({
        order_id: order.order_id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(items);

      if (itemsError) throw itemsError;

      // Delete ordered items from user's cart
      const productIds = orderItems.map(item => item.product_id);
      const { error: cartDeleteError } = await supabase
        .from("cart")
        .delete()
        .eq("user_id", user_id)
        .in("product_id", productIds);

      if (cartDeleteError) {
        console.error("⚠️ Error clearing ordered items from cart:", cartDeleteError.message);
      }
    }

    // Trigger Admin/Sales Manager notifications for the new order
    try {
      const { data: userData } = await supabase
        .from("users")
        .select("name")
        .eq("user_id", user_id)
        .single();
      const customerName = userData?.name || "Customer";

      const { createNotificationForRoles } = require("./notificationController");
      await createNotificationForRoles(
        ["admin", "sales_manager"],
        "New Order",
        `Customer ${customerName} placed order #${order.order_id}`
      );
    } catch (notifErr) {
      console.error("⚠️ Error generating new order notification:", notifErr.message);
    }

    // Trigger Order Confirmation Email for COD orders immediately
    if (payment_method?.toLowerCase() === "cod") {
      try {
        const { sendOrderConfirmationEmail } = require("../services/emailService");
        await sendOrderConfirmationEmail(order.order_id);
      } catch (emailErr) {
        console.error("⚠️ Error triggering order confirmation email for COD:", emailErr);
      }
    }

    res.status(201).json({
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all orders (admin/order_manager only)
const getAllOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("*, users(name), order_items(*, products(product_name, image_url))")
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get user orders
const getOrders = async (req, res) => {
  try {
    const { user_id } = req.user;

    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*, products(product_name, image_url))")
      .eq("user_id", user_id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get order by ID
const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { user_id } = req.user;

    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*, products(*)), deliveries(*)")
      .eq("order_id", orderId)
      .eq("user_id", user_id)
      .single();

    if (error) throw error;

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update order status (admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { order_status, payment_status, priorityLevel, delivery_address, cancellation_reason } = req.body;

    // Fetch current order status and payment method
    const { data: currentOrder, error: fetchError } = await supabase
      .from("orders")
      .select("*")
      .eq("order_id", orderId)
      .single();

    if (fetchError) throw fetchError;

    const finalPaymentStatus = payment_status || currentOrder.payment_status;
    const finalOrderStatus = order_status || currentOrder.order_status;
    const paymentMethod = currentOrder.payment_method;

    const isOnlinePayment = ["card", "stripe"].includes(paymentMethod?.toLowerCase());
    const isPaymentCompleted = ["completed", "paid"].includes(finalPaymentStatus?.toLowerCase());

    if (
      isOnlinePayment &&
      !isPaymentCompleted &&
      ["confirmed", "delivered", "shipped", "assigned", "approved"].includes(finalOrderStatus?.toLowerCase())
    ) {
      return res.status(400).json({
        error: "Cannot confirm or process order: Online card payment must be completed first."
      });
    }

    const exists = await checkNewColumns();
    const updatePayload = {};
    if (order_status !== undefined) updatePayload.order_status = order_status;
    if (payment_status !== undefined) updatePayload.payment_status = payment_status;
    if (delivery_address !== undefined) updatePayload.delivery_address = delivery_address;
    if (cancellation_reason !== undefined) {
      const baseAddress = delivery_address !== undefined ? delivery_address : currentOrder.delivery_address;
      updatePayload.delivery_address = `${baseAddress}\nCancellation Reason: ${cancellation_reason}`;
    }
    if (exists && priorityLevel !== undefined) {
      updatePayload.priorityLevel = priorityLevel;
    }

    const { data, error } = await supabase
      .from("orders")
      .update(updatePayload)
      .eq("order_id", orderId)
      .select()
      .single();

    if (error) throw error;

    // Trigger Order Approval Email and Auto-Assign Delivery when status is updated to assigned, confirmed, or approved
    if (["confirmed", "assigned", "approved"].includes(order_status?.toLowerCase())) {
      try {
        const { sendOrderApprovedEmail } = require("../services/emailService");
        await sendOrderApprovedEmail(orderId);
      } catch (emailErr) {
        console.error("⚠️ Error triggering order approved email:", emailErr);
      }

      // If status is updated to 'assigned' or 'approved', automatically create the delivery assignment
      if (["assigned", "approved"].includes(order_status?.toLowerCase())) {
        try {
          // Fetch first active delivery manager
          const { data: managers, error: managerError } = await supabase
            .from("users")
            .select("user_id")
            .eq("role", "delivery_manager")
            .eq("status", "active")
            .limit(1);

          if (!managerError && managers && managers.length > 0) {
            const managerId = managers[0].user_id;

            // Check if delivery already exists for this order to prevent duplicates
            const { data: existingDelivery } = await supabase
              .from("deliveries")
              .select("delivery_id")
              .eq("order_id", orderId)
              .maybeSingle();

            if (!existingDelivery) {
              // Insert delivery record
              const { error: insertError } = await supabase
                .from("deliveries")
                .insert([{
                  order_id: orderId,
                  delivery_manager_id: managerId,
                  delivery_status: "pending", // displays as Assigned in DM Dashboard
                  estimated_delivery_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString() // 2 days from now
                }]);

              if (insertError) {
                console.error("❌ Failed to auto-create delivery record:", insertError.message);
              } else {
                console.log(`✅ Auto-created delivery record for Order #${orderId} assigned to Manager #${managerId}`);
              }
            }
          } else {
            console.warn("⚠️ No active delivery manager found to assign the order.");
          }
        } catch (assignErr) {
          console.error("⚠️ Error in auto-assigning delivery:", assignErr);
        }
      }
    }

    // Trigger Order Handed to Delivery Email when status is updated to out for delivery, handed to delivery service, dispatched, or shipped
    if (["handed to delivery service", "out for delivery", "dispatched", "shipped"].includes(order_status?.toLowerCase())) {
      try {
        const { sendOrderHandedToDeliveryEmail } = require("../services/emailService");
        await sendOrderHandedToDeliveryEmail(orderId);
      } catch (emailErr) {
        console.error("⚠️ Error triggering order handed to delivery email:", emailErr);
      }
    }

    if (data && cancellation_reason !== undefined) {
      data.cancellation_reason = cancellation_reason;
    }

    res.json({
      message: "Order status updated",
      order: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  placeOrder,
  getOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
