"""Импорт каталога и медиа из группы ВКонтакте в data/items.json.

Наполняет каталог реальными товарами вместо плейсхолдеров: тянет обложку и
аватар сообщества (баннер/лого), а также товары из раздела «Товары» VK
(market.get) — фото, название, описание, цену — и сохраняет фото в
public/images/.

ВАЖНО: в текущей среде разработки исходящий доступ к vk.ru заблокирован
сетевым прокси, поэтому здесь скрипт не запускался и не проверялся живым
запросом. Запустите его на машине с доступом в интернет (например, там же,
где будете деплоить на BotHost).

Использование:
    pip install -r scripts/requirements.txt
    python scripts/import_from_vk.py --token <VK_ACCESS_TOKEN> --group vkusnoedem

Токен доступа:
    Группа → Управление → Работа с API → Создать ключ (нужны права
    «Доступ к сообществу в любое время»). Такого ключа достаточно для
    чтения market.get и groups.getById по своей же группе.
    Либо используйте пользовательский access_token с правом `market`.

Если раздел «Товары» в сообществе не включён, market.get вернёт ошибку —
в этом случае наполните data/items.json вручную по инструкции в README.
"""

import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

import requests

API_URL = "https://api.vk.com/method"
API_VERSION = "5.199"

BASE_DIR = Path(__file__).resolve().parent.parent
ITEMS_FILE = BASE_DIR / "data" / "items.json"
IMAGES_DIR = BASE_DIR / "public" / "images"

CATEGORIES = [
    {"id": "combo", "title": "Комбо-обеды"},
    {"id": "main", "title": "Вторые блюда"},
    {"id": "salad", "title": "Салаты"},
    {"id": "drink", "title": "Напитки"},
    {"id": "dessert", "title": "Десерты"},
]

CATEGORY_KEYWORDS = [
    ("combo", ["комбо", "обед дня", "бизнес-ланч"]),
    ("salad", ["салат"]),
    ("drink", ["морс", "сок", "напит", "чай", "кофе", "лимонад", "вода"]),
    ("dessert", ["десерт", "торт", "пирож", "штрудель", "круассан", "печенье"]),
]
DEFAULT_CATEGORY = "main"


def vk_call(method: str, token: str, **params) -> dict:
    params.update({"access_token": token, "v": API_VERSION})
    resp = requests.get(f"{API_URL}/{method}", params=params, timeout=15)
    resp.raise_for_status()
    payload = resp.json()
    if "error" in payload:
        err = payload["error"]
        raise RuntimeError(f"VK API {method} error {err.get('error_code')}: {err.get('error_msg')}")
    return payload["response"]


def guess_category(title: str, description: str) -> str:
    text = f"{title} {description}".lower()
    for category_id, keywords in CATEGORY_KEYWORDS:
        if any(kw in text for kw in keywords):
            return category_id
    return DEFAULT_CATEGORY


def download_image(url: str, dest: Path) -> str:
    dest.parent.mkdir(parents=True, exist_ok=True)
    resp = requests.get(url, timeout=30)
    resp.raise_for_status()
    dest.write_bytes(resp.content)
    return "/" + str(dest.relative_to(BASE_DIR / "public")).replace("\\", "/")


def image_extension(url: str) -> str:
    path = urlparse(url).path
    ext = Path(path).suffix
    return ext if ext else ".jpg"


def largest_photo_url(photo_sizes: list) -> str | None:
    if not photo_sizes:
        return None
    return max(photo_sizes, key=lambda s: s.get("width", 0) * s.get("height", 0))["url"]


def fetch_brand(token: str, group: str) -> dict:
    info = vk_call(
        "groups.getById",
        token,
        group_id=group,
        fields="cover,description",
    )
    community = info["groups"][0] if isinstance(info, dict) and "groups" in info else info[0]

    brand = {
        "name": community.get("name", "Вкусно едем"),
        "vk": f"https://vk.ru/{community.get('screen_name', group)}",
    }

    logo_url = community.get("photo_200") or community.get("photo_100")
    if logo_url:
        ext = image_extension(logo_url)
        brand["logo"] = download_image(logo_url, IMAGES_DIR / "banner" / f"logo{ext}")

    cover = community.get("cover") or {}
    cover_images = cover.get("images") or []
    banner_url = largest_photo_url(cover_images)
    if banner_url:
        ext = image_extension(banner_url)
        brand["banner"] = download_image(banner_url, IMAGES_DIR / "banner" / f"banner{ext}")
    else:
        brand["banner"] = brand.get("logo", "/images/banner/banner.svg")

    return brand


def slugify(text: str, fallback: str) -> str:
    slug = re.sub(r"[^a-zA-Zа-яА-Я0-9]+", "-", text.strip().lower()).strip("-")
    return slug or fallback


def fetch_products(token: str, group_id: int) -> list:
    products = []
    offset = 0
    count = 100
    while True:
        page = vk_call(
            "market.get",
            token,
            owner_id=-abs(group_id),
            count=count,
            offset=offset,
            extended=1,
        )
        items = page.get("items", [])
        if not items:
            break

        for item in items:
            title = item.get("title", "").strip()
            description = (item.get("description") or "").strip()
            price = (item.get("price") or {}).get("amount", 0)
            price_rub = round(price / 100) if price else 0

            photo_url = largest_photo_url((item.get("photos") or [{}])[0].get("sizes", []))
            if not photo_url and item.get("thumb_photo"):
                photo_url = item["thumb_photo"]

            product_id = f"p{item['id']}"
            photo_path = "/images/products/placeholder.svg"
            if photo_url:
                ext = image_extension(photo_url)
                photo_path = download_image(photo_url, IMAGES_DIR / "products" / f"{product_id}{ext}")

            products.append(
                {
                    "id": product_id,
                    "category": guess_category(title, description),
                    "name": title,
                    "description": description,
                    "price": price_rub,
                    "photo": photo_path,
                }
            )

        offset += count
        if offset >= page.get("count", 0):
            break

    return products


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--token", required=True, help="VK access token сообщества или пользователя")
    parser.add_argument("--group", required=True, help="short_name сообщества, например vkusnoedem")
    args = parser.parse_args()

    print(f"Загружаем бренд сообщества «{args.group}»...")
    brand = fetch_brand(args.token, args.group)

    group_info = vk_call("groups.getById", args.token, group_id=args.group)
    community = group_info["groups"][0] if isinstance(group_info, dict) else group_info[0]
    group_id = community["id"]

    print("Загружаем товары из раздела «Товары»...")
    try:
        products = fetch_products(args.token, group_id)
    except RuntimeError as exc:
        print(f"Не удалось получить товары: {exc}", file=sys.stderr)
        print(
            "Возможно, в сообществе не включён раздел «Товары». "
            "Наполните data/items.json вручную по инструкции в README.",
            file=sys.stderr,
        )
        products = []

    catalog = {
        "brand": brand,
        "categories": CATEGORIES,
        "products": products,
    }

    ITEMS_FILE.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Готово: {len(products)} товаров сохранено в {ITEMS_FILE}")


if __name__ == "__main__":
    main()
