from datetime import datetime, timedelta, timezone
from backend.models import Product, StockMovement, db


def _days_ago(days_ago: int, hour: int, minute: int) -> datetime:
    now = datetime.now(timezone.utc)
    target = now - timedelta(days=days_ago)
    return target.replace(hour=hour, minute=minute, second=0, microsecond=0)


SAMPLE_PRODUCTS_SEED = [
    {
        "product_id": "PRD-1001",
        "name": "Classmate Spiral Notebook (240 Pages)",
        "sku": "STN-NB-240",
        "category": "Notebooks & Paper",
        "purchase_price": 68.0,
        "selling_price": 95.0,
        "current_quantity": 84,
        "reorder_level": 25,
        "unit": "pcs",
        "days_ago": 1,
        "hour": 14,
        "minute": 20,
    },
    {
        "product_id": "PRD-1002",
        "name": "JK Copier A4 Paper Ream (500 Sheets)",
        "sku": "STN-PP-A4R",
        "category": "Notebooks & Paper",
        "purchase_price": 235.0,
        "selling_price": 290.0,
        "current_quantity": 12,
        "reorder_level": 20,
        "unit": "reams",
        "days_ago": 0,
        "hour": 10,
        "minute": 15,
    },
    {
        "product_id": "PRD-1003",
        "name": "GLA Practical Lab Record Register",
        "sku": "ENG-LR-180",
        "category": "Engineering & Lab",
        "purchase_price": 52.0,
        "selling_price": 75.0,
        "current_quantity": 62,
        "reorder_level": 30,
        "unit": "pcs",
        "days_ago": 2,
        "hour": 11,
        "minute": 45,
    },
    {
        "product_id": "PRD-1004",
        "name": "Pilot V5 Hi-Tecpoint Pen (Black)",
        "sku": "WRT-PV5-BLK",
        "category": "Writing Instruments",
        "purchase_price": 48.0,
        "selling_price": 65.0,
        "current_quantity": 9,
        "reorder_level": 24,
        "unit": "pcs",
        "days_ago": 0,
        "hour": 9,
        "minute": 30,
    },
    {
        "product_id": "PRD-1005",
        "name": "Reynolds Trimax Gel Pen (Blue)",
        "sku": "WRT-TMX-BLU",
        "category": "Writing Instruments",
        "purchase_price": 36.0,
        "selling_price": 50.0,
        "current_quantity": 110,
        "reorder_level": 30,
        "unit": "pcs",
        "days_ago": 1,
        "hour": 16,
        "minute": 10,
    },
    {
        "product_id": "PRD-1006",
        "name": "Casio FX-991CW Scientific Calculator",
        "sku": "ENG-CAS-991",
        "category": "Engineering & Lab",
        "purchase_price": 1180.0,
        "selling_price": 1450.0,
        "current_quantity": 7,
        "reorder_level": 10,
        "unit": "units",
        "days_ago": 2,
        "hour": 15,
        "minute": 5,
    },
    {
        "product_id": "PRD-1007",
        "name": "A3 Engineering Drawing Sheet Pack (25s)",
        "sku": "ENG-DRW-A3P",
        "category": "Engineering & Lab",
        "purchase_price": 85.0,
        "selling_price": 120.0,
        "current_quantity": 0,
        "reorder_level": 15,
        "unit": "packs",
        "days_ago": 0,
        "hour": 11,
        "minute": 50,
    },
    {
        "product_id": "PRD-1008",
        "name": "Camlin Whiteboard Marker Set (4 Colors)",
        "sku": "ART-WBM-04S",
        "category": "Art & Presentation",
        "purchase_price": 92.0,
        "selling_price": 130.0,
        "current_quantity": 34,
        "reorder_level": 12,
        "unit": "sets",
        "days_ago": 3,
        "hour": 13,
        "minute": 25,
    },
    {
        "product_id": "PRD-1009",
        "name": "Spring Cobra Lever File Folder (A4)",
        "sku": "FIL-CBR-A4F",
        "category": "Files & Folders",
        "purchase_price": 28.0,
        "selling_price": 45.0,
        "current_quantity": 56,
        "reorder_level": 20,
        "unit": "pcs",
        "days_ago": 2,
        "hour": 17,
        "minute": 0,
    },
    {
        "product_id": "PRD-1010",
        "name": "Clear Sheet Protector Folder (20 Pockets)",
        "sku": "FIL-DSP-20P",
        "category": "Files & Folders",
        "purchase_price": 64.0,
        "selling_price": 90.0,
        "current_quantity": 8,
        "reorder_level": 18,
        "unit": "pcs",
        "days_ago": 1,
        "hour": 12,
        "minute": 40,
    },
    {
        "product_id": "PRD-1011",
        "name": "Staedtler Mars Lumograph Pencil (2B)",
        "sku": "WRT-STL-2BP",
        "category": "Writing Instruments",
        "purchase_price": 42.0,
        "selling_price": 60.0,
        "current_quantity": 45,
        "reorder_level": 15,
        "unit": "pcs",
        "days_ago": 4,
        "hour": 10,
        "minute": 0,
    },
    {
        "product_id": "PRD-1012",
        "name": "Kangaro No.10 Stapler + Pin Box",
        "sku": "DSK-KNG-S10",
        "category": "Desk Supplies",
        "purchase_price": 74.0,
        "selling_price": 105.0,
        "current_quantity": 29,
        "reorder_level": 10,
        "unit": "sets",
        "days_ago": 3,
        "hour": 15,
        "minute": 30,
    },
    {
        "product_id": "PRD-1013",
        "name": "3M Post-it Sticky Notes (3x3 Neon)",
        "sku": "DSK-PST-3X3",
        "category": "Desk Supplies",
        "purchase_price": 55.0,
        "selling_price": 80.0,
        "current_quantity": 42,
        "reorder_level": 16,
        "unit": "pads",
        "days_ago": 5,
        "hour": 11,
        "minute": 20,
    },
    {
        "product_id": "PRD-1014",
        "name": "A4 Spiral Binding Comb 12mm (Pack of 50)",
        "sku": "FIL-BND-12M",
        "category": "Files & Folders",
        "purchase_price": 145.0,
        "selling_price": 195.0,
        "current_quantity": 19,
        "reorder_level": 8,
        "unit": "packs",
        "days_ago": 4,
        "hour": 16,
        "minute": 45,
    },
    {
        "product_id": "PRD-1015",
        "name": "Faber-Castell Highlighter Pack (5 Colors)",
        "sku": "ART-HGL-05P",
        "category": "Art & Presentation",
        "purchase_price": 110.0,
        "selling_price": 150.0,
        "current_quantity": 26,
        "reorder_level": 10,
        "unit": "packs",
        "days_ago": 2,
        "hour": 10,
        "minute": 5,
    },
]

SAMPLE_MOVEMENTS_SEED = [
    ("TXN-2026-0114", "PRD-1007", "OUT", 14, 14, 0, "ISS-ME-209", 0, 11, 50, "Issued to B.Tech 1st Year Engineering Graphics batch"),
    ("TXN-2026-0113", "PRD-1002", "OUT", 18, 30, 12, "ISS-CEA-412", 0, 10, 15, "Supplied to CEA Department Exam Cell"),
    ("TXN-2026-0112", "PRD-1004", "OUT", 15, 24, 9, "POS-8841", 0, 9, 30, "Morning counter sales"),
    ("TXN-2026-0111", "PRD-1005", "IN", 60, 50, 110, "PO-GLA-904", 1, 16, 10, "Restocked from Mathura Stationery Distributors"),
    ("TXN-2026-0110", "PRD-1001", "IN", 50, 34, 84, "PO-GLA-902", 1, 14, 20, "Semester bulk inventory replenishment"),
    ("TXN-2026-0109", "PRD-1010", "OUT", 12, 20, 8, "POS-8827", 1, 12, 40, "Project submission folder sales"),
    ("TXN-2026-0108", "PRD-1009", "IN", 40, 16, 56, "PO-GLA-899", 2, 17, 0, "Vendor batch received and verified"),
    ("TXN-2026-0107", "PRD-1006", "OUT", 5, 12, 7, "POS-8814", 2, 15, 5, "Student counter purchases"),
    ("TXN-2026-0106", "PRD-1003", "OUT", 28, 90, 62, "ISS-CS-308", 2, 11, 45, "Issued for DBMS & Operating Systems Lab"),
    ("TXN-2026-0105", "PRD-1012", "IN", 20, 9, 29, "PO-GLA-891", 3, 15, 30, "Regular stock intake"),
    ("TXN-2026-0104", "PRD-1008", "OUT", 10, 44, 34, "ISS-FAC-119", 3, 13, 25, "Faculty room requisition - Academic Block III"),
    ("TXN-2026-0103", "PRD-1014", "IN", 15, 4, 19, "PO-GLA-885", 4, 16, 45, "Restock for campus print & binding counter"),
    ("TXN-2026-0102", "PRD-1011", "IN", 30, 15, 45, "PO-GLA-880", 4, 10, 0, "Drafting supplies restock"),
    ("TXN-2026-0101", "PRD-1013", "OUT", 8, 50, 42, "POS-8790", 5, 11, 20, "Retail sales"),
]


def seed_database(force_reset: bool = False) -> None:
    if force_reset:
        StockMovement.query.delete()
        Product.query.delete()
        db.session.commit()

    if Product.query.count() > 0:
        return

    product_by_code: dict[str, Product] = {}

    for item in SAMPLE_PRODUCTS_SEED:
        ts = _days_ago(item["days_ago"], item["hour"], item["minute"])
        product = Product(
            product_id=item["product_id"],
            name=item["name"],
            sku=item["sku"],
            category=item["category"],
            purchase_price=item["purchase_price"],
            selling_price=item["selling_price"],
            current_quantity=item["current_quantity"],
            reorder_level=item["reorder_level"],
            unit=item["unit"],
            created_date=_days_ago(14, 9, 0),
            updated_at=ts,
        )
        db.session.add(product)
        product_by_code[item["product_id"]] = product

    db.session.flush()

    for (
        txn_id,
        prd_code,
        mov_type,
        qty,
        prev_stock,
        result_stock,
        ref_num,
        days_ago,
        hour,
        minute,
        notes,
    ) in SAMPLE_MOVEMENTS_SEED:
        product = product_by_code[prd_code]
        mov = StockMovement(
            transaction_id=txn_id,
            product_row_id=product.id,
            product_id=product.product_id,
            product_name=product.name,
            sku=product.sku,
            movement_type=mov_type,
            quantity=qty,
            previous_stock=prev_stock,
            resulting_stock=result_stock,
            reference_number=ref_num,
            date_time=_days_ago(days_ago, hour, minute),
            notes=notes,
        )
        db.session.add(mov)

    db.session.commit()
