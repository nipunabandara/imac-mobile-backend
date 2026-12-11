/**
 * ProductRepository Class - Handles Product data persistence
 */
class ProductRepository {
  constructor(supabaseClient) {
    this.db = supabaseClient;
  }

  async create(product) {
    const { data, error } = await this.db
      .from('products')
      .insert([product.toJSON()])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async findById(id) {
    const { data, error } = await this.db
      .from('products')
      .select('*')
      .eq('product_id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  async findAll() {
    const { data, error } = await this.db
      .from('products')
      .select('*');
    
    if (error) throw error;
    return data || [];
  }

  async findByCategory(categoryId) {
    const { data, error } = await this.db
      .from('products')
      .select('*')
      .eq('category_id', categoryId);
    
    if (error) throw error;
    return data || [];
  }

  async update(id, product) {
    const { data, error } = await this.db
      .from('products')
      .update(product.toJSON())
      .eq('product_id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async delete(id) {
    const { error } = await this.db
      .from('products')
      .delete()
      .eq('product_id', id);
    
    if (error) throw error;
  }

  async findLowStock(reorderLevel) {
    const { data, error } = await this.db
      .from('products')
      .select('*')
      .lte('stock_quantity', reorderLevel)
      .eq('is_active', true);
    
    if (error) throw error;
    return data || [];
  }

  async findCriticalStock() {
    const { data, error } = await this.db
      .from('products')
      .select('*')
      .lt('stock_quantity', 5)
      .eq('is_active', true);
    
    if (error) throw error;
    return data || [];
  }
}

module.exports = ProductRepository;
