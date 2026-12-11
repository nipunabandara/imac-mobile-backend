const supabase = require("../config/db");

// Add to cart
const addToCart = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { product_id, quantity } = req.body;

    const { data, error } = await supabase
      .from("cart")
      .insert([{ user_id, product_id, quantity }])
      .select("*, products(product_name, price, image_url)")
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "Item added to cart",
      cartItem: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get cart items
const getCart = async (req, res) => {
  try {
    const { user_id } = req.user;

    const { data, error } = await supabase
      .from("cart")
      .select("*, products(product_name, price, image_url)")
      .eq("user_id", user_id);

    if (error) throw error;

    // Calculate total
    const total = data.reduce((sum, item) => sum + (item.products.price * item.quantity), 0);

    res.json({
      cartItems: data,
      total,
      itemCount: data.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Remove from cart
const removeFromCart = async (req, res) => {
  try {
    const { cartId } = req.params;

    const { error } = await supabase
      .from("cart")
      .delete()
      .eq("cart_id", cartId);

    if (error) throw error;

    res.json({ message: "Item removed from cart" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Clear cart
const clearCart = async (req, res) => {
  try {
    const { user_id } = req.user;

    const { error } = await supabase
      .from("cart")
      .delete()
      .eq("user_id", user_id);

    if (error) throw error;

    res.json({ message: "Cart cleared" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update cart item quantity
const updateCartQuantity = async (req, res) => {
  try {
    const { cartId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ error: "Invalid quantity" });
    }

    const { data, error } = await supabase
      .from("cart")
      .update({ quantity })
      .eq("cart_id", cartId)
      .select("*, products(product_name, price, image_url)")
      .single();

    if (error) throw error;

    res.json({
      message: "Cart item quantity updated",
      cartItem: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  addToCart,
  getCart,
  removeFromCart,
  clearCart,
  updateCartQuantity,
};
