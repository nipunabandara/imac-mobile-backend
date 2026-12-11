const supabase = require("../config/db");

// Add review
const addReview = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { product_id, rating, comment } = req.body;

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const { data, error } = await supabase
      .from("reviews")
      .insert([{
        user_id,
        product_id,
        rating,
        comment,
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "Review added successfully",
      review: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get reviews for product
const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    const { data, error } = await supabase
      .from("reviews")
      .select("*, users(name)")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const avgRating = data.length > 0
      ? (data.reduce((sum, r) => sum + r.rating, 0) / data.length).toFixed(2)
      : 0;

    res.json({
      avgRating,
      reviewCount: data.length,
      reviews: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  addReview,
  getProductReviews,
};
