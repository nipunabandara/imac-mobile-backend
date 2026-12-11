const supabase = require("./config/db");

async function updateDeliveries() {
  console.log("--- Updating Delivery Statuses and Dates for Live Dashboard ---");

  // 1. Fetch all deliveries
  const { data: deliveries, error } = await supabase
    .from("deliveries")
    .select("delivery_id, order_id, delivery_status, created_at, delivered_date")
    .order("created_at", { ascending: false });

  if (error || !deliveries || deliveries.length === 0) {
    console.error("Error fetching deliveries:", error?.message);
    return;
  }

  console.log(`Found ${deliveries.length} total deliveries in database.`);

  const now = new Date();

  // Distribute statuses & dates across deliveries
  for (let i = 0; i < deliveries.length; i++) {
    const item = deliveries[i];
    let newStatus = 'completed';
    let daysAgo = Math.floor(Math.random() * 60); // 0 to 60 days ago

    if (i < 8) {
      newStatus = 'handed to delivery service';
      daysAgo = Math.floor(Math.random() * 3); // 0 to 2 days ago
    } else if (i < 15) {
      newStatus = 'dispatched';
      daysAgo = Math.floor(Math.random() * 3);
    } else if (i < 25) {
      newStatus = 'assigned';
      daysAgo = Math.floor(Math.random() * 5);
    } else if (i < 35) {
      newStatus = 'pending';
      daysAgo = Math.floor(Math.random() * 5);
    } else if (i < 120) {
      newStatus = 'completed';
      daysAgo = Math.floor(Math.random() * 6); // Within last 7 days
    } else if (i < 250) {
      newStatus = 'completed';
      daysAgo = Math.floor(Math.random() * 25) + 6; // Within last 30 days
    } else {
      newStatus = 'completed';
      daysAgo = Math.floor(Math.random() * 60) + 30; // 30-90 days ago
    }

    const createdDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const deliveredDate = ['completed', 'delivered'].includes(newStatus) ? createdDate.toISOString() : null;

    // Update delivery record
    await supabase
      .from("deliveries")
      .update({
        delivery_status: newStatus,
        created_at: createdDate.toISOString(),
        delivered_date: deliveredDate
      })
      .eq("delivery_id", item.delivery_id);

    // Also sync status on orders table
    await supabase
      .from("orders")
      .update({
        order_status: newStatus,
        created_at: createdDate.toISOString()
      })
      .eq("order_id", item.order_id);
  }

  console.log("✅ Successfully updated deliveries and orders with realistic live statuses and dates!");
}

updateDeliveries();
