const supabase = require("./config/db");
const bcrypt = require("bcryptjs");

async function updateCredentials() {
  try {
    console.log("Starting credentials update...");

    // 1. Admin
    const hashedAdminPassword = await bcrypt.hash("adminiMac@26", 10);
    const { data: adminData, error: adminError } = await supabase
      .from("users")
      .update({
        email: "admin@example.com",
        password: hashedAdminPassword,
        status: "active"
      })
      .eq("role", "admin")
      .select();
    
    if (adminError) {
      console.error("❌ Error updating Admin:", adminError.message);
    } else if (adminData && adminData.length > 0) {
      console.log(`✅ Admin updated successfully to admin@example.com`);
    } else {
      console.log(`⚠️ Admin user not found in database.`);
    }

    // 2. Sales Manager
    const hashedSalesPassword = await bcrypt.hash("salesiMac@26", 10);
    const { data: salesData, error: salesError } = await supabase
      .from("users")
      .update({
        email: "sales@example.com",
        password: hashedSalesPassword,
        status: "active"
      })
      .eq("role", "sales_manager")
      .select();

    if (salesError) {
      console.error("❌ Error updating Sales Manager:", salesError.message);
    } else if (salesData && salesData.length > 0) {
      console.log(`✅ Sales Manager updated successfully to sales@example.com`);
    } else {
      console.log(`⚠️ Sales Manager user not found in database.`);
    }

    // 3. Inventory Manager
    const hashedInventoryPassword = await bcrypt.hash("inventoryiMac@26", 10);
    const { data: inventoryData, error: inventoryError } = await supabase
      .from("users")
      .update({
        email: "inventory@example.com",
        password: hashedInventoryPassword,
        status: "active"
      })
      .eq("role", "inventory_manager")
      .select();

    if (inventoryError) {
      console.error("❌ Error updating Inventory Manager:", inventoryError.message);
    } else if (inventoryData && inventoryData.length > 0) {
      console.log(`✅ Inventory Manager updated successfully to inventory@example.com`);
    } else {
      console.log(`⚠️ Inventory Manager user not found in database.`);
    }

    process.exit(0);
  } catch (error) {
    console.error("❌ Unexpected Error:", error.message);
    process.exit(1);
  }
}

updateCredentials();
