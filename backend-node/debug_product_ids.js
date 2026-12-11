const supabase = require("./config/db");

async function debug() {
  const { data: products } = await supabase.from("products").select("product_id, product_name");
  const { data: items } = await supabase.from("order_items").select("order_item_id, product_id, price").limit(20);

  console.log("Sample Products in DB:");
  products.forEach(p => console.log(`[${p.product_id}] type:${typeof p.product_id} name:${p.product_name}`));

  console.log("\nSample Order Items in DB:");
  items.forEach(i => console.log(`[${i.product_id}] type:${typeof i.product_id}`));

  const productMap = {};
  products.forEach(p => {
    productMap[String(p.product_id).trim().toLowerCase()] = p.product_name;
  });

  console.log("\nMatching test:");
  items.forEach(i => {
    const key = String(i.product_id).trim().toLowerCase();
    console.log(`Item product_id '${i.product_id}' -> matched product: '${productMap[key] || "NOT FOUND"}'`);
  });
}

debug();
