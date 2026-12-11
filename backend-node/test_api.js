const supabase = require("./config/db");

async function check() {
  const userId = '1f539e93-18b3-4f07-900c-6ff89bc55a84';
  
  console.log("--- Testing Backend getDeliveries Query ---");
  const { data, error } = await supabase
    .from("deliveries")
    .select("*, orders(*, users(name), order_items(*, products(*))), users(name)")
    .eq("delivery_manager_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("❌ Supabase select error:", error.message);
  } else {
    console.log("✅ Query succeeded!");
    console.log("Total deliveries fetched:", data.length);
    
    // Check status distribution of fetched deliveries
    const counts = {};
    data.forEach(d => {
      const status = d.delivery_status || 'unknown';
      counts[status] = (counts[status] || 0) + 1;
    });
    console.log("Fetched deliveries status counts:", counts);

    // Check if any order is null (indicating a join mismatch)
    const nullOrders = data.filter(d => !d.orders);
    console.log("Deliveries missing orders join:", nullOrders.length);
    if (nullOrders.length > 0) {
      console.log("Sample null order delivery IDs:", nullOrders.slice(0, 5).map(d => d.delivery_id));
    }
  }
}

check();
