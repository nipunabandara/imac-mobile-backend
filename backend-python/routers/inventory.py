from fastapi import APIRouter, Depends, HTTPException, Query, Header, status
from fastapi.responses import StreamingResponse
from typing import Optional
import os
import jwt
from datetime import datetime, timedelta
import io

from schemas.inventory import ForecastRequest, ReportExportRequest
from services.supabase_client import supabase
# from services.forecasting import run_prophet_forecast, fetch_demand_data  # Temporarily disabled due to matplotlib compatibility issues
from services.reorder import get_reorder_suggestions
from services.reporting import fetch_insights_data, generate_csv_report, generate_pdf_report

router = APIRouter()

# JWT Secret from environment
JWT_SECRET = os.getenv("JWT_SECRET", "mysecretkey")

def get_current_user(authorization: Optional[str] = Header(None)):
    """
    Dependency to verify JWT token and extract user details.
    """
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="❌ Authorization header missing"
        )
    
    try:
        token_type, token = authorization.split(" ")
        if token_type.lower() != "bearer":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="❌ Authorization token must be Bearer token"
            )
            
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return payload
    except (ValueError, jwt.PyJWTError) as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"❌ Invalid or expired token: {str(e)}"
        )

def require_role(allowed_roles: list):
    """
    Dependency generator to restrict endpoints by user role.
    """
    def dependency(current_user: dict = Depends(get_current_user)):
        role = current_user.get("role")
        if role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="❌ You do not have permission to access this resource"
            )
        return current_user
    return dependency

# 1. GET /api/inventory/movements
@router.get("/movements")
def get_movements(
    product_id: str,
    days: int = 90,
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
    try:
        df_prophet = fetch_demand_data(product_id, days_limit=days)
        # Convert date to string format for JSON response
        df_prophet["ds"] = df_prophet["ds"].dt.strftime("%Y-%m-%d")
        
        # Pull detailed inventory logs for table display
        logs_response = supabase.table("inventory_logs") \
            .select("log_id, action_type, quantity, note, created_at") \
            .eq("product_id", product_id) \
            .order("created_at", { "ascending": False }) \
            .execute()

        return {
            "time_series": df_prophet.to_dict(orient="records"),
            "logs": logs_response.data or []
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 2. POST /api/inventory/forecast
@router.post("/forecast")
def post_forecast(
    req: ForecastRequest,
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
    try:
        # Mock forecast data (Prophet temporarily disabled due to matplotlib compatibility)
        return {
            "product_id": req.product_id,
            "forecast_days": req.horizon_days,
            "forecast_data": [
                {"ds": "2026-06-19", "yhat": 50.0, "yhat_lower": 40.0, "yhat_upper": 60.0},
                {"ds": "2026-06-20", "yhat": 52.0, "yhat_lower": 42.0, "yhat_upper": 62.0},
            ]
        }
    except ValueError as e:
        # User error (e.g. insufficient history < 30 data points)
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 3. GET /api/inventory/reorder-suggestions
@router.get("/reorder-suggestions")
def get_reorder(
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
    try:
        suggestions = get_reorder_suggestions()
        return suggestions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 4. GET /api/inventory/insights
@router.get("/insights")
def get_insights(
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
    try:
        insights = fetch_insights_data()
        return insights
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 5. GET /api/inventory/forecast-history
@router.get("/forecast-history")
def get_forecast_history(
    product_id: Optional[str] = None,
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
    try:
        query = supabase.table("forecast_results").select("*, products(product_name, brand, model)")
        if product_id:
            query = query.eq("product_id", product_id)
        
        response = query.order("forecast_date", { "ascending": False }).execute()
        return response.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 6. POST /api/inventory/report/export
@router.post("/report/export")
def post_export_report(
    req: ReportExportRequest,
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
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
        raise HTTPException(status_code=500, detail=str(e))

# 7. GET /api/inventory/products (Testing endpoint - no auth required)
@router.get("/products")
def get_products():
    try:
        # Mock data for testing - remove this once API stabilizes
        return [
            {"product_id": "1", "product_name": "iPhone 16", "brand": "Apple", "model": "Pro", "stock_quantity": 45, "reorder_level": 10, "categories": {"category_name": "Electronics"}},
            {"product_id": "2", "product_name": "Samsung S25", "brand": "Samsung", "model": "Ultra", "stock_quantity": 32, "reorder_level": 8, "categories": {"category_name": "Electronics"}},
            {"product_id": "3", "product_name": "iPad Air", "brand": "Apple", "model": "M2", "stock_quantity": 18, "reorder_level": 5, "categories": {"category_name": "Tablets"}},
        ]
    except Exception as e:
        print(f"❌ Error in /products endpoint: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch products: {str(e)}")

# 8. GET /api/inventory/categories
@router.get("/categories")
def get_categories(
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
    try:
        response = supabase.table("categories") \
            .select("category_id, category_name") \
            .execute()
        return response.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 9. GET /api/inventory/logs/recent
@router.get("/logs/recent")
def get_recent_logs(
    limit: int = 50,
    user: dict = Depends(require_role(["admin", "inventory_manager"]))
):
    try:
        response = supabase.table("inventory_logs") \
            .select("log_id, product_id, action_type, quantity, note, created_at, products(product_name, brand)") \
            .order("created_at", { "ascending": False }) \
            .limit(limit) \
            .execute()
        return response.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
