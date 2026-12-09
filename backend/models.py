from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import CheckConstraint, event
from sqlalchemy.engine import Engine

db = SQLAlchemy()


@event.listens_for(Engine, "connect")
def _set_sqlite_pragma(dbapi_connection, _connection_record):
    # Enable foreign key constraints on every SQLite connection
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def iso_utc(dt: datetime | None) -> str:
    if dt is None:
        return utc_now().isoformat()
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.String(32), unique=True, nullable=False, index=True)
    name = db.Column(db.String(200), nullable=False)
    sku = db.Column(db.String(64), unique=True, nullable=False, index=True)
    category = db.Column(db.String(80), nullable=False)
    purchase_price = db.Column(db.Float, nullable=False)
    selling_price = db.Column(db.Float, nullable=False)
    current_quantity = db.Column(db.Integer, nullable=False, default=0)
    reorder_level = db.Column(db.Integer, nullable=False, default=10)
    unit = db.Column(db.String(32), nullable=False, default="pcs")
    created_date = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        onupdate=utc_now,
    )

    movements = db.relationship(
        "StockMovement",
        back_populates="product",
        passive_deletes=True,
    )

    __table_args__ = (
        CheckConstraint("current_quantity >= 0", name="ck_product_non_negative_qty"),
        CheckConstraint("purchase_price >= 0", name="ck_product_non_negative_purchase"),
        CheckConstraint("selling_price >= 0", name="ck_product_non_negative_selling"),
        CheckConstraint("reorder_level >= 0", name="ck_product_non_negative_reorder"),
    )

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "productId": self.product_id,
            "name": self.name,
            "sku": self.sku,
            "category": self.category,
            "purchasePrice": round(float(self.purchase_price), 2),
            "sellingPrice": round(float(self.selling_price), 2),
            "availableQuantity": int(self.current_quantity),
            "currentQuantity": int(self.current_quantity),
            "reorderLevel": int(self.reorder_level),
            "unit": self.unit,
            "createdDate": iso_utc(self.created_date),
            "updatedAt": iso_utc(self.updated_at),
        }


class StockMovement(db.Model):
    __tablename__ = "stock_movements"

    id = db.Column(db.Integer, primary_key=True)
    transaction_id = db.Column(db.String(32), unique=True, nullable=False, index=True)
    product_row_id = db.Column(
        db.Integer,
        db.ForeignKey("products.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    product_id = db.Column(db.String(32), nullable=False, index=True)
    product_name = db.Column(db.String(200), nullable=False)
    sku = db.Column(db.String(64), nullable=False)
    movement_type = db.Column(db.String(10), nullable=False, index=True)
    quantity = db.Column(db.Integer, nullable=False)
    previous_stock = db.Column(db.Integer, nullable=False)
    resulting_stock = db.Column(db.Integer, nullable=False)
    reference_number = db.Column(db.String(64), nullable=False)
    date_time = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now, index=True)
    notes = db.Column(db.String(300), nullable=True)

    product = db.relationship("Product", back_populates="movements")

    __table_args__ = (
        CheckConstraint("movement_type IN ('IN', 'OUT')", name="ck_movement_type"),
        CheckConstraint("quantity > 0", name="ck_movement_positive_qty"),
        CheckConstraint("previous_stock >= 0", name="ck_movement_prev_non_negative"),
        CheckConstraint("resulting_stock >= 0", name="ck_movement_result_non_negative"),
    )

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "transactionId": self.transaction_id,
            "productDocId": str(self.product_row_id) if self.product_row_id is not None else "",
            "productId": self.product_id,
            "productName": self.product_name,
            "sku": self.sku,
            "type": self.movement_type,
            "movementType": self.movement_type,
            "quantity": int(self.quantity),
            "previousStock": int(self.previous_stock),
            "resultingStock": int(self.resulting_stock),
            "referenceNumber": self.reference_number,
            "dateTime": iso_utc(self.date_time),
            "notes": self.notes or None,
        }


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(32), unique=True, nullable=False, index=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(32), nullable=False, default="assistant")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utc_now)

    __table_args__ = (
        CheckConstraint("role IN ('owner', 'assistant')", name="ck_user_valid_role"),
    )

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "userId": self.user_id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "createdAt": iso_utc(self.created_at),
        }
