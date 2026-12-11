/**
 * UserService Class - Handles user business logic
 */
class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async createUser(userData, passwordHash) {
    const User = require('../classes/User');
    const user = new User(
      userData.id,
      userData.email,
      userData.name,
      userData.role || User.ROLES.CUSTOMER,
      passwordHash
    );
    return await this.userRepository.create(user);
  }

  async getUser(userId) {
    return await this.userRepository.findById(userId);
  }

  async getUserByEmail(email) {
    return await this.userRepository.findByEmail(email);
  }

  async getAllUsers() {
    return await this.userRepository.findAll();
  }

  async getUsersByRole(role) {
    return await this.userRepository.findByRole(role);
  }

  async updateUserRole(userId, newRole) {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new Error('User not found');
    
    const User = require('../classes/User');
    const updatedUser = new User(user.id, user.email, user.name, newRole, user.password_hash);
    updatedUser.isActive = user.is_active;
    
    return await this.userRepository.update(userId, updatedUser);
  }

  async deactivateUser(userId) {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new Error('User not found');
    
    const User = require('../classes/User');
    const deactivatedUser = new User(user.id, user.email, user.name, user.role, user.password_hash);
    deactivatedUser.deactivate();
    
    return await this.userRepository.update(userId, deactivatedUser);
  }

  async deleteUser(userId) {
    return await this.userRepository.delete(userId);
  }

  async getAdminUsers() {
    return await this.userRepository.findByRole('admin');
  }

  async getInventoryManagers() {
    return await this.userRepository.findByRole('inventory_manager');
  }

  async getCustomers() {
    return await this.userRepository.findByRole('customer');
  }
}

module.exports = UserService;
