import numpy as np
from datetime import datetime, timedelta
from services.supabase_client import supabase
import logging

logger = logging.getLogger(__name__)

# Configurable constants
LEAD_TIME_DAYS = 7
ORDER_COST = 500.0  # LKR
HOLDING_COST = 50.0  # LKR per unit per year

def get_product_avg_daily_demand(product_id: str, days: int = 30) -> float:
    """
    Computes average daily demand for a specific product over the last N days.
    """
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)

    # 1. Query order items
    order_items = supabase.table("order_items") \
        .select("quantity, orders(created_at, order_status)") \
        .eq("product_id", product_id) \
        .execute()

    orders_by_date = {}
    if order_items.data:
        for item in order_items.data:
            order = item.get("orders")
            if order and order.get("order_status") == "completed":
                created_at_str = order.get("created_at")
                if created_at_str:
                    dt = datetime.fromisoformat(created_at_str.replace("Z", "+00:00")).replace(tzinfo=None)
                    if dt >= start_date:
                        d_str = dt.strftime("%Y-%m-%d")
                        orders_by_date[d_str] = orders_by_date.get(d_str, 0) + item.get("quantity", 0)

    # 2. Query inventory logs
    logs = supabase.table("inventory_logs") \
        .select("quantity, created_at") \
        .eq("product_id", product_id) \
        .eq("action_type", "stock_out") \
        .execute()

    logs_by_date = {}
    if logs.data:
        for log in logs.data:
            created_at_str = log.get("created_at")
            if created_at_str:
                dt = datetime.fromisoformat(created_at_str.replace("Z", "+00:00")).replace(tzinfo=None)
                if dt >= start_date:
                    d_str = dt.strftime("%Y-%m-%d")
                    logs_by_date[d_str] = logs_by_date.get(d_str, 0) + log.get("quantity", 0)

    # 3. Aggregate
    total_demand = 0
    for offset in range(days):
        check_date = (start_date + timedelta(days=offset)).strftime("%Y-%m-%d")
        ord_qty = orders_by_date.get(check_date, 0)
        log_qty = logs_by_date.get(check_date, 0)
        
        # Prefer orders, fallback to logs
        if ord_qty > 0:
            total_demand += ord_qty
        else:
            total_demand += log_qty

    return total_demand / days

def get_reorder_suggestions() -> list:
    """
    Computes EOQ and reorder details for all products.
    """
    # Fetch all products with their categories
    products_response = supabase.table("products") \
        .select("product_id, product_name, brand, model, stock_quantity, reorder_level, price, category_id, categories(category_name)") \
        .execute()

    if not products_response.data:
        return []

    suggestions = []
    today = datetime.utcnow().date()

    for prod in products_response.data:
        product_id = prod["product_id"]
        stock_qty = max(0, prod.get("stock_quantity", 0))
        reorder_level = prod.get("reorder_level", 0)
        
        # Get category name
        category_name = "Uncategorized"
        if prod.get("categories"):
            category_name = prod["categories"].get("category_name", "Uncategorized")

        # 1. Compute avg daily demand (last 30 days)
        avg_daily_demand = get_product_avg_daily_demand(product_id, days=30)
        annual_demand = avg_daily_demand * 365

        # 2. EOQ Calculation
        if annual_demand > 0:
            eoq = int(np.ceil(np.sqrt((2 * annual_demand * ORDER_COST) / HOLDING_COST)))
        else:
            # Fallback reorder amount
            eoq = int(np.ceil(reorder_level * 1.5))
            if eoq == 0:
                eoq = 10

        # 3. Determine Urgency
        if stock_qty <= reorder_level:
            urgency = "CRITICAL"
        elif stock_qty <= reorder_level * 1.5:
            urgency = "WARNING"
        else:
            urgency = "OK"

        # 4. Stockout Estimation
        if avg_daily_demand > 0:
            days_until_stockout = stock_qty / avg_daily_demand
            days_to_reorder = (stock_qty - reorder_level) / avg_daily_demand
            
            if days_to_reorder <= 0:
                suggested_order_date = today
            else:
                suggested_order_date = today + timedelta(days=int(np.floor(days_to_reorder)))
        else:
            days_until_stockout = 9999.0  # infinite
            days_to_reorder = 9999.0
            suggested_order_date = today

        # 5. Overstocked check
        # Overstocked if: predicted demand is very low (e.g. less than 1 unit/day) and we have > 60 days of stock
        is_overstocked = False
        if avg_daily_demand > 0 and days_until_stockout > 90 and stock_qty > 50:
            is_overstocked = True

        suggestions.append({
            "product_id": product_id,
            "product_name": prod.get("product_name"),
            "brand": prod.get("brand"),
            "model": prod.get("model"),
            "category_name": category_name,
            "stock_quantity": stock_qty,
            "reorder_level": reorder_level,
            "avg_daily_demand": round(avg_daily_demand, 2),
            "eoq": eoq,
            "urgency": urgency,
            "days_until_stockout": round(days_until_stockout, 1) if days_until_stockout < 9999 else "N/A",
            "suggested_order_date": suggested_order_date.strftime("%Y-%m-%d"),
            "is_overstocked": is_overstocked
        })

    # Sort suggestions: CRITICAL -> WARNING -> OK
    urgency_order = {"CRITICAL": 0, "WARNING": 1, "OK": 2}
    suggestions.sort(key=lambda x: urgency_order[x["urgency"]])
    
    return suggestions
