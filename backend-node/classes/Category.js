const Entity = require('./Entity');

/**
 * Category Class - Represents a product category
 */
class Category extends Entity {
  constructor(id, categoryName, description = '') {
    super(id);
    this.categoryName = categoryName;
    this.description = description;
    this.productCount = 0;
  }

  setCategoryName(name) {
    if (!name || name.trim().length === 0) {
      throw new Error('Category name cannot be empty');
    }
    this.categoryName = name;
    this.updateTimestamp();
  }

  setDescription(desc) {
    this.description = desc;
    this.updateTimestamp();
  }

  incrementProductCount() {
    this.productCount += 1;
  }

  decrementProductCount() {
    if (this.productCount > 0) {
      this.productCount -= 1;
    }
  }

  toJSON() {
    return {
      ...super.toJSON(),
      categoryName: this.categoryName,
      description: this.description,
      productCount: this.productCount
    };
  }
}

module.exports = Category;
