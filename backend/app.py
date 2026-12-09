from __future__ import annotations

import base64
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
from typing import Any

from flask import Flask, jsonify, request
from sqlalchemy import func, or_, text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from werkzeug.security import check_password_hash, generate_password_hash

from backend.models import Product, StockMovement, User, db
from backend.seed import seed_database

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BASE_DIR / "inventory.db"

VALID_CATEGORIES = [
    "Notebooks & Paper",
    "Writing Instruments",
    "Engineering & Lab",
    "Files & Folders",
    "Art & Presentation",
    "Desk Supplies",
]

VALID_ROLES = ("owner", "assistant")
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def create_app(db_path: str | None = None) -> Flask:
    app = Flask(__name__)

    resolved_db = db_path or os.environ.get("SQLITE_DB_PATH") or str(DEFAULT_DB_PATH)
    app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{resolved_db}"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["SECRET_KEY"] = os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(32)

    db.init_app(app)

    with app.app_context():
        db.create_all()
        seed_database(force_reset=False)

    # ------------------------------------------------------------------
    # Signed token utilities (HMAC-SHA256 using runtime secret key)
    # ------------------------------------------------------------------
    def _sign_token(user: User) -> str:
        payload = {
            "uid": user.id,
            "userId": user.user_id,
            "role": user.role,
            "exp": int((datetime.now(timezone.utc) + timedelta(hours=12)).timestamp()),
        }
        payload_b64 = base64.urlsafe_b64encode(
            json.dumps(payload, separators=(",", ":")).encode("utf-8")
        ).decode("ascii")
        sig = hmac.new(
            app.config["SECRET_KEY"].encode("utf-8"),
            payload_b64.encode("ascii"),
            hashlib.sha256,
        ).hexdigest()
        return f"{payload_b64}.{sig}"

    def _verify_token(token: str) -> dict[str, Any] | None:
        if not token or "." not in token:
            return None
        try:
            payload_b64, sig = token.split(".", 1)
            expected_sig = hmac.new(
                app.config["SECRET_KEY"].encode("utf-8"),
                payload_b64.encode("ascii"),
                hashlib.sha256,
            ).hexdigest()
            if not hmac.compare_digest(sig, expected_sig):
                return None
            padded = payload_b64 + "=" * (-len(payload_b64) % 4)
            payload = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
            if int(payload.get("exp", 0)) < int(datetime.now(timezone.utc).timestamp()):
                return None
            return payload
        except Exception:
            return None

    def _get_authenticated_user() -> User | None:
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return None
        token = auth_header[7:].strip()
        payload = _verify_token(token)
        if not payload:
            return None
        return db.session.get(User, payload.get("uid"))

    # ------------------------------------------------------------------
    # Validation & Parsing Helpers
    # ------------------------------------------------------------------
    def _json_body() -> tuple[dict[str, Any] | None, tuple[Any, int] | None]:
        if not request.is_json:
            return None, (jsonify({"error": "Content-Type must be application/json."}), 400)
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return None, (jsonify({"error": "Invalid JSON payload."}), 400)
        return data, None

    def _parse_non_negative_float(value: Any, field_label: str) -> tuple[float | None, str | None]:
        if isinstance(value, bool) or value is None or value == "":
            return None, f"{field_label} is required."
        try:
            num = float(value)
        except (TypeError, ValueError):
            return None, f"{field_label} must be a valid number."
        if num < 0:
            return None, f"{field_label} cannot be negative."
        return round(num, 2), None

    def _parse_whole_int(
        value: Any, field_label: str, *, min_value: int = 0
    ) -> tuple[int | None, str | None]:
        if isinstance(value, bool) or value is None or value == "":
            return None, f"{field_label} is required."
        try:
            if isinstance(value, float) and not value.is_integer():
                return None, f"{field_label} must be a whole number."
            if isinstance(value, str) and "." in value.strip():
                return None, f"{field_label} must be a whole number."
            num = int(value)
        except (TypeError, ValueError):
            return None, f"{field_label} must be a whole number."
        if num < min_value:
            if min_value == 1:
                return None, f"{field_label} must be greater than 0."
            return None, f"{field_label} cannot be negative."
        return num, None

    def _next_product_code() -> str:
        max_num = 1000
        for (code,) in db.session.query(Product.product_id).all():
            m = re.search(r"(\d+)$", code or "")
            if m:
                max_num = max(max_num, int(m.group(1)))
        return f"PRD-{max_num + 1}"

    def _next_transaction_id() -> str:
        max_seq = 100
        for (txn,) in db.session.query(StockMovement.transaction_id).all():
            m = re.search(r"(\d+)$", txn or "")
            if m:
                max_seq = max(max_seq, int(m.group(1)))
        year = datetime.now(timezone.utc).year
        return f"TXN-{year}-{max_seq + 1:04d}"

    def _next_user_id() -> str:
        max_num = 1000
        for (uid,) in db.session.query(User.user_id).all():
            m = re.search(r"(\d+)$", uid or "")
            if m:
                max_num = max(max_num, int(m.group(1)))
        return f"USR-{max_num + 1}"

    def _resolve_product(identifier: str) -> Product | None:
        ident = str(identifier).strip()
        if ident.isdigit():
            by_pk = db.session.get(Product, int(ident))
            if by_pk is not None:
                return by_pk
        return Product.query.filter(
            func.lower(Product.product_id) == ident.lower()
        ).first()

    def _parse_movement_datetime(date_str: str | None) -> datetime:
        now = datetime.now(timezone.utc)
        if not date_str:
            return now
        cleaned = str(date_str).strip()
        try:
            if len(cleaned) == 10:
                parsed_date = datetime.strptime(cleaned, "%Y-%m-%d").date()
                return datetime(
                    parsed_date.year,
                    parsed_date.month,
                    parsed_date.day,
                    now.hour,
                    now.minute,
                    now.second,
                    tzinfo=timezone.utc,
                )
            parsed_dt = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
            if parsed_dt.tzinfo is None:
                parsed_dt = parsed_dt.replace(tzinfo=timezone.utc)
            return parsed_dt
        except ValueError:
            return now

    def _execute_stock_movement(
        product_identifier: str,
        movement_type: str,
        raw_quantity: Any,
        raw_reference: Any,
        raw_date: Any,
        raw_notes: Any,
    ) -> tuple[dict[str, Any], int]:
        if movement_type not in ("IN", "OUT"):
            return {"error": "Movement type must be 'IN' or 'OUT'."}, 400

        qty, qty_err = _parse_whole_int(raw_quantity, "Quantity", min_value=1)
        if qty_err or qty is None:
            return {"error": qty_err or "Invalid quantity."}, 400

        ref = str(raw_reference or "").strip().upper()
        if not ref:
            return {"error": "Reference number is required for audit traceability."}, 400
        if len(ref) > 64:
            return {"error": "Reference number must be 64 characters or fewer."}, 400

        notes = str(raw_notes).strip()[:300] if raw_notes else None
        event_dt = _parse_movement_datetime(raw_date)

        try:
            product = _resolve_product(product_identifier)
            if product is None:
                return {"error": "Selected product could not be found."}, 404

            previous_stock = int(product.current_quantity)

            if movement_type == "OUT":
                if qty > previous_stock:
                    return {
                        "error": (
                            f'Negative inventory prevented: "{product.name}" only has '
                            f"{previous_stock} {product.unit} available, cannot issue {qty} {product.unit}."
                        )
                    }, 400

                # Atomic guarded SQL UPDATE so current_quantity can never drop below zero
                affected = db.session.execute(
                    text(
                        "UPDATE products "
                        "SET current_quantity = current_quantity - :qty, updated_at = :ts "
                        "WHERE id = :pid AND current_quantity >= :qty"
                    ),
                    {"qty": qty, "ts": event_dt, "pid": product.id},
                ).rowcount

                if affected != 1:
                    db.session.rollback()
                    return {
                        "error": (
                            f'Negative inventory prevented: "{product.name}" does not have '
                            f"enough available stock for this Stock OUT request."
                        )
                    }, 400

                resulting_stock = previous_stock - qty
            else:
                db.session.execute(
                    text(
                        "UPDATE products "
                        "SET current_quantity = current_quantity + :qty, updated_at = :ts "
                        "WHERE id = :pid"
                    ),
                    {"qty": qty, "ts": event_dt, "pid": product.id},
                )
                resulting_stock = previous_stock + qty

            txn_id = _next_transaction_id()
            movement = StockMovement(
                transaction_id=txn_id,
                product_row_id=product.id,
                product_id=product.product_id,
                product_name=product.name,
                sku=product.sku,
                movement_type=movement_type,
                quantity=qty,
                previous_stock=previous_stock,
                resulting_stock=resulting_stock,
                reference_number=ref,
                date_time=event_dt,
                notes=notes,
            )
            db.session.add(movement)
            db.session.commit()

            # Refresh product to read updated persisted state
            db.session.expire(product)
            refreshed_product = db.session.get(Product, product.id)

            return {
                "message": f"Stock {movement_type} recorded successfully.",
                "movement": movement.to_dict(),
                "product": refreshed_product.to_dict() if refreshed_product else None,
            }, 201
        except SQLAlchemyError:
            db.session.rollback()
            return {"error": "Database transaction failed while recording stock movement."}, 500

    # ------------------------------------------------------------------
    # Health Check
    # ------------------------------------------------------------------
    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok", "database": "sqlite"})

    # ------------------------------------------------------------------
    # Users & Authentication Routes
    # ------------------------------------------------------------------
    @app.get("/api/auth/status")
    def auth_status():
        user_count = User.query.count()
        current_user = _get_authenticated_user()
        return jsonify(
            {
                "hasUsers": user_count > 0,
                "userCount": user_count,
                "currentUser": current_user.to_dict() if current_user else None,
            }
        )

    @app.post("/api/auth/register")
    def register_user():
        data, err = _json_body()
        if err:
            return err

        name = str(data.get("name", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        requested_role = str(data.get("role", "assistant")).strip().lower()

        if len(name) < 2:
            return jsonify({"error": "Full name must be at least 2 characters."}), 400
        if not EMAIL_REGEX.match(email):
            return jsonify({"error": "Please provide a valid email address."}), 400
        if len(password) < 8:
            return jsonify({"error": "Password must be at least 8 characters long."}), 400

        existing_user_count = User.query.count()
        if existing_user_count == 0:
            # First registered user becomes store owner
            role = "owner"
        else:
            caller = _get_authenticated_user()
            if caller is None or caller.role != "owner":
                return (
                    jsonify(
                        {
                            "error": "Only a signed-in Store Owner can register additional staff accounts."
                        }
                    ),
                    403,
                )
            role = requested_role if requested_role in VALID_ROLES else "assistant"

        if User.query.filter(func.lower(User.email) == email).first():
            return jsonify({"error": f'Email "{email}" is already registered.'}), 409

        password_hash = generate_password_hash(password, method="pbkdf2:sha256")
        user = User(
            user_id=_next_user_id(),
            name=name,
            email=email,
            password_hash=password_hash,
            role=role,
        )
        try:
            db.session.add(user)
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            return jsonify({"error": "Unable to register user due to duplicate credentials."}), 409

        token = _sign_token(user)
        return jsonify({"user": user.to_dict(), "token": token}), 201

    @app.post("/api/auth/login")
    def login_user():
        data, err = _json_body()
        if err:
            return err

        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        if not email or not password:
            return jsonify({"error": "Email and password are required."}), 400

        user = User.query.filter(func.lower(User.email) == email).first()
        if not user or not check_password_hash(user.password_hash, password):
            return jsonify({"error": "Invalid email or password."}), 401

        token = _sign_token(user)
        return jsonify({"user": user.to_dict(), "token": token})

    @app.get("/api/users")
    def list_users():
        caller = _get_authenticated_user()
        if caller is None:
            return jsonify({"error": "Authentication required to view staff directory."}), 401
        users = User.query.order_by(User.id.asc()).all()
        return jsonify({"users": [u.to_dict() for u in users]})

    # ------------------------------------------------------------------
    # Products CRUD & Search Routes
    # ------------------------------------------------------------------
    @app.get("/api/products")
    def list_products():
        search = str(request.args.get("search", "")).strip()
        category = str(request.args.get("category", "")).strip()
        status = str(request.args.get("status", "")).strip().lower()

        query = Product.query

        if search:
            pattern = f"%{search}%"
            query = query.filter(
                or_(
                    Product.name.ilike(pattern),
                    Product.product_id.ilike(pattern),
                    Product.sku.ilike(pattern),
                    Product.category.ilike(pattern),
                )
            )

        if category and category.lower() != "all":
            query = query.filter(Product.category == category)

        if status == "healthy":
            query = query.filter(Product.current_quantity > Product.reorder_level)
        elif status == "low":
            query = query.filter(
                Product.current_quantity > 0,
                Product.current_quantity <= Product.reorder_level,
            )
        elif status == "out":
            query = query.filter(Product.current_quantity == 0)

        products = query.order_by(Product.product_id.asc()).all()
        return jsonify({"products": [p.to_dict() for p in products]})

    @app.get("/api/products/search")
    def search_products():
        q = str(request.args.get("q", "")).strip()
        if not q:
            products = Product.query.order_by(Product.product_id.asc()).all()
        else:
            pattern = f"%{q}%"
            products = (
                Product.query.filter(
                    or_(
                        Product.name.ilike(pattern),
                        Product.product_id.ilike(pattern),
                        Product.sku.ilike(pattern),
                        Product.category.ilike(pattern),
                    )
                )
                .order_by(Product.product_id.asc())
                .all()
            )
        return jsonify({"products": [p.to_dict() for p in products]})

    @app.get("/api/products/low-stock")
    def low_stock_products():
        # Low Stock Logic: current_quantity <= reorder_level
        items = (
            Product.query.filter(Product.current_quantity <= Product.reorder_level)
            .order_by(Product.current_quantity.asc(), Product.product_id.asc())
            .all()
        )
        return jsonify({"products": [p.to_dict() for p in items]})

    @app.post("/api/products")
    def create_product():
        data, err = _json_body()
        if err:
            return err

        name = str(data.get("name", "")).strip()
        product_id = str(data.get("productId") or _next_product_code()).strip().upper()
        sku = str(data.get("sku", "")).strip().upper()
        category = str(data.get("category", "")).strip()
        unit = str(data.get("unit", "pcs")).strip().lower() or "pcs"

        if len(name) < 2:
            return jsonify({"error": "Product name must be at least 2 characters."}), 400
        if not product_id:
            return jsonify({"error": "Product ID is required."}), 400
        if not sku:
            return jsonify({"error": "SKU code is required."}), 400
        if category not in VALID_CATEGORIES:
            return jsonify({"error": f"Invalid category. Choose one of: {', '.join(VALID_CATEGORIES)}."}), 400

        purchase_price, p_err = _parse_non_negative_float(data.get("purchasePrice"), "Purchase price")
        if p_err or purchase_price is None:
            return jsonify({"error": p_err}), 400

        selling_price, s_err = _parse_non_negative_float(data.get("sellingPrice"), "Selling price")
        if s_err or selling_price is None:
            return jsonify({"error": s_err}), 400

        raw_qty = data.get("availableQuantity", data.get("currentQuantity"))
        current_qty, q_err = _parse_whole_int(raw_qty, "Available quantity", min_value=0)
        if q_err or current_qty is None:
            return jsonify({"error": q_err}), 400

        reorder_level, r_err = _parse_whole_int(data.get("reorderLevel"), "Reorder level", min_value=0)
        if r_err or reorder_level is None:
            return jsonify({"error": r_err}), 400

        if Product.query.filter(func.lower(Product.product_id) == product_id.lower()).first():
            return jsonify({"error": f'Product ID "{product_id}" is already assigned.'}), 409

        if Product.query.filter(func.lower(Product.sku) == sku.lower()).first():
            return jsonify({"error": f'SKU "{sku}" already exists in catalog.'}), 409

        product = Product(
            product_id=product_id,
            name=name,
            sku=sku,
            category=category,
            purchase_price=purchase_price,
            selling_price=selling_price,
            current_quantity=current_qty,
            reorder_level=reorder_level,
            unit=unit[:32],
        )

        try:
            db.session.add(product)
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            return jsonify({"error": "Duplicate Product ID or SKU detected."}), 409
        except SQLAlchemyError:
            db.session.rollback()
            return jsonify({"error": "Failed to save product to database."}), 500

        return jsonify({"product": product.to_dict()}), 201

    @app.put("/api/products/<identifier>")
    def update_product(identifier: str):
        data, err = _json_body()
        if err:
            return err

        product = _resolve_product(identifier)
        if product is None:
            return jsonify({"error": "Product not found."}), 404

        name = str(data.get("name", product.name)).strip()
        product_id = str(data.get("productId", product.product_id)).strip().upper()
        sku = str(data.get("sku", product.sku)).strip().upper()
        category = str(data.get("category", product.category)).strip()
        unit = str(data.get("unit", product.unit)).strip().lower() or "pcs"

        if len(name) < 2:
            return jsonify({"error": "Product name must be at least 2 characters."}), 400
        if not product_id:
            return jsonify({"error": "Product ID is required."}), 400
        if not sku:
            return jsonify({"error": "SKU code is required."}), 400
        if category not in VALID_CATEGORIES:
            return jsonify({"error": "Invalid product category."}), 400

        purchase_price, p_err = _parse_non_negative_float(
            data.get("purchasePrice", product.purchase_price), "Purchase price"
        )
        if p_err or purchase_price is None:
            return jsonify({"error": p_err}), 400

        selling_price, s_err = _parse_non_negative_float(
            data.get("sellingPrice", product.selling_price), "Selling price"
        )
        if s_err or selling_price is None:
            return jsonify({"error": s_err}), 400

        raw_qty = data.get(
            "availableQuantity",
            data.get("currentQuantity", product.current_quantity),
        )
        current_qty, q_err = _parse_whole_int(raw_qty, "Available quantity", min_value=0)
        if q_err or current_qty is None:
            return jsonify({"error": q_err}), 400

        reorder_level, r_err = _parse_whole_int(
            data.get("reorderLevel", product.reorder_level), "Reorder level", min_value=0
        )
        if r_err or reorder_level is None:
            return jsonify({"error": r_err}), 400

        dup_id = Product.query.filter(
            Product.id != product.id,
            func.lower(Product.product_id) == product_id.lower(),
        ).first()
        if dup_id:
            return jsonify({"error": f'Product ID "{product_id}" is already assigned.'}), 409

        dup_sku = Product.query.filter(
            Product.id != product.id,
            func.lower(Product.sku) == sku.lower(),
        ).first()
        if dup_sku:
            return jsonify({"error": f'SKU "{sku}" already exists in catalog.'}), 409

        product.product_id = product_id
        product.name = name
        product.sku = sku
        product.category = category
        product.purchase_price = purchase_price
        product.selling_price = selling_price
        product.current_quantity = current_qty
        product.reorder_level = reorder_level
        product.unit = unit[:32]

        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            return jsonify({"error": "Duplicate Product ID or SKU detected."}), 409
        except SQLAlchemyError:
            db.session.rollback()
            return jsonify({"error": "Failed to update product."}), 500

        return jsonify({"product": product.to_dict()})

    @app.delete("/api/products/<identifier>")
    def delete_product(identifier: str):
        product = _resolve_product(identifier)
        if product is None:
            return jsonify({"error": "Product not found."}), 404

        deleted_info = product.to_dict()
        try:
            db.session.delete(product)
            db.session.commit()
        except SQLAlchemyError:
            db.session.rollback()
            return jsonify({"error": "Failed to delete product."}), 500

        return jsonify({"message": "Product deleted.", "deleted": deleted_info})

    # ------------------------------------------------------------------
    # Stock IN / Stock OUT & Movement History Routes
    # ------------------------------------------------------------------
    @app.post("/api/stock/in")
    def stock_in():
        data, err = _json_body()
        if err:
            return err

        product_identifier = str(
            data.get("productDocId") or data.get("productId") or ""
        ).strip()
        if not product_identifier:
            return jsonify({"error": "Product selection is required."}), 400

        payload, status_code = _execute_stock_movement(
            product_identifier=product_identifier,
            movement_type="IN",
            raw_quantity=data.get("quantity"),
            raw_reference=data.get("referenceNumber"),
            raw_date=data.get("date"),
            raw_notes=data.get("notes"),
        )
        return jsonify(payload), status_code

    @app.post("/api/stock/out")
    def stock_out():
        data, err = _json_body()
        if err:
            return err

        product_identifier = str(
            data.get("productDocId") or data.get("productId") or ""
        ).strip()
        if not product_identifier:
            return jsonify({"error": "Product selection is required."}), 400

        payload, status_code = _execute_stock_movement(
            product_identifier=product_identifier,
            movement_type="OUT",
            raw_quantity=data.get("quantity"),
            raw_reference=data.get("referenceNumber"),
            raw_date=data.get("date"),
            raw_notes=data.get("notes"),
        )
        return jsonify(payload), status_code

    @app.post("/api/movements")
    def create_movement():
        data, err = _json_body()
        if err:
            return err

        product_identifier = str(
            data.get("productDocId") or data.get("productId") or ""
        ).strip()
        if not product_identifier:
            return jsonify({"error": "Product selection is required."}), 400

        mov_type = str(data.get("type") or data.get("movementType") or "").strip().upper()
        payload, status_code = _execute_stock_movement(
            product_identifier=product_identifier,
            movement_type=mov_type,
            raw_quantity=data.get("quantity"),
            raw_reference=data.get("referenceNumber"),
            raw_date=data.get("date"),
            raw_notes=data.get("notes"),
        )
        return jsonify(payload), status_code

    @app.get("/api/movements")
    def list_movements():
        search = str(request.args.get("search", "")).strip()
        mov_type = str(request.args.get("type", "")).strip().upper()
        product_filter = str(request.args.get("productId", "")).strip()
        date_from = str(request.args.get("from", "")).strip()
        date_to = str(request.args.get("to", "")).strip()

        query = StockMovement.query

        if mov_type in ("IN", "OUT"):
            query = query.filter(StockMovement.movement_type == mov_type)

        if product_filter and product_filter.upper() != "ALL":
            if product_filter.isdigit():
                query = query.filter(StockMovement.product_row_id == int(product_filter))
            else:
                query = query.filter(
                    func.lower(StockMovement.product_id) == product_filter.lower()
                )

        if date_from:
            try:
                start_dt = datetime.strptime(date_from, "%Y-%m-%d").replace(
                    tzinfo=timezone.utc
                )
                query = query.filter(StockMovement.date_time >= start_dt)
            except ValueError:
                pass

        if date_to:
            try:
                end_dt = datetime.strptime(date_to, "%Y-%m-%d").replace(
                    hour=23, minute=59, second=59, tzinfo=timezone.utc
                )
                query = query.filter(StockMovement.date_time <= end_dt)
            except ValueError:
                pass

        if search:
            pattern = f"%{search}%"
            query = query.filter(
                or_(
                    StockMovement.transaction_id.ilike(pattern),
                    StockMovement.product_name.ilike(pattern),
                    StockMovement.product_id.ilike(pattern),
                    StockMovement.sku.ilike(pattern),
                    StockMovement.reference_number.ilike(pattern),
                    StockMovement.notes.ilike(pattern),
                )
            )

        movements = query.order_by(StockMovement.date_time.desc(), StockMovement.id.desc()).all()
        return jsonify({"movements": [m.to_dict() for m in movements]})

    # ------------------------------------------------------------------
    # Dashboard Statistics Route
    # ------------------------------------------------------------------
    @app.get("/api/dashboard")
    def dashboard_summary():
        products = Product.query.order_by(Product.product_id.asc()).all()
        movements = StockMovement.query.order_by(
            StockMovement.date_time.desc(), StockMovement.id.desc()
        ).all()

        total_products = len(products)
        total_stock_quantity = sum(int(p.current_quantity) for p in products)
        low_stock_items = [p for p in products if p.current_quantity <= p.reorder_level]
        low_stock_items.sort(key=lambda p: (p.current_quantity, p.product_id))
        out_of_stock_count = sum(1 for p in products if p.current_quantity == 0)
        total_inventory_value = round(
            sum(float(p.current_quantity) * float(p.purchase_price) for p in products), 2
        )

        total_stock_in = sum(int(m.quantity) for m in movements if m.movement_type == "IN")
        total_stock_out = sum(int(m.quantity) for m in movements if m.movement_type == "OUT")

        # 7-day movement series
        today = datetime.now(timezone.utc).date()
        daily_map: dict[str, dict[str, Any]] = {}
        for offset in range(6, -1, -1):
            d = today - timedelta(days=offset)
            key = d.isoformat()
            daily_map[key] = {
                "dateKey": key,
                "label": d.strftime("%d %b"),
                "stockIn": 0,
                "stockOut": 0,
            }

        for m in movements:
            dt = m.date_time
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            key = dt.date().isoformat()
            if key in daily_map:
                if m.movement_type == "IN":
                    daily_map[key]["stockIn"] += int(m.quantity)
                else:
                    daily_map[key]["stockOut"] += int(m.quantity)

        # Category stock summaries
        category_summaries = []
        for cat in VALID_CATEGORIES:
            cat_items = [p for p in products if p.category == cat]
            category_summaries.append(
                {
                    "category": cat,
                    "productCount": len(cat_items),
                    "totalUnits": sum(int(p.current_quantity) for p in cat_items),
                    "lowStockCount": sum(
                        1 for p in cat_items if p.current_quantity <= p.reorder_level
                    ),
                    "inventoryValue": round(
                        sum(
                            float(p.current_quantity) * float(p.purchase_price)
                            for p in cat_items
                        ),
                        2,
                    ),
                }
            )
        category_summaries.sort(key=lambda c: c["totalUnits"], reverse=True)

        return jsonify(
            {
                "stats": {
                    "totalProducts": total_products,
                    "totalStockQuantity": total_stock_quantity,
                    "lowStockCount": len(low_stock_items),
                    "outOfStockCount": out_of_stock_count,
                    "totalStockIn": total_stock_in,
                    "totalStockOut": total_stock_out,
                    "totalInventoryValue": total_inventory_value,
                },
                "dailyMovements": list(daily_map.values()),
                "categorySummaries": category_summaries,
                "lowStockProducts": [p.to_dict() for p in low_stock_items],
                "recentMovements": [m.to_dict() for m in movements[:6]],
            }
        )

    @app.post("/api/reset-demo")
    def reset_demo():
        seed_database(force_reset=True)
        return jsonify({"message": "Sample inventory data restored in SQLite database."})

    return app


if __name__ == "__main__":
    flask_port = int(os.environ.get("FLASK_PORT", "5001"))
    flask_app = create_app()
    flask_app.run(host="127.0.0.1", port=flask_port, debug=False)
