/**
 * Автоматическая синхронизация каталога (data/items.json) с разделом
 * «Товары» VK-группы через VK API (market.get / market.getAlbums).
 *
 * Категории Mini App берутся из подборок товаров, которые администратор
 * группы настраивает в самом VK. Фото используются напрямую по ссылкам на
 * CDN VK (не скачиваются на диск), поэтому обновлённые в VK фото
 * подхватываются без передеплоя, при следующей синхронизации.
 */

const fs = require('fs');
const path = require('path');
const { ITEMS_FILE, VK_TOKEN, VK_GROUP, VK_API_VERSION } = require('./config');

const VK_API_URL = 'https://api.vk.com/method/';

async function vkCall(method, params) {
  const url = new URL(VK_API_URL + method);
  const allParams = { ...params, access_token: VK_TOKEN, v: VK_API_VERSION };
  Object.entries(allParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, value);
    }
  });

  const res = await fetch(url.toString());
  const data = await res.json();
  if (data.error) {
    throw new Error(`VK API ${method}: ${data.error.error_msg || 'unknown error'}`);
  }
  return data.response;
}

function priceToRub(price) {
  if (!price || price.amount === undefined) return 0;
  const amount = parseInt(price.amount, 10);
  return Number.isNaN(amount) ? 0 : Math.floor(amount / 100);
}

function photoUrl(item) {
  if (item.thumb_photo) return item.thumb_photo;
  for (const photo of item.photos || []) {
    const sizes = photo.sizes || [];
    if (sizes.length) {
      return sizes.slice().sort((a, b) => (a.width || 0) - (b.width || 0)).pop().url;
    }
  }
  return '/images/products/placeholder.svg';
}

function extractGroups(response) {
  if (response && typeof response === 'object' && !Array.isArray(response)) {
    return response.groups || [];
  }
  return response || [];
}

async function fetchVkCatalog() {
  if (!VK_TOKEN || !VK_GROUP) {
    console.log('VK sync: VK_TOKEN/VK_GROUP не заданы, синхронизация пропущена');
    return null;
  }

  const groups = extractGroups(await vkCall('groups.getById', { group_id: VK_GROUP, fields: 'cover' }));
  if (!groups.length) {
    console.warn(`VK sync: группа ${VK_GROUP} не найдена`);
    return null;
  }
  const group = groups[0];
  const ownerId = -group.id;
  const brandName = group.name || 'Магазин';
  const coverImages = (group.cover && group.cover.images) || [];
  const banner = coverImages.length ? coverImages[coverImages.length - 1].url : '/images/banner/banner.svg';

  const albumsResp = await vkCall('market.getAlbums', { owner_id: ownerId, count: 100 });
  const albums = albumsResp.items || [];

  const categories = [];
  const products = [];
  const seenIds = new Set();

  for (const album of albums) {
    const catId = `album${album.id}`;
    categories.push({ id: catId, title: album.title || catId });
    const itemsResp = await vkCall('market.get', {
      owner_id: ownerId,
      album_id: album.id,
      count: 200,
      extended: 1,
    });
    for (const item of itemsResp.items || []) {
      if (item.availability !== 0 || seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      products.push({
        id: String(item.id),
        category: catId,
        name: item.title || '',
        description: item.description || '',
        price: priceToRub(item.price),
        photo: photoUrl(item),
      });
    }
  }

  const allItemsResp = await vkCall('market.get', { owner_id: ownerId, count: 200, extended: 1 });
  const otherItems = (allItemsResp.items || []).filter(
    (item) => item.availability === 0 && !seenIds.has(item.id)
  );
  if (otherItems.length) {
    const otherCatId = 'other';
    categories.push({ id: otherCatId, title: 'Другое' });
    for (const item of otherItems) {
      seenIds.add(item.id);
      products.push({
        id: String(item.id),
        category: otherCatId,
        name: item.title || '',
        description: item.description || '',
        price: priceToRub(item.price),
        photo: photoUrl(item),
      });
    }
  }

  if (!products.length) {
    console.warn('VK sync: товары не найдены, каталог не обновлён');
    return null;
  }

  return {
    brand: {
      name: brandName,
      banner,
      logo: banner,
      vk: `https://vk.ru/${VK_GROUP}`,
    },
    categories,
    products,
  };
}

async function syncCatalogFromVk() {
  let catalog;
  try {
    catalog = await fetchVkCatalog();
  } catch (err) {
    console.error('VK sync: ошибка синхронизации, каталог не изменён:', err.message);
    return false;
  }
  if (!catalog) return false;

  fs.mkdirSync(path.dirname(ITEMS_FILE), { recursive: true });
  fs.writeFileSync(ITEMS_FILE, JSON.stringify(catalog, null, 2), 'utf-8');
  console.log(`VK sync: обновлено, товаров — ${catalog.products.length}`);
  return true;
}

async function syncLoop(intervalMinutes) {
  for (;;) {
    await syncCatalogFromVk();
    await new Promise((resolve) => setTimeout(resolve, Math.max(intervalMinutes, 1) * 60 * 1000));
  }
}

module.exports = { fetchVkCatalog, syncCatalogFromVk, syncLoop };
