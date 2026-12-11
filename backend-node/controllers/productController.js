const supabase = require("../config/db");

// Add product
const addProduct = async (req, res) => {
  try {
    const { category_id, product_name, brand, model, description, price, image_url, ram, storage, camera, battery, processor, stock_quantity, reorder_level } = req.body;

    // Validation
    if (!product_name || !brand || !price) {
      return res.status(400).json({ 
        message: "❌ Missing required fields: product_name, brand, price",
        received: { product_name, brand, price }
      });
    }

    console.log("📝 Adding product with data:", {
      product_name, brand, model, price, stock_quantity, ram, storage
    });

    const { data, error } = await supabase
      .from("products")
      .insert([{
        category_id: category_id || null, // Make optional
        product_name,
        brand,
        model,
        description,
        price,
        image_url,
        ram,
        storage,
        camera,
        battery,
        processor,
        stock_quantity: stock_quantity || 0,
        reorder_level: reorder_level || 5,
        status: "available"
      }])
      .select()
      .single();

    if (error) {
      console.error("❌ Supabase error:", error);
      return res.status(400).json({ 
        message: "❌ Database error: " + error.message,
        error: error.details || error.hint || error.message
      });
    }

    console.log("✅ Product added:", data);
    res.status(201).json({
      message: "✅ Product added successfully",
      product: data,
    });
  } catch (error) {
    console.error("❌ Server error:", error);
    res.status(500).json({ 
      message: "❌ Server error",
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Get all products
const getProducts = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*, categories(category_name)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get single product
const getProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("products")
      .select("*, categories(category_name), reviews(*)")
      .eq("product_id", id)
      .single();

    if (error) throw error;

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("product_id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      message: "Product updated successfully",
      product: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("product_id", id);

    if (error) throw error;

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Log product view (for tracking popular products)
const logProductView = async (req, res) => {
  try {
    const { product_id } = req.params;
    const user_id = req.user?.user_id || null; // Optional - can be logged even without login

    // Insert view record
    const { data, error } = await supabase
      .from("product_views")
      .insert([{
        product_id,
        user_id,
        viewed_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "✅ Product view logged successfully",
      view: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  addProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  logProductView,
};
