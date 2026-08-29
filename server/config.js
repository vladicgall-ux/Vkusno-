require('dotenv').config();
const path = require('path');

const BASE_DIR = path.resolve(__dirname, '..');

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Отсутствует обязательная переменная окружения: ${name}`);
  }
  return value;
}

module.exports = {
  BASE_DIR,
  PUBLIC_DIR: path.join(BASE_DIR, 'public'),
  ITEMS_FILE: path.join(BASE_DIR, 'data', 'items.json'),
  BOT_TOKEN: requireEnv('BOT_TOKEN'),
  WEBAPP_URL: requireEnv('WEBAPP_URL'),
  ADMIN_CHAT_ID: process.env.ADMIN_CHAT_ID || '',
  PORT: parseInt(process.env.PORT || '8000', 10),
  VK_TOKEN: process.env.VK_TOKEN || '',
  VK_GROUP: process.env.VK_GROUP || 'vkusnoedem',
  VK_API_VERSION: process.env.VK_API_VERSION || '5.199',
  VK_SYNC_INTERVAL_MINUTES: parseInt(process.env.VK_SYNC_INTERVAL_MINUTES || '60', 10),
};
