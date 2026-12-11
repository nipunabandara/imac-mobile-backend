/**
 * OrderRepository Class - Handles Order data persistence
 */
class OrderRepository {
  constructor(supabaseClient) {
    this.db = supabaseClient;
  }

  async create(order) {
    const { data, error } = await this.db
      .from('orders')
      .insert([{
        order_id: order.getId(),
        user_id: order.userId,
        created_at: order.createdAt,
        order_status: order.orderStatus,
        payment_method: order.paymentMethod
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async findById(id) {
    const { data, error } = await this.db
      .from('orders')
      .select('*')
      .eq('order_id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  async findByUserId(userId) {
    const { data, error } = await this.db
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  async findByStatus(status) {
    const { data, error } = await this.db
      .from('orders')
      .select('*')
      .eq('order_status', status)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  async update(id, order) {
    const { data, error } = await this.db
      .from('orders')
      .update({
        order_status: order.orderStatus,
        payment_method: order.paymentMethod,
        updated_at: order.updatedAt
      })
      .eq('order_id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async findAll() {
    const { data, error } = await this.db
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  async findByDateRange(startDate, endDate) {
    const { data, error } = await this.db
      .from('orders')
      .select('*')
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }
}

module.exports = OrderRepository;
