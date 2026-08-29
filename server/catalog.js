const fs = require('fs');
const path = require('path');
const { ITEMS_FILE } = require('./config');
const DEFAULT_CATALOG = require('./defaultCatalog');

function loadCatalog() {
  try {
    const raw = fs.readFileSync(ITEMS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    console.warn(`catalog: ${ITEMS_FILE} не найден, создаю каталог по умолчанию`);
    fs.mkdirSync(path.dirname(ITEMS_FILE), { recursive: true });
    fs.writeFileSync(ITEMS_FILE, JSON.stringify(DEFAULT_CATALOG, null, 2), 'utf-8');
    return DEFAULT_CATALOG;
  }
}

function findProduct(catalog, productId) {
  return catalog.products.find((p) => p.id === productId) || null;
}

module.exports = { loadCatalog, findProduct };
