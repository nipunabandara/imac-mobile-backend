const supabase = require("./config/db");
const bcrypt = require("bcryptjs");
require("dotenv").config();

async function createSalesManager() {
  try {
    const email = "sales@example.com";
    const password = "salesiMac@26";
    const name = "Anura Jayasinghe";
    const phone = "9876543211";

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if sales manager already exists
    const { data: existingUser } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", email)
      .single();

    if (existingUser) {
      // Update existing user to sales_manager
      const { data, error } = await supabase
        .from("users")
        .update({ role: "sales_manager" })
        .eq("email", email)
        .select();

      if (error) {
        console.error("❌ Error updating user:", error.message);
        return;
      }
      console.log("✅ Sales Manager role updated for:", email);
    } else {
      // Create new sales manager user
      const { data, error } = await supabase
        .from("users")
        .insert([
          {
            name,
            email,
            phone,
            password: hashedPassword,
            role: "sales_manager",
            status: "active",
            created_at: new Date().toISOString(),
          },
        ])
        .select();

      if (error) {
        console.error("❌ Error creating sales manager:", error.message);
        return;
      }
      console.log("✅ Sales Manager user created successfully!");
    }

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    console.log("\n🔐 Login Credentials:");
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log(`\n📍 Go to: ${frontendUrl}/login`);
    console.log("🔓 You'll have access to all Sales Management pages");
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

createSalesManager();
