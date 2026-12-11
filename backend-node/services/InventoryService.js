/**
 * InventoryService Class - Handles inventory operations
 */
class InventoryService {
  constructor(productRepository, inventoryLogRepository) {
    this.productRepository = productRepository;
    this.inventoryLogRepository = inventoryLogRepository;
  }

  async recordInventoryMovement(productId, actionType, quantity, note = '', performedBy = null) {
    const InventoryLog = require('../classes/InventoryLog');
    const inventoryLog = new InventoryLog(null, productId, actionType, quantity, note);
    
    if (performedBy) {
      inventoryLog.setPerformedBy(performedBy);
    }
    
    return await this.inventoryLogRepository.create(inventoryLog);
  }

  async getLowStockAlerts() {
    const lowStockProducts = await this.productRepository.findLowStock(undefined);
    return lowStockProducts.map(p => ({
      ...p,
      alertType: p.stock_quantity < 5 ? 'critical' : 'warning',
      suggestedReorder: Math.max(50, p.reorder_level * 5)
    }));
  }

  async getCriticalStockAlerts() {
    return await this.productRepository.findCriticalStock();
  }

  async getInventorySummary() {
    const allProducts = await this.productRepository.findAll();
    const activeProducts = allProducts.filter(p => p.is_active);
    
    return {
      totalProducts: activeProducts.length,
      totalUnits: activeProducts.reduce((sum, p) => sum + p.stock_quantity, 0),
      totalValue: activeProducts.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0),
      lowStockCount: activeProducts.filter(p => p.stock_quantity <= p.reorder_level).length,
      criticalStockCount: activeProducts.filter(p => p.stock_quantity < 5).length
    };
  }

  async getProductMovementHistory(productId, limit = 20) {
    return await this.inventoryLogRepository.findByProductId(productId, limit);
  }

  async getRecentMovements(limit = 10) {
    return await this.inventoryLogRepository.getRecentLogs(limit);
  }

  async getMovementsByType(actionType) {
    return await this.inventoryLogRepository.findByActionType(actionType);
  }

  async getMovementsByDateRange(startDate, endDate) {
    return await this.inventoryLogRepository.findByDateRange(startDate, endDate);
  }

  async getReorderSuggestions() {
    const allProducts = await this.productRepository.findAll();
    return allProducts
      .filter(p => p.stock_quantity <= p.reorder_level && p.is_active)
      .map(p => ({
        ...p,
        suggestedQuantity: Math.max(50, p.reorder_level * 5),
        urgencyLevel: p.stock_quantity < 5 ? 'critical' : 'high'
      }));
  }
}

module.exports = InventoryService;
