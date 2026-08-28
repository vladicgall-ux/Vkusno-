import logging

from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    Message,
    MenuButtonWebApp,
    WebAppInfo,
)

from app.catalog import load_catalog
from app.config import BOT_TOKEN, WEBAPP_URL

logging.basicConfig(level=logging.INFO)

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()


def catalog_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="🍽 Открыть меню", web_app=WebAppInfo(url=WEBAPP_URL))]
        ]
    )


@dp.message(CommandStart())
async def start(message: Message):
    catalog = load_catalog()
    brand = catalog["brand"]["name"]
    await message.answer(
        f"Добро пожаловать в «{brand}»!\n"
        "Выбирайте блюда в каталоге и оформляйте заказ прямо в приложении — "
        "мы пришлём чек и свяжемся с вами для подтверждения.",
        reply_markup=catalog_keyboard(),
    )


@dp.message(F.contact)
async def contact_shared(message: Message):
    # Пользователь поделился номером через Telegram.WebApp.requestContact —
    # Telegram присылает боту служебное сообщение с контактом.
    await message.answer("Спасибо, номер получен ✅")


async def setup_menu_button():
    await bot.set_chat_menu_button(menu_button=MenuButtonWebApp(text="Меню", web_app=WebAppInfo(url=WEBAPP_URL)))
