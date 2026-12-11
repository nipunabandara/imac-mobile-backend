const supabase = require('./config/db');

// Simple UUID v4 generator
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function generateRandomPhone() {
  const prefixes = ['077', '076', '071', '072', '075', '078'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(1000000 + Math.random() * 9000000);
  return `${prefix}${num}`;
}

// Phone products (same IDs as in seed-products-fixed.js)
const PHONE_PRODUCTS = [
  { name: 'iPhone 16 Pro Max', id: 'e279d8c4-e6e3-4abf-a743-8f1ec2704737' },
  { name: 'Samsung Galaxy S25 Ultra', id: '3eb75cd1-2f7b-467d-9c91-4988fc4f85e8' },
  { name: 'OnePlus 13', id: '44be2b74-186d-48e2-a512-f09c893786c0' },
  { name: 'Google Pixel 9 Pro XL', id: 'b8723dd1-e30b-4858-bea9-880cb26a5799' },
  { name: 'Xiaomi 15 Ultra', id: '784818aa-7346-485e-857e-5159455075d8' },
  { name: 'Vivo X200 Pro', id: '265edf2d-6514-4d89-9f65-020d9d908bbb' },
  { name: 'Motorola Edge 50 Ultra', id: '935760e3-c856-4600-86ae-87c84c306f15' },
  { name: 'POCO F7 Pro', id: '9ca9a8f8-9a74-4b8e-952c-f78cb5d4c81a' },
  { name: 'Redmi Note 14 Pro', id: '10baec3a-c6cb-4c2e-a8e2-68dcea8804ae' },
  { name: 'iPhone 15 Pro', id: '5d968328-5e70-4256-bc29-e3c4bcba01ae' }
];

// Real admin user from database
const TEST_USER_ID = 'c11b49c7-b554-40ff-b8fa-419d90567ac1';

// Generate random quantity between min and max
function getRandomQuantity(min = 1, max = 5) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Generate random price variation
function getPriceVariation(basePrice, variation = 0.05) {
  const variance = basePrice * variation;
  return basePrice + (Math.random() - 0.5) * variance * 2;
}

function getRandomOrderDetails() {
  const paymentMethods = ['stripe', 'cod'];
  const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];
  
  let paymentStatus = 'paid';
  let orderStatus = 'completed';

  const rand = Math.random();
  
  if (rand < 0.8) {
    orderStatus = 'completed';
    paymentStatus = 'paid';
  } else if (rand < 0.9) {
    orderStatus = 'delivered';
    paymentStatus = 'paid';
  } else if (rand < 0.93) {
    orderStatus = 'processing';
    paymentStatus = 'pending';
  } else if (rand < 0.97) {
    orderStatus = 'cancelled';
    paymentStatus = 'failed';
  } else {
    orderStatus = 'cancelled';
    paymentStatus = 'pending';
  }

  return { paymentMethod, paymentStatus, orderStatus };
}

// Generate sales data for last 90 days
async function seedSalesData() {
  try {
    console.log('🧹 Clearing existing sales data...');
    // Delete order items first (foreign key dependency)
    await supabase.from('order_items').delete().neq('order_id', '00000000-0000-0000-0000-000000000000');
    // Delete deliveries (foreign key dependency)
    await supabase.from('deliveries').delete().neq('delivery_id', '00000000-0000-0000-0000-000000000000');
    // Delete orders
    await supabase.from('orders').delete().neq('order_id', '00000000-0000-0000-0000-000000000000');
    console.log('✅ Cleared existing sales data.');

    // Fetch all customers from DB
    const { data: customers, error: customerError } = await supabase
      .from('users')
      .select('user_id')
      .eq('role', 'customer');

    if (customerError) throw customerError;
    if (!customers || customers.length === 0) {
      throw new Error('No customers found in DB. Please register some customers first.');
    }
    
    console.log(`Loaded ${customers.length} customers from DB.`);

    // Fetch all products from DB
    const { data: products, error: productError } = await supabase
      .from('products')
      .select('product_id, product_name, price');

    if (productError) throw productError;
    if (!products || products.length === 0) {
      throw new Error('No products found in DB. Please run product seeding first.');
    }
    
    console.log(`Loaded ${products.length} products from DB.`);

    console.log('🚀 Starting sales data seeding...\n');

    const today = new Date();
    let successCount = 0;
    let errorCount = 0;

    // Generate sales data for each day of the last 90 days
    for (let daysAgo = 89; daysAgo >= 0; daysAgo--) {
      const saleDate = new Date(today);
      saleDate.setDate(saleDate.getDate() - daysAgo);
      
      // 3-7 orders per day for realistic patterns
      const ordersPerDay = Math.floor(Math.random() * 5) + 3;

      for (let order = 0; order < ordersPerDay; order++) {
        try {
          // Randomly select 1-3 products per order
          const productsCount = Math.floor(Math.random() * 3) + 1;
          const selectedProducts = [...products].sort(() => Math.random() - 0.5).slice(0, productsCount);

          let totalAmount = 0;
          const orderItems = [];

          for (const product of selectedProducts) {
            const quantity = getRandomQuantity(1, 3);
            const price = getPriceVariation(product.price);
            const itemTotal = price * quantity;
            totalAmount += itemTotal;

            orderItems.push({
              product_id: product.product_id,
              quantity,
              price: Math.round(price)
            });
          }

          // Create order
          const orderId = generateUUID();
          const hasPhone = Math.random() < 0.9;
          const { paymentMethod, paymentStatus, orderStatus } = getRandomOrderDetails();
          const randomCustomer = customers[Math.floor(Math.random() * customers.length)];
          const customerUserId = randomCustomer.user_id;
          
          const { error: orderError } = await supabase
            .from('orders')
            .insert({
              order_id: orderId,
              user_id: customerUserId,
              total_amount: Math.round(totalAmount),
              payment_status: paymentStatus,
              order_status: orderStatus,
              payment_method: paymentMethod,
              customer_phone: hasPhone ? generateRandomPhone() : null,
              delivery_address: '123 Test Street, Test City',
              created_at: saleDate.toISOString()
            });

          if (orderError) {
            console.error(`❌ Error creating order: ${orderError.message}`);
            errorCount++;
            continue;
          }

          // Create order items
          for (const item of orderItems) {
            const { error: itemError } = await supabase
              .from('order_items')
              .insert({
                order_id: orderId,
                product_id: item.product_id,
                quantity: item.quantity,
                price: item.price
              });

            if (itemError) {
              console.error(`❌ Error creating order item: ${itemError.message}`);
              errorCount++;
            } else {
              successCount++;
            }
          }

          process.stdout.write(`\r✅ Generated ${successCount} order items | ❌ Errors: ${errorCount}`);

        } catch (err) {
          console.error(`\n❌ Error processing order: ${err.message}`);
          errorCount++;
        }
      }
    }

    console.log(`\n\n🎉 Sales data seeding completed!`);
    console.log(`✅ Total order items created: ${successCount}`);
    console.log(`❌ Total errors: ${errorCount}`);
    console.log(`📊 Generated sales data for last 90 days across all 10 phone models`);

  } catch (err) {
    console.error('❌ Fatal error:', err.message);
    process.exit(1);
  }
}

// Run the seeding
seedSalesData().then(() => {
  console.log('\n✨ Done!');
  process.exit(0);
}).catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
