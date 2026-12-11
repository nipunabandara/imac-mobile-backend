/**
 * Inventory Class - Manages inventory operations and analytics
 */
class Inventory {
  constructor() {
    this.products = new Map(); // productId -> Product
    this.logs = [];
  }

  addProduct(product) {
    this.products.set(product.getId(), product);
  }

  getProduct(productId) {
    return this.products.get(productId);
  }

  removeProduct(productId) {
    this.products.delete(productId);
  }

  recordLog(inventoryLog) {
    this.logs.push(inventoryLog);
  }

  getLowStockProducts() {
    return Array.from(this.products.values()).filter(p => p.isLowStock() && p.isActive);
  }

  getCriticalStockProducts() {
    return Array.from(this.products.values()).filter(p => p.isCriticalStock() && p.isActive);
  }

  getProductsNeedingReorder() {
    return Array.from(this.products.values()).filter(p => p.needsReorder() && p.isActive);
  }

  getTotalStockValue() {
    return Array.from(this.products.values()).reduce((sum, p) => {
      return sum + (p.price * p.stockQuantity);
    }, 0);
  }

  getInventorySummary() {
    const allProducts = Array.from(this.products.values()).filter(p => p.isActive);
    return {
      totalProducts: allProducts.length,
      totalUnits: allProducts.reduce((sum, p) => sum + p.stockQuantity, 0),
      totalValue: this.getTotalStockValue(),
      lowStockCount: this.getLowStockProducts().length,
      criticalStockCount: this.getCriticalStockProducts().length,
      reorderCount: this.getProductsNeedingReorder().length
    };
  }

  getRecentLogs(limit = 10) {
    return this.logs.slice(-limit).reverse();
  }

  getLogsByProductId(productId, limit = 20) {
    return this.logs
      .filter(log => log.productId === productId)
      .slice(-limit)
      .reverse();
  }
}

module.exports = Inventory;
