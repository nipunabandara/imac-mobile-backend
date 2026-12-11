const supabase = require("../config/db");

const getSupplierWithFallback = (product) => {
  if (product.supplier) return product.supplier;
  const brandSuppliers = {
    'Apple': 'Apple Authorized Distributor',
    'Samsung': 'Samsung Genxt Logistics',
    'Google': 'Google SG Distributors',
    'OnePlus': 'OnePlus Colombo Hub',
    'Xiaomi': 'Xiaomi Abans Retail',
    'Vivo': 'Vivo Dialog Supply',
    'Motorola': 'Moto Distribution SL',
    'POCO': 'POCO Retail Partner',
    'Redmi': 'Redmi Authorized Supply'
  };
  return brandSuppliers[product.brand] || 'iMac Global Supplier';
};


// Update inventory/stock
const updateInventory = async (req, res) => {
  try {
    const { id } = req.params;
    const { stock_quantity, reorder_level, notes, reason } = req.body;
    const user_id = req.user?.user_id;

    // Get current stock to calculate delta
    const { data: currentProduct, error: fetchError } = await supabase
      .from("products")
      .select("stock_quantity, product_name")
      .eq("product_id", id)
      .single();

    if (fetchError) throw fetchError;

    const safeStockQuantity = Math.max(0, parseInt(stock_quantity) || 0);
    const safeReorderLevel = Math.max(0, parseInt(reorder_level) || 0);

    const prevStock = currentProduct.stock_quantity || 0;
    const delta = safeStockQuantity - prevStock;

    const { data, error } = await supabase
      .from("products")
      .update({ stock_quantity: safeStockQuantity, reorder_level: safeReorderLevel })
      .eq("product_id", id)
      .select()
      .single();

    if (error) throw error;

    // Log the inventory action if there was a stock change
    if (delta !== 0) {
      try {
        const actionType = delta > 0 ? "stock_in" : "adjustment";
        const quantityChange = Math.abs(delta);
        const logNote = notes || reason || `Stock changed from ${prevStock} to ${stock_quantity} (${delta > 0 ? '+' : ''}${delta})`;
        
        await supabase
          .from("inventory_logs")
          .insert([{
            product_id: id,
            action_type: actionType,
            quantity: quantityChange,
            note: logNote,
            created_by: user_id || null,
            created_at: new Date().toISOString()
          }]);
      } catch (logErr) {
        console.error("⚠️ Error logging inventory action:", logErr.message);
      }
    }

    // Check if updated stock is low
    if (data.stock_quantity <= data.reorder_level) {
      try {
        const { createNotificationForRoles } = require("./notificationController");
        await createNotificationForRoles(
          ["admin", "inventory_manager"],
          "Low Stock Alert",
          `${data.product_name} stock below reorder level (${data.stock_quantity} left)`
        );
      } catch (notifErr) {
        console.error("⚠️ Error generating low stock notification:", notifErr.message);
      }
    }

    res.json({
      message: "Inventory updated successfully",
      product: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get low stock alerts
const getLowStockAlerts = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*, categories(category_name)")
      .order("product_id");

    if (error) throw error;

    const lowStock = data
      .filter(product => (product.stock_quantity || 0) <= (product.reorder_level || 10))
      .map(product => {
        const supplier = getSupplierWithFallback(product);
        return {
          ...product,
          supplier,
          products: {
            product_name: product.product_name,
            product_id: product.product_id,
          },
          unit_price: product.price,
          updated_at: product.created_at,
        };
      });

    res.json(lowStock);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Log inventory action
const logInventoryAction = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { product_id, action_type, quantity, note } = req.body;

    let safeActionType = action_type;
    if (!["stock_in", "stock_out", "adjustment"].includes(safeActionType)) {
      safeActionType = quantity > 0 ? "stock_in" : "adjustment";
    }

    const { data, error } = await supabase
      .from("inventory_logs")
      .insert([{
        product_id,
        action_type: safeActionType,
        quantity: Math.abs(quantity || 0),
        note: note || "Manual Action",
        created_by: user_id || null,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "Inventory action logged",
      log: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get inventory logs
const getInventoryLogs = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('inventory_logs')
      .select(`
        *,
        products (
          product_name
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all inventory items
const getInventory = async (req, res) => {
  try {
    // Get products with all inventory fields
    const { data, error } = await supabase
      .from("products")
      .select("*, categories(category_name)")
      .order("product_id");

    if (error) throw error;

    // Map to inventory format with nested products object for compatibility
    const inventory = data.map(product => {
      const supplier = getSupplierWithFallback(product);
      return {
        ...product,
        supplier,
        products: {
          product_name: product.product_name,
          product_id: product.product_id,
        },
        unit_price: product.price,
        updated_at: product.created_at, // Use created_at as fallback
      };
    });

    res.json(inventory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Create inventory/product
const createInventory = async (req, res) => {
  try {
    const { product_name, stock_quantity, reorder_level, price, category_id } = req.body;

    if (!product_name || stock_quantity === undefined) {
      return res.status(400).json({ error: "product_name and stock_quantity are required" });
    }

    const safeStockQuantity = Math.max(0, parseInt(stock_quantity) || 0);
    const safeReorderLevel = Math.max(0, parseInt(reorder_level) || 10);

    const { data, error } = await supabase
      .from("products")
      .insert([{
        product_name,
        stock_quantity: safeStockQuantity,
        reorder_level: safeReorderLevel,
        price: price || 0,
        category_id,
      }])
      .select()
      .single();

    if (error) throw error;

    // Check if new product stock is low
    if (data.stock_quantity <= data.reorder_level) {
      try {
        const { createNotificationForRoles } = require("./notificationController");
        await createNotificationForRoles(
          ["admin", "inventory_manager"],
          "Low Stock Alert",
          `${data.product_name} stock below reorder level (${data.stock_quantity} left)`
        );
      } catch (notifErr) {
        console.error("⚠️ Error generating low stock notification:", notifErr.message);
      }
    }

    res.status(201).json({
      message: "Product created successfully",
      product: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  updateInventory,
  getLowStockAlerts,
  logInventoryAction,
  getInventoryLogs,
  getInventory,
  createInventory,
};

