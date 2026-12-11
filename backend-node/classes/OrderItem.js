const Entity = require('./Entity');

/**
 * OrderItem Class - Represents a single item in an order
 */
class OrderItem extends Entity {
  constructor(id, orderId, productId, productName, quantity, price) {
    super(id);
    this.orderId = orderId;
    this.productId = productId;
    this.productName = productName;
    this.quantity = quantity;
    this.price = price; // unit price at time of order
  }

  getSubtotal() {
    return this.quantity * this.price;
  }

  setQuantity(quantity) {
    if (quantity <= 0) {
      throw new Error('Quantity must be greater than 0');
    }
    this.quantity = quantity;
    this.updateTimestamp();
  }

  toJSON() {
    return {
      ...super.toJSON(),
      orderId: this.orderId,
      productId: this.productId,
      productName: this.productName,
      quantity: this.quantity,
      price: this.price,
      subtotal: this.getSubtotal()
    };
  }
}

module.exports = OrderItem;
