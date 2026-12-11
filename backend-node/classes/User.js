const Entity = require('./Entity');

/**
 * User Class - Represents a user in the system
 */
class User extends Entity {
  constructor(id, email, name, role, passwordHash) {
    super(id);
    this.email = email;
    this.name = name;
    this.role = role; // 'customer', 'inventory_manager', 'admin'
    this.passwordHash = passwordHash;
    this.isActive = true;
  }

  static ROLES = {
    CUSTOMER: 'customer',
    INVENTORY_MANAGER: 'inventory_manager',
    ADMIN: 'admin'
  };

  setEmail(email) {
    this.email = email;
    this.updateTimestamp();
  }

  setRole(role) {
    if (!Object.values(User.ROLES).includes(role)) {
      throw new Error(`Invalid role: ${role}`);
    }
    this.role = role;
    this.updateTimestamp();
  }

  isAdmin() {
    return this.role === User.ROLES.ADMIN;
  }

  isInventoryManager() {
    return this.role === User.ROLES.INVENTORY_MANAGER;
  }

  deactivate() {
    this.isActive = false;
    this.updateTimestamp();
  }

  toJSON() {
    return {
      ...super.toJSON(),
      email: this.email,
      name: this.name,
      role: this.role,
      isActive: this.isActive
    };
  }
}

module.exports = User;
