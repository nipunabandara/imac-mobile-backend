/**
 * InventoryLogRepository Class - Handles InventoryLog data persistence
 */
class InventoryLogRepository {
  constructor(supabaseClient) {
    this.db = supabaseClient;
  }

  async create(inventoryLog) {
    const { data, error } = await this.db
      .from('inventory_logs')
      .insert([{
        log_id: inventoryLog.getId(),
        product_id: inventoryLog.productId,
        action_type: inventoryLog.actionType,
        quantity: inventoryLog.quantity,
        created_at: inventoryLog.createdAt,
        note: inventoryLog.note,
        performed_by: inventoryLog.performedBy
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async findById(id) {
    const { data, error } = await this.db
      .from('inventory_logs')
      .select('*')
      .eq('log_id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  async findByProductId(productId, limit = 20) {
    const { data, error } = await this.db
      .from('inventory_logs')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data || [];
  }

  async findByActionType(actionType) {
    const { data, error } = await this.db
      .from('inventory_logs')
      .select('*')
      .eq('action_type', actionType)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  async getRecentLogs(limit = 10) {
    const { data, error } = await this.db
      .from('inventory_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data || [];
  }

  async findByDateRange(startDate, endDate) {
    const { data, error } = await this.db
      .from('inventory_logs')
      .select('*')
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }
}

module.exports = InventoryLogRepository;
