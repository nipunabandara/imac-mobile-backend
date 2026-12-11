# iMac Mobile System - Class Diagram & OOP Architecture

## System Overview
This document describes the Object-Oriented Architecture of the iMac Mobile System backend using proper OOP concepts including inheritance, encapsulation, polymorphism, and abstraction.

---

## Class Diagram (Mermaid)

```mermaid
classDiagram
    %% ============ DOMAIN ENTITIES (Core Classes) ============
    
    class Entity {
        #id
        #createdAt
        #updatedAt
        +setId(id)
        +getId()
        +updateTimestamp()
        +toJSON()
    }
    
    class User {
        -email
        -name
        -role
        -passwordHash
        -isActive
        +setEmail(email)
        +setRole(role)
        +isAdmin()
        +isInventoryManager()
        +deactivate()
        +toJSON()
        -ROLES: static
    }
    
    class Product {
        -productName
        -brand
        -model
        -price
        -stockQuantity
        -reorderLevel
        -categoryId
        -isActive
        +setPrice(price)
        +setStockQuantity(quantity)
        +setReorderLevel(level)
        +addStock(quantity)
        +removeStock(quantity)
        +isLowStock()
        +isCriticalStock()
        +needsReorder()
        +deactivate()
        +toJSON()
    }
    
    class Category {
        -categoryName
        -description
        -productCount
        +setCategoryName(name)
        +setDescription(desc)
        +incrementProductCount()
        +decrementProductCount()
        +toJSON()
    }
    
    class Order {
        -userId
        -orderStatus
        -items
        -totalAmount
        -paymentMethod
        -shippingAddress
        +addItem(orderItem)
        +removeItem(itemId)
        +calculateTotal()
        +setOrderStatus(status)
        +setPaymentMethod(method)
        +setShippingAddress(address)
        +getItemCount()
        +isPending()
        +canBeCancelled()
        +cancel()
        +toJSON()
        -ORDER_STATUS: static
    }
    
    class OrderItem {
        -orderId
        -productId
        -productName
        -quantity
        -price
        +getSubtotal()
        +setQuantity(quantity)
        +toJSON()
    }
    
    class InventoryLog {
        -productId
        -actionType
        -quantity
        -note
        -performedBy
        +setPerformedBy(userId)
        +toJSON()
        -ACTION_TYPES: static
    }
    
    %% ============ DOMAIN SERVICES (Business Logic) ============
    
    class Inventory {
        -products: Map
        -logs: Array
        +addProduct(product)
        +getProduct(productId)
        +removeProduct(productId)
        +recordLog(inventoryLog)
        +getLowStockProducts()
        +getCriticalStockProducts()
        +getProductsNeedingReorder()
        +getTotalStockValue()
        +getInventorySummary()
        +getRecentLogs(limit)
        +getLogsByProductId(productId, limit)
    }
    
    %% ============ REPOSITORIES (Data Access Layer) ============
    
    class UserRepository {
        -db: SupabaseClient
        +create(user)
        +findById(id)
        +findByEmail(email)
        +update(id, user)
        +delete(id)
        +findAll()
        +findByRole(role)
    }
    
    class ProductRepository {
        -db: SupabaseClient
        +create(product)
        +findById(id)
        +findAll()
        +findByCategory(categoryId)
        +update(id, product)
        +delete(id)
        +findLowStock(reorderLevel)
        +findCriticalStock()
    }
    
    class CategoryRepository {
        -db: SupabaseClient
        +create(category)
        +findById(id)
        +findAll()
        +update(id, category)
        +delete(id)
        +findByName(categoryName)
    }
    
    class OrderRepository {
        -db: SupabaseClient
        +create(order)
        +findById(id)
        +findByUserId(userId)
        +findByStatus(status)
        +update(id, order)
        +findAll()
        +findByDateRange(startDate, endDate)
    }
    
    class InventoryLogRepository {
        -db: SupabaseClient
        +create(inventoryLog)
        +findById(id)
        +findByProductId(productId, limit)
        +findByActionType(actionType)
        +getRecentLogs(limit)
        +findByDateRange(startDate, endDate)
    }
    
    %% ============ APPLICATION SERVICES (Business Logic Layer) ============
    
    class UserService {
        -userRepository: UserRepository
        +createUser(userData, passwordHash)
        +getUser(userId)
        +getUserByEmail(email)
        +getAllUsers()
        +getUsersByRole(role)
        +updateUserRole(userId, newRole)
        +deactivateUser(userId)
        +deleteUser(userId)
        +getAdminUsers()
        +getInventoryManagers()
        +getCustomers()
    }
    
    class ProductService {
        -productRepository: ProductRepository
        -categoryRepository: CategoryRepository
        +createProduct(productData)
        +getProduct(productId)
        +getAllProducts()
        +updateProduct(productId, productData)
        +deleteProduct(productId)
        +getProductsByCategory(categoryId)
        +getLowStockProducts()
        +getCriticalStockProducts()
        +addStock(productId, quantity)
        +removeStock(productId, quantity)
        +getProductsNeedingReorder()
    }
    
    class OrderService {
        -orderRepository: OrderRepository
        -productRepository: ProductRepository
        -inventoryLogRepository: InventoryLogRepository
        +createOrder(userId)
        +getOrder(orderId)
        +getUserOrders(userId)
        +getAllOrders()
        +getOrdersByStatus(status)
        +addItemToOrder(orderId, orderItem)
        +updateOrderStatus(orderId, newStatus)
        +cancelOrder(orderId)
        +completeOrder(orderId)
        +getOrdersByDateRange(startDate, endDate)
        +getOrderMetrics(timeRange)
    }
    
    class InventoryService {
        -productRepository: ProductRepository
        -inventoryLogRepository: InventoryLogRepository
        +recordInventoryMovement(productId, actionType, quantity, note, performedBy)
        +getLowStockAlerts()
        +getCriticalStockAlerts()
        +getInventorySummary()
        +getProductMovementHistory(productId, limit)
        +getRecentMovements(limit)
        +getMovementsByType(actionType)
        +getMovementsByDateRange(startDate, endDate)
        +getReorderSuggestions()
    }
    
    class AnalyticsService {
        -orderRepository: OrderRepository
        -productRepository: ProductRepository
        -userRepository: UserRepository
        +getSalesAnalytics(startDate, endDate)
        +getProductAnalytics()
        +getInventoryAnalytics()
        +getCustomerAnalytics()
        +getTopProducts(limit)
        +getRevenueByPaymentMethod()
    }
    
    %% ============ INHERITANCE RELATIONSHIPS ============
    
    Entity <|-- User
    Entity <|-- Product
    Entity <|-- Category
    Entity <|-- Order
    Entity <|-- OrderItem
    Entity <|-- InventoryLog
    
    %% ============ COMPOSITION & AGGREGATION ============
    
    Order "1" *-- "many" OrderItem : contains
    Inventory "1" *-- "many" Product : manages
    Inventory "1" *-- "many" InventoryLog : records
    
    %% ============ DEPENDENCY RELATIONSHIPS ============
    
    UserService --> UserRepository
    ProductService --> ProductRepository
    ProductService --> CategoryRepository
    OrderService --> OrderRepository
    OrderService --> ProductRepository
    OrderService --> InventoryLogRepository
    InventoryService --> ProductRepository
    InventoryService --> InventoryLogRepository
    AnalyticsService --> OrderRepository
    AnalyticsService --> ProductRepository
    AnalyticsService --> UserRepository
```

---

## Architecture Layers

### 1. **Domain Layer (Entity Classes)**
Contains pure domain objects with business logic and validation:
- `Entity` (Abstract Base Class)
  - `User` - Represents system users with roles
  - `Product` - Inventory items with stock management
  - `Category` - Product categories
  - `Order` - Customer orders
  - `OrderItem` - Line items in orders
  - `InventoryLog` - Inventory movement records

### 2. **Domain Service Layer**
Orchestrates domain objects:
- `Inventory` - Manages product inventory and logs

### 3. **Data Access Layer (Repositories)**
Handles database operations using Repository Pattern:
- `UserRepository` - User persistence
- `ProductRepository` - Product persistence
- `CategoryRepository` - Category persistence
- `OrderRepository` - Order persistence
- `InventoryLogRepository` - Inventory log persistence

### 4. **Business Logic Layer (Services)**
Implements use cases and business operations:
- `UserService` - User management
- `ProductService` - Product operations
- `OrderService` - Order management
- `InventoryService` - Inventory operations
- `AnalyticsService` - Analytics & reporting

---

## OOP Concepts Used

### 1. **Encapsulation**
- Private fields (#) with public getters/setters
- Data hiding and controlled access
- Example: `Product.setPrice()` validates before setting

### 2. **Inheritance**
- All entities inherit from `Entity` base class
- Shared properties: `id`, `createdAt`, `updatedAt`
- Shared methods: `getId()`, `setId()`, `toJSON()`

### 3. **Polymorphism**
- `toJSON()` method overridden in each entity
- Common interface for all entities through `Entity` base class
- Method overriding for specialized behavior

### 4. **Abstraction**
- `Entity` provides abstract interface
- Implementation details hidden from consumers
- Repository pattern abstracts data access

### 5. **Composition**
- `Order` contains multiple `OrderItem` objects
- `Inventory` manages collections of `Product` and `InventoryLog`
- Services compose multiple repositories

### 6. **Dependency Injection**
- Services receive repositories in constructor
- Loose coupling between layers
- Easy to test and maintain

---

## Key Design Patterns

### 1. **Repository Pattern**
- Abstracts data access
- Repositories: `UserRepository`, `ProductRepository`, etc.
- Provides CRUD operations for domain objects

### 2. **Service Pattern**
- Implements business logic
- Services: `UserService`, `ProductService`, etc.
- Orchestrates repositories and domain objects

### 3. **Domain-Driven Design**
- Rich domain models with behavior
- Entity classes contain business logic
- Clear separation of concerns

### 4. **Static Constants**
- `User.ROLES` - Role definitions
- `Order.ORDER_STATUS` - Order statuses
- `InventoryLog.ACTION_TYPES` - Log action types

---

## Data Flow Example: Creating an Order

```
1. Controller receives order request
   ↓
2. OrderService.createOrder(userId) called
   ↓
3. OrderService creates Order instance
   ↓
4. OrderService calls OrderRepository.create(order)
   ↓
5. OrderRepository inserts into database
   ↓
6. Repository returns persisted order data
   ↓
7. Service returns order to controller
   ↓
8. Controller sends response to client
```

---

## Class Relationships Matrix

| Class | Extends | Depends On | Used By |
|-------|---------|-----------|---------|
| User | Entity | - | UserService |
| Product | Entity | - | ProductService |
| Category | Entity | - | ProductService |
| Order | Entity | OrderItem | OrderService |
| OrderItem | Entity | - | Order |
| InventoryLog | Entity | - | InventoryService |
| UserRepository | - | User, DB | UserService |
| ProductRepository | - | Product, DB | ProductService |
| OrderRepository | - | Order, DB | OrderService |
| InventoryLogRepository | - | InventoryLog, DB | InventoryService |
| UserService | - | UserRepository | Controllers |
| ProductService | - | ProductRepository | Controllers |
| OrderService | - | OrderRepository | Controllers |
| InventoryService | - | InventoryLogRepository | Controllers |
| AnalyticsService | - | All Repositories | Controllers |

---

## Benefits of This Architecture

✅ **Maintainability** - Clear separation of concerns
✅ **Testability** - Easy to mock repositories and test services
✅ **Scalability** - Services can be split or extended
✅ **Reusability** - Services shared across controllers
✅ **Flexibility** - Easy to change database implementation
✅ **Documentation** - Code is self-documenting through classes
✅ **Consistency** - Uniform patterns across codebase

---

## File Structure

```
backend/
├── classes/
│   ├── Entity.js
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
└── routes/
    ├── authRoutes.js
    ├── productRoutes.js
    ├── orderRoutes.js
    └── ...
```

---

## Next Steps for Integration

1. **Update Controllers** - Inject services instead of using repositories directly
2. **Update Routes** - Instantiate and use service classes
3. **Add Validation** - Implement input validation in services
4. **Error Handling** - Add try-catch and error middleware
5. **Logging** - Add logging to services and repositories
6. **Testing** - Write unit tests for services and domain classes

---

**Document Created:** 2026-06-19
**Version:** 1.0
**Architecture Pattern:** Domain-Driven Design with Repository & Service Patterns
