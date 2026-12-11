/**
 * UserRepository Class - Handles User data persistence
 */
class UserRepository {
  constructor(supabaseClient) {
    this.db = supabaseClient;
  }

  async create(user) {
    const { data, error } = await this.db
      .from('users')
      .insert([user.toJSON()])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async findById(id) {
    const { data, error } = await this.db
      .from('users')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  async findByEmail(email) {
    const { data, error } = await this.db
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  async update(id, user) {
    const { data, error } = await this.db
      .from('users')
      .update(user.toJSON())
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async delete(id) {
    const { error } = await this.db
      .from('users')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  }

  async findAll() {
    const { data, error } = await this.db
      .from('users')
      .select('*');
    
    if (error) throw error;
    return data || [];
  }

  async findByRole(role) {
    const { data, error } = await this.db
      .from('users')
      .select('*')
      .eq('role', role);
    
    if (error) throw error;
    return data || [];
  }
}

module.exports = UserRepository;
