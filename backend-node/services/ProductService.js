/**
 * ProductService Class - Handles product business logic
 */
class ProductService {
  constructor(productRepository, categoryRepository) {
    this.productRepository = productRepository;
    this.categoryRepository = categoryRepository;
  }

  async createProduct(productData) {
    const Product = require('../classes/Product');
    const product = new Product(
      productData.product_id,
      productData.product_name,
      productData.brand,
      productData.model,
      productData.price,
      productData.stock_quantity,
      productData.reorder_level,
      productData.category_id
    );
    return await this.productRepository.create(product);
  }

  async getProduct(productId) {
    return await this.productRepository.findById(productId);
  }

  async getAllProducts() {
    return await this.productRepository.findAll();
  }

  async updateProduct(productId, productData) {
    const Product = require('../classes/Product');
    const existingProduct = await this.productRepository.findById(productId);
    
    const product = new Product(
      existingProduct.product_id,
      productData.product_name || existingProduct.product_name,
      productData.brand || existingProduct.brand,
      productData.model || existingProduct.model,
      productData.price !== undefined ? productData.price : existingProduct.price,
      productData.stock_quantity !== undefined ? productData.stock_quantity : existingProduct.stock_quantity,
      productData.reorder_level !== undefined ? productData.reorder_level : existingProduct.reorder_level,
      productData.category_id || existingProduct.category_id
    );
    
    return await this.productRepository.update(productId, product);
  }

  async deleteProduct(productId) {
    return await this.productRepository.delete(productId);
  }

  async getProductsByCategory(categoryId) {
    return await this.productRepository.findByCategory(categoryId);
  }

  async getLowStockProducts() {
    return await this.productRepository.findLowStock(undefined);
  }

  async getCriticalStockProducts() {
    return await this.productRepository.findCriticalStock();
  }

  async addStock(productId, quantity) {
    const product = await this.productRepository.findById(productId);
    if (!product) throw new Error('Product not found');
    
    const Product = require('../classes/Product');
    const updatedProduct = new Product(
      product.product_id,
      product.product_name,
      product.brand,
      product.model,
      product.price,
      product.stock_quantity + quantity,
      product.reorder_level,
      product.category_id
    );
    
    return await this.productRepository.update(productId, updatedProduct);
  }

  async removeStock(productId, quantity) {
    const product = await this.productRepository.findById(productId);
    if (!product) throw new Error('Product not found');
    if (product.stock_quantity < quantity) throw new Error('Insufficient stock');
    
    const Product = require('../classes/Product');
    const updatedProduct = new Product(
      product.product_id,
      product.product_name,
      product.brand,
      product.model,
      product.price,
      product.stock_quantity - quantity,
      product.reorder_level,
      product.category_id
    );
    
    return await this.productRepository.update(productId, updatedProduct);
  }

  async getProductsNeedingReorder() {
    const allProducts = await this.productRepository.findAll();
    return allProducts.filter(p => p.stock_quantity <= p.reorder_level && p.is_active);
  }
}

module.exports = ProductService;
