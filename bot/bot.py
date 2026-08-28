import asyncio
import json
import logging
import os

from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import (
    Message,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
    WebAppInfo,
)

logging.basicConfig(level=logging.INFO)

BOT_TOKEN = os.environ["BOT_TOKEN"]
WEBAPP_URL = os.environ["WEBAPP_URL"]  # HTTPS-ссылка на webapp/index.html
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID")  # опционально: куда слать заказы

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()


def catalog_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="🍽 Открыть каталог", web_app=WebAppInfo(url=WEBAPP_URL))]
        ]
    )


@dp.message(CommandStart())
async def start(message: Message):
    await message.answer(
        "Добро пожаловать в «Вкусно едем»!\nВыбирайте блюда и оформляйте заказ прямо в приложении.",
        reply_markup=catalog_keyboard(),
    )


@dp.message(F.web_app_data)
async def handle_order(message: Message):
    try:
        order = json.loads(message.web_app_data.data)
    except (ValueError, AttributeError):
        await message.answer("Не удалось прочитать заказ, попробуйте ещё раз.")
        return

    lines = [f"— {item['name']} × {item['qty']} = {item['price'] * item['qty']} ₽" for item in order.get("items", [])]
    total = order.get("total", 0)
    text = "Новый заказ:\n" + "\n".join(lines) + f"\n\nИтого: {total} ₽"

    await message.answer("Спасибо! Ваш заказ принят:\n\n" + text)

    if ADMIN_CHAT_ID:
        user = message.from_user
        who = f"@{user.username}" if user.username else user.full_name
        await bot.send_message(ADMIN_CHAT_ID, f"Заказ от {who} (id {user.id}):\n\n{text}")


async def main():
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
