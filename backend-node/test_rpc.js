const supabase = require("./config/db");

async function checkRpc() {
  // Let's query information_schema or pg_proc via a supabase RPC or by checking what functions exist
  // We can try to query pg_proc to find any function names
  try {
    // Let's call inspect_table_cols to see what schema is there
    const { data: cols, error: colsError } = await supabase.rpc('inspect_table_cols');
    console.log("inspect_table_cols schema:", colsError ? colsError.message : cols);

    // Let's try some standard RPC names for executing raw SQL (sometimes left by developers)
    const queries = [
      { name: 'exec_sql', params: { sql: 'SELECT 1' } },
      { name: 'run_sql', params: { sql: 'SELECT 1' } },
      { name: 'execute_sql', params: { query: 'SELECT 1' } }
    ];

    for (const q of queries) {
      const { data, error } = await supabase.rpc(q.name, q.params);
      if (!error) {
        console.log(`🎉 Found SQL executor: ${q.name}! Result:`, data);
        return;
      } else {
        console.log(`- RPC ${q.name} failed:`, error.message);
      }
    }
  } catch (err) {
    console.error(err);
  }
}

checkRpc();
