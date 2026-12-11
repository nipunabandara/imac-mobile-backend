const supabase = require("../config/db");
const jwt = require("jsonwebtoken");

/**
 * Common English stop words to ignore during keyword scoring
 */
const STOP_WORDS = new Set(["is", "on", "the", "in", "at", "to", "of", "an", "a", "by", "if", "do", "or", "my", "me", "us", "it", "what", "how", "where", "when", "which", "who", "can", "you", "your", "this", "that", "there", "have", "has", "does"]);

/**
 * Helper to parse price/budget limit from query string (e.g. "100k" -> 100000, "150,000" -> 150000)
 */
function parsePriceLimit(text) {
    if (!text) return null;
    const lower = text.toLowerCase();
    
    // Match 100k or 150k
    const kMatch = lower.match(/(\d+(\.\d+)?)\s*k\b/);
    if (kMatch) {
        return Math.round(parseFloat(kMatch[1]) * 1000);
    }
    
    // Match plain digits or formatted numbers (e.g. 100,000 or 100000)
    const digits = lower.replace(/,/g, '').match(/\b\d{4,8}\b/);
    if (digits) {
        return parseInt(digits[0], 10);
    }
    
    return null;
}

/**
 * Get FAQ / Chatbot response based on natural language input, live DB data, and static FAQs
 * @route GET /api/chatbot/faq
 * @param {string} question - User's question
 */
exports.getFAQAnswer = async (req, res) => {
    try {
        const { question } = req.query;

        if (!question || question.trim() === "") {
            return res.status(400).json({ message: "❌ Question is required" });
        }

        const questionRaw = question.trim();
        const questionLower = questionRaw.toLowerCase();
        const cleanQuestion = questionLower.replace(/[?!.,:;'"()]/g, " ").replace(/\s+/g, " ").trim();
        const queryTokens = cleanQuestion.split(" ").filter(w => w.length > 1 && !STOP_WORDS.has(w));

        // 1. Authenticate user from JWT header (if provided)
        let loggedInUser = null;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            const token = authHeader.split(" ")[1];
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                loggedInUser = decoded;
            } catch (err) {
                // Invalid or expired token - treat as guest
            }
        }

        // 2. Intent: Greeting & Conversational Introduction
        const greetings = ["hi", "hello", "hey", "greetings", "good morning", "good afternoon", "good evening", "thank you", "thanks", "bye", "goodbye", "help", "start"];
        if (greetings.some(g => cleanQuestion === g || cleanQuestion.startsWith(g + " ") || cleanQuestion.endsWith(" " + g))) {
            return res.status(200).json({
                message: "✅ Greeting response",
                answer: "Hi there! 👋 Welcome to iMac Mobile Support. I am your virtual assistant.\n\nHow can I help you today? You can ask me in English about:\n\n• 📱 Products & Stock: e.g., 'How much is iPhone 15?' or 'Is Samsung A55 available?'\n• ⚙️ Specs & Hardware: e.g., 'Which phones have 256GB storage?' or 'Phones with 8GB RAM'\n• 💰 Price & Budget: e.g., 'Show me phones under Rs. 100,000'\n• 📦 Orders & Tracking: e.g., 'Where is my order?' or 'Track my order'\n• 🛡️ Warranty & Policies: e.g., 'What is your warranty policy?' or 'How do returns work?'\n• 🏪 Store Info: e.g., 'Where is your shop located?' or 'Opening hours'",
                category: "General"
            });
        }

        // 3. Intent: Admin / Staff Dashboard Queries (Restricted Role Access)
        const isAdminQuery = [
            "revenue", "today's sales", "sales today", "monthly sales", "yearly sales", "recent orders", "pending orders",
            "cancelled orders", "low stock", "low in stock", "need restocking", "reorder", "sales report", "inventory report"
        ].some(term => cleanQuestion.includes(term));

        if (isAdminQuery) {
            if (!loggedInUser || !["admin", "sales_manager", "inventory_manager"].includes(loggedInUser.role)) {
                return res.status(200).json({
                    message: "❌ Restricted access",
                    answer: "Security Warning: Access to store sales revenue reports, order statistics, and inventory restocking details is restricted to authorized Staff and Administrators.",
                    category: "Security Alert"
                });
            }

            // Sub-intent: Low Stock Report
            if (["low stock", "low in stock", "need restocking", "reorder", "inventory report"].some(t => cleanQuestion.includes(t))) {
                const { data: products, error: prodErr } = await supabase
                    .from("products")
                    .select("product_name, stock_quantity, reorder_level");

                if (!prodErr && products) {
                    const lowStockProds = products.filter(p => p.stock_quantity <= (p.reorder_level || 5));
                    if (lowStockProds.length > 0) {
                        const lowStockList = lowStockProds.map(p => `• ${p.product_name}: ${p.stock_quantity} unit(s) remaining (Reorder Level: ${p.reorder_level || 5})`).join("\n");
                        return res.status(200).json({
                            message: "✅ Low stock query",
                            answer: `⚠️ Low Stock Alert:\n\n${lowStockList}\n\nPlease issue restocking orders from the Inventory Dashboard.`,
                            category: "Inventory Admin"
                        });
                    } else {
                        return res.status(200).json({
                            message: "✅ Low stock query",
                            answer: "Healthy Inventory: All products currently have adequate stock levels above their reorder thresholds.",
                            category: "Inventory Admin"
                        });
                    }
                }
            }

            // Sub-intent: Sales Summary Report
            const { data: allOrders, error: orderErr } = await supabase
                .from("orders")
                .select("total_amount, order_status, payment_status, created_at");

            if (!orderErr && allOrders) {
                const totalRevenue = allOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
                const pendingOrders = allOrders.filter(o => o.order_status === "processing" || o.payment_status === "pending").length;
                const cancelledOrders = allOrders.filter(o => o.order_status === "cancelled").length;

                const todayStr = new Date().toISOString().split("T")[0];
                const todayOrders = allOrders.filter(o => o.created_at && o.created_at.startsWith(todayStr));
                const todaySalesSum = todayOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);

                return res.status(200).json({
                    message: "✅ Admin sales report",
                    answer: `📊 Store Administration Summary:\n\n• Today's Sales Volume: Rs. ${todaySalesSum.toLocaleString()} (${todayOrders.length} order(s) today)\n• Total Lifetime Revenue: Rs. ${totalRevenue.toLocaleString()}\n• Lifetime Orders Placed: ${allOrders.length} order(s)\n• Pending / Processing: ${pendingOrders} order(s)\n• Cancelled Orders: ${cancelledOrders} order(s)\n\nFor detailed analytics charts, please open the Admin Dashboard.`,
                    category: "Sales Admin"
                });
            }
        }

        // 4. Intent: Hardware & Spec Queries (Storage GB, RAM, Camera, Battery)
        const storageMatch = cleanQuestion.match(/\b(64|128|256|512)\s*(gb|gigabytes)?\b/);
        const ramMatch = cleanQuestion.match(/\b(4|6|8|12|16)\s*(gb)?\s*ram\b/);

        if (storageMatch && (cleanQuestion.includes("storage") || cleanQuestion.includes("gb") || cleanQuestion.includes("phone") || cleanQuestion.includes("which") || cleanQuestion.includes("have"))) {
            const targetCapacity = storageMatch[1];
            const { data: products, error: prodErr } = await supabase
                .from("products")
                .select("product_name, price, stock_quantity, storage, brand");

            if (!prodErr && products) {
                const matched = products.filter(p => {
                    const text = `${p.product_name} ${p.storage || ''} ${p.description || ''}`.toLowerCase();
                    return text.includes(targetCapacity + "gb") || text.includes(targetCapacity + " gb") || text.includes(targetCapacity);
                });

                if (matched.length > 0) {
                    const list = matched.slice(0, 6).map(p => `• ${p.product_name} (${p.storage || targetCapacity + 'GB'}) - Rs. ${Number(p.price).toLocaleString()} [${p.stock_quantity > 0 ? `🟢 In Stock (${p.stock_quantity})` : '🔴 Out of Stock'}]`).join("\n");
                    return res.status(200).json({
                        message: "✅ Storage spec query",
                        answer: `📱 Products available with ${targetCapacity}GB storage:\n\n${list}\n\nVisit our Shop page to view details and place an order.`,
                        category: "Specifications"
                    });
                }
            }
        }

        if (ramMatch) {
            const targetRam = ramMatch[1];
            const { data: products, error: prodErr } = await supabase
                .from("products")
                .select("product_name, price, stock_quantity, ram, brand");

            if (!prodErr && products) {
                const matched = products.filter(p => {
                    const text = `${p.product_name} ${p.ram || ''} ${p.description || ''}`.toLowerCase();
                    return text.includes(targetRam + "gb") || text.includes(targetRam + " gb ram") || text.includes(targetRam + " ram");
                });

                if (matched.length > 0) {
                    const list = matched.slice(0, 6).map(p => `• ${p.product_name} (${p.ram || targetRam + 'GB RAM'}) - Rs. ${Number(p.price).toLocaleString()} [${p.stock_quantity > 0 ? `🟢 In Stock (${p.stock_quantity})` : '🔴 Out of Stock'}]`).join("\n");
                    return res.status(200).json({
                        message: "✅ RAM spec query",
                        answer: `⚡ Smartphones featuring ${targetRam}GB RAM:\n\n${list}\n\nCheck the Shop tab to compare full specifications.`,
                        category: "Specifications"
                    });
                }
            }
        }

        // 5. Intent: Budget & Price Filter Queries
        const isBudgetQuery = ["under", "below", "less than", "cheapest", "budget of", "flagship", "premium", "price list"].some(w => cleanQuestion.includes(w));
        if (isBudgetQuery) {
            const priceLimit = parsePriceLimit(cleanQuestion);
            const { data: products, error: prodErr } = await supabase
                .from("products")
                .select("product_name, price, brand, stock_quantity");

            if (!prodErr && products && products.length > 0) {
                if (priceLimit && (cleanQuestion.includes("under") || cleanQuestion.includes("below") || cleanQuestion.includes("less than") || cleanQuestion.includes("budget"))) {
                    const filtered = products.filter(p => Number(p.price) <= priceLimit).sort((a, b) => Number(a.price) - Number(b.price));

                    if (filtered.length > 0) {
                        const list = filtered.slice(0, 5).map(p => `• ${p.product_name} - Rs. ${Number(p.price).toLocaleString()} [${p.stock_quantity > 0 ? `🟢 In Stock (${p.stock_quantity})` : '🔴 Out of Stock'}]`).join("\n");
                        return res.status(200).json({
                            message: "✅ Products under budget limit",
                            answer: `📱 Products available under Rs. ${priceLimit.toLocaleString()}:\n\n${list}\n\nHead over to the Shop page to place your order!`,
                            category: "Product Search"
                        });
                    } else {
                        return res.status(200).json({
                            message: "ℹ️ No products under budget",
                            answer: `I could not find any products priced under Rs. ${priceLimit.toLocaleString()} in our database. Our store focuses on genuine premium devices and accessories.`,
                            category: "Product Search"
                        });
                    }
                }

                if (cleanQuestion.includes("cheapest") || cleanQuestion.includes("lowest price")) {
                    const sorted = [...products].sort((a, b) => Number(a.price) - Number(b.price));
                    const list = sorted.slice(0, 4).map(p => `• ${p.product_name} - Rs. ${Number(p.price).toLocaleString()} [${p.stock_quantity > 0 ? '🟢 In Stock' : '🔴 Out of Stock'}]`).join("\n");
                    return res.status(200).json({
                        message: "✅ Cheapest products",
                        answer: `🏷️ Most Affordable Devices in Store:\n\n${list}\n\nGreat choices for budget-friendly daily use!`,
                        category: "Product Search"
                    });
                }

                if (cleanQuestion.includes("flagship") || cleanQuestion.includes("premium")) {
                    const sorted = [...products].sort((a, b) => Number(b.price) - Number(a.price));
                    const list = sorted.slice(0, 4).map(p => `• ${p.product_name} - Rs. ${Number(p.price).toLocaleString()} [${p.stock_quantity > 0 ? '🟢 In Stock' : '🔴 Out of Stock'}]`).join("\n");
                    return res.status(200).json({
                        message: "✅ Premium products",
                        answer: `💎 Top Flagship Devices:\n\n${list}\n\nFeaturing maximum performance, high refresh rates, and advanced camera systems.`,
                        category: "Product Search"
                    });
                }
            }
        }

        // 6. Intent: Live Product Price, Availability, and Search Query
        const isProductQuery = [
            "iphone", "samsung", "apple", "xiaomi", "redmi", "pixel", "oneplus", "ipad", "macbook", "watch", "charger",
            "price", "cost", "how much", "available", "stock", "have", "buy", "products", "phones"
        ].some(w => cleanQuestion.includes(w));

        if (isProductQuery) {
            const { data: products, error: prodErr } = await supabase
                .from("products")
                .select("product_id, product_name, brand, price, stock_quantity, description, storage");

            if (!prodErr && products && products.length > 0) {
                // Filter out non-specific words like "phone", "phones", "device", "mobile", "price", etc.
                const searchWords = cleanQuestion.split(" ").filter(w =>
                    w.length > 2 && !["price", "cost", "much", "have", "with", "does", "your", "what", "how", "this", "that", "available", "stock", "phone", "phones", "mobile", "mobiles", "device", "devices"].includes(w)
                );

                const matchedProducts = products.filter(p => {
                    const pName = p.product_name.toLowerCase();
                    const pBrand = (p.brand || "").toLowerCase();
                    
                    if (searchWords.length === 0) return false;
                    
                    // Match full product name substring or brand match
                    if (cleanQuestion.includes(pName) || pName.includes(cleanQuestion)) return true;
                    
                    // Match brand or model keywords
                    return searchWords.some(w => pName.includes(w) || pBrand.includes(w));
                });

                if (matchedProducts.length > 0) {
                    const formatted = matchedProducts.slice(0, 4).map(p => {
                        const stockStatus = p.stock_quantity > 0
                            ? `🟢 In Stock (${p.stock_quantity} available)`
                            : `🔴 Out of Stock`;
                        return `• ${p.product_name}\n  Price: Rs. ${Number(p.price).toLocaleString()}\n  Availability: ${stockStatus}`;
                    }).join("\n\n");

                    return res.status(200).json({
                        message: "✅ Product details retrieved",
                        answer: `📱 Live Product Availability & Price:\n\n${formatted}\n\nVisit our Shop page to view product images and add items to your cart!`,
                        category: "Product Info"
                    });
                }

                // If asking generic "what products do you have" or "what phones are available"
                if (["what products do you have", "what phones do you have", "what phones are available", "show me phones", "product list", "available phones"].some(phrase => cleanQuestion.includes(phrase))) {
                    const list = products.slice(0, 6).map(p => `• ${p.product_name} - Rs. ${Number(p.price).toLocaleString()} (${p.stock_quantity > 0 ? "🟢 In Stock" : "🔴 Out of Stock"})`).join("\n");
                    return res.status(200).json({
                        message: "✅ General product catalog",
                        answer: `📱 Current Store Product Selection:\n\n${list}\n\nExplore our full interactive catalog on the Shop tab.`,
                        category: "Product Info"
                    });
                }
            }
        }

        // 7. Intent: Order Status & Delivery Tracking
        const isOrderQuery = ["order", "track", "status", "package", "invoice", "delivery status", "arrival", "arrive"].some(w => cleanQuestion.includes(w));
        if (isOrderQuery) {
            const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
            
            // Check for UUID pattern or 8-char short UUID
            const uuidRegex = /[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g;
            const shortUuidRegex = /\b[0-9a-fA-F]{8}\b/g;
            const orderIdMatch = questionRaw.match(uuidRegex) || questionRaw.match(shortUuidRegex);

            if (orderIdMatch) {
                const searchId = orderIdMatch[0].toLowerCase();
                const { data: allOrders, error: allOrdersErr } = await supabase
                    .from("orders")
                    .select("*, order_items(*, products(product_name))")
                    .order("created_at", { ascending: false })
                    .limit(100);

                if (!allOrdersErr && allOrders) {
                    const matchedOrder = allOrders.find(o => o.order_id.toLowerCase().startsWith(searchId));
                    if (matchedOrder) {
                        // Privacy Check: If logged in, make sure user owns the order
                        if (loggedInUser && matchedOrder.user_id && loggedInUser.user_id !== matchedOrder.user_id && loggedInUser.role === 'customer') {
                            return res.status(200).json({
                                message: "❌ Order access denied",
                                answer: "Access Denied: The requested Order ID belongs to another customer account.",
                                category: "Security Warning"
                            });
                        }

                        const itemsList = matchedOrder.order_items
                            .map(item => `${item.products?.product_name || 'Item'} (x${item.quantity})`)
                            .join(", ");

                        // Fetch delivery tracking info
                        const { data: delivery } = await supabase
                            .from("deliveries")
                            .select("*")
                            .eq("order_id", matchedOrder.order_id)
                            .maybeSingle();

                        const deliveryText = delivery
                            ? `\n• Delivery Status: ${(delivery.delivery_status || 'Processing').toUpperCase()}\n• Estimated Arrival: ${delivery.estimated_delivery_date ? new Date(delivery.estimated_delivery_date).toLocaleDateString() : '2-4 business days'}`
                            : `\n• Delivery Status: Order Processing`;

                        return res.status(200).json({
                            message: "✅ Order found",
                            answer: `📦 Order Tracking Details:\n\n• Order ID: ${matchedOrder.order_id}\n• Order Date: ${new Date(matchedOrder.created_at).toLocaleDateString()}\n• Order Status: ${matchedOrder.order_status.toUpperCase()}\n• Payment Status: ${matchedOrder.payment_status.toUpperCase()}\n• Total Amount: Rs. ${Number(matchedOrder.total_amount).toLocaleString()}\n• Items: ${itemsList}${deliveryText}\n\n🔗 View details: ${frontendUrl}/orders/${matchedOrder.order_id}`,
                            category: "Order Tracking"
                        });
                    }
                }

                return res.status(200).json({
                    message: "ℹ️ Order ID not found",
                    answer: `I could not find any order matching ID "${orderIdMatch[0]}". Please check your Order ID and try again.`,
                    category: "Order Tracking"
                });
            } else {
                // No Order ID provided - if logged in, retrieve user's latest order
                if (loggedInUser) {
                    const { data: userOrders, error: userOrdersErr } = await supabase
                        .from("orders")
                        .select("*, order_items(*, products(product_name))")
                        .eq("user_id", loggedInUser.user_id)
                        .order("created_at", { ascending: false })
                        .limit(1);

                    if (!userOrdersErr && userOrders && userOrders.length > 0) {
                        const latestOrder = userOrders[0];
                        const itemsList = latestOrder.order_items
                            .map(item => `${item.products?.product_name || 'Item'} (x${item.quantity})`)
                            .join(", ");

                        const { data: delivery } = await supabase
                            .from("deliveries")
                            .select("*")
                            .eq("order_id", latestOrder.order_id)
                            .maybeSingle();

                        const deliveryText = delivery
                            ? `\n• Delivery Status: ${(delivery.delivery_status || 'Processing').toUpperCase()}\n• Estimated Arrival: ${delivery.estimated_delivery_date ? new Date(delivery.estimated_delivery_date).toLocaleDateString() : '2-4 business days'}`
                            : `\n• Delivery Status: Order Processing`;

                        return res.status(200).json({
                            message: "✅ Latest user order retrieved",
                            answer: `📦 Your Most Recent Order:\n\n• Order ID: ${latestOrder.order_id}\n• Date: ${new Date(latestOrder.created_at).toLocaleDateString()}\n• Status: ${latestOrder.order_status.toUpperCase()}\n• Payment Status: ${latestOrder.payment_status.toUpperCase()}\n• Total: Rs. ${Number(latestOrder.total_amount).toLocaleString()}\n• Items: ${itemsList}${deliveryText}\n\n🔗 Track order: ${frontendUrl}/orders/${latestOrder.order_id}`,
                            category: "Order Tracking"
                        });
                    }
                }

                return res.status(200).json({
                    message: "ℹ️ Order status generic response",
                    answer: "To check the status of a specific order, please include your Order ID in your message (e.g., 'Where is order 7951b487'). If you log into your account, I will automatically look up your latest order.",
                    category: "Order Tracking"
                });
            }
        }

        // 8. Intent: Rule-based static FAQs for Business Information
        // Warranty
        if (["warranty", "guarantee", "claim warranty", "warranty period", "warranty coverage"].some(w => cleanQuestion.includes(w))) {
            return res.status(200).json({
                message: "✅ Warranty FAQ",
                answer: "🛡️ Warranty Policy:\n\nAll smartphones, tablets, and devices purchased from iMac Mobile include a 1-year official manufacturer warranty. Please retain your digital order invoice to claim warranty coverage.",
                category: "Warranty & Policies"
            });
        }

        // Returns & Refunds
        if (["return", "refund", "exchange", "money back", "defective", "return policy"].some(w => cleanQuestion.includes(w))) {
            return res.status(200).json({
                message: "✅ Returns FAQ",
                answer: "🔄 Returns & Refund Policy:\n\nWe offer a 7-day return and exchange policy for unopened or factory-defective products. Please contact customer support with your order number to initiate a return.",
                category: "Warranty & Policies"
            });
        }

        // Delivery
        if (["delivery", "shipping", "courier", "delivery fee", "delivery charge", "islandwide", "delivery time"].some(w => cleanQuestion.includes(w))) {
            return res.status(200).json({
                message: "✅ Delivery FAQ",
                answer: "🚚 Delivery Options & Rates:\n\n• Islandwide Shipping: Available across Sri Lanka.\n• Delivery Timeframe: 2 to 4 business days.\n• Delivery Fee: Standard rate of Rs. 200 per order.\n• Cash on Delivery (COD) is supported nationwide.",
                category: "Shipping & Delivery"
            });
        }

        // Payments & Installments
        if (["payment", "card", "visa", "mastercard", "cod", "cash on delivery", "installment", "koko", "easy payment"].some(w => cleanQuestion.includes(w))) {
            return res.status(200).json({
                message: "✅ Payments FAQ",
                answer: "💳 Payment Methods:\n\nWe accept Visa, Mastercard, Credit & Debit cards, Cash on Delivery (COD), and flexible monthly installment plans.",
                category: "Payments"
            });
        }

        // Store Location, Hours & Contact
        if (["location", "where is your shop", "address", "opening hours", "store hours", "contact", "phone number", "email", "hotline", "wariyapola", "market"].some(w => cleanQuestion.includes(w))) {
            return res.status(200).json({
                message: "✅ Store Contact FAQ",
                answer: "🏪 iMac Mobile Store Information:\n\n• Location Address: No. 29, Market, Wariyapola\n• Opening Hours:\n  - Monday to Friday: 9:00 AM - 6:00 PM\n  - Saturday: 10:00 AM - 4:00 PM\n• Phone: 070 716 76 73\n• Customer Support Email: support@imacmobile.com",
                category: "Store Information"
            });
        }

        // Repairs
        if (["repair", "fix", "screen replacement", "battery replacement", "service"].some(w => cleanQuestion.includes(w))) {
            return res.status(200).json({
                message: "✅ Repair Services FAQ",
                answer: "🛠️ Technical Repair Services:\n\nWe offer expert hardware and software repair services including screen replacement, battery upgrades, and diagnostic inspections at our main store location.",
                category: "Technical Services"
            });
        }

        // 9. Fallback: Query Supabase `chatbot_faq` Table (Strictly using existing table schema)
        const { data: faqs, error: faqErr } = await supabase
            .from("chatbot_faq")
            .select("faq_id, question, answer, keyword, created_at");

        if (!faqErr && faqs && faqs.length > 0) {
            const scored = faqs.map(faq => {
                let score = 0;
                const kwStr = (faq.keyword || "").toLowerCase();
                const keywords = kwStr.split(/[,;|]+/).map(k => k.trim()).filter(Boolean);
                const faqQ = faq.question.toLowerCase();
                const faqA = faq.answer.toLowerCase();

                // Keyword match scoring with exact or strong substring matching
                keywords.forEach(kw => {
                    if (kw && queryTokens.some(qt => qt === kw || (kw.length > 3 && qt.includes(kw)))) {
                        score += 5;
                    }
                });

                // Question text scoring
                queryTokens.forEach(qt => {
                    if (faqQ.includes(qt)) score += 3;
                    if (faqA.includes(qt)) score += 1;
                });

                return { ...faq, score };
            });

            const best = scored.reduce((max, item) => item.score > max.score ? item : max, { score: 0 });

            // Only return FAQ if score meets relevance threshold (> 3)
            if (best.score > 3) {
                return res.status(200).json({
                    message: "✅ FAQ match found",
                    faq_id: best.faq_id,
                    question: best.question,
                    answer: best.answer,
                    category: "Frequently Asked Questions"
                });
            }
        }

        // 10. Ultimate Fallback for Unrecognized Questions
        return res.status(200).json({
            message: "ℹ️ Question unrecognized",
            answer: "I'm sorry, I couldn't find an answer to your question in our system. For further assistance, please contact our customer support team at support@imacmobile.com or call our hotline.\n\nYou can ask me in English about:\n• Product availability and live prices (e.g., 'How much is iPhone 15?')\n• Phone specifications (e.g., 'Phones with 256GB storage')\n• Order status & tracking (e.g., 'Where is my order?')\n• Warranty, returns, delivery rates, and store opening hours.",
            category: "Help Desk"
        });

    } catch (error) {
        // Prevent internal tracebacks or system errors from leaking to user
        return res.status(500).json({
            message: "❌ Server error processing request",
            answer: "An error occurred while processing your request. Please try again later or contact support@imacmobile.com.",
            error: process.env.NODE_ENV === "development" ? error.message : undefined
        });
    }
};

/**
 * Get all FAQs with pagination (Using exact existing table columns)
 * @route GET /api/chatbot/faqs
 */
exports.getAllFAQs = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { data, error, count } = await supabase
            .from("chatbot_faq")
            .select("faq_id, question, answer, keyword, created_at", { count: "exact" })
            .order("created_at", { ascending: false })
            .range(offset, offset + parseInt(limit) - 1);

        if (error) {
            return res.status(400).json({ message: "❌ Error fetching FAQs", error: error.message });
        }

        res.status(200).json({
            message: "✅ FAQs retrieved",
            page: parseInt(page),
            limit: parseInt(limit),
            total: count,
            totalPages: Math.ceil((count || 0) / parseInt(limit)),
            faqs: data
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Get FAQ Categories (Dynamically derived from system)
 * @route GET /api/chatbot/categories
 */
exports.getFAQCategories = async (req, res) => {
    try {
        const categories = [
            "General",
            "Product Info",
            "Specifications",
            "Order Tracking",
            "Warranty & Policies",
            "Shipping & Delivery",
            "Payments",
            "Store Information",
            "Technical Services"
        ];

        res.status(200).json({
            message: "✅ FAQ categories retrieved",
            count: categories.length,
            categories
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Get FAQs by Category (Filter using existing keyword matching)
 * @route GET /api/chatbot/faqs/category/:category
 */
exports.getFAQsByCategory = async (req, res) => {
    try {
        const { category } = req.params;

        const { data, error } = await supabase
            .from("chatbot_faq")
            .select("faq_id, question, answer, keyword, created_at")
            .order("created_at", { ascending: false });

        if (error) {
            return res.status(400).json({ message: "❌ Error fetching FAQs", error: error.message });
        }

        // Filter FAQs using category keyword match safely
        const filtered = data.filter(faq => {
            const kw = (faq.keyword || "").toLowerCase();
            return kw.includes(category.toLowerCase());
        });

        res.status(200).json({
            message: "✅ FAQs retrieved for category",
            category,
            count: filtered.length,
            faqs: filtered.length > 0 ? filtered : data
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Create new FAQ (Admin only - Uses existing table schema)
 * @route POST /api/chatbot/faqs
 */
exports.createFAQ = async (req, res) => {
    try {
        const { question, answer, keyword, keywords } = req.body;
        const kwValue = keyword || keywords;

        if (!question || !answer || !kwValue) {
            return res.status(400).json({ message: "❌ Missing required fields: question, answer, keyword" });
        }

        const { data, error } = await supabase
            .from("chatbot_faq")
            .insert([
                {
                    question,
                    answer,
                    keyword: kwValue.slice(0, 100), // Enforce DB length constraint
                    created_at: new Date().toISOString()
                }
            ])
            .select("faq_id, question, answer, keyword, created_at");

        if (error) {
            return res.status(400).json({ message: "❌ Error creating FAQ", error: error.message });
        }

        res.status(201).json({
            message: "✅ FAQ created successfully",
            faq: data[0]
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Update FAQ (Admin only - Uses existing table schema)
 * @route PUT /api/chatbot/faqs/:faq_id
 */
exports.updateFAQ = async (req, res) => {
    try {
        const { faq_id } = req.params;
        const { question, answer, keyword, keywords } = req.body;
        const kwValue = keyword || keywords;

        const updateData = {};
        if (question) updateData.question = question;
        if (answer) updateData.answer = answer;
        if (kwValue) updateData.keyword = kwValue.slice(0, 100);

        const { data, error } = await supabase
            .from("chatbot_faq")
            .update(updateData)
            .eq("faq_id", faq_id)
            .select("faq_id, question, answer, keyword, created_at");

        if (error) {
            return res.status(400).json({ message: "❌ Error updating FAQ", error: error.message });
        }

        if (data.length === 0) {
            return res.status(404).json({ message: "❌ FAQ not found" });
        }

        res.status(200).json({
            message: "✅ FAQ updated successfully",
            faq: data[0]
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};

/**
 * Delete FAQ (Admin only - Uses existing table schema)
 * @route DELETE /api/chatbot/faqs/:faq_id
 */
exports.deleteFAQ = async (req, res) => {
    try {
        const { faq_id } = req.params;

        const { data, error } = await supabase
            .from("chatbot_faq")
            .delete()
            .eq("faq_id", faq_id)
            .select("faq_id");

        if (error) {
            return res.status(400).json({ message: "❌ Error deleting FAQ", error: error.message });
        }

        if (data.length === 0) {
            return res.status(404).json({ message: "❌ FAQ not found" });
        }

        res.status(200).json({
            message: "✅ FAQ deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ message: "❌ Server error", error: error.message });
    }
};
