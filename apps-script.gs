// Бар Усиков — хранилище записей в Google Таблице.
// Расширения → Apps Script → вставить этот код → Развернуть → Новое развертывание → Веб-приложение,
// «Выполнять от имени: меня», «Доступ: все».
const SHEET = "Записи", FIRST = "2026-12-24", LAST = "2027-01-06", OPEN = 10, CLOSE = 18;
// Telegram: токен бота хранится в «Свойствах скрипта» (Настройки проекта → Свойства скрипта → TG_TOKEN).
// Получатели — все, кто нажал Start в боте (список виден на листе «Telegram»).
const PROPS = PropertiesService.getScriptProperties();

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(SHEET);
  if (!s) {
    s = ss.insertSheet(SHEET);
    s.appendRow(["День", "Время", "Имя", "Гостей", "Первый напиток", "Записался", "id", "токен"]);
    s.setFrozenRows(1);
    s.getRange("A:B").setNumberFormat("@");
  }
  return s;
}
function day_(v) {
  return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd") : String(v);
}
function all_() {
  const v = sheet_().getDataRange().getValues(); v.shift();
  return v.filter(r => r[6]).map((r, i) => {
    const [a, b] = String(r[1]).split("–").map(x => parseInt(x, 10));
    return { row: i + 2, id: String(r[6]), token: String(r[7]), day: day_(r[0]), start: a, dur: b - a,
             name: String(r[2]), guests: String(r[3]), drink: String(r[4]) };
  });
}
function out_(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }
function nice_(day) {
  const [y, m, d] = day.split("-").map(Number);
  const wd = ["вс","пн","вт","ср","чт","пт","сб"][new Date(y, m - 1, d).getDay()];
  return d + " " + ["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"][m - 1] + ", " + wd;
}
function tg_(method, payload) {
  const token = PROPS.getProperty("TG_TOKEN");
  if (!token) return null;
  const r = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/" + method,
    { method: "post", contentType: "application/json", payload: JSON.stringify(payload || {}), muteHttpExceptions: true });
  try { return JSON.parse(r.getContentText()); } catch (e) { return null; }
}
// Собирает тех, кто нажал Start в боте, и записывает на лист «Telegram»
function chats_() {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName("Telegram");
  if (!s) { s = ss.insertSheet("Telegram"); s.appendRow(["chat id", "Имя в Telegram", "Получает сводки (да/нет)"]); s.setFrozenRows(1); }
  const rows = s.getDataRange().getValues().slice(1);
  const known = rows.map(r => String(r[0]));
  const up = tg_("getUpdates", { allowed_updates: ["message"] });
  if (up && up.ok) up.result.forEach(u => {
    const ch = u.message && u.message.chat;
    if (ch && ch.type === "private" && known.indexOf(String(ch.id)) < 0) {
      known.push(String(ch.id));
      s.appendRow([String(ch.id), [ch.first_name, ch.last_name, ch.username ? "@" + ch.username : ""].filter(Boolean).join(" "), "да"]);
      tg_("sendMessage", { chat_id: ch.id, text: "Привет! Теперь сюда будут приходить записи в Бар Усиков 🥂" });
    }
  });
  return s.getDataRange().getValues().slice(1).filter(r => String(r[2]).toLowerCase().indexOf("да") === 0).map(r => String(r[0]));
}
function tell_(text) {
  try { chats_().forEach(id => tg_("sendMessage", { chat_id: id, text })); } catch (e) {}
}
// Сводка: кто придёт сегодня, завтра и дальше
function digest() {
  const tz = Session.getScriptTimeZone();
  const today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  const tom = Utilities.formatDate(new Date(Date.now() + 864e5), tz, "yyyy-MM-dd");
  const list = all_().filter(x => x.day >= today).sort((a, b) => (a.day + String(a.start).padStart(2, "0")).localeCompare(b.day + String(b.start).padStart(2, "0")));
  const line = x => "• " + x.start + ":00–" + (x.start + x.dur) + ":00 — " + x.name + ", " + x.guests + " чел., " + x.drink;
  const part = (title, arr) => title + "\n" + (arr.length ? arr.map(line).join("\n") : "— пока никого");
  let msg = "🥂 Бар Усиков — сводка\n\n" + part("📅 Сегодня, " + nice_(today) + ":", list.filter(x => x.day === today));
  if (tom <= LAST) msg += "\n\n" + part("📅 Завтра, " + nice_(tom) + ":", list.filter(x => x.day === tom));
  const later = list.filter(x => x.day > tom);
  if (later.length) msg += "\n\n🗓 Дальше:\n" + later.map(x => nice_(x.day) + " " + line(x).slice(2)).join("\n");
  msg += "\n\nВсего впереди записей: " + list.length;
  tell_(msg);
}
// Запустить один раз: сводка каждый день в 9:00 и 19:00
function setup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "digest").forEach(t => ScriptApp.deleteTrigger(t));
  [9, 19].forEach(h => ScriptApp.newTrigger("digest").timeBased().everyDays(1).atHour(h).nearMinute(0).create());
  chats_();
}
const clean_ = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);

function doGet() {
  return out_(all_().map(({ row, token, ...b }) => b));
}

function doPost(e) {
  let b; try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ error: "Неверный запрос" }); }
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (b.a === "cancel") {
      const x = all_().find(y => y.id === String(b.id) && y.token === String(b.token));
      if (!x) return out_({ error: "Запись не найдена" });
      sheet_().deleteRow(x.row);
      tell_("❌ Отмена: " + x.name + ", " + nice_(x.day) + ", " + x.start + ":00–" + (x.start + x.dur) + ":00");
      return out_({ ok: true });
    }
    const day = clean_(b.day, 10), start = Number(b.start), dur = Number(b.dur);
    const name = clean_(b.name, 40), guests = clean_(b.guests, 2), drink = clean_(b.drink, 60);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < FIRST || day > LAST) return out_({ error: "Такого дня нет в календаре" });
    if ([1, 2, 3].indexOf(dur) < 0 || start !== Math.floor(start) || start < OPEN || start + dur > CLOSE) return out_({ error: "Выберите время с 10:00 до 18:00" });
    if (!name) return out_({ error: "Напишите, пожалуйста, имя" });
    if (all_().some(x => x.day === day && start < x.start + x.dur && x.start < start + dur)) return out_({ error: "Это время только что заняли — выберите другое" });
    const id = Utilities.getUuid().slice(0, 8), token = Utilities.getUuid();
    sheet_().appendRow([day, start + ":00–" + (start + dur) + ":00", name, guests, drink, new Date(), id, token]);
    tell_("🥂 Новая запись в Бар Усиков\n📅 " + nice_(day) + ", " + start + ":00–" + (start + dur) + ":00\n👤 " + name + ", " + guests + " чел.\n☕ Первым: " + drink);
    return out_({ id, token });
  } finally { lock.releaseLock(); }
}
