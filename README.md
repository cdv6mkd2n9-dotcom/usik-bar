# Бар Усиков 🥂

Сайт домашнего бара на новогодние каникулы (26.12.2026 – 08.01.2027): меню напитков и запись в гости с 10:00 до 18:00 на 1, 2 или 3 часа.

## Как это устроено

- `index.html`, `family.jpg`: сам сайт, его показывает GitHub Pages.
- `worker/worker.js`: сервер для бота на Cloudflare Workers (бесплатно). Он хранит записи и присылает их в Telegram.

Пока в `index.html` строка `const API=""` пустая, запись идёт через кнопку, которая открывает Telegram с готовым сообщением для @ValeryAre.

## Включить GitHub Pages

Settings → Pages → Source: **Deploy from a branch**, ветка `main`, папка `/ (root)`. Через минуту сайт появится по адресу https://cdv6mkd2n9-dotcom.github.io/usik-bar/.

## Включить бота (сервер)

1. В Telegram откройте **@BotFather** → `/newbot`. Сохраните токен. Откройте своего бота и нажмите **Start**.
2. Узнайте свой chat id у **@userinfobot**.
3. На **dash.cloudflare.com**:
   - Storage & Databases → KV → Create: `usiki-bookings`.
   - Workers & Pages → Create → Worker. Вставьте код из `worker/worker.js` → Deploy.
   - В воркере: Settings → Variables and Secrets: `BOT_TOKEN` (Secret), `CHAT_ID`, `SITE` = `https://cdv6mkd2n9-dotcom.github.io`.
   - Settings → Bindings → KV namespace: имя `BOOKINGS`, namespace `usiki-bookings`.
4. Скопируйте адрес воркера (вида `https://usiki.<имя>.workers.dev`) и впишите его в `index.html`: `const API="https://usiki.<имя>.workers.dev";`

После этого записи приходят от бота сами, а занятые часы видят все гости.

## Свой домен

Купите домен (например `usiki.bar`, если свободен) и укажите его в Settings → Pages → Custom domain. Потом поменяйте `SITE` в воркере на этот адрес.
