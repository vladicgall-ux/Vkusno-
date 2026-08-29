const express = require('express');
const { PUBLIC_DIR, ADMIN_CHAT_ID, BOT_TOKEN } = require('./config');
const { loadCatalog, findProduct } = require('./catalog');
const { validateInitData } = require('./telegramAuth');
const { sendMessage } = require('./telegramApi');

function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/api/catalog', (req, res) => {
    res.json(loadCatalog());
  });

  app.post('/api/order', async (req, res) => {
    const { initData, items, customer } = req.body || {};

    const auth = validateInitData(initData, BOT_TOKEN);
    if (!auth) {
      return res.status(401).json({ detail: 'Invalid Telegram initData' });
    }

    const user = auth.user;
    if (!user || typeof user !== 'object' || !('id' in user)) {
      return res.status(401).json({ detail: 'Missing Telegram user' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ detail: 'Empty cart' });
    }
    if (!customer || !customer.name || !customer.phone || !customer.delivery_type) {
      return res.status(400).json({ detail: 'Invalid customer data' });
    }

    const catalog = loadCatalog();
    const lines = [];
    let total = 0;

    for (const entry of items) {
      const qty = Number(entry.qty);
      if (!qty || qty <= 0) continue;
      const product = findProduct(catalog, entry.id);
      if (!product) {
        return res.status(400).json({ detail: `Unknown product: ${entry.id}` });
      }
      const lineTotal = product.price * qty;
      total += lineTotal;
      lines.push(`— ${product.name} × ${qty} = ${lineTotal} ₽`);
    }

    if (lines.length === 0) {
      return res.status(400).json({ detail: 'Empty cart' });
    }

    const deliveryLine =
      customer.delivery_type === 'delivery' ? `Доставка: ${customer.address || ''}` : 'Самовывоз';
    const customerLines = [`Имя: ${customer.name}`, `Телефон: ${customer.phone}`, deliveryLine];
    if (customer.comment) {
      customerLines.push(`Комментарий: ${customer.comment}`);
    }

    const receipt = `${lines.join('\n')}\n\nИтого: ${total} ₽`;
    const customerBlock = customerLines.join('\n');

    await sendMessage(
      user.id,
      `Спасибо за заказ! Мы получили его и скоро свяжемся с вами.\n\n${receipt}\n\n${customerBlock}`
    );

    if (ADMIN_CHAT_ID) {
      const username = user.username ? `@${user.username}` : user.first_name || '';
      await sendMessage(
        ADMIN_CHAT_ID,
        `🆕 Новый заказ от ${username} (id ${user.id})\n\n${customerBlock}\n\n${receipt}`
      );
    }

    res.json({ ok: true, total });
  });

  app.use(express.static(PUBLIC_DIR));

  return app;
}

module.exports = { createApp };
