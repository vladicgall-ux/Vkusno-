import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
PUBLIC_DIR = BASE_DIR / "public"
ITEMS_FILE = BASE_DIR / "data" / "items.json"

BOT_TOKEN = os.environ["BOT_TOKEN"]
WEBAPP_URL = os.environ["WEBAPP_URL"]
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID")
PORT = int(os.environ.get("PORT", "8000"))

# Автосинхронизация каталога с разделом "Товары" VK-группы (см. app/vk_sync.py)
VK_TOKEN = os.environ.get("VK_TOKEN", "")
VK_GROUP = os.environ.get("VK_GROUP", "vkusnoedem")
VK_API_VERSION = os.environ.get("VK_API_VERSION", "5.199")
VK_SYNC_INTERVAL_MINUTES = int(os.environ.get("VK_SYNC_INTERVAL_MINUTES", "60"))
