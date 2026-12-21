import { OPEN, CLOSE, FIRST, LAST, all, json, tell, nice } from "./_lib.js";

const clean = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

// Новая запись: проверяем, сохраняем, пишем в Telegram
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "Неверный запрос" }, 400); }
  const day = clean(b.day, 10), start = Number(b.start), dur = Number(b.dur);
  const name = clean(b.name, 40), guests = clean(b.guests, 2), drink = clean(b.drink, 60);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < FIRST || day > LAST) return json({ error: "Такого дня нет в календаре" }, 400);
  if (![1, 2, 3].includes(dur) || !Number.isInteger(start) || start < OPEN || start + dur > CLOSE) return json({ error: "Выберите время с 10:00 до 18:00" }, 400);
  if (!name) return json({ error: "Напишите, пожалуйста, имя" }, 400);

  const list = await all(env);
  const clash = list.some(x => x.day === day && start < x.start + x.dur && x.start < start + dur);
  if (clash) return json({ error: "Это время только что заняли — выберите другое" }, 409);

  const id = crypto.randomUUID().slice(0, 8), token = crypto.randomUUID();
  list.push({ id, token, day, start, dur, name, guests, drink, at: Date.now() });
  await env.BOOKINGS.put("bookings", JSON.stringify(list));

  await tell(env, `🥂 Новая запись в Бар Усиков\n📅 ${nice(day)}, ${start}:00–${start + dur}:00\n👤 ${name}, ${guests} чел.\n☕ Первым: ${drink}`);
  return json({ id, token });
}

// Отмена своей записи (по токену, который хранится у гостя в браузере)
export async function onRequestDelete({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "Неверный запрос" }, 400); }
  const list = await all(env);
  const x = list.find(y => y.id === b.id && y.token === b.token);
  if (!x) return json({ error: "Запись не найдена" }, 404);
  await env.BOOKINGS.put("bookings", JSON.stringify(list.filter(y => y !== x)));
  await tell(env, `❌ Отмена: ${x.name}, ${nice(x.day)}, ${x.start}:00–${x.start + x.dur}:00`);
  return json({ ok: true });
}
