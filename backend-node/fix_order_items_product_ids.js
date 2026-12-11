const supabase = require("./config/db");

async function fixOrderItems() {
  console.log("--- Checking Real Products and Order Items ---");

  // 1. Fetch all real products from products table
  const { data: products, error: prodErr } = await supabase
    .from("products")
    .select("product_id, product_name, price");

  if (prodErr || !products || products.length === 0) {
    console.error("❌ Error fetching products:", prodErr?.message || "No products found");
    return;
  }

  console.log(`Found ${products.length} real products in database:`);
  products.forEach((p, idx) => console.log(`${idx + 1}. [${p.product_id}] ${p.product_name} - Rs ${p.price}`));

  // 2. Fetch all order items
  const { data: orderItems, error: itemsErr } = await supabase
    .from("order_items")
    .select("order_item_id, product_id");

  if (itemsErr || !orderItems) {
    console.error("❌ Error fetching order items:", itemsErr?.message);
    return;
  }

  console.log(`Found ${orderItems.length} total order_items in database.`);

  const validProductIds = new Set(products.map(p => p.product_id));
  const invalidItems = orderItems.filter(item => !validProductIds.has(item.product_id));

  console.log(`Found ${invalidItems.length} order_items with invalid/dummy product_id that don't exist in products table.`);

  if (invalidItems.length === 0) {
    console.log("✅ All order_items already have valid product IDs!");
    return;
  }

  console.log("Re-linking order_items to real database products...");

  // Randomly assign valid product IDs to order_items
  const chunkSize = 50;
  for (let i = 0; i < invalidItems.length; i += chunkSize) {
    const chunk = invalidItems.slice(i, i + chunkSize);
    await Promise.all(chunk.map((item, idx) => {
      const realProduct = products[(i + idx) % products.length];
      return supabase
        .from("order_items")
        .update({
          product_id: realProduct.product_id,
          price: realProduct.price
        })
        .eq("order_item_id", item.order_item_id);
    }));
    console.log(`Updated ${Math.min(i + chunkSize, invalidItems.length)}/${invalidItems.length} order items...`);
  }

  console.log("🎉 Successfully linked all order_items to real database products!");
}

fixOrderItems();
