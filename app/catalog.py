import json

from app.config import ITEMS_FILE


def load_catalog() -> dict:
    with open(ITEMS_FILE, encoding="utf-8") as f:
        return json.load(f)


def find_product(catalog: dict, product_id: str) -> dict | None:
    return next((p for p in catalog["products"] if p["id"] == product_id), None)
