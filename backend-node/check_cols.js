const supabase = require("./config/db");

async function checkCols() {
  try {
    const { data, error } = await supabase.rpc('inspect_table_cols');
    if (error) {
      // Let's try running a direct query via a supabase select on a non-existent column or check the catalog
      // We can also query using standard supabase query if we have an RPC, but we can also just run a query
      // using the postgrest API to fetch the OpenAPI schema!
      // But let's just query pg_attribute using supabase.rpc or a raw query if available.
      // Wait, there's no raw query support in supabase client, but we can query information_schema if postgrest exposes it.
      // Usually postgrest doesn't expose information_schema.
      // Let's try selecting all columns from notifications and print the keys of the returned object.
      // We already did that and got:
      // notification_id, user_id, title, message, is_read, created_at
      console.log("No type column was in the selected object keys.");
    }
  } catch (err) {
    console.error(err);
  }
}
checkCols();
