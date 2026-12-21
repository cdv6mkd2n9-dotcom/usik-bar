// Сервер «Бара Усиков» для Cloudflare Workers.
// Нужны: KV-привязка BOOKINGS, секреты BOT_TOKEN и CHAT_ID, переменная SITE (адрес сайта, для CORS).
const OPEN = 10, CLOSE = 18, FIRST = "2026-12-26", LAST = "2027-01-08";
const clean = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

function nice(day) {
  const [y, m, d] = day.split("-").map(Number);
  const wd = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const mon = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"][m - 1];
  return `${d} ${mon}, ${wd}`;
}

export default {
  async fetch(request, env) {
    const cors = {
      "access-control-allow-origin": env.SITE || "*",
      "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
      "access-control-allow-headers": "content-type",
    };
    const json = (data, status = 200) => new Response(JSON.stringify(data), {
      status, headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
    const tell = text => env.BOT_TOKEN && env.CHAT_ID && fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: env.CHAT_ID, text }),
    }).catch(() => {});
    const all = async () => (await env.BOOKINGS.get("bookings", "json")) || [];

    const { pathname } = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    if (pathname === "/api/slots" && request.method === "GET") {
      return json((await all()).map(({ token, ...b }) => b));
    }

    if (pathname === "/api/book" && request.method === "POST") {
      let b; try { b = await request.json(); } catch { return json({ error: "Неверный запрос" }, 400); }
      const day = clean(b.day, 10), start = Number(b.start), dur = Number(b.dur);
      const name = clean(b.name, 40), guests = clean(b.guests, 2), drink = clean(b.drink, 60);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < FIRST || day > LAST) return json({ error: "Такого дня нет в календаре" }, 400);
      if (![1, 2, 3].includes(dur) || !Number.isInteger(start) || start < OPEN || start + dur > CLOSE) return json({ error: "Выберите время с 10:00 до 18:00" }, 400);
      if (!name) return json({ error: "Напишите, пожалуйста, имя" }, 400);
      const list = await all();
      if (list.some(x => x.day === day && start < x.start + x.dur && x.start < start + dur)) return json({ error: "Это время только что заняли — выберите другое" }, 409);
      const id = crypto.randomUUID().slice(0, 8), token = crypto.randomUUID();
      list.push({ id, token, day, start, dur, name, guests, drink, at: Date.now() });
      await env.BOOKINGS.put("bookings", JSON.stringify(list));
      await tell(`🥂 Новая запись в Бар Усиков\n📅 ${nice(day)}, ${start}:00–${start + dur}:00\n👤 ${name}, ${guests} чел.\n☕ Первым: ${drink}`);
      return json({ id, token });
    }

    if (pathname === "/api/book" && request.method === "DELETE") {
      let b; try { b = await request.json(); } catch { return json({ error: "Неверный запрос" }, 400); }
      const list = await all();
      const x = list.find(y => y.id === b.id && y.token === b.token);
      if (!x) return json({ error: "Запись не найдена" }, 404);
      await env.BOOKINGS.put("bookings", JSON.stringify(list.filter(y => y !== x)));
      await tell(`❌ Отмена: ${x.name}, ${nice(x.day)}, ${x.start}:00–${x.start + x.dur}:00`);
      return json({ ok: true });
    }
    return json({ error: "Не найдено" }, 404);
  },
};
