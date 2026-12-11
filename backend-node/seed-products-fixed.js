const supabase = require("./config/db");
require("dotenv").config();

const products = [
  {
    product_name: "iPhone 16 Pro Max",
    brand: "Apple",
    model: "iPhone 16 Pro Max",
    price: 99999,
    stock_quantity: 75,
    ram: "8GB",
    storage: 512,
    camera: "48MP",
    battery: "4500mAh",
    processor: "A18 Pro",
    image_url: "https://via.placeholder.com/300?text=iPhone+16+Pro+Max",
    description: "Latest flagship iPhone with advanced AI features",
    reorder_level: 10
  },
  {
    product_name: "Samsung Galaxy S25 Ultra",
    brand: "Samsung",
    model: "S25 Ultra",
    price: 89999,
    stock_quantity: 60,
    ram: "12GB",
    storage: 256,
    camera: "200MP",
    battery: "5000mAh",
    processor: "Snapdragon 8 Elite",
    image_url: "https://via.placeholder.com/300?text=Galaxy+S25+Ultra",
    description: "Samsung's premium flagship with incredible camera",
    reorder_level: 10
  },
  {
    product_name: "OnePlus 13",
    brand: "OnePlus",
    model: "OnePlus 13",
    price: 64999,
    stock_quantity: 50,
    ram: "16GB",
    storage: 256,
    camera: "50MP",
    battery: "6000mAh",
    processor: "Snapdragon 8 Gen 3",
    image_url: "https://via.placeholder.com/300?text=OnePlus+13",
    description: "Fast charging flagship killer",
    reorder_level: 8
  },
  {
    product_name: "Google Pixel 9 Pro XL",
    brand: "Google",
    model: "Pixel 9 Pro XL",
    price: 79999,
    stock_quantity: 45,
    ram: "16GB",
    storage: 256,
    camera: "42MP",
    battery: "5550mAh",
    processor: "Google Tensor G4",
    image_url: "https://via.placeholder.com/300?text=Pixel+9+Pro+XL",
    description: "Best AI camera smartphone",
    reorder_level: 8
  },
  {
    product_name: "Xiaomi 15 Ultra",
    brand: "Xiaomi",
    model: "15 Ultra",
    price: 74999,
    stock_quantity: 55,
    ram: "16GB",
    storage: 512,
    camera: "50MP",
    battery: "6300mAh",
    processor: "Snapdragon 8 Gen 3",
    image_url: "https://via.placeholder.com/300?text=Xiaomi+15+Ultra",
    description: "Premium flagship with Leica optics",
    reorder_level: 8
  },
  {
    product_name: "Vivo X200 Pro",
    brand: "Vivo",
    model: "X200 Pro",
    price: 69999,
    stock_quantity: 40,
    ram: "12GB",
    storage: 256,
    camera: "50MP",
    battery: "6100mAh",
    processor: "Snapdragon 8 Elite",
    image_url: "https://via.placeholder.com/300?text=Vivo+X200+Pro",
    description: "Powerful flagship with premium design",
    reorder_level: 8
  },
  {
    product_name: "Motorola Edge 50 Ultra",
    brand: "Motorola",
    model: "Edge 50 Ultra",
    price: 64999,
    stock_quantity: 35,
    ram: "12GB",
    storage: 256,
    camera: "50MP",
    battery: "5000mAh",
    processor: "Snapdragon 8 Gen 3",
    image_url: "https://via.placeholder.com/300?text=Motorola+Edge+50",
    description: "Premium Motorola flagship",
    reorder_level: 8
  },
  {
    product_name: "POCO F7 Pro",
    brand: "POCO",
    model: "F7 Pro",
    price: 44999,
    stock_quantity: 80,
    ram: "12GB",
    storage: 256,
    camera: "50MP",
    battery: "5160mAh",
    processor: "Snapdragon 8 Gen 2",
    image_url: "https://via.placeholder.com/300?text=POCO+F7+Pro",
    description: "Best value flagship killer",
    reorder_level: 12
  },
  {
    product_name: "Redmi Note 14 Pro",
    brand: "Redmi",
    model: "Note 14 Pro",
    price: 24999,
    stock_quantity: 120,
    ram: "8GB",
    storage: 256,
    camera: "50MP",
    battery: "5110mAh",
    processor: "Snapdragon 7 Gen 3",
    image_url: "https://via.placeholder.com/300?text=Redmi+Note+14",
    description: "Great mid-range option",
    reorder_level: 20
  },
  {
    product_name: "iPhone 15 Pro",
    brand: "Apple",
    model: "iPhone 15 Pro",
    price: 79999,
    stock_quantity: 90,
    ram: "8GB",
    storage: 256,
    camera: "48MP",
    battery: "3274mAh",
    processor: "A17 Pro",
    image_url: "https://via.placeholder.com/300?text=iPhone+15+Pro",
    description: "Previous generation Apple flagship",
    reorder_level: 15
  }
];

async function seedProducts() {
  try {
    console.log("🌱 Starting to seed products...\n");

    for (const product of products) {
      try {
        // Check if product already exists
        const { data: existing } = await supabase
          .from("products")
          .select("product_id")
          .eq("product_name", product.product_name)
          .single();

        if (existing) {
          console.log(`⏭️  Skipping ${product.product_name} (already exists)`);
          continue;
        }

        // Insert product
        const { data, error } = await supabase
          .from("products")
          .insert([product])
          .select();

        if (error) {
          console.error(
            `❌ Error adding ${product.product_name}: ${error.message}`
          );
        } else {
          console.log(`✅ Added ${product.product_name}`);
        }
      } catch (err) {
        console.error(`❌ Error processing ${product.product_name}:`, err);
      }
    }

    console.log("\n🎉 Product seeding completed!");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
}

seedProducts();
