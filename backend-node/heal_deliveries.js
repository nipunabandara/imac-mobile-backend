const supabase = require("./config/db");

async function heal() {
  console.log("--- Starting Database Healing Migration ---");

  // 1. Fetch active delivery manager ID
  const { data: managers, error: managerErr } = await supabase
    .from("users")
    .select("user_id")
    .eq("role", "delivery_manager")
    .eq("status", "active")
    .limit(1);

  if (managerErr || !managers || managers.length === 0) {
    console.error("❌ Failed to find active delivery manager:", managerErr?.message || "No manager found");
    return;
  }
  const managerId = managers[0].user_id;
  console.log(`Using Delivery Manager ID: ${managerId}`);

  // 2. Fetch all orders
  const { data: orders, error: ordersErr } = await supabase
    .from("orders")
    .select("order_id, order_status, created_at");

  if (ordersErr) {
    console.error("❌ Failed to fetch orders:", ordersErr.message);
    return;
  }

  // 3. Fetch all existing deliveries
  const { data: deliveries, error: deliveriesErr } = await supabase
    .from("deliveries")
    .select("order_id");

  if (deliveriesErr) {
    console.error("❌ Failed to fetch deliveries:", deliveriesErr.message);
    return;
  }

  const existingOrderIds = new Set(deliveries.map(d => d.order_id));
  const targetStatuses = ['assigned', 'approved', 'handed to delivery service', 'dispatched', 'delivered', 'completed'];
  
  const missingOrders = orders.filter(o => 
    targetStatuses.includes(o.order_status?.toLowerCase()) && 
    !existingOrderIds.has(o.order_id)
  );

  console.log(`Found ${missingOrders.length} missing delivery records.`);

  if (missingOrders.length === 0) {
    console.log("✅ No missing delivery records. Database is healthy!");
    return;
  }

  // 4. Build delivery insertion records
  const newDeliveries = missingOrders.map(o => {
    const orderStatus = o.order_status?.toLowerCase();
    
    // Map order status to delivery status equivalent
    let deliveryStatus = 'pending';
    if (['completed', 'delivered'].includes(orderStatus)) {
      deliveryStatus = 'completed';
    } else if (['handed to delivery service', 'dispatched', 'shipped'].includes(orderStatus)) {
      deliveryStatus = 'handed to delivery service';
    }

    // Set delivered date if order is completed
    const deliveredDate = ['completed', 'delivered'].includes(orderStatus) ? o.created_at : null;

    return {
      order_id: o.order_id,
      delivery_manager_id: managerId,
      delivery_status: deliveryStatus,
      estimated_delivery_date: new Date(new Date(o.created_at).getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      delivered_date: deliveredDate,
      created_at: o.created_at
    };
  });

  // 5. Insert deliveries in chunks to prevent large request failures
  const chunkSize = 50;
  let insertedCount = 0;
  for (let i = 0; i < newDeliveries.length; i += chunkSize) {
    const chunk = newDeliveries.slice(i, i + chunkSize);
    const { error: insertErr } = await supabase
      .from("deliveries")
      .insert(chunk);

    if (insertErr) {
      console.error(`❌ Failed to insert chunk starting at index ${i}:`, insertErr.message);
    } else {
      insertedCount += chunk.length;
      console.log(`Inserted chunk of ${chunk.length} deliveries. Progress: ${insertedCount}/${newDeliveries.length}`);
    }
  }

  console.log(`🏁 Migration complete. Successfully created ${insertedCount} missing delivery records!`);
}

heal();
