const Entity = require('./Entity');

/**
 * Order Class - Represents a customer order
 */
class Order extends Entity {
  constructor(id, userId, orderStatus = 'pending') {
    super(id);
    this.userId = userId;
    this.orderStatus = orderStatus; // pending, processing, completed, cancelled
    this.items = [];
    this.totalAmount = 0;
    this.paymentMethod = null;
    this.shippingAddress = null;
  }

  static ORDER_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
  };

  addItem(orderItem) {
    if (!orderItem) {
      throw new Error('Invalid order item');
    }
    this.items.push(orderItem);
    this.calculateTotal();
    this.updateTimestamp();
  }

  removeItem(itemId) {
    this.items = this.items.filter(item => item.getId() !== itemId);
    this.calculateTotal();
    this.updateTimestamp();
  }

  calculateTotal() {
    this.totalAmount = this.items.reduce((sum, item) => sum + item.getSubtotal(), 0);
  }

  setOrderStatus(status) {
    if (!Object.values(Order.ORDER_STATUS).includes(status)) {
      throw new Error(`Invalid order status: ${status}`);
    }
    this.orderStatus = status;
    this.updateTimestamp();
  }

  setPaymentMethod(method) {
    this.paymentMethod = method;
    this.updateTimestamp();
  }

  setShippingAddress(address) {
    this.shippingAddress = address;
    this.updateTimestamp();
  }

  getItemCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  isPending() {
    return this.orderStatus === Order.ORDER_STATUS.PENDING;
  }

  canBeCancelled() {
    return this.orderStatus === Order.ORDER_STATUS.PENDING || 
           this.orderStatus === Order.ORDER_STATUS.PROCESSING;
  }

  cancel() {
    if (!this.canBeCancelled()) {
      throw new Error('Order cannot be cancelled in current status');
    }
    this.setOrderStatus(Order.ORDER_STATUS.CANCELLED);
  }

  toJSON() {
    return {
      ...super.toJSON(),
      userId: this.userId,
      orderStatus: this.orderStatus,
      totalAmount: this.totalAmount,
      itemCount: this.getItemCount(),
      paymentMethod: this.paymentMethod,
      shippingAddress: this.shippingAddress,
      items: this.items.map(item => item.toJSON())
    };
  }
}

module.exports = Order;
