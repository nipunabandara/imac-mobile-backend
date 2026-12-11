const supabase = require("./config/db");
require("dotenv").config();

const dummyReviews = [
  {
    rating: 5,
    comment: "Absolutely love my new phone! The camera quality is outstanding, especially in low light. Battery lasts more than a full day of heavy usage."
  },
  {
    rating: 4,
    comment: "Great value for the price. The screen is gorgeous and very smooth, though it gets slightly warm when playing games."
  },
  {
    rating: 5,
    comment: "This is hands down the best phone I have owned. Performance is buttery smooth, and the design is premium."
  },
  {
    rating: 4,
    comment: "Very solid performance and nice build quality. Charging speed is impressive, but UI has a few minor bugs."
  },
  {
    rating: 3,
    comment: "Decent phone, but battery life is slightly below my expectations. The screen is great, but the camera is just average."
  },
  {
    rating: 5,
    comment: "Incredibly fast delivery and the product is amazing. The charging speed and display are top tier."
  },
  {
    rating: 5,
    comment: "Superb battery life and robust build quality. Excellent value for money. Highly recommended!"
  },
  {
    rating: 4,
    comment: "Good display and loud speaker. Excellent performance for gaming. Camera could be improved a bit."
  },
  {
    rating: 2,
    comment: "A bit disappointed. The phone hangs sometimes and gets warm very easily. Hoping a software update fixes this."
  },
  {
    rating: 5,
    comment: "Super premium build, and the display colors are stunning. Multitasking is incredibly smooth."
  }
];

async function seedReviews() {
  try {
    console.log("🌱 Fetching products and users from the database...");

    // Fetch products
    const { data: products, error: prodError } = await supabase
      .from("products")
      .select("product_id, product_name");

    if (prodError) {
      console.error("❌ Error fetching products:", prodError.message);
      return;
    }

    if (!products || products.length === 0) {
      console.error("❌ No products found in the database. Please seed products first!");
      return;
    }

    // Fetch users (prefer customers, but fall back to any users)
    let { data: users, error: userError } = await supabase
      .from("users")
      .select("user_id, name, email, role")
      .eq("role", "customer");

    if (userError) {
      console.error("❌ Error fetching customer users:", userError.message);
      return;
    }

    if (!users || users.length === 0) {
      console.log("⚠️ No customer users found. Fetching all users instead...");
      const { data: allUsers, error: allUserError } = await supabase
        .from("users")
        .select("user_id, name, email, role");
      
      if (allUserError) {
        console.error("❌ Error fetching all users:", allUserError.message);
        return;
      }
      users = allUsers;
    }

    if (!users || users.length === 0) {
      console.error("❌ No users found in the database. Please create a user first!");
      return;
    }

    console.log(`✅ Loaded ${products.length} products and ${users.length} users.`);
    console.log("🚀 Seeding 10 dummy reviews...");

    const reviewsToInsert = [];

    for (let i = 0; i < dummyReviews.length; i++) {
      // Rotate products and users so reviews are distributed
      const product = products[i % products.length];
      const user = users[i % users.length];
      const reviewData = dummyReviews[i];

      reviewsToInsert.push({
        product_id: product.product_id,
        user_id: user.user_id,
        rating: reviewData.rating,
        comment: reviewData.comment,
        created_at: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString() // Spread reviews over past 10 days
      });
    }

    // Insert reviews into database
    const { data: insertedReviews, error: insertError } = await supabase
      .from("reviews")
      .insert(reviewsToInsert)
      .select();

    if (insertError) {
      console.error("❌ Error inserting reviews:", insertError.message);
      return;
    }

    console.log(`\n🎉 Successfully seeded ${insertedReviews.length} dummy reviews!`);
    console.log("\nSample of seeded reviews:");
    insertedReviews.slice(0, 3).forEach((rev, idx) => {
      const prod = products.find(p => p.product_id === rev.product_id);
      const usr = users.find(u => u.user_id === rev.user_id);
      console.log(`- Review #${idx + 1} for "${prod ? prod.product_name : 'Unknown'}" by ${usr ? usr.name : 'Unknown'} (${rev.rating}★): "${rev.comment.substring(0, 50)}..."`);
    });

  } catch (error) {
    console.error("❌ Seeding failed:", error);
  }
}

seedReviews();
