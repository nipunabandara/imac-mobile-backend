/**
 * Base Entity Class - Abstract base for all domain models
 */
class Entity {
  constructor(id) {
    this.id = id;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  setId(id) {
    this.id = id;
  }

  getId() {
    return this.id;
  }

  updateTimestamp() {
    this.updatedAt = new Date();
  }

  toJSON() {
    return {
      id: this.id,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Entity;
