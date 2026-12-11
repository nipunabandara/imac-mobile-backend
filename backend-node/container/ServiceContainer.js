/**
 * ServiceContainer - Dependency Injection Container
 * Centralizes instantiation and management of all services
 */

const UserRepository = require('./repositories/UserRepository');
const ProductRepository = require('./repositories/ProductRepository');
const CategoryRepository = require('./repositories/CategoryRepository');
const OrderRepository = require('./repositories/OrderRepository');
const InventoryLogRepository = require('./repositories/InventoryLogRepository');

const UserService = require('./services/UserService');
const ProductService = require('./services/ProductService');
const OrderService = require('./services/OrderService');
const InventoryService = require('./services/InventoryService');
const AnalyticsService = require('./services/AnalyticsService');

class ServiceContainer {
  constructor(supabaseClient) {
    this.db = supabaseClient;
    this._repositories = {};
    this._services = {};
    this._initializeRepositories();
    this._initializeServices();
  }

  _initializeRepositories() {
    this._repositories.user = new UserRepository(this.db);
    this._repositories.product = new ProductRepository(this.db);
    this._repositories.category = new CategoryRepository(this.db);
    this._repositories.order = new OrderRepository(this.db);
    this._repositories.inventoryLog = new InventoryLogRepository(this.db);
  }

  _initializeServices() {
    this._services.user = new UserService(this._repositories.user);
    this._services.product = new ProductService(this._repositories.product, this._repositories.category);
    this._services.order = new OrderService(
      this._repositories.order,
      this._repositories.product,
      this._repositories.inventoryLog
    );
    this._services.inventory = new InventoryService(
      this._repositories.product,
      this._repositories.inventoryLog
    );
    this._services.analytics = new AnalyticsService(
      this._repositories.order,
      this._repositories.product,
      this._repositories.user
    );
  }

  // Repository accessors
  getUserRepository() {
    return this._repositories.user;
  }

  getProductRepository() {
    return this._repositories.product;
  }

  getCategoryRepository() {
    return this._repositories.category;
  }

  getOrderRepository() {
    return this._repositories.order;
  }

  getInventoryLogRepository() {
    return this._repositories.inventoryLog;
  }

  // Service accessors
  getUserService() {
    return this._services.user;
  }

  getProductService() {
    return this._services.product;
  }

  getOrderService() {
    return this._services.order;
  }

  getInventoryService() {
    return this._services.inventory;
  }

  getAnalyticsService() {
    return this._services.analytics;
  }

  // Generic accessor for extensibility
  getService(serviceName) {
    return this._services[serviceName];
  }

  getRepository(repositoryName) {
    return this._repositories[repositoryName];
  }
}

module.exports = ServiceContainer;
