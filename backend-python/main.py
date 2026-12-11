from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from routers.inventory_minimal import router as inventory_router
import uvicorn
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="iMac Mobile System - AI Inventory Intelligence API",
    description="API for time-series forecasting, reorder point calculations, and smart replenishment insights.",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://imac-mobile-frontend.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.options("/{path:path}")
async def options_handler(path: str, request: Request):
    return Response(
        status_code=200,
        headers={
            "Access-Control-Allow-Origin": "https://imac-mobile-frontend.vercel.app",
            "Access-Control-Allow-Credentials": "true",
            "Access-Control-Allow-Methods": "*",
            "Access-Control-Allow-Headers": "*",
        },
    )

# Mount inventory routes
app.include_router(inventory_router, prefix="/api/inventory", tags=["Inventory Intelligence"])

@app.get("/")
def read_root():
    return {"message": "✅ AI Inventory Intelligence FastAPI Running Successfully!"}

if __name__ == "__main__":
    port = int(os.getenv("FASTAPI_PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
