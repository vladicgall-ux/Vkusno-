from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from app.bot import bot
from app.catalog import find_product, load_catalog
from app.config import ADMIN_CHAT_ID, BOT_TOKEN, PUBLIC_DIR
from app.telegram_auth import validate_init_data

app = FastAPI()


class CartItem(BaseModel):
    id: str
    qty: int


class Customer(BaseModel):
    name: str
    phone: str
    delivery_type: str  # "pickup" | "delivery"
    address: str = ""
    comment: str = ""


class OrderRequest(BaseModel):
    initData: str
    items: list[CartItem]
    customer: Customer


@app.get("/api/catalog")
def get_catalog():
    return load_catalog()


@app.post("/api/order")
async def create_order(order: OrderRequest):
    auth = validate_init_data(order.initData, BOT_TOKEN)
    if not auth:
        raise HTTPException(status_code=401, detail="Invalid Telegram initData")

    user = auth.get("user")
    if not isinstance(user, dict) or "id" not in user:
        raise HTTPException(status_code=401, detail="Missing Telegram user")

    if not order.items:
        raise HTTPException(status_code=400, detail="Empty cart")

    catalog = load_catalog()
    lines = []
    total = 0
    for entry in order.items:
        if entry.qty <= 0:
            continue
        product = find_product(catalog, entry.id)
        if not product:
            raise HTTPException(status_code=400, detail=f"Unknown product: {entry.id}")
        line_total = product["price"] * entry.qty
        total += line_total
        lines.append(f"— {product['name']} × {entry.qty} = {line_total} ₽")

    if not lines:
        raise HTTPException(status_code=400, detail="Empty cart")

    delivery_line = (
        f"Доставка: {order.customer.address}"
        if order.customer.delivery_type == "delivery"
        else "Самовывоз"
    )
    customer_lines = [
        f"Имя: {order.customer.name}",
        f"Телефон: {order.customer.phone}",
        delivery_line,
    ]
    if order.customer.comment:
        customer_lines.append(f"Комментарий: {order.customer.comment}")

    receipt = "\n".join(lines) + f"\n\nИтого: {total} ₽"
    customer_block = "\n".join(customer_lines)

    await bot.send_message(
        user["id"],
        f"Спасибо за заказ! Мы получили его и скоро свяжемся с вами.\n\n{receipt}\n\n{customer_block}",
    )

    if ADMIN_CHAT_ID:
        username = f"@{user['username']}" if user.get("username") else user.get("first_name", "")
        await bot.send_message(
            ADMIN_CHAT_ID,
            f"🆕 Новый заказ от {username} (id {user['id']})\n\n{customer_block}\n\n{receipt}",
        )

    return {"ok": True, "total": total}


app.mount("/", StaticFiles(directory=PUBLIC_DIR, html=True), name="static")
