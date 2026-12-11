/**
 * INTEGRATION GUIDE - How to use OOP Architecture in Existing Controllers
 * 
 * This guide shows how to gradually integrate the new OOP services
 * into existing controllers WITHOUT breaking current functionality.
 */

// ============ EXAMPLE 1: Using ProductService in Product Controller ============

/*
// BEFORE (Current way - without OOP):
const productController = {
  addProduct: async (req, res) => {
    try {
      const { productName, price, stockQuantity, categoryId } = req.body;
      const { data, error } = await supabase
        .from('products')
        .insert([{ product_name: productName, price, stock_quantity: stockQuantity, category_id: categoryId }])
        .select();
      
      if (error) throw error;
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

// AFTER (With OOP services):
const productController = {
  addProduct: async (req, res) => {
    try {
      const { productName, price, stockQuantity, categoryId } = req.body;
      const productService = req.app.get('productService'); // Get from container
      
      const productData = {
        product_id: Date.now().toString(),
        product_name: productName,
        price,
        stock_quantity: stockQuantity,
        category_id: categoryId,
        brand: req.body.brand || 'Generic',
        model: req.body.model || '',
        reorder_level: req.body.reorderLevel || 10,
        is_active: true
      };
      
      const result = await productService.createProduct(productData);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

// KEY BENEFITS:
// 1. Business logic is now in ProductService.createProduct()
// 2. Repository abstraction handles database operations
// 3. Easy to add validation, logging, notifications
// 4. Easy to test service independently
// 5. Existing route and response format unchanged
*/

// ============ EXAMPLE 2: Using OrderService in Order Controller ============

/*
// With OOP services:
const orderController = {
  createOrder: async (req, res) => {
    try {
      const userId = req.user.id; // From JWT token
      const orderService = req.app.get('orderService');
      
      // Create new order
      const order = await orderService.createOrder(userId);
      
      // Add items to order
      const { items } = req.body;
      for (const item of items) {
        await orderService.addItemToOrder(order.order_id, item);
      }
      
      res.json({ message: 'Order created', orderId: order.order_id });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
  
  getUserOrders: async (req, res) => {
    try {
      const userId = req.user.id;
      const orderService = req.app.get('orderService');
      
      const orders = await orderService.getUserOrders(userId);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
  
  cancelOrder: async (req, res) => {
    try {
      const { orderId } = req.params;
      const orderService = req.app.get('orderService');
      
      // Service validates order status before cancelling
      const updated = await orderService.cancelOrder(orderId);
      res.json({ message: 'Order cancelled', order: updated });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
};
*/

// ============ EXAMPLE 3: Using InventoryService in Inventory Controller ============

/*
// With OOP services:
const inventoryController = {
  getInventorySummary: async (req, res) => {
    try {
      const inventoryService = req.app.get('inventoryService');
      const summary = await inventoryService.getInventorySummary();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
  
  getLowStockAlerts: async (req, res) => {
    try {
      const inventoryService = req.app.get('inventoryService');
      const alerts = await inventoryService.getLowStockAlerts();
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
  
  recordRestock: async (req, res) => {
    try {
      const { productId, quantity } = req.body;
      const userId = req.user.id; // From JWT
      const inventoryService = req.app.get('inventoryService');
      
      // Record the movement with OOP service
      await inventoryService.recordInventoryMovement(
        productId,
        'restock',
        quantity,
        `Restocked by ${req.user.email}`,
        userId
      );
      
      // Also add stock to product
      const productService = req.app.get('productService');
      await productService.addStock(productId, quantity);
      
      res.json({ message: 'Stock updated', productId, quantity });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};
*/

// ============ EXAMPLE 4: Using AnalyticsService ============

/*
// With OOP services:
const analyticsController = {
  getSalesAnalytics: async (req, res) => {
    try {
      const { timeRange } = req.query;
      const analyticsService = req.app.get('analyticsService');
      
      // Get date range based on timeRange parameter
      const startDate = getStartDate(timeRange);
      const endDate = new Date();
      
      const analytics = await analyticsService.getSalesAnalytics(startDate, endDate);
      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};
*/

// ============ SETUP IN SERVER.js ============

/*
// In server.js, after initializing Supabase:

const ServiceContainer = require('./container/ServiceContainer');

// Initialize service container
const serviceContainer = new ServiceContainer(supabase);

// Make services available to all routes via app.get()
app.use((req, res, next) => {
  req.app.set('userService', serviceContainer.getUserService());
  req.app.set('productService', serviceContainer.getProductService());
  req.app.set('orderService', serviceContainer.getOrderService());
  req.app.set('inventoryService', serviceContainer.getInventoryService());
  req.app.set('analyticsService', serviceContainer.getAnalyticsService());
  
  // Also make repositories available if needed
  req.app.set('userRepository', serviceContainer.getUserRepository());
  req.app.set('productRepository', serviceContainer.getProductRepository());
  
  next();
});

// Now all controllers can access services via req.app.get('serviceName')
*/

// ============ MIGRATION STRATEGY ============

/*
GRADUAL INTEGRATION (No breaking changes):

1. Phase 1: Set up ServiceContainer in server.js
   - Instantiate all services and repositories
   - Make them available via app.get()
   - Status: All existing code still works

2. Phase 2: Update one controller at a time
   - Keep the route signature and response format identical
   - Replace internal database queries with service calls
   - Example: productController.getProduct()
   - Status: No API changes, just internal refactoring

3. Phase 3: Add business logic to services
   - Move validation to service layer
   - Add error handling in services
   - Add logging to services
   - Status: Better code organization, same API

4. Phase 4: Update tests
   - Test services independently
   - Mock repositories in service tests
   - Test controllers with mocked services
   - Status: Full test coverage

5. Phase 5: Documentation
   - Update API documentation
   - Add TypeScript types (optional)
   - Create developer guide
   - Status: Ready for other developers

BENEFITS OF GRADUAL INTEGRATION:
✓ No breaking changes to API
✓ Can test incrementally
✓ Easy to rollback if needed
✓ Team can learn gradually
✓ Existing functionality preserved
*/

// ============ CLASS USAGE EXAMPLES ============

/*
// Domain Model Example - Creating an order with items:

const Order = require('./classes/Order');
const OrderItem = require('./classes/OrderItem');

const order = new Order(null, userId);

// Add items
const item1 = new OrderItem(null, productId1, productName1, 2, price1);
const item2 = new OrderItem(null, productId2, productName2, 1, price2);

order.addItem(item1);
order.addItem(item2);

// Calculate total
const total = order.calculateTotal();

// Set order details
order.setPaymentMethod('credit_card');
order.setShippingAddress('123 Main St, City, State 12345');
order.setOrderStatus('pending');

// Convert to JSON for database
const orderData = order.toJSON();

// Product Example - Managing inventory:

const Product = require('./classes/Product');

const product = new Product(
  productId,
  'iPhone 15 Pro',
  'Apple',
  'A3094',
  999.99,
  50,
  10,
  categoryId
);

// Check stock status
if (product.isCriticalStock()) {
  console.log('URGENT: Critical stock level!');
}

// Manage stock
try {
  product.removeStock(5);
  console.log(`New stock: ${product.stockQuantity}`);
} catch (error) {
  console.log(`Error: ${error.message}`);
}

// Inventory Summary Example:

const Inventory = require('./classes/Inventory');

const inventory = new Inventory();

// Add products
inventory.addProduct(product1);
inventory.addProduct(product2);
inventory.addProduct(product3);

// Get summary
const summary = inventory.getInventorySummary();
console.log(`Total stock value: $${summary.totalValue}`);
console.log(`Low stock products: ${summary.lowStockCount}`);
console.log(`Products needing reorder: ${summary.reorderCount}`);
*/

module.exports = {
  description: 'Integration Guide for OOP Architecture',
  version: '1.0',
  lastUpdated: '2026-06-19'
};
