const { WEBAPP_URL } = require('./config');
const { loadCatalog } = require('./catalog');
const { sendMessage, setChatMenuButton, getUpdates } = require('./telegramApi');

async function handleStart(chatId) {
  const catalog = loadCatalog();
  const brand = catalog.brand.name;
  const text =
    `Добро пожаловать в «${brand}»!\n` +
    'Выбирайте блюда в каталоге и оформляйте заказ прямо в приложении — ' +
    'мы пришлём чек и свяжемся с вами для подтверждения.';
  const replyMarkup = {
    inline_keyboard: [[{ text: '🍽 Открыть меню', web_app: { url: WEBAPP_URL } }]],
  };
  await sendMessage(chatId, text, replyMarkup);
}

async function pollUpdates() {
  let offset = 0;
  for (;;) {
    try {
      const updates = await getUpdates(offset, 30);
      for (const update of updates) {
        offset = update.update_id + 1;
        const message = update.message;
        if (!message) continue;
        if (message.text && message.text.startsWith('/start')) {
          await handleStart(message.chat.id);
        } else if (message.contact) {
          // Пользователь поделился номером через Telegram.WebApp.requestContact
          await sendMessage(message.chat.id, 'Спасибо, номер получен ✅');
        }
      }
    } catch (err) {
      console.error('Ошибка polling Telegram:', err.message);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

async function setupMenuButton() {
  try {
    await setChatMenuButton(WEBAPP_URL);
  } catch (err) {
    console.error('Не удалось установить кнопку меню:', err.message);
  }
}

module.exports = { pollUpdates, setupMenuButton, handleStart };
