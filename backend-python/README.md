# iMac Mobile System - Python FastAPI Backend

This directory contains the Python FastAPI microservice for AI-powered Inventory Intelligence, demand forecasting (Prophet), reorder point calculation, and analytics.

---

## 🌐 Production API Endpoints (Vercel)

The Python FastAPI backend is deployed on Vercel:

| Resource | URL | Description |
|---|---|---|
| **Base API** | `https://imac-mobile.vercel.app` | Base API status endpoint |
| **Swagger Interactive Docs** | `https://imac-mobile.vercel.app/docs` | OpenAPI / Swagger interactive documentation |
| **ReDoc Documentation** | `https://imac-mobile.vercel.app/redoc` | Alternative clean ReDoc API specification |
| **Inventory Intelligence API** | `https://imac-mobile.vercel.app/api/inventory` | AI Inventory endpoints (forecast, reorder suggestions, insights) |

---

## ⚡ Inventory API Endpoints (`/api/inventory`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/inventory/forecast` | Generate sales forecast for a product (body: `{ "product_id": "string", "horizon_days": 30 }`) |
| `GET` | `/api/inventory/forecast-history` | Fetch historical forecast results (`?product_id=xxx`) |
| `GET` | `/api/inventory/reorder-suggestions` | Get intelligent reorder suggestions for low/out-of-stock items |
| `GET` | `/api/inventory/movements` | Fetch historical demand time-series data (`?product_id=xxx&days=90`) |
| `GET` | `/api/inventory/insights` | Get summary metrics, top velocity products, and stock alert levels |
| `POST` | `/api/inventory/report/export` | Export inventory intelligence report (`pdf` / `csv`) |

---

## 💻 Local Development Setup

To run the Python backend locally:

```bash
# 1. Navigate to directory
cd backend-python

# 2. Create and activate virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Start local development server
python main.py
```

- **Local Base URL:** `http://localhost:8000`
- **Local Swagger Docs:** `http://localhost:8000/docs`
- **Local ReDoc:** `http://localhost:8000/redoc`
- **Local Inventory API:** `http://localhost:8000/api/inventory`
