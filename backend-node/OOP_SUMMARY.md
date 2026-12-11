# iMac Mobile System - OOP Architecture Summary

## 📋 Overview

The iMac Mobile System backend has been refactored with a comprehensive Object-Oriented Programming architecture following Domain-Driven Design principles and design patterns including Repository Pattern and Service Pattern.

---

## 🏗️ Architecture Components

### Domain Layer (Classes)
**Location:** `backend/classes/`

Core domain objects representing business concepts:

1. **Entity.js** - Abstract base class
   - Properties: `id`, `createdAt`, `updatedAt`
   - Methods: `getId()`, `setId()`, `updateTimestamp()`, `toJSON()`
   - Used by: All domain entities

2. **User.js** - User domain model
   - Properties: `email`, `name`, `role`, `passwordHash`, `isActive`
   - Constants: `ROLES` (CUSTOMER, INVENTORY_MANAGER, ADMIN)
   - Methods: `setEmail()`, `setRole()`, `isAdmin()`, `deactivate()`
   - Extends: Entity

3. **Product.js** - Product inventory model
   - Properties: `productName`, `brand`, `model`, `price`, `stockQuantity`, `reorderLevel`, `categoryId`, `isActive`
   - Methods: `setPrice()`, `addStock()`, `removeStock()`, `isLowStock()`, `needsReorder()`
   - Extends: Entity
   - Business Logic: Stock validation and management

4. **Category.js** - Product category model
   - Properties: `categoryName`, `description`, `productCount`
   - Methods: `setCategoryName()`, `incrementProductCount()`, `decrementProductCount()`
   - Extends: Entity

5. **Order.js** - Customer order model
   - Properties: `userId`, `orderStatus`, `items[]`, `totalAmount`, `paymentMethod`, `shippingAddress`
   - Constants: `ORDER_STATUS` (PENDING, PROCESSING, COMPLETED, CANCELLED)
   - Methods: `addItem()`, `calculateTotal()`, `setOrderStatus()`, `canBeCancelled()`, `cancel()`
   - Extends: Entity
   - Business Logic: Order state management and validation

6. **OrderItem.js** - Line item in order
   - Properties: `orderId`, `productId`, `productName`, `quantity`, `price`
   - Methods: `getSubtotal()`, `setQuantity()`
   - Extends: Entity

7. **InventoryLog.js** - Inventory movement tracking
   - Properties: `productId`, `actionType`, `quantity`, `note`, `performedBy`
   - Constants: `ACTION_TYPES` (SALE, RESTOCK, ADJUSTMENT, RETURN)
   - Methods: `setPerformedBy()`
   - Extends: Entity

8. **Inventory.js** - Inventory manager (domain service)
   - Properties: `products` (Map), `logs` (Array)
   - Methods: 
     - Operations: `addProduct()`, `getProduct()`, `removeProduct()`, `recordLog()`
     - Analytics: `getLowStockProducts()`, `getInventorySummary()`, `getTotalStockValue()`
   - No inheritance (standalone manager class)

### Repository Layer (Data Access)
**Location:** `backend/repositories/`

Abstracts database operations for each domain entity:

1. **UserRepository.js**
   - Methods: `create()`, `findById()`, `findByEmail()`, `findByRole()`, `update()`, `delete()`, `findAll()`
   - Database: `users` table

2. **ProductRepository.js**
   - Methods: `create()`, `findById()`, `findAll()`, `findByCategory()`, `update()`, `delete()`
   - Query Methods: `findLowStock()`, `findCriticalStock()`
   - Database: `products` table

3. **CategoryRepository.js**
   - Methods: `create()`, `findById()`, `findAll()`, `findByName()`, `update()`, `delete()`
   - Database: `categories` table

4. **OrderRepository.js**
   - Methods: `create()`, `findById()`, `findByUserId()`, `findByStatus()`, `findAll()`
   - Query Methods: `findByDateRange()`
   - Database: `orders` table

5. **InventoryLogRepository.js**
   - Methods: `create()`, `findById()`, `findByProductId()`, `findByActionType()`
   - Query Methods: `getRecentLogs()`, `findByDateRange()`
   - Database: `inventory_logs` table

### Service Layer (Business Logic)
**Location:** `backend/services/`

Orchestrates repositories and domain logic:

1. **UserService.js**
   - Manages: User creation, authentication, role management
   - Methods: `createUser()`, `getUsersByRole()`, `deactivateUser()`, `getAdminUsers()`
   - Dependencies: `UserRepository`

2. **ProductService.js**
   - Manages: Product CRUD, stock operations, category management
   - Methods: `createProduct()`, `addStock()`, `removeStock()`, `getProductsNeedingReorder()`
   - Dependencies: `ProductRepository`, `CategoryRepository`

3. **OrderService.js**
   - Manages: Order creation, status updates, order metrics
   - Methods: `createOrder()`, `addItemToOrder()`, `cancelOrder()`, `completeOrder()`
   - Dependencies: `OrderRepository`, `ProductRepository`, `InventoryLogRepository`

4. **InventoryService.js**
   - Manages: Inventory tracking, stock alerts, reorder suggestions
   - Methods: `recordInventoryMovement()`, `getLowStockAlerts()`, `getInventorySummary()`, `getReorderSuggestions()`
   - Dependencies: `ProductRepository`, `InventoryLogRepository`

5. **AnalyticsService.js**
   - Manages: Sales, product, inventory, and customer analytics
   - Methods: `getSalesAnalytics()`, `getProductAnalytics()`, `getInventoryAnalytics()`, `getTopProducts()`
   - Dependencies: `OrderRepository`, `ProductRepository`, `UserRepository`

### Dependency Injection Container
**Location:** `backend/container/ServiceContainer.js`

Centralizes instantiation and management of all services and repositories:
- Constructor takes `supabaseClient`
- Automatically initializes all repositories
- Automatically instantiates all services with proper dependencies
- Accessors: `getService()`, `getRepository()`, and specific getters

---

## 🔄 Data Flow Example: Creating an Order

```
1. Client sends POST /api/orders with items
   ↓
2. orderController.createOrder() receives request
   ↓
3. Gets OrderService from ServiceContainer via app.get()
   ↓
4. Calls orderService.createOrder(userId)
   ↓
5. OrderService creates Order instance (domain object)
   ↓
6. OrderService calls orderRepository.create(order)
   ↓
7. OrderRepository inserts into Supabase 'orders' table
   ↓
8. Database returns order with generated ID
   ↓
9. OrderService returns order to controller
   ↓
10. Controller sends response to client
```

---

## 📊 Class Relationships

### Inheritance Tree
```
Entity (Abstract Base)
├── User
├── Product
├── Category
├── Order
├── OrderItem
└── InventoryLog

Inventory (Standalone)
```

### Composition
```
Order
  └── OrderItem[] (contains many)

Inventory
  ├── Product[] (manages many via Map)
  └── InventoryLog[] (records many)
```

### Dependencies
```
UserService → UserRepository
ProductService → ProductRepository, CategoryRepository
OrderService → OrderRepository, ProductRepository, InventoryLogRepository
InventoryService → ProductRepository, InventoryLogRepository
AnalyticsService → OrderRepository, ProductRepository, UserRepository
```

---

## ✨ OOP Concepts Demonstrated

### 1. Encapsulation
- Private fields with public accessors
- Data hiding and controlled access
- Example: `Product.setPrice()` validates before updating

### 2. Inheritance
- All entities inherit from `Entity` base class
- Shared properties and methods
- Specialized behavior in child classes
- Example: `User extends Entity`

### 3. Polymorphism
- Overridden `toJSON()` method in each entity
- Consistent interface through base class
- Flexible behavior across entity types

### 4. Abstraction
- `Entity` provides abstract interface
- Implementation details hidden from consumers
- Repository pattern abstracts data access
- Example: Services don't know database implementation

### 5. Composition
- `Order` manages collection of `OrderItem`
- `Inventory` manages `Product` and `InventoryLog` collections
- Services compose multiple repositories

### 6. Dependency Injection
- Services receive dependencies in constructor
- Loose coupling between layers
- Easy to test and maintain
- ServiceContainer manages all wiring

---

## 📁 File Structure

```
backend/
├── classes/
│   ├── Entity.js                 (Base class)
│   ├── User.js
│   ├── Product.js
│   ├── Category.js
│   ├── Order.js
│   ├── OrderItem.js
│   ├── InventoryLog.js
│   └── Inventory.js
├── repositories/
│   ├── UserRepository.js
│   ├── ProductRepository.js
│   ├── CategoryRepository.js
│   ├── OrderRepository.js
│   └── InventoryLogRepository.js
├── services/
│   ├── UserService.js
│   ├── ProductService.js
│   ├── OrderService.js
│   ├── InventoryService.js
│   └── AnalyticsService.js
├── container/
│   └── ServiceContainer.js
├── CLASS_DIAGRAM.md              (Architecture documentation)
├── OOP_INTEGRATION_GUIDE.md      (How to use OOP in controllers)
└── OOP_SUMMARY.md                (This file)
```

---

## 🚀 Integration with Existing Code

The OOP architecture is designed to integrate **gradually** without breaking existing functionality:

### Step 1: Initialize ServiceContainer in server.js
```javascript
const ServiceContainer = require('./container/ServiceContainer');
const serviceContainer = new ServiceContainer(supabase);

app.use((req, res, next) => {
  req.app.set('productService', serviceContainer.getProductService());
  req.app.set('orderService', serviceContainer.getOrderService());
  // ... other services
  next();
});
```

### Step 2: Update Controllers (One at a time)
```javascript
const productService = req.app.get('productService');
const product = await productService.getProduct(productId);
```

### Step 3: Benefit from New Architecture
- Better code organization
- Easier testing
- Clearer business logic
- Reusable service layer

---

## ✅ What's Completed

- ✅ 8 Domain model classes (with inheritance from Entity)
- ✅ 5 Repository classes (UserRepository, ProductRepository, CategoryRepository, OrderRepository, InventoryLogRepository)
- ✅ 5 Service classes (UserService, ProductService, OrderService, InventoryService, AnalyticsService)
- ✅ ServiceContainer for dependency injection
- ✅ Comprehensive class diagram documentation
- ✅ Integration guide for controllers
- ✅ Non-destructive architecture (preserves existing functions)

## 📝 Next Steps (Optional Future Work)

- [ ] TypeScript types for better IDE support
- [ ] Unit tests for domain classes
- [ ] Integration tests for services
- [ ] API documentation with OpenAPI/Swagger
- [ ] Factory pattern for domain object creation
- [ ] Transaction support in service layer
- [ ] Caching layer for frequently accessed data
- [ ] Event emitter pattern for domain events

---

## 📚 Documentation Files

1. **CLASS_DIAGRAM.md** - Detailed architecture diagram and relationships
2. **OOP_INTEGRATION_GUIDE.md** - Code examples and integration patterns
3. **OOP_SUMMARY.md** - This file, high-level overview

---

## 🎯 Benefits of This Architecture

✅ **Maintainability** - Clear separation of concerns
✅ **Testability** - Easy to mock and test independently
✅ **Scalability** - Services can be distributed
✅ **Reusability** - Services shared across controllers
✅ **Flexibility** - Easy to change database implementation
✅ **Documentation** - Code is self-documenting
✅ **Consistency** - Uniform patterns across codebase
✅ **Non-Breaking** - Integrates gradually with existing code

---

**Created:** June 19, 2026
**Version:** 1.0
**Architecture Pattern:** Domain-Driven Design with Repository & Service Patterns
**Status:** Ready for integration with existing controllers
