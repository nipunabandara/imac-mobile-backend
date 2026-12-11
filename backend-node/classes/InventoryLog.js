const Entity = require('./Entity');

/**
 * InventoryLog Class - Tracks inventory movements
 */
class InventoryLog extends Entity {
  constructor(id, productId, actionType, quantity, note = '') {
    super(id);
    this.productId = productId;
    this.actionType = actionType; // 'sale', 'restock', 'adjustment', 'return'
    this.quantity = quantity;
    this.note = note;
    this.performedBy = null;
  }

  static ACTION_TYPES = {
    SALE: 'sale',
    RESTOCK: 'restock',
    ADJUSTMENT: 'adjustment',
    RETURN: 'return'
  };

  setPerformedBy(userId) {
    this.performedBy = userId;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      productId: this.productId,
      actionType: this.actionType,
      quantity: this.quantity,
      note: this.note,
      performedBy: this.performedBy
    };
  }
}

module.exports = InventoryLog;
