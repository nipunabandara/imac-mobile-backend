const supabase = require('./config/db');

async function run() {
  try {
    // Fetch first product
    const { data: products, error: fetchError } = await supabase
      .from('products')
      .select('product_id, product_name, stock_quantity')
      .limit(1);

    if (fetchError) {
      console.error('Error fetching product:', fetchError.message);
      return;
    }

    if (products && products.length > 0) {
      const product = products[0];
      const { data, error } = await supabase
        .from('products')
        .update({ stock_quantity: 0 })
        .eq('product_id', product.product_id)
        .select()
        .single();

      if (error) {
        console.error('Error setting out of stock:', error.message);
      } else {
        console.log(`✅ Set "${data.product_name}" (ID: ${data.product_id}) to OUT OF STOCK (stock = 0)`);
      }
    } else {
      console.log('No products found to update.');
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
}

run();
