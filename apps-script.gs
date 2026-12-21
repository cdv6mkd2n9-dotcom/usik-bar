// Бар Усиков — хранилище записей в Google Таблице.
// Расширения → Apps Script → вставить этот код → Развернуть → Новое развертывание → Веб-приложение,
// «Выполнять от имени: меня», «Доступ: все».
const SHEET = "Записи", FIRST = "2026-12-24", LAST = "2027-01-06", OPEN = 10, CLOSE = 18;
// Необязательно: бот Telegram. Впишите токен от @BotFather и свой chat id (от @userinfobot).
const TG_TOKEN = "", TG_CHAT = "";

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
function tell_(text) {
  if (!TG_TOKEN || !TG_CHAT) return;
  try { UrlFetchApp.fetch("https://api.telegram.org/bot" + TG_TOKEN + "/sendMessage",
    { method: "post", contentType: "application/json", payload: JSON.stringify({ chat_id: TG_CHAT, text }), muteHttpExceptions: true }); } catch (e) {}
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
