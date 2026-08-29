"""Автоматическая синхронизация каталога (data/items.json) с разделом
«Товары» VK-группы через VK API (market.get / market.getAlbums).

Категории Mini App берутся из подборок ("альбомов") товаров, которые
администратор группы настраивает в самом VK — отдельно ничего в коде
поддерживать не нужно. Фото используются напрямую по ссылкам на CDN VK
(не скачиваются на диск), поэтому обновлённые в VK фото подхватываются
без передеплоя, как только истечёт VK_SYNC_INTERVAL_MINUTES.

Требует VK_TOKEN — сервисный или пользовательский access_token приложения
VK (создаётся на vk.com/apps?act=manage, специальных прав/scope для чтения
товаров открытой группы не требуется). Если VK_TOKEN не задан, синхронизация
тихо пропускается и используется то, что уже лежит в data/items.json.
"""

import asyncio
import json
import logging

import aiohttp

from app.config import ITEMS_FILE, VK_API_VERSION, VK_GROUP, VK_TOKEN

logger = logging.getLogger(__name__)

VK_API_URL = "https://api.vk.com/method/"


async def _vk_call(session: aiohttp.ClientSession, method: str, **params):
    params = {**params, "access_token": VK_TOKEN, "v": VK_API_VERSION}
    async with session.get(VK_API_URL + method, params=params, timeout=aiohttp.ClientTimeout(total=20)) as resp:
        data = await resp.json()
    if "error" in data:
        raise RuntimeError(f"VK API {method}: {data['error'].get('error_msg')}")
    return data["response"]


def _price_to_rub(price: dict | None) -> int:
    if not price:
        return 0
    try:
        return int(price.get("amount", 0)) // 100
    except (TypeError, ValueError):
        return 0


def _photo_url(item: dict) -> str:
    if item.get("thumb_photo"):
        return item["thumb_photo"]
    for photo in item.get("photos") or []:
        sizes = photo.get("sizes") or []
        if sizes:
            return sorted(sizes, key=lambda s: s.get("width", 0))[-1]["url"]
    return "/images/products/placeholder.svg"


def _extract_groups(response) -> list[dict]:
    # groups.getById в разных версиях API отдаёт либо список, либо {"groups": [...]}
    if isinstance(response, dict):
        return response.get("groups", [])
    return response


async def fetch_vk_catalog() -> dict | None:
    if not VK_TOKEN or not VK_GROUP:
        logger.info("VK sync: VK_TOKEN/VK_GROUP не заданы, синхронизация пропущена")
        return None

    async with aiohttp.ClientSession() as session:
        groups = _extract_groups(await _vk_call(session, "groups.getById", group_id=VK_GROUP, fields="cover"))
        if not groups:
            logger.warning("VK sync: группа %s не найдена", VK_GROUP)
            return None
        group = groups[0]
        owner_id = -group["id"]
        brand_name = group.get("name") or "Магазин"
        cover_images = (group.get("cover") or {}).get("images") or []
        banner = cover_images[-1]["url"] if cover_images else "/images/banner/banner.svg"

        albums_resp = await _vk_call(session, "market.getAlbums", owner_id=owner_id, count=100)
        albums = albums_resp.get("items", [])

        categories = []
        products = []
        seen_ids = set()

        for album in albums:
            cat_id = f"album{album['id']}"
            categories.append({"id": cat_id, "title": album.get("title", cat_id)})
            items_resp = await _vk_call(
                session, "market.get", owner_id=owner_id, album_id=album["id"], count=200, extended=1
            )
            for item in items_resp.get("items", []):
                if item.get("availability") != 0 or item["id"] in seen_ids:
                    continue
                seen_ids.add(item["id"])
                products.append(
                    {
                        "id": str(item["id"]),
                        "category": cat_id,
                        "name": item.get("title", ""),
                        "description": item.get("description", ""),
                        "price": _price_to_rub(item.get("price")),
                        "photo": _photo_url(item),
                    }
                )

        # товары вне подборок — в отдельную категорию, чтобы не потерять
        all_items_resp = await _vk_call(session, "market.get", owner_id=owner_id, count=200, extended=1)
        other_items = [
            item
            for item in all_items_resp.get("items", [])
            if item.get("availability") == 0 and item["id"] not in seen_ids
        ]
        if other_items:
            other_cat_id = "other"
            categories.append({"id": other_cat_id, "title": "Другое"})
            for item in other_items:
                seen_ids.add(item["id"])
                products.append(
                    {
                        "id": str(item["id"]),
                        "category": other_cat_id,
                        "name": item.get("title", ""),
                        "description": item.get("description", ""),
                        "price": _price_to_rub(item.get("price")),
                        "photo": _photo_url(item),
                    }
                )

    if not products:
        logger.warning("VK sync: товары не найдены, каталог не обновлён")
        return None

    return {
        "brand": {
            "name": brand_name,
            "banner": banner,
            "logo": banner,
            "vk": f"https://vk.ru/{VK_GROUP}",
        },
        "categories": categories,
        "products": products,
    }


async def sync_catalog_from_vk() -> bool:
    """Тянет каталог из VK и перезаписывает data/items.json. Возвращает True при успехе."""
    try:
        catalog = await fetch_vk_catalog()
    except Exception:
        logger.exception("VK sync: ошибка синхронизации, каталог не изменён")
        return False

    if catalog is None:
        return False

    with open(ITEMS_FILE, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
    logger.info("VK sync: обновлено, товаров — %d", len(catalog["products"]))
    return True


async def sync_loop(interval_minutes: int):
    """Бесконечный цикл: синхронизация сразу при старте, затем каждые interval_minutes."""
    while True:
        await sync_catalog_from_vk()
        await asyncio.sleep(max(interval_minutes, 1) * 60)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    ok = asyncio.run(sync_catalog_from_vk())
    print("Синхронизация успешна" if ok else "Синхронизация не выполнена (см. лог выше)")
