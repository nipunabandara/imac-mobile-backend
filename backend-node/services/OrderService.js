/**
 * OrderService Class - Handles order business logic
 */
class OrderService {
  constructor(orderRepository, productRepository, inventoryLogRepository) {
    this.orderRepository = orderRepository;
    this.productRepository = productRepository;
    this.inventoryLogRepository = inventoryLogRepository;
  }

  async createOrder(userId) {
    const Order = require('../classes/Order');
    const order = new Order(null, userId);
    return await this.orderRepository.create(order);
  }

  async getOrder(orderId) {
    return await this.orderRepository.findById(orderId);
  }

  async getUserOrders(userId) {
    return await this.orderRepository.findByUserId(userId);
  }

  async getAllOrders() {
    return await this.orderRepository.findAll();
  }

  async getOrdersByStatus(status) {
    return await this.orderRepository.findByStatus(status);
  }

  async addItemToOrder(orderId, orderItem) {
    const order = await this.orderRepository.findById(orderId);
    if (!order) throw new Error('Order not found');
    
    const Order = require('../classes/Order');
    const orderObj = new Order(order.order_id, order.user_id, order.order_status);
    orderObj.addItem(orderItem);
    
    return await this.orderRepository.update(orderId, orderObj);
  }

  async updateOrderStatus(orderId, newStatus) {
    const order = await this.orderRepository.findById(orderId);
    if (!order) throw new Error('Order not found');
    
    const Order = require('../classes/Order');
    const orderObj = new Order(order.order_id, order.user_id, newStatus);
    
    return await this.orderRepository.update(orderId, orderObj);
  }

  async cancelOrder(orderId) {
    return await this.updateOrderStatus(orderId, 'cancelled');
  }

  async completeOrder(orderId) {
    return await this.updateOrderStatus(orderId, 'completed');
  }

  async getOrdersByDateRange(startDate, endDate) {
    return await this.orderRepository.findByDateRange(startDate, endDate);
  }

  async getOrderMetrics(timeRange = 'month') {
    const allOrders = await this.orderRepository.findAll();
    
    return {
      totalOrders: allOrders.length,
      pendingOrders: allOrders.filter(o => o.order_status === 'pending').length,
      processingOrders: allOrders.filter(o => o.order_status === 'processing').length,
      completedOrders: allOrders.filter(o => o.order_status === 'completed').length,
      cancelledOrders: allOrders.filter(o => o.order_status === 'cancelled').length
    };
  }
}

module.exports = OrderService;
