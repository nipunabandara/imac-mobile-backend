const supabase = require("./config/db");

async function checkUpdate() {
  try {
    const { data, error } = await supabase
      .from("users")
      .update({ status: "active" })
      .eq("user_id", "58e9cf95-b727-4a14-9934-ba72d0a4fbcc")
      .select("user_id, status")
      .single();
    
    if (error) {
      console.error("Error updating user status:", error);
    } else {
      console.log("Updated user successfully:", data);
    }
  } catch (err) {
    console.error("Unexpected error:", err);
  }
}

checkUpdate();
