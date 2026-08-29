const { BOT_TOKEN } = require('./config');

const API_BASE = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function callTelegram(method, payload) {
  const res = await fetch(`${API_BASE}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {}),
  });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(`Telegram API ${method}: ${data.description || 'unknown error'}`);
  }
  return data.result;
}

function sendMessage(chatId, text, replyMarkup) {
  const payload = { chat_id: chatId, text };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return callTelegram('sendMessage', payload);
}

function setChatMenuButton(webAppUrl) {
  return callTelegram('setChatMenuButton', {
    menu_button: {
      type: 'web_app',
      text: 'Меню',
      web_app: { url: webAppUrl },
    },
  });
}

function getUpdates(offset, timeoutSeconds) {
  return callTelegram('getUpdates', { offset, timeout: timeoutSeconds });
}

module.exports = { callTelegram, sendMessage, setChatMenuButton, getUpdates };
