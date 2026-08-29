const { createApp } = require('./server/httpServer');
const { pollUpdates, setupMenuButton } = require('./server/bot');
const { syncLoop } = require('./server/vkSync');
const { PORT, VK_SYNC_INTERVAL_MINUTES } = require('./server/config');

async function main() {
  await setupMenuButton();

  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Сервер запущен на порту ${PORT}`);
  });

  pollUpdates();
  syncLoop(VK_SYNC_INTERVAL_MINUTES);
}

main().catch((err) => {
  console.error('Фатальная ошибка при запуске:', err);
  process.exit(1);
});
