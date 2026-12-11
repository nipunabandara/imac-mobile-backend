/**
 * CategoryRepository Class - Handles Category data persistence
 */
class CategoryRepository {
  constructor(supabaseClient) {
    this.db = supabaseClient;
  }

  async create(category) {
    const { data, error } = await this.db
      .from('categories')
      .insert([{
        category_id: category.getId(),
        category_name: category.categoryName,
        description: category.description
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async findById(id) {
    const { data, error } = await this.db
      .from('categories')
      .select('*')
      .eq('category_id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  async findAll() {
    const { data, error } = await this.db
      .from('categories')
      .select('*')
      .order('category_name', { ascending: true });
    
    if (error) throw error;
    return data || [];
  }

  async update(id, category) {
    const { data, error } = await this.db
      .from('categories')
      .update({
        category_name: category.categoryName,
        description: category.description
      })
      .eq('category_id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async delete(id) {
    const { error } = await this.db
      .from('categories')
      .delete()
      .eq('category_id', id);
    
    if (error) throw error;
  }

  async findByName(categoryName) {
    const { data, error } = await this.db
      .from('categories')
      .select('*')
      .eq('category_name', categoryName)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }
}

module.exports = CategoryRepository;
