export const OPEN = 10, CLOSE = 18;
export const FIRST = "2026-12-24", LAST = "2027-01-06";
export async function all(env) {
  return (await env.BOOKINGS.get("bookings", "json")) || [];
}
export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
export async function tell(env, text) {
  if (!env.BOT_TOKEN || !env.CHAT_ID) return;
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: env.CHAT_ID, text }),
  }).catch(() => {});
}
export function nice(day) {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"][dt.getUTCDay()];
  const mon = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"][m - 1];
  return `${d} ${mon}, ${wd}`;
}
