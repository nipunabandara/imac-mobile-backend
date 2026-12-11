const supabase = require("./config/db");
const bcrypt = require("bcryptjs");
require("dotenv").config();

async function createAdmin() {
  try {
    const email = "admin@example.com";
    const password = "adminiMac@26";
    const name = "Saman Perera";
    const phone = "9876543210";

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if admin already exists
    const { data: existingUser } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", email)
      .single();

    if (existingUser) {
      // Update existing user to admin
      const { data, error } = await supabase
        .from("users")
        .update({ role: "admin" })
        .eq("email", email)
        .select();

      if (error) {
        console.error("❌ Error updating user:", error.message);
        return;
      }
      console.log("✅ Admin role updated for:", email);
    } else {
      // Create new admin user
      const { data, error } = await supabase
        .from("users")
        .insert([
          {
            name,
            email,
            phone,
            password: hashedPassword,
            role: "admin",
            status: "active",
            created_at: new Date().toISOString(),
          },
        ])
        .select();

      if (error) {
        console.error("❌ Error creating admin:", error.message);
        return;
      }
      console.log("✅ Admin user created successfully!");
    }

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    console.log("\n🔐 Login Credentials:");
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log(`\n📍 Go to: ${frontendUrl}/login`);
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

createAdmin();
