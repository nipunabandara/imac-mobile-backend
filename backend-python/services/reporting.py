import csv
import io
from datetime import datetime, timedelta
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from services.supabase_client import supabase
from services.reorder import get_reorder_suggestions

def fetch_insights_data():
    """
    Fetches required data points for fast movers, slow movers, stockout risks, etc.
    """
    # 1. Fetch Fast Movers (joined order_items and completed orders)
    logger_str = "Fetching report insights data..."
    
    order_items_response = supabase.table("order_items") \
        .select("product_id, quantity, products(product_name, brand, model, stock_quantity, status), orders(order_status)") \
        .execute()
        
    sales_qty = {}
    product_details = {}
    
    if order_items_response.data:
        for item in order_items_response.data:
            order = item.get("orders")
            if order and order.get("order_status") == "completed":
                p_id = item["product_id"]
                qty = item.get("quantity", 0)
                sales_qty[p_id] = sales_qty.get(p_id, 0) + qty
                
                prod = item.get("products")
                if prod and p_id not in product_details:
                    product_details[p_id] = {
                        "name": prod.get("product_name"),
                        "brand": prod.get("brand"),
                        "model": prod.get("model"),
                        "stock_quantity": prod.get("stock_quantity", 0),
                        "status": prod.get("status")
                    }

    # Fetch all products to match against sales
    products_response = supabase.table("products") \
        .select("product_id, product_name, brand, model, stock_quantity, status, category_id, categories(category_name)") \
        .execute()
        
    all_products = products_response.data or []
    
    for prod in all_products:
        p_id = prod["product_id"]
        if p_id not in product_details:
            product_details[p_id] = {
                "name": prod.get("product_name"),
                "brand": prod.get("brand"),
                "model": prod.get("model"),
                "stock_quantity": prod.get("stock_quantity", 0),
                "status": prod.get("status")
            }

    # Fast movers: Sort by sales quantity desc
    fast_movers = []
    for p_id, qty in sales_qty.items():
        details = product_details.get(p_id, {})
        fast_movers.append({
            "product_id": p_id,
            "product_name": details.get("name"),
            "brand": details.get("brand"),
            "total_sold": qty,
            "stock_quantity": details.get("stock_quantity", 0),
            "status": details.get("status")
        })
    fast_movers.sort(key=lambda x: x["total_sold"], reverse=True)
    fast_movers = fast_movers[:10]

    # Slow movers: products with status available, sorted by sales quantity ascending (including 0 sales)
    slow_movers = []
    for prod in all_products:
        p_id = prod["product_id"]
        if prod.get("status") == "available":
            sold = sales_qty.get(p_id, 0)
            slow_movers.append({
                "product_id": p_id,
                "product_name": prod.get("product_name"),
                "brand": prod.get("brand"),
                "total_sold": sold,
                "stock_quantity": prod.get("stock_quantity", 0),
                "status": prod.get("status")
            })
    slow_movers.sort(key=lambda x: x["total_sold"])
    slow_movers = slow_movers[:10]

    # Reorder Suggestions & Stockout Risks
    reorder_sug = get_reorder_suggestions()
    
    stockout_risks_7 = []
    stockout_risks_14 = []
    stockout_risks_30 = []
    
    for s in reorder_sug:
        days = s.get("days_until_stockout")
        if isinstance(days, (int, float)):
            if days <= 7:
                stockout_risks_7.append(s)
            elif days <= 14:
                stockout_risks_14.append(s)
            elif days <= 30:
                stockout_risks_30.append(s)

    # Category Stock Distribution
    category_stock = {}
    for prod in all_products:
        cat = prod.get("categories")
        cat_name = cat.get("category_name", "Uncategorized") if cat else "Uncategorized"
        qty = prod.get("stock_quantity", 0)
        category_stock[cat_name] = category_stock.get(cat_name, 0) + qty
        
    category_distribution = [{"category_name": k, "stock_quantity": v} for k, v in category_stock.items()]

    return {
        "fast_movers": fast_movers,
        "slow_movers": slow_movers,
        "stockout_risks_7": stockout_risks_7,
        "stockout_risks_14": stockout_risks_14,
        "stockout_risks_30": stockout_risks_30,
        "reorder_suggestions": reorder_sug,
        "category_distribution": category_distribution
    }

def generate_csv_report(data: dict) -> str:
    """
    Generates a CSV report as a string.
    """
    output = io.StringIO()
    writer = csv.writer(output)

    # 1. Report Header
    writer.writerow(["INVENTORY INTELLIGENCE INSIGHTS REPORT"])
    writer.writerow([f"Generated at: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC"])
    writer.writerow([])

    # 2. Fast Movers
    writer.writerow(["FAST MOVERS (TOP 10)"])
    writer.writerow(["Product Name", "Brand", "Units Sold", "Current Stock", "Status"])
    for p in data["fast_movers"]:
        writer.writerow([p["product_name"], p["brand"], p["total_sold"], p["stock_quantity"], p["status"]])
    writer.writerow([])

    # 3. Slow Movers
    writer.writerow(["SLOW MOVERS (TOP 10)"])
    writer.writerow(["Product Name", "Brand", "Units Sold", "Current Stock", "Status"])
    for p in data["slow_movers"]:
        writer.writerow([p["product_name"], p["brand"], p["total_sold"], p["stock_quantity"], p["status"]])
    writer.writerow([])

    # 4. Stockout Risks
    writer.writerow(["STOCKOUT RISKS"])
    writer.writerow(["Timeline", "Product Name", "Brand", "Current Stock", "Days Until Stockout"])
    
    for p in data["stockout_risks_7"]:
        writer.writerow(["<= 7 Days", p["product_name"], p["brand"], p["stock_quantity"], p["days_until_stockout"]])
    for p in data["stockout_risks_14"]:
        writer.writerow(["<= 14 Days", p["product_name"], p["brand"], p["stock_quantity"], p["days_until_stockout"]])
    for p in data["stockout_risks_30"]:
        writer.writerow(["<= 30 Days", p["product_name"], p["brand"], p["stock_quantity"], p["days_until_stockout"]])
    writer.writerow([])

    # 5. Reorder Suggestions
    writer.writerow(["REORDER SUGGESTIONS & replenishment SUGGESTIONS"])
    writer.writerow(["Product Name", "Brand", "Current Stock", "Reorder Level", "EOQ Qty", "Urgency", "Avg Daily Demand", "Suggested Order Date"])
    for p in data["reorder_suggestions"]:
        writer.writerow([p["product_name"], p["brand"], p["stock_quantity"], p["reorder_level"], p["eoq"], p["urgency"], p["avg_daily_demand"], p["suggested_order_date"]])
    writer.writerow([])

    # 6. Category Stock Distribution
    writer.writerow(["CATEGORY STOCK DISTRIBUTION"])
    writer.writerow(["Category Name", "Total Stock Quantity"])
    for c in data["category_distribution"]:
        writer.writerow([c["category_name"], c["stock_quantity"]])

    return output.getvalue()

def generate_pdf_report(data: dict) -> io.BytesIO:
    """
    Generates a PDF report using ReportLab.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    story = []

    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontSize=20,
        textColor=colors.HexColor("#E31837"), # Primary Theme Color
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        'SubtitleStyle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor("#64748B"),
        spaceAfter=25
    )

    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=15,
        spaceAfter=10
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontSize=8,
        textColor=colors.HexColor("#1E293B")
    )
    
    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontSize=8,
        fontWeight='bold',
        textColor=colors.white
    )

    # Document Header
    story.append(Paragraph("iMac Mobile System - Inventory Intelligence Insights Report", title_style))
    story.append(Paragraph(f"Generated at: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC", subtitle_style))

    def make_table(headers, rows):
        table_data = [[Paragraph(h, table_header_style) for h in headers]]
        for row in rows:
            table_data.append([Paragraph(str(cell), table_cell_style) for cell in row])
        t = Table(table_data, colWidths=None)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0F172A")),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ]))
        return t

    # 1. Fast Movers
    story.append(Paragraph("Fast Movers (Top 10 Products)", section_heading))
    headers = ["Product Name", "Brand", "Units Sold", "Current Stock", "Status"]
    rows = [[p["product_name"], p["brand"], p["total_sold"], p["stock_quantity"], p["status"]] for p in data["fast_movers"]]
    story.append(make_table(headers, rows))
    story.append(Spacer(1, 15))

    # 2. Slow Movers
    story.append(Paragraph("Slow Movers (Top 10 Products)", section_heading))
    rows = [[p["product_name"], p["brand"], p["total_sold"], p["stock_quantity"], p["status"]] for p in data["slow_movers"]]
    story.append(make_table(headers, rows))
    story.append(Spacer(1, 15))

    # 3. Stockout Risks
    story.append(Paragraph("Immediate Stockout Risks", section_heading))
    risk_headers = ["Timeline", "Product Name", "Brand", "Current Stock", "Days Until Stockout"]
    risk_rows = []
    for p in data["stockout_risks_7"]:
        risk_rows.append(["<= 7 Days", p["product_name"], p["brand"], p["stock_quantity"], p["days_until_stockout"]])
    for p in data["stockout_risks_14"]:
        risk_rows.append(["<= 14 Days", p["product_name"], p["brand"], p["stock_quantity"], p["days_until_stockout"]])
    for p in data["stockout_risks_30"]:
        risk_rows.append(["<= 30 Days", p["product_name"], p["brand"], p["stock_quantity"], p["days_until_stockout"]])
    
    if not risk_rows:
        risk_rows = [["No products at immediate stockout risk", "", "", "", ""]]
    story.append(make_table(risk_headers, risk_rows))
    story.append(Spacer(1, 15))

    # 4. Reorder Suggestions
    story.append(Paragraph("Smart Reorder Suggestions (EOQ)", section_heading))
    reorder_headers = ["Product Name", "Brand", "Current Stock", "Reorder Level", "EOQ Suggestion", "Urgency", "Avg Daily Demand"]
    reorder_rows = [[p["product_name"], p["brand"], p["stock_quantity"], p["reorder_level"], p["eoq"], p["urgency"], p["avg_daily_demand"]] for p in data["reorder_suggestions"]]
    story.append(make_table(reorder_headers, reorder_rows))
    story.append(Spacer(1, 15))

    # 5. Category stock
    story.append(Paragraph("Category Stock Distribution", section_heading))
    cat_headers = ["Category Name", "Total Stock Quantity"]
    cat_rows = [[c["category_name"], c["stock_quantity"]] for c in data["category_distribution"]]
    story.append(make_table(cat_headers, cat_rows))

    doc.build(story)
    buffer.seek(0)
    return buffer
