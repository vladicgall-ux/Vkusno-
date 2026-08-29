const fs = require('fs');
const { ITEMS_FILE } = require('./config');

function loadCatalog() {
  const raw = fs.readFileSync(ITEMS_FILE, 'utf-8');
  return JSON.parse(raw);
}

function findProduct(catalog, productId) {
  return catalog.products.find((p) => p.id === productId) || null;
}

module.exports = { loadCatalog, findProduct };
