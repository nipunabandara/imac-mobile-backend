from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import pandas as pd
import logging
import io
from services.supabase_client import supabase
from services.reporting import fetch_insights_data, generate_pdf_report, generate_csv_report

logger = logging.getLogger(__name__)
router = APIRouter()

# Request models
class ForecastRequest(BaseModel):
    product_id: str
    horizon_days: int = 7

class ReportExportRequest(BaseModel):
    format: str = "pdf"

# Mock Products Data (fallback)
MOCK_PRODUCTS = [
    {"product_id": "1", "product_name": "iPhone 16", "brand": "Apple", "model": "Pro", "stock_quantity": 45, "reorder_level": 10, "categories": {"category_name": "Electronics"}},
    {"product_id": "2", "product_name": "Samsung S25", "brand": "Samsung", "model": "Ultra", "stock_quantity": 32, "reorder_level": 8, "categories": {"category_name": "Electronics"}},
    {"product_id": "3", "product_name": "iPad Air", "brand": "Apple", "model": "M2", "stock_quantity": 18, "reorder_level": 5, "categories": {"category_name": "Tablets"}},
    {"product_id": "4", "product_name": "MacBook Pro", "brand": "Apple", "model": "M4", "stock_quantity": 12, "reorder_level": 3, "categories": {"category_name": "Laptops"}},
    {"product_id": "5", "product_name": "Galaxy Buds", "brand": "Samsung", "model": "Pro", "stock_quantity": 8, "reorder_level": 5, "categories": {"category_name": "Accessories"}},
]

def fetch_sales_data_from_supabase(days_limit: int = 90) -> Dict[str, Any]:
    """Fetch real sales data from Supabase orders (completed only)"""
    try:
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days_limit)
        
        # Fetch completed orders with their items
        orders_response = supabase.table("orders") \
            .select("created_at, total_amount, order_status, order_items(product_id, quantity, price)") \
            .eq("order_status", "completed") \
            .gte("created_at", start_date.isoformat()) \
            .execute()
        
        daily_revenue = {}
        daily_count = {}
        product_sales = {}
        
        if orders_response.data:
            for order in orders_response.data:
                created_at = order.get("created_at", "")
                if created_at:
                    date_str = created_at.split("T")[0]  # Extract YYYY-MM-DD
                    total_price = float(order.get("total_amount", 0))
                    
                    # Daily aggregation
                    if date_str not in daily_revenue:
                        daily_revenue[date_str] = 0
                        daily_count[date_str] = 0
                    
                    daily_revenue[date_str] += total_price
                    daily_count[date_str] += 1
                    
                    # Product-level sales
                    items = order.get("order_items", [])
                    for item in items:
                        product_id = item.get("product_id", "unknown")
                        qty = item.get("quantity", 0)
                        
                        if product_id not in product_sales:
                            product_sales[product_id] = {"quantity": 0, "revenue": 0}
                        
                        product_sales[product_id]["quantity"] += qty
                        product_sales[product_id]["revenue"] += float(item.get("price", 0)) * qty
        
        return {
            "daily_revenue": daily_revenue,
            "daily_count": daily_count,
            "product_sales": product_sales
        }
    except Exception as e:
        logger.error(f"Error fetching sales data: {e}")
        return {"daily_revenue": {}, "daily_count": {}, "product_sales": {}}

def fetch_real_products() -> List[Dict[str, Any]]:
    """Fetch real products from Supabase"""
    try:
        response = supabase.table("products").select("*, categories(category_name)").execute()
        products = response.data if response.data else []
        
        formatted_products = []
        for p in products:
            category_data = p.get("categories")
            category_name = "Uncategorized"
            if isinstance(category_data, dict):
                category_name = category_data.get("category_name", "Uncategorized")
            elif isinstance(category_data, list) and len(category_data) > 0:
                category_name = category_data[0].get("category_name", "Uncategorized")

            formatted_products.append({
                "product_id": str(p.get("product_id", "")),
                "product_name": p.get("product_name", "Unknown"),
                "brand": p.get("brand", "N/A"),
                "model": p.get("model", "N/A"),
                "stock_quantity": p.get("stock_quantity", 0),
                "reorder_level": p.get("reorder_level", 10),
                "price": p.get("price", 0),
                "categories": {"category_name": category_name}
            })
        
        return formatted_products if formatted_products else MOCK_PRODUCTS
    except Exception as e:
        logger.error(f"Error fetching products: {e}")
        return MOCK_PRODUCTS

# 1. GET /api/inventory/products
@router.get("/products")
def get_products() -> List[Dict[str, Any]]:
    try:
        return fetch_real_products()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch products: {str(e)}")

# 2. GET /api/inventory/sales-forecast
@router.get("/sales-forecast")
def get_sales_forecast(days_ahead: int = 30):
    """Forecast next 30 days of sales based on historical data"""
    try:
        sales_data = fetch_sales_data_from_supabase(days_limit=90)
        
        # If no sales data, provide fallback forecast
        if not sales_data["daily_revenue"]:
            logger.warning("No historical sales data available, using default forecast")
            forecast_data = []
            today = datetime.utcnow()
            default_revenue = 50000  # Default daily revenue
            
            for i in range(days_ahead):
                forecast_date = today + timedelta(days=i)
                # Add slight variation to make it more realistic
                predicted_revenue = default_revenue * (1 + (i * 0.01))  # 1% daily growth
                forecast_data.append({
                    "date": forecast_date.strftime("%Y-%m-%d"),
                    "predicted_revenue": float(predicted_revenue),
                    "confidence_range": {
                        "lower": float(predicted_revenue * 0.8),
                        "upper": float(predicted_revenue * 1.2)
                    }
                })
            
            return {
                "forecast_days": days_ahead,
                "forecast_data": forecast_data,
                "historical_avg": float(default_revenue),
                "trend": float(default_revenue * 0.01),
                "last_updated": datetime.utcnow().isoformat(),
                "note": "Using default forecast (no historical data available)"
            }
        
        # Convert to DataFrame
        dates = sorted(sales_data["daily_revenue"].keys())
        revenues = [sales_data["daily_revenue"][d] for d in dates]
        
        # Calculate 7-day moving average and trend
        df = pd.DataFrame({"ds": pd.to_datetime(dates), "y": revenues})
        df["ma7"] = df["y"].rolling(window=7, min_periods=1).mean()
        
        # Simple forecast: average of last 7 days + trend
        recent_avg = df.tail(7)["y"].mean()
        trend = (df.tail(7)["y"].mean() - df.head(7)["y"].mean()) / 7 if len(df) >= 14 else 0
        
        forecast_data = []
        today = datetime.utcnow()
        
        for i in range(days_ahead):
            forecast_date = today + timedelta(days=i)
            predicted_revenue = recent_avg + (trend * i)
            
            forecast_data.append({
                "date": forecast_date.strftime("%Y-%m-%d"),
                "predicted_revenue": max(0, float(predicted_revenue)),
                "confidence_range": {
                    "lower": max(0, float(predicted_revenue * 0.8)),
                    "upper": float(predicted_revenue * 1.2)
                }
            })
        
        return {
            "forecast_days": days_ahead,
            "forecast_data": forecast_data,
            "historical_avg": float(recent_avg),
            "trend": float(trend),
            "last_updated": datetime.utcnow().isoformat()
        }
    except Exception as e:
        logger.error(f"Forecast error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# 3. POST /api/inventory/forecast
@router.post("/forecast")
def post_forecast(req: ForecastRequest):
    try:
        sales_data = fetch_sales_data_from_supabase()
        product_info = sales_data.get("product_sales", {}).get(req.product_id, {})
        
        # If no sales data for product, return default forecast
        if not product_info or product_info.get("quantity", 0) == 0:
            logger.warning(f"No sales data for product {req.product_id}, using default forecast")
            
            # Return default forecast structure
            forecast_dates = []
            forecast_yhat = []
            forecast_lower = []
            forecast_upper = []
            
            default_daily = 10  # Default prediction
            today = datetime.utcnow()
            
            for i in range(req.horizon_days):
                forecast_date = today + timedelta(days=i)
                predicted = default_daily * (1 + i * 0.01)  # 1% daily growth
                
                forecast_dates.append(forecast_date.strftime("%Y-%m-%d"))
                forecast_yhat.append(max(0, predicted))
                forecast_lower.append(max(0, predicted * 0.8))
                forecast_upper.append(predicted * 1.2)
            
            return {
                "product_id": req.product_id,
                "history": {
                    "dates": [],
                    "y": []
                },
                "forecast": {
                    "dates": forecast_dates,
                    "yhat": forecast_yhat,
                    "yhat_lower": forecast_lower,
                    "yhat_upper": forecast_upper
                },
                "note": "Using default forecast (no historical data)"
            }
        
        # Calculate historical averages
        avg_daily = product_info.get("quantity", 0) / 90
        
        # Build forecast for horizon_days
        forecast_dates = []
        forecast_yhat = []
        forecast_lower = []
        forecast_upper = []
        
        today = datetime.utcnow()
        for i in range(req.horizon_days):
            forecast_date = today + timedelta(days=i)
            predicted = max(0, avg_daily + (i * 0.1))
            
            forecast_dates.append(forecast_date.strftime("%Y-%m-%d"))
            forecast_yhat.append(predicted)
            forecast_lower.append(max(0, predicted * 0.8))
            forecast_upper.append(predicted * 1.2)
        
        return {
            "product_id": req.product_id,
            "history": {
                "dates": [],
                "y": []
            },
            "forecast": {
                "dates": forecast_dates,
                "yhat": forecast_yhat,
                "yhat_lower": forecast_lower,
                "yhat_upper": forecast_upper
            }
        }
    except Exception as e:
        logger.error(f"POST forecast error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# 3. GET /api/inventory/reorder-suggestions
@router.get("/reorder-suggestions")
def get_reorder():
    try:
        products = fetch_real_products()
        sales_data = fetch_sales_data_from_supabase()
        suggestions = []
        
        for prod in products:
            if prod['stock_quantity'] <= prod['reorder_level']:
                # Get average daily demand from sales data
                product_sales = sales_data.get("product_sales", {}).get(prod['product_id'], {})
                avg_daily_demand = product_sales.get("quantity", 0) / 90 if product_sales else 0
                
                # Calculate EOQ (Economic Order Quantity)
                eoq = max(50, prod['reorder_level'] * 5)
                
                # Calculate suggested order date (days until stockout)
                days_to_stockout = prod['stock_quantity'] / max(avg_daily_demand, 0.1)
                suggested_order_date = (datetime.utcnow() + timedelta(days=max(0, days_to_stockout - 3))).strftime("%Y-%m-%d")
                
                suggestions.append({
                    "product_id": prod['product_id'],
                    "product_name": prod['product_name'],
                    "brand": prod.get('brand', 'N/A'),
                    "category_name": prod.get('categories', {}).get('category_name', 'Uncategorized'),
                    "stock_quantity": prod['stock_quantity'],
                    "reorder_level": prod['reorder_level'],
                    "eoq": int(eoq),
                    "urgency": "critical" if prod['stock_quantity'] < 5 else "warning",
                    "avg_daily_demand": round(avg_daily_demand, 2),
                    "suggested_order_date": suggested_order_date
                })
        return suggestions
    except Exception as e:
        logger.error(f"Reorder suggestions error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# 4. GET /api/inventory/insights
@router.get("/insights")
def get_insights():
    try:
        products = fetch_real_products()
        total_stock = sum(p['stock_quantity'] for p in products)
        critical_count = sum(1 for p in products if p['stock_quantity'] < 5)
        avg_stock = total_stock / len(products) if products else 0
        return {
            "total_products": len(products),
            "total_stock_units": total_stock,
            "critical_stock_items": critical_count,
            "avg_stock_per_product": avg_stock,
            "reorder_urgency_count": sum(1 for p in products if p['stock_quantity'] <= p['reorder_level'])
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 5. GET /api/inventory/categories
@router.get("/categories")
def get_categories():
    try:
        products = fetch_real_products()
        categories = set(p['categories']['category_name'] for p in products)
        return [{"category_name": cat} for cat in sorted(categories)]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 6. GET /api/inventory/logs/recent
@router.get("/logs/recent")
def get_logs():
    try:
        sales_data = fetch_sales_data_from_supabase(days_limit=7)
        logs = []
        
        for product_id, sales_info in list(sales_data.get("product_sales", {}).items())[:10]:
            logs.append({
                "product_id": product_id,
                "action_type": "sale",
                "quantity": sales_info.get("quantity", 0),
                "created_at": datetime.utcnow().isoformat(),
                "note": f"Completed orders total: {sales_info.get('quantity', 0)} units sold"
            })
        
        return logs
    except Exception as e:
        logger.error(f"Error fetching logs: {e}")
        return []

# 7. POST /api/inventory/report/export
@router.post("/report/export")
def post_export_report(req: ReportExportRequest):
    try:
        insights = fetch_insights_data()
        
        if req.format.lower() == "pdf":
            pdf_buffer = generate_pdf_report(insights)
            filename = f"inventory_intelligence_report_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}.pdf"
            return StreamingResponse(
                pdf_buffer,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename={filename}"}
            )
        else:
            csv_content = generate_csv_report(insights)
            csv_buffer = io.BytesIO(csv_content.encode("utf-8"))
            filename = f"inventory_intelligence_report_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}.csv"
            return StreamingResponse(
                csv_buffer,
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={filename}"}
            )
    except Exception as e:
        logger.error(f"Error exporting report: {e}")
        raise HTTPException(status_code=500, detail=str(e))

