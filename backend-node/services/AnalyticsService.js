/**
 * AnalyticsService Class - Handles analytics and reporting
 */
class AnalyticsService {
  constructor(orderRepository, productRepository, userRepository) {
    this.orderRepository = orderRepository;
    this.productRepository = productRepository;
    this.userRepository = userRepository;
  }

  async getSalesAnalytics(startDate, endDate) {
    const orders = await this.orderRepository.findByDateRange(startDate, endDate);
    
    const totalRevenue = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
    const completedOrders = orders.filter(o => o.order_status === 'completed').length;
    const avgOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0;
    
    return {
      totalRevenue,
      totalOrders: orders.length,
      completedOrders,
      pendingOrders: orders.filter(o => o.order_status === 'pending').length,
      processingOrders: orders.filter(o => o.order_status === 'processing').length,
      cancelledOrders: orders.filter(o => o.order_status === 'cancelled').length,
      avgOrderValue
    };
  }

  async getProductAnalytics() {
    const allProducts = await this.productRepository.findAll();
    const activeProducts = allProducts.filter(p => p.is_active);
    
    const byCategory = {};
    activeProducts.forEach(p => {
      if (!byCategory[p.category_id]) {
        byCategory[p.category_id] = { count: 0, totalStock: 0, totalValue: 0 };
      }
      byCategory[p.category_id].count += 1;
      byCategory[p.category_id].totalStock += p.stock_quantity;
      byCategory[p.category_id].totalValue += p.price * p.stock_quantity;
    });
    
    return {
      totalProducts: activeProducts.length,
      totalStock: activeProducts.reduce((sum, p) => sum + p.stock_quantity, 0),
      totalValue: activeProducts.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0),
      avgPricePerProduct: activeProducts.length > 0 
        ? activeProducts.reduce((sum, p) => sum + p.price, 0) / activeProducts.length 
        : 0,
      byCategory
    };
  }

  async getInventoryAnalytics() {
    const allProducts = await this.productRepository.findAll();
    const activeProducts = allProducts.filter(p => p.is_active);
    
    return {
      critical: activeProducts.filter(p => p.stock_quantity < 5).length,
      low: activeProducts.filter(p => p.stock_quantity >= 5 && p.stock_quantity <= p.reorder_level).length,
      medium: activeProducts.filter(p => p.stock_quantity > p.reorder_level && p.stock_quantity < 50).length,
      high: activeProducts.filter(p => p.stock_quantity >= 50).length,
      totalValue: activeProducts.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0)
    };
  }

  async getCustomerAnalytics() {
    const users = await this.userRepository.findAll();
    const allOrders = await this.orderRepository.findAll();
    
    const totalUsers = users.filter(u => u.role === 'customer').length;
    const activeCustomers = users.filter(u => u.role === 'customer' && u.is_active).length;
    
    const ordersByUser = {};
    allOrders.forEach(o => {
      if (!ordersByUser[o.user_id]) {
        ordersByUser[o.user_id] = { count: 0, totalSpent: 0 };
      }
      ordersByUser[o.user_id].count += 1;
      ordersByUser[o.user_id].totalSpent += o.total_amount || 0;
    });
    
    const repeatCustomers = Object.values(ordersByUser).filter(c => c.count > 1).length;
    
    return {
      totalCustomers: totalUsers,
      activeCustomers,
      repeatCustomers,
      avgOrdersPerCustomer: totalUsers > 0 ? allOrders.length / totalUsers : 0,
      totalCustomerValue: Object.values(ordersByUser).reduce((sum, c) => sum + c.totalSpent, 0)
    };
  }

  async getTopProducts(limit = 10) {
    const allProducts = await this.productRepository.findAll();
    return allProducts
      .filter(p => p.is_active)
      .sort((a, b) => (b.price * b.stock_quantity) - (a.price * a.stock_quantity))
      .slice(0, limit);
  }

  async getRevenueByPaymentMethod() {
    const allOrders = await this.orderRepository.findAll();
    
    const byMethod = {};
    allOrders.forEach(o => {
      if (!byMethod[o.payment_method]) {
        byMethod[o.payment_method] = 0;
      }
      byMethod[o.payment_method] += o.total_amount || 0;
    });
    
    return byMethod;
  }
}

module.exports = AnalyticsService;
