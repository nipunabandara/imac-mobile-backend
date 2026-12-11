const supabase = require("./config/db");
require("dotenv").config();

async function testAddProduct() {
  try {
    console.log("🧪 Testing product creation...\n");

    const testProduct = {
      product_name: "Test iPhone 16",
      brand: "Apple",
      model: "iPhone 16 Pro",
      price: 99999,
      stock_quantity: 50,
      ram: "8GB",
      storage: "256GB",
      camera: "48MP",
      battery: "3500mAh",
      processor: "A18 Pro",
      description: "Premium flagship smartphone",
      category_id: null, // Optional - can be null
      image_url: "https://example.com/image.jpg",
      reorder_level: 10,
      status: "available"
    };

    console.log("📝 Product data:", testProduct);
    console.log("\n📤 Sending to database...\n");

    const { data, error } = await supabase
      .from("products")
      .insert([testProduct])
      .select()
      .single();

    if (error) {
      console.error("❌ ERROR:", error);
      console.error("Details:", error.details);
      console.error("Hint:", error.hint);
      console.error("Code:", error.code);
      process.exit(1);
    }

    console.log("✅ SUCCESS! Product created:");
    console.log(data);
    process.exit(0);
  } catch (err) {
    console.error("❌ Exception:", err);
    process.exit(1);
  }
}

testAddProduct();
