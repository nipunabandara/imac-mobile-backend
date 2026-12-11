const supabase = require("./config/db");

async function checkOrders() {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5);
    
    if (error) {
      console.error("Error fetching orders:", error);
    } else {
      console.log("Orders:", JSON.stringify(data, null, 2));
    }
  } catch (err) {
    console.error("Unexpected error:", err);
  }
}

checkOrders();
