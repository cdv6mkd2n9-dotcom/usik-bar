# Бар Усиков 🥂

Сайт домашнего бара на новогодние каникулы (24.12.2026 – 06.01.2027): меню напитков и запись в гости с 10:00 до 18:00 на 1, 2 или 3 часа.

## Как это устроено

- `index.html`, `family.jpg`, `sugarplum.mp3`: сам сайт.
- `functions/api/`: сервер. Он сохраняет записи, показывает занятые часы и присылает каждую запись боту в Telegram. Работает на Cloudflare Pages.

Сайт сам понимает, где он открыт:
- **на GitHub Pages** (без сервера) запись идёт через кнопку, которая открывает Telegram с готовым сообщением, и ничего не сохраняется;
- **на Cloudflare Pages** записи сохраняются, видны всем гостям и приходят от бота.

## Запуск на Cloudflare Pages (адрес usik-bar.pages.dev)

1. **Бот.** В Telegram откройте @BotFather → `/newbot`, сохраните токен. Откройте своего бота и нажмите **Start**. Свой chat id узнайте у @userinfobot.
2. **dash.cloudflare.com** → Storage & Databases → **KV** → Create: `usiki-bookings`.
3. **Workers & Pages → Create → Pages → Connect to Git** → GitHub → репозиторий `usik-bar`.
   Project name: `usik-bar`. Framework: None. Build command: пусто. Output directory: `/`. **Save and Deploy**.
4. В проекте: **Settings → Variables and Secrets**: `BOT_TOKEN` (Secret) и `CHAT_ID`.
   **Settings → Bindings → KV namespace**: имя `BOOKINGS`, namespace `usiki-bookings`.
5. **Deployments → Retry deployment.**

Сайт будет работать по адресу **https://usik-bar.pages.dev**. Каждое изменение в репозитории автоматически попадает на сайт.
