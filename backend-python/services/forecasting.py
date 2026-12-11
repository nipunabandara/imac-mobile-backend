import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from services.supabase_client import supabase
from prophet import Prophet
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def fetch_demand_data(product_id: str, days_limit: int = 90) -> pd.DataFrame:
    """
    Fetches demand data from Supabase for the specified product over the last days_limit days.
    First source: Completed orders (order_items JOIN orders)
    Second source: Stock out movements (inventory_logs) as fallback if no order data exists.
    """
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days_limit)
    start_date_str = start_date.isoformat()

    # 1. Fetch completed orders
    logger.info(f"Fetching order items for product {product_id} since {start_date_str}")
    
    # Supabase join: order_items -> orders
    # We query all order_items for this product, and fetch nested orders data
    order_items_response = supabase.table("order_items") \
        .select("quantity, orders(created_at, order_status)") \
        .eq("product_id", product_id) \
        .execute()
    
    orders_data = []
    if order_items_response.data:
        for item in order_items_response.data:
            order = item.get("orders")
            if order and order.get("order_status") == "completed":
                created_at_str = order.get("created_at")
                if created_at_str:
                    # Parse created_at
                    dt = datetime.fromisoformat(created_at_str.replace("Z", "+00:00")).replace(tzinfo=None)
                    if dt >= start_date:
                        orders_data.append({
                            "date": dt.date(),
                            "quantity": item.get("quantity", 0)
                        })
    
    # 2. Fetch inventory logs (stock_out fallback)
    logger.info(f"Fetching inventory logs for product {product_id} since {start_date_str}")
    logs_response = supabase.table("inventory_logs") \
        .select("quantity, created_at") \
        .eq("product_id", product_id) \
        .eq("action_type", "stock_out") \
        .execute()
        
    logs_data = []
    if logs_response.data:
        for log in logs_response.data:
            created_at_str = log.get("created_at")
            if created_at_str:
                dt = datetime.fromisoformat(created_at_str.replace("Z", "+00:00")).replace(tzinfo=None)
                if dt >= start_date:
                    logs_data.append({
                        "date": dt.date(),
                        "quantity": log.get("quantity", 0)
                    })

    # Convert to DataFrames
    df_orders = pd.DataFrame(orders_data)
    df_logs = pd.DataFrame(logs_data)

    # 3. Create full range of dates for the last 90 days to ensure continuity
    date_range = [start_date.date() + timedelta(days=x) for x in range((end_date.date() - start_date.date()).days + 1)]
    df_full = pd.DataFrame({"date": date_range})

    # Process Primary Source (orders)
    if not df_orders.empty:
        df_orders_grouped = df_orders.groupby("date")["quantity"].sum().reset_index()
        df_orders_grouped.rename(columns={"quantity": "orders_demand"}, inplace=True)
    else:
        df_orders_grouped = pd.DataFrame(columns=["date", "orders_demand"])

    # Process Secondary Source (logs)
    if not df_logs.empty:
        df_logs_grouped = df_logs.groupby("date")["quantity"].sum().reset_index()
        df_logs_grouped.rename(columns={"quantity": "logs_demand"}, inplace=True)
    else:
        df_logs_grouped = pd.DataFrame(columns=["date", "logs_demand"])

    # Merge sources into full date timeline
    df_merged = df_full.merge(df_orders_grouped, on="date", how="left")
    df_merged = df_merged.merge(df_logs_grouped, on="date", how="left")
    
    df_merged.fillna(0, inplace=True)

    # Resolve demand: prefer orders, fallback to logs
    demand_values = []
    for idx, row in df_merged.iterrows():
        if row["orders_demand"] > 0:
            demand_values.append(row["orders_demand"])
        else:
            demand_values.append(row["logs_demand"])

    df_merged["daily_demand"] = demand_values
    
    # Keep only ds (date string) and y (daily_demand) for Prophet
    df_prophet = pd.DataFrame({
        "ds": pd.to_datetime(df_merged["date"]),
        "y": df_merged["daily_demand"].astype(float)
    })

    return df_prophet

def run_prophet_forecast(product_id: str, horizon_days: int) -> dict:
    """
    Fits Prophet model on historical demand, runs forecast,
    saves predictions to forecast_results table, and returns predictions.
    """
    # Fetch historical data
    df_history = fetch_demand_data(product_id, days_limit=90)
    
    # Handle Edge Cases:
    # 1. Less than 30 non-zero data points or overall history length too short?
    # Requirement: < 30 data points -> return error
    if len(df_history) < 30:
        raise ValueError(f"❌ Insufficient data history. Only {len(df_history)} days of history found (minimum 30 required).")
        
    # Check if there is actual non-zero movement
    total_movement = df_history["y"].sum()
    if total_movement == 0:
        logger.warning(f"All historical demand points for product {product_id} are 0.")
        # We will still fit but return a warning flag or mock positive baseline
    
    # 2. Fit Prophet model
    logger.info(f"Fitting Prophet model for product {product_id}...")
    model = Prophet(
        yearly_seasonality=False,
        weekly_seasonality=True,
        daily_seasonality=False,
        interval_width=0.95 # 95% confidence interval
    )
    model.fit(df_history)

    # 3. Predict future
    future = model.make_future_dataframe(periods=horizon_days, freq="D")
    forecast = model.predict(future)

    # Filter out future dates only
    future_forecast = forecast.tail(horizon_days).copy()
    
    # Clean output values: ensure yhat, yhat_lower, and yhat_upper are non-negative
    future_forecast["yhat"] = future_forecast["yhat"].clip(lower=0)
    future_forecast["yhat_lower"] = future_forecast["yhat_lower"].clip(lower=0)
    future_forecast["yhat_upper"] = future_forecast["yhat_upper"].clip(lower=0)

    # 4. Save to Supabase
    # Before saving, fetch product to calculate reorder suggestion quantities
    product_response = supabase.table("products").select("stock_quantity, reorder_level").eq("product_id", product_id).single().execute()
    product = product_response.data if product_response else None
    
    reorder_level = product.get("reorder_level", 0) if product else 0
    current_stock = max(0, product.get("stock_quantity", 0)) if product else 0

    # Calculate EOQ parameter and average demand (last 30 days)
    recent_demand = df_history.tail(30)["y"].mean()
    annual_demand = recent_demand * 365
    
    order_cost = 500.0  # LKR
    holding_cost = 50.0  # LKR per unit per year
    
    if annual_demand > 0:
        eoq = int(np.ceil(np.sqrt((2 * annual_demand * order_cost) / holding_cost)))
    else:
        eoq = int(np.ceil(reorder_level * 1.5))
        if eoq == 0:
            eoq = 10

    # Insert forecast results
    forecast_inserts = []
    for idx, row in future_forecast.iterrows():
        forecast_inserts.append({
            "product_id": product_id,
            "forecast_date": row["ds"].strftime("%Y-%m-%d"),
            "predicted_demand": int(np.ceil(row["yhat"])),
            "suggested_reorder_quantity": eoq if current_stock <= reorder_level else 0,
            "created_at": datetime.utcnow().isoformat()
        })
        
    logger.info(f"Saving {len(forecast_inserts)} forecast rows to Supabase...")
    if forecast_inserts:
        supabase.table("forecast_results").insert(forecast_inserts).execute()

    # Prepare response JSON format (convert numpy types to native Python types for JSON serialization)
    return {
        "history": {
            "dates": df_history["ds"].dt.strftime("%Y-%m-%d").tolist(),
            "y": [float(v) for v in df_history["y"].tolist()]
        },
        "forecast": {
            "dates": future_forecast["ds"].dt.strftime("%Y-%m-%d").tolist(),
            "yhat": [float(v) for v in future_forecast["yhat"].tolist()],
            "yhat_lower": [float(v) for v in future_forecast["yhat_lower"].tolist()],
            "yhat_upper": [float(v) for v in future_forecast["yhat_upper"].tolist()]
        },
        "warning": bool(total_movement == 0),
        "message": "✅ Forecast generated successfully!"
    }
