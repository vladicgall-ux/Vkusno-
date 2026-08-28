# Вкусно едем — Telegram Mini App

Каталог товаров с корзиной для Telegram-бота (Telegram Web App).

Статус: **черновик**. Баннер бренда и фото товаров сейчас — плейсхолдеры,
их нужно заменить на реальные фото из группы ВК https://vk.ru/vkusnoedem
(в этой сессии доступ к vk.ru заблокирован сетевым прокси).

## Структура

- `webapp/` — статичное мини-приложение (HTML/CSS/JS), открывается внутри Telegram.
  - `index.html` — разметка страницы (баннер, категории, товары, корзина).
  - `css/style.css` — стили, подстраиваются под тему Telegram.
  - `js/products.js` — каталог товаров (**замените на реальные данные**).
  - `js/app.js` — логика корзины и интеграция с Telegram WebApp SDK.
  - `img/banner.svg` — баннер-плейсхолдер (**замените на баннер бренда**).
  - `img/products/placeholder.svg` — плейсхолдер фото товара (**замените на реальные фото**).
- `bot/` — Telegram-бот на aiogram 3, открывает мини-приложение и принимает заказы.
  - `bot.py` — код бота.
  - `requirements.txt` — зависимости.

## Как заменить фото и товары

1. Положите реальные фото в `webapp/img/` (баннер) и `webapp/img/products/` (товары),
   либо укажите прямые HTTPS-ссылки на фото.
2. Откройте `webapp/js/products.js` и замените:
   - `brand.banner` — путь/ссылку на баннер бренда;
   - у каждого товара `name`, `description`, `price`, `photo`, `category`.
3. При необходимости отредактируйте список категорий в `categories`.

## Как запустить

### 1. Разместить webapp по HTTPS

Telegram Mini App обязательно требует HTTPS. Проще всего — бесплатный статичный
хостинг: GitHub Pages, Netlify, Vercel, Cloudflare Pages. Разместите содержимое
папки `webapp/` и получите ссылку вида `https://<ваш-домен>/index.html`.

### 2. Настроить и запустить бота

```bash
cd bot
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

export BOT_TOKEN="токен от @BotFather"
export WEBAPP_URL="https://<ваш-домен>/index.html"
export ADMIN_CHAT_ID="chat_id, куда слать уведомления о заказах"  # опционально

python bot.py
```

Бот отправляет кнопку «Открыть каталог» (web_app), пользователь выбирает товары,
жмёт «Оформить заказ» — данные заказа (список товаров и сумма) уходят боту
через `Telegram.WebApp.sendData`, бот подтверждает заказ пользователю и
(опционально) пересылает его в чат администратора.
