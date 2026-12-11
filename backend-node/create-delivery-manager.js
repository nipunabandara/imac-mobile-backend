const supabase = require("./config/db");
const bcrypt = require("bcryptjs");
require("dotenv").config();

async function createDeliveryManager() {
  try {
    const email = "delivery@example.com";
    const password = "deliveryiMac@26";
    const name = "Dinesh Gunawardena";
    const phone = "9876543212";

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", email)
      .single();

    if (existingUser) {
      // Update existing user to delivery_manager
      const { data, error } = await supabase
        .from("users")
        .update({ 
          role: "delivery_manager",
          password: hashedPassword,
          status: "active"
        })
        .eq("email", email)
        .select();

      if (error) {
        console.error("❌ Error updating user:", error.message);
        return;
      }
      console.log("✅ Delivery Manager role updated for:", email);
    } else {
      // Create new delivery manager user
      const { data, error } = await supabase
        .from("users")
        .insert([
          {
            name,
            email,
            phone,
            password: hashedPassword,
            role: "delivery_manager",
            status: "active",
            created_at: new Date().toISOString(),
          },
        ])
        .select();

      if (error) {
        console.error("❌ Error creating delivery manager:", error.message);
        return;
      }
      console.log("✅ Delivery Manager user created successfully!");
    }

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    console.log("\n🔐 Login Credentials:");
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log(`\n📍 Go to: ${frontendUrl}/login`);
    console.log("🔓 You'll have access to the Delivery Management Dashboard");
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

createDeliveryManager();
