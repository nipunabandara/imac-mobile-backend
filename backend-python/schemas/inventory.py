from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class ForecastRequest(BaseModel):
    product_id: str = Field(..., description="The UUID of the product to run the forecast for")
    horizon_days: int = Field(30, ge=7, le=90, description="The number of days to forecast (between 7 and 90)")

class DateRange(BaseModel):
    from_date: Optional[str] = Field(None, description="Start date in YYYY-MM-DD format")
    to_date: Optional[str] = Field(None, description="End date in YYYY-MM-DD format")

class ReportExportRequest(BaseModel):
    format: str = Field("csv", description="The export format ('csv' or 'pdf')")
    date_range: Optional[DateRange] = Field(None, description="Optional date range filtering")
    sections: Optional[List[str]] = Field(None, description="Optional sections to include in the report")
