const Entity = require('./Entity');

/**
 * Product Class - Represents a product in inventory
 */
class Product extends Entity {
  constructor(id, productName, brand, model, price, stockQuantity, reorderLevel, categoryId) {
    super(id);
    this.productName = productName;
    this.brand = brand;
    this.model = model;
    this.price = price;
    this.stockQuantity = stockQuantity;
    this.reorderLevel = reorderLevel;
    this.categoryId = categoryId;
    this.isActive = true;
  }

  setPrice(price) {
    if (price < 0) {
      throw new Error('Price cannot be negative');
    }
    this.price = price;
    this.updateTimestamp();
  }

  setStockQuantity(quantity) {
    if (quantity < 0) {
      throw new Error('Stock quantity cannot be negative');
    }
    this.stockQuantity = quantity;
    this.updateTimestamp();
  }

  setReorderLevel(level) {
    if (level < 0) {
      throw new Error('Reorder level cannot be negative');
    }
    this.reorderLevel = level;
    this.updateTimestamp();
  }

  addStock(quantity) {
    this.setStockQuantity(this.stockQuantity + quantity);
  }

  removeStock(quantity) {
    if (quantity > this.stockQuantity) {
      throw new Error('Insufficient stock');
    }
    this.setStockQuantity(this.stockQuantity - quantity);
  }

  isLowStock() {
    return this.stockQuantity <= this.reorderLevel;
  }

  isCriticalStock() {
    return this.stockQuantity < 5;
  }

  needsReorder() {
    return this.isLowStock();
  }

  deactivate() {
    this.isActive = false;
    this.updateTimestamp();
  }

  toJSON() {
    return {
      ...super.toJSON(),
      productName: this.productName,
      brand: this.brand,
      model: this.model,
      price: this.price,
      stockQuantity: this.stockQuantity,
      reorderLevel: this.reorderLevel,
      categoryId: this.categoryId,
      isActive: this.isActive,
      isLowStock: this.isLowStock(),
      isCriticalStock: this.isCriticalStock()
    };
  }
}

module.exports = Product;
