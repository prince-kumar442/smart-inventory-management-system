import tempfile
from pathlib import Path
import unittest

from backend.app import create_app
from backend.models import User


class InventoryApiTestCase(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.db_file = str(Path(self.tmp_dir.name) / "test_inventory.db")
        self.app = create_app(db_path=self.db_file)
        self.client = self.app.test_client()

    def tearDown(self):
        self.tmp_dir.cleanup()

    def test_01_health_and_dashboard_stats(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json()["status"], "ok")

        dash = self.client.get("/api/dashboard")
        self.assertEqual(dash.status_code, 200)
        data = dash.get_json()
        self.assertEqual(data["stats"]["totalProducts"], 15)
        self.assertGreater(data["stats"]["totalStockQuantity"], 0)
        self.assertEqual(data["stats"]["lowStockCount"], 5)
        self.assertGreater(data["stats"]["totalStockIn"], 0)
        self.assertGreater(data["stats"]["totalStockOut"], 0)

    def test_02_add_edit_search_delete_product(self):
        # Add product
        add_res = self.client.post(
            "/api/products",
            json={
                "productId": "PRD-1099",
                "name": "Casio Mini Drafting Kit",
                "sku": "ENG-MDK-099",
                "category": "Engineering & Lab",
                "purchasePrice": 180,
                "sellingPrice": 240,
                "availableQuantity": 20,
                "reorderLevel": 10,
                "unit": "kits",
            },
        )
        self.assertEqual(add_res.status_code, 201)
        created = add_res.get_json()["product"]
        self.assertEqual(created["productId"], "PRD-1099")

        # Duplicate SKU rejected
        dup_res = self.client.post(
            "/api/products",
            json={
                "productId": "PRD-1100",
                "name": "Duplicate SKU Item",
                "sku": "ENG-MDK-099",
                "category": "Engineering & Lab",
                "purchasePrice": 10,
                "sellingPrice": 15,
                "availableQuantity": 5,
                "reorderLevel": 2,
            },
        )
        self.assertEqual(dup_res.status_code, 409)

        # Search product
        search_res = self.client.get("/api/products/search?q=Drafting")
        self.assertEqual(search_res.status_code, 200)
        names = [p["name"] for p in search_res.get_json()["products"]]
        self.assertIn("Casio Mini Drafting Kit", names)

        # Edit product
        edit_res = self.client.put(
            f"/api/products/{created['id']}",
            json={"sellingPrice": 260, "reorderLevel": 25},
        )
        self.assertEqual(edit_res.status_code, 200)
        self.assertEqual(edit_res.get_json()["product"]["sellingPrice"], 260.0)

        # Delete product
        del_res = self.client.delete(f"/api/products/{created['id']}")
        self.assertEqual(del_res.status_code, 200)

    def test_03_stock_in_out_negative_prevention_and_low_stock(self):
        # Pick PRD-1006 (current qty 7, reorder 10)
        products = self.client.get("/api/products?search=PRD-1006").get_json()["products"]
        prod = products[0]
        self.assertEqual(prod["availableQuantity"], 7)

        # Negative stock prevention: request OUT 10 when only 7 available
        fail_out = self.client.post(
            "/api/stock/out",
            json={
                "productDocId": prod["id"],
                "quantity": 10,
                "referenceNumber": "POS-TEST-FAIL",
                "date": "2026-12-09",
            },
        )
        self.assertEqual(fail_out.status_code, 400)
        self.assertIn("Negative inventory prevented", fail_out.get_json()["error"])

        # Valid Stock OUT: 4 units -> remaining 3
        ok_out = self.client.post(
            "/api/stock/out",
            json={
                "productDocId": prod["id"],
                "quantity": 4,
                "referenceNumber": "POS-TEST-OK",
                "date": "2026-12-09",
            },
        )
        self.assertEqual(ok_out.status_code, 201)
        self.assertEqual(ok_out.get_json()["product"]["availableQuantity"], 3)

        # Valid Stock IN: +17 units -> remaining 20 (above reorder 10)
        ok_in = self.client.post(
            "/api/stock/in",
            json={
                "productDocId": prod["id"],
                "quantity": 17,
                "referenceNumber": "PO-TEST-IN",
                "date": "2026-12-09",
            },
        )
        self.assertEqual(ok_in.status_code, 201)
        self.assertEqual(ok_in.get_json()["product"]["availableQuantity"], 20)

        # Low stock check: PRD-1006 should no longer be in low-stock list
        low_res = self.client.get("/api/products/low-stock").get_json()["products"]
        low_ids = {p["productId"] for p in low_res}
        self.assertNotIn("PRD-1006", low_ids)

        # Movement history check
        hist_res = self.client.get("/api/movements?search=PO-TEST-IN").get_json()["movements"]
        self.assertEqual(len(hist_res), 1)
        self.assertEqual(hist_res[0]["resultingStock"], 20)

    def test_04_user_registration_and_password_hashing(self):
        reg_res = self.client.post(
            "/api/auth/register",
            json={
                "name": "Shivam Ghalot",
                "email": "owner@gla.ac.in",
                "password": "StrongPassword123",
                "role": "owner",
            },
        )
        self.assertEqual(reg_res.status_code, 201)
        token = reg_res.get_json()["token"]
        self.assertTrue(token)

        # Verify password hash in DB is not plaintext
        with self.app.app_context():
            user = User.query.filter_by(email="owner@gla.ac.in").first()
            self.assertIsNotNone(user)
            self.assertNotEqual(user.password_hash, "StrongPassword123")
            self.assertTrue(user.password_hash.startswith("pbkdf2:sha256"))

        # Login with wrong password fails
        bad_login = self.client.post(
            "/api/auth/login",
            json={"email": "owner@gla.ac.in", "password": "WrongPassword"},
        )
        self.assertEqual(bad_login.status_code, 401)

        # Login with correct password succeeds
        good_login = self.client.post(
            "/api/auth/login",
            json={"email": "owner@gla.ac.in", "password": "StrongPassword123"},
        )
        self.assertEqual(good_login.status_code, 200)


if __name__ == "__main__":
    unittest.main()
