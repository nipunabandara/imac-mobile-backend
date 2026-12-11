const supabase = require("./config/db");

async function check() {
  console.log("--- Checking Orders Statuses ---");
  const { data: orders, error: err } = await supabase
    .from("orders")
    .select("order_id, order_status, priorityLevel");
  
  if (err) {
    console.error("Error fetching orders:", err.message);
    return;
  }
  
  const statusCounts = {};
  orders.forEach(o => {
    const status = o.order_status?.toLowerCase() || 'unknown';
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  });
  console.log("Orders status counts:", statusCounts);

  console.log("\n--- Checking Deliveries ---");
  const { data: deliveries, error: err2 } = await supabase
    .from("deliveries")
    .select("delivery_id, order_id, delivery_status, delivery_manager_id");
  
  if (err2) {
    console.error("Error fetching deliveries:", err2.message);
    return;
  }
  console.log("Total deliveries in DB:", deliveries.length);

  const deliveryOrderIds = new Set(deliveries.map(d => d.order_id));
  
  const targetStatuses = ['assigned', 'approved', 'handed to delivery service', 'dispatched', 'delivered', 'completed'];
  const missingOrders = orders.filter(o => targetStatuses.includes(o.order_status?.toLowerCase()) && !deliveryOrderIds.has(o.order_id));
  
  console.log(`\nOrders with status ${JSON.stringify(targetStatuses)}:`, 
    orders.filter(o => targetStatuses.includes(o.order_status?.toLowerCase())).length
  );
  console.log("Missing delivery records for active/completed orders:", missingOrders.length);
  if (missingOrders.length > 0) {
    console.log("Sample missing orders:", missingOrders.slice(0, 5));
  }
}

check();
