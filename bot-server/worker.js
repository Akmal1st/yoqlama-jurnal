/* Umumiy Telegram bot serveri (Cloudflare Worker + D1) — Akmal, 2026-11-06.
   Hamma o'qituvchilar bitta botdan foydalanadi. Bot tokeni faqat shu serverda (Cloudflare «Secrets») turadi.
   Ilova (docs/tg-umumiy.js) bitta tugma bilan ulanadi:
     1) ilova tasodifiy t yaratadi va  GET /go/<t>  ni ochadi → server t ni yozib, t.me/<bot>?start=<t> ga yo'naltiradi;
     2) o'qituvchi Telegram'da «Boshlash» bosadi → bot /start <t> oladi → o'qituvchi ulanadi, unga shaxsiy kalit yaratiladi;
     3) ilova  GET /link/<t>  ni so'rab turadi va kalitni bir marta oladi.
   So'ng ilova Bot API so'rovlarini  POST /api/<method>  ga yuboradi (forma maydoni _k = kalit). Server kalitni tekshiradi,
   chat_id faqat o'qituvchining o'z chati yoki u botni qo'shgan guruh bo'lishiga ruxsat beradi va so'rovni Telegram'ga uzatadi.
   Zaxira, rasm va PDF serverda saqlanmaydi. D1 da faqat: o'qituvchilar (Telegram ID, ism), kalitlarning SHA-256 izi, guruhlar.
   Sozlash: bot-server/README.md.  Muhit: BOT_TOKEN, ADMIN_IDS ("123,456"), SETUP_SECRET (secret), DB (D1 bog'lanishi). */

const API = "https://api.telegram.org";
const APP_URL = "https://akmal1st.github.io/yoqlama-jurnal/";
const LINK_TTL = 30 * 60;   // soniya: /go dan keyin «Boshlash» uchun vaqt (xabar yuborilgan vaqti bo'yicha)
const T_RE = /^[A-Za-z0-9_-]{16,64}$/;
// ilova chaqira oladigan Bot API usullari; «own» — faqat o'z chatiga (guruhga emas)
const METHODS = {sendMessage: 0, sendPhoto: 0, sendDocument: 0, pinChatMessage: 0, unpinChatMessage: 0, deleteMessage: 0,
  deleteMessages: "own", editMessageReplyMarkup: "own", getChat: "own", getMe: "none", myGroups: "none", backupFile: "none", whoAmI: "none", proAsk: "none"};
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT, uname TEXT, st TEXT NOT NULL, at INTEGER)",
  "CREATE TABLE IF NOT EXISTS keys (h TEXT PRIMARY KEY, uid INTEGER NOT NULL, dev TEXT, at INTEGER)",
  "CREATE TABLE IF NOT EXISTS links (t TEXT PRIMARY KEY, uid INTEGER, k TEXT, st TEXT NOT NULL, dev TEXT, at INTEGER)",
  "CREATE TABLE IF NOT EXISTS groups (id INTEGER NOT NULL, uid INTEGER NOT NULL, title TEXT, PRIMARY KEY (id, uid))",
  "CREATE TABLE IF NOT EXISTS pro (uid INTEGER PRIMARY KEY, till INTEGER, askk INTEGER, askat INTEGER)",
  "CREATE TABLE IF NOT EXISTS cfg (k TEXT PRIMARY KEY, v TEXT)",
];

const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type"};
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: Object.assign({"Content-Type": "application/json; charset=utf-8"}, CORS)});
const fail = (code, description) => json({ok: false, error_code: code, description}, code);
const now = () => Math.floor(Date.now() / 1000);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>]/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;"})[c]);
const admins = (env) => String(env.ADMIN_IDS || "").split(/[\s,;]+/).filter(Boolean).map(Number);
const isAdmin = (env, id) => admins(env).includes(Number(id));
async function sha(t) { const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))); return [...b].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function rnd(n = 24) { const b = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
const fullName = (u) => [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || String(u.id);

async function tg(env, method, params) {
  const r = await fetch(`${API}/bot${env.BOT_TOKEN}/${method}`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(params || {})});
  const j = await r.json().catch(() => ({}));
  if (!j.ok) console.warn("telegram", method, j.description);
  return j;
}
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
async function cfgGet(env, k, def) { const r = await one(env, "SELECT v FROM cfg WHERE k = ?", k); return r ? r.v : def; }
const cfgSet = (env, k, v) => run(env, "INSERT INTO cfg (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", k, String(v));
const manual = async (env) => (await cfgGet(env, "manual", "0")) === "1";

/* ───────── sozlash: jadvallar, webhook, buyruqlar ───────── */
async function setup(req, env) {
  const u = new URL(req.url);
  if (!env.SETUP_SECRET || u.searchParams.get("s") !== env.SETUP_SECRET) return fail(403, "s= noto'g'ri");
  for (const q of SCHEMA) await env.DB.prepare(q).run();
  const me = await tg(env, "getMe");
  if (!me.ok) return fail(500, "BOT_TOKEN noto'g'ri: " + (me.description || ""));
  await cfgSet(env, "bot", me.result.username);
  const wh = await tg(env, "setWebhook", {url: `${u.origin}/tg`, secret_token: await sha("wh" + env.SETUP_SECRET).then((h) => h.slice(0, 48)),
    allowed_updates: ["message", "callback_query", "my_chat_member"], drop_pending_updates: true});
  await tg(env, "setMyCommands", {commands: [{command: "start", description: "Ilovani ulash"}, {command: "holat", description: "Ulanish holati"}]});
  await tg(env, "setChatMenuButton", {menu_button: {type: "web_app", text: "Jurnal", web_app: {url: APP_URL}}});   // Telegram Mini App
  return json({ok: !!wh.ok, bot: me.result.username, webhook: wh.description || "ok", admins: admins(env)});
}

/* ───────── ilova uchun ───────── */
// 1-qadam: ilova /go/<t> ni ochadi — t yoziladi va Telegram'ga yo'naltiriladi
async function goLink(env, t, req) {
  if (!T_RE.test(t)) return fail(400, "havola noto'g'ri");
  const dev = (new URL(req.url).searchParams.get("d") || "").slice(0, 60);
  await run(env, "DELETE FROM links WHERE at < ?", now() - 86400);
  await run(env, "INSERT OR IGNORE INTO links (t, st, dev, at) VALUES (?, 'new', ?, ?)", t, dev, now());
  const bot = await cfgGet(env, "bot", "");
  return Response.redirect(`https://t.me/${bot}?start=${t}`, 302);
}
// 3-qadam: ilova holatni so'raydi; kalit bir marta beriladi va havola o'chiriladi
async function pollLink(env, t) {
  if (!T_RE.test(t)) return fail(400, "havola noto'g'ri");
  const l = await one(env, "SELECT * FROM links WHERE t = ?", t);
  if (!l || now() - l.at > LINK_TTL + 600) return json({ok: true, st: "none"});
  if (l.st !== "ok") return json({ok: true, st: l.st});
  const u = await one(env, "SELECT * FROM users WHERE id = ?", l.uid);
  await run(env, "DELETE FROM links WHERE t = ?", t);
  return json({ok: true, st: "ok", key: l.k, chat: l.uid, name: u ? u.name : "", bot: await cfgGet(env, "bot", ""), adm: isAdmin(env, l.uid), pro: proOf(env, await proRow(env, {id: l.uid})).pro});
}
async function issueKey(env, uid, dev) {
  const k = rnd(32);
  await run(env, "INSERT INTO keys (h, uid, dev, at) VALUES (?, ?, ?, ?)", await sha(k), uid, dev || "", now());
  return k;
}

/* Telegram Mini App (Akmal, 2026-12-26): Telegram bergan initData imzosi bot tokeni bilan tekshiriladi, to'g'ri bo'lsa
   «Boshlash»siz shaxsiy kalit beriladi. gas/Code.gs dagi mini_ bilan bir xil. */
const INIT_TTL = 24 * 3600;
async function hmac(key, msg) {
  const enc = (x) => (typeof x === "string" ? new TextEncoder().encode(x) : x);
  const k = await crypto.subtle.importKey("raw", enc(key), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc(msg)));
}
async function initUser(env, d) {
  const f = new URLSearchParams(d), hash = f.get("hash"); f.delete("hash");
  if (!hash || !env.BOT_TOKEN) return null;
  const str = [...f.keys()].sort().map((k) => `${k}=${f.get(k)}`).join("\n");
  const sig = [...await hmac(await hmac("WebAppData", env.BOT_TOKEN), str)].map((x) => x.toString(16).padStart(2, "0")).join("");
  if (sig !== hash || !(now() - Number(f.get("auth_date")) < INIT_TTL)) return null;
  const u = JSON.parse(f.get("user") || "null");
  return u && u.id && !u.is_bot ? u : null;
}
async function mini(req, env) {
  const b = await req.json().catch(() => ({})), from = await initUser(env, String(b.d || "")).catch(() => null);
  if (!from) return fail(401, "Telegram ma'lumoti eskirgan. Jurnalni yopib, botdan qayta oching");
  const uid = from.id, old = await one(env, "SELECT * FROM users WHERE id = ?", uid), dev = String(b.dev || "").slice(0, 60);
  if (old && old.st === "blocked") return fail(403, "Admin sizni bloklagan");
  const ok = (old && old.st === "ok") || isAdmin(env, uid) || !(await manual(env)), u = {id: uid, name: fullName(from), uname: from.username || ""};
  await run(env, "INSERT INTO users (id, name, uname, st, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, uname = excluded.uname, st = excluded.st", uid, u.name, u.uname, ok ? "ok" : "wait", now());
  if (!old && !isAdmin(env, uid)) await toAdmins(env, `${ok ? "🆕 Yangi o'qituvchi ulandi" : "🆕 <b>Yangi o'qituvchi</b>"}\n${who(u, dev)}`, {inline_keyboard: [ok ? [{text: "🚫 Bloklash", callback_data: `bl:${uid}`}]
    : [{text: "✅ Tasdiqlash", callback_data: `ok:${uid}`}, {text: "❌ Rad etish", callback_data: `no:${uid}`}]]});
  if (!ok) return json({ok: true, st: "wait"});
  return json({ok: true, st: "ok", key: await issueKey(env, uid, dev), chat: uid, name: u.name, bot: await cfgGet(env, "bot", ""), adm: isAdmin(env, uid), pro: proOf(env, await proRow(env, {id: uid})).pro});
}

// Bot API so'rovini o'qituvchi nomidan uzatish
async function relay(req, env, method) {
  if (!(method in METHODS)) return fail(403, `«${method}» usuliga ruxsat yo'q`);
  let fd;
  try { fd = await req.formData(); } catch (e) { return fail(400, "so'rov formasi o'qilmadi"); }
  const k = fd.get("_k"); fd.delete("_k");
  if (!k) return fail(401, "Kalit yo'q — ilovada Telegram'ni qayta ulang");
  const u = await one(env, "SELECT users.* FROM keys JOIN users ON users.id = keys.uid WHERE keys.h = ?", await sha(String(k)));
  if (!u) return fail(401, "Ulanish bekor qilingan — ilovada Telegram'ni qayta ulang");
  if (u.st === "blocked") return fail(403, "Admin sizni bloklagan");
  if (u.st !== "ok") return fail(403, "Admin tasdig'i kutilmoqda");
  const kind = METHODS[method];
  if (method === "whoAmI") return json({ok: true, result: proOf(env, await proRow(env, u))});
  if (method === "proAsk") return json(await proAsk(env, u, fd.get("term")));
  if (method === "myGroups") return json({ok: true, result: (await all(env, "SELECT id, title FROM groups WHERE uid = ? ORDER BY title", u.id))});
  if (method === "backupFile") return json(await backupFile(env, u, String(fd.get("file_id") || "")));
  if (kind !== "none") {
    const chat = String(fd.get("chat_id") || "");
    if (chat !== String(u.id)) {
      if (kind === "own") return fail(403, "Faqat o'z chatingiz");
      if (!(await one(env, "SELECT 1 AS x FROM groups WHERE uid = ? AND id = ?", u.id, Number(chat)))) return fail(403, "Bu guruhga botni siz qo'shmagansiz");
    }
  }
  const r = await fetch(`${API}/bot${env.BOT_TOKEN}/${method}`, {method: "POST", body: fd});
  return new Response(await r.text(), {status: r.status, headers: Object.assign({"Content-Type": "application/json; charset=utf-8"}, CORS)});
}

// o'z chatidagi qadalgan zaxira faylini o'qib berish (brauzer fayl manzilini CORS sababli o'qiy olmaydi) — gas/Code.gs dagi backupFile_ bilan bir xil
async function backupFile(env, u, fid) {
  const ch = await tg(env, "getChat", {chat_id: u.id}), pm = ch.ok && ch.result && ch.result.pinned_message, d = pm && pm.document;
  if (!d) return {ok: false, error_code: 404, description: "Qadalgan zaxira topilmadi"};
  if (fid && fid !== d.file_id && fid !== d.file_unique_id) return {ok: false, error_code: 404, description: "Zaxira yangilangan — qayta urinib ko'ring"};
  const f = await tg(env, "getFile", {file_id: d.file_id});
  if (!f.ok || !f.result.file_path) return {ok: false, error_code: 502, description: f.description || "Faylni olib bo'lmadi"};
  const r = await fetch(`${API}/file/bot${env.BOT_TOKEN}/${f.result.file_path}`);
  if (!r.ok) return {ok: false, error_code: 502, description: "Faylni yuklab bo'lmadi"};
  return {ok: true, result: {message_id: pm.message_id, text: await r.text()}};
}

/* ───────── Telegram webhook ───────── */
const ADMIN_KB = async (env) => ({keyboard: [[{text: "👥 O'qituvchilar"}, {text: (await manual(env)) ? "🔒 Tasdiq bilan" : "🟢 Tasdiqsiz ulanish"}], [{text: "💎 Pro"}, {text: "📈 Holat"}]], resize_keyboard: true});
const APP_BTN = {inline_keyboard: [[{text: "📒 Jurnalni ochish", web_app: {url: APP_URL}}], [{text: "🌐 Brauzerda ochish", url: APP_URL}]]};
const say = (env, chat, text, extra) => tg(env, "sendMessage", Object.assign({chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true}, extra || {}));
async function toAdmins(env, text, kb) { for (const a of admins(env)) await say(env, a, text, kb ? {reply_markup: kb} : {}); }
const who = (u, dev) => `${esc(u.name)}${u.uname ? ` (@${esc(u.uname)})` : ""}\nTelegram ID: <code>${u.id}</code>${dev ? ` · ${esc(dev)}` : ""}`;
const welcome = (isAuto) => `${isAuto ? "✅ Ilova ulandi!" : "✅ Admin tasdiqladi. Ilova ulandi!"}\nEndi zaxiralar, kunlik hisobot rasmlari va PDF hisobotlar shu yerga keladi.`;

async function onStart(env, from, t, sent) {
  const uid = from.id, name = fullName(from), uname = from.username || "";
  const old = await one(env, "SELECT * FROM users WHERE id = ?", uid);
  if (old && old.st === "blocked") return say(env, uid, "⛔ Admin sizga bu botdan foydalanishga ruxsat bermagan.");
  const l = t && T_RE.test(t) ? await one(env, "SELECT * FROM links WHERE t = ?", t) : null;
  if (!l || (sent || now()) - l.at > LINK_TTL || l.st !== "new") {
    if (old && old.st === "ok") return say(env, uid, "Siz allaqachon ulangansiz. Yangi qurilmani ulash uchun shu qurilmadagi ilovada «Sozlamalar → Ma'lumotlar → ✈️ Telegram'ni ulash» tugmasini bosing.", {reply_markup: APP_BTN});
    return say(env, uid, t ? "⌛ Havola eskirgan. Ilovada «✈️ Telegram'ni ulash» tugmasini qayta bosing."
      : "Assalomu alaykum! Bu «Yo'qlama jurnali» boti.\nUlash uchun ilovada «Sozlamalar → Ma'lumotlar → ✈️ Telegram'ni ulash» tugmasini bosing.", {reply_markup: APP_BTN});
  }
  const ok = (old && old.st === "ok") || isAdmin(env, uid) || !(await manual(env));
  const st = ok ? "ok" : "wait";
  await run(env, "INSERT INTO users (id, name, uname, st, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, uname = excluded.uname, st = CASE WHEN users.st = 'ok' THEN 'ok' ELSE excluded.st END",
    uid, name, uname, st, now());
  const u = {id: uid, name, uname};
  if (ok) {
    await run(env, "UPDATE links SET uid = ?, st = 'ok', k = ? WHERE t = ?", uid, await issueKey(env, uid, l.dev), t);
    await say(env, uid, welcome(true));
    if (!isAdmin(env, uid)) await toAdmins(env, `${old ? "📱 Yangi qurilma ulandi" : "🆕 Yangi o'qituvchi ulandi"}\n${who(u, l.dev)}`, {inline_keyboard: [[{text: "🚫 Bloklash", callback_data: `bl:${uid}`}]]});
  } else {
    await run(env, "UPDATE links SET uid = ?, st = 'wait' WHERE t = ?", uid, t);
    await say(env, uid, "📨 So'rovingiz admin'ga yuborildi. Tasdiqlangach ilova o'zi ulanadi.");
    await toAdmins(env, `🆕 <b>Yangi o'qituvchi</b>\n${who(u, l.dev)}`, {inline_keyboard: [[{text: "✅ Tasdiqlash", callback_data: `ok:${uid}`}, {text: "❌ Rad etish", callback_data: `no:${uid}`}]]});
  }
}

/* ───────── Pro ruxsati (Akmal, 2026-12-26) ─────────
   Oddiy rejim hammaga ochiq; Pro — adminga to'langach shu yerda beriladi: 1 oy, 3 oy, 1 yil yoki muddatsiz.
   Jadval pro: till (soniya, 0 — muddatsiz, NULL — ruxsat yo'q), askk (so'ralgan muddat), askat. Narx va karta — cfg «pro». gas/Code.gs bilan bir xil.
   Ilova ruxsatni whoAmI va ulanish javobida oladi, proAsk bilan so'rov yuboradi. Narx va kartani admin botda yozadi. */
const TERMS = [["1 oy", 1], ["3 oy", 3], ["1 yil", 12], ["muddatsiz", 0]];
const PAY_TPL = "1 oy: 30 000\n3 oy: 80 000\n1 yil: 250 000\nKarta: 8600 0000 0000 0000\nEgasi: Ism Familiya";
function live(p) { return !!(p && (p.till === 0 || p.till > now())); }
function day(ts) { var d = new Date((ts + 18000) * 1000), z = function (n) { return ("0" + n).slice(-2); }; return z(d.getUTCDate()) + "." + z(d.getUTCMonth() + 1) + "." + d.getUTCFullYear(); }   // Toshkent vaqti
function tillTxt(p) { return p.till === 0 ? "muddatsiz" : day(p.till) + " gacha"; }
// hozirgi muddat tugamagan bo'lsa ustiga qo'shiladi; kalendar oyi bo'yicha (31-yanvar + 1 oy = 28-fevral)
function addTerm(p, k) {
  var m = TERMS[k][1]; if (!m || (p && p.till === 0)) return 0;
  var d = new Date((live(p) ? p.till : now()) * 1000), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + m);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return Math.floor(d.getTime() / 1000);
}
// takroriy bosish muddatni ikki marta uzaytirmasin: tugmada hozirgi muddat izi turadi
function proMark(p) { return p ? Number(p.till).toString(36) : "n"; }
function askKb(uid, k, p) {
  return {inline_keyboard: [[{text: "✅ " + TERMS[k][0] + "ga ruxsat berish", callback_data: "pg:" + uid + ":" + k + ":" + proMark(p)}],
    [{text: "Boshqa muddat", callback_data: "pm:" + uid}, {text: "❌ Rad etish", callback_data: "pn:" + uid}]]};
}
function termKb(uid, p) {
  var b = TERMS.map(function (t, i) { return {text: i === 3 ? "Muddatsiz" : t[0], callback_data: "pg:" + uid + ":" + i + ":" + proMark(p)}; });
  var kb = [b.slice(0, 2), b.slice(2)]; if (live(p)) kb.push([{text: "🚫 Ruxsatni olib tashlash", callback_data: "pr:" + uid}]);
  return {inline_keyboard: kb};
}
// «1 oy: 30 000 / Karta: … / Egasi: …» — admin yozgan narx xabari; hech bir qator tanilmasa null
function parsePay(text) {
  var o = {p: ["", "", ""], card: "", owner: ""}, n = 0;
  String(text).split(/\n/).forEach(function (row) {
    var m = row.match(/^\s*(1\s*oy|3\s*oy|1\s*yil|karta|egasi)\s*[:\-–—]\s*(.+?)\s*$/i); if (!m) return;
    var k = m[1].toLowerCase().replace(/\s/g, ""), v = m[2].slice(0, 80);
    if (k === "karta") { var c = v.replace(/\D/g, ""); if (c.length !== 16) return; o.card = c.replace(/(\d{4})(?=\d)/g, "$1 "); }
    else if (k === "egasi") o.owner = v;
    else { var s = v.replace(/\D/g, ""); if (!s) return; o.p[{"1oy": 0, "3oy": 1, "1yil": 2}[k]] = s.replace(/\B(?=(\d{3})+$)/g, " "); }
    n++;
  });
  return n && o.card && o.p.some(Boolean) ? o : null;
}
function payTxt(c) { return ["1 oy", "3 oy", "1 yil"].map(function (t, i) { return t + ": " + (c.p[i] ? c.p[i] + " so'm" : "yozilmagan"); }).join("\n") + "\nKarta: <code>" + esc(c.card) + "</code>" + (c.owner ? "\nEgasi: " + esc(c.owner) : ""); }
const proRow = async (env, u) => { const r = await one(env, "SELECT * FROM pro WHERE uid = ?", u.id); return {...u, pro: r && r.till != null ? {till: r.till} : null, ask: r && r.askat ? {k: r.askk, at: r.askat} : null}; };
const proSave = (env, u) => run(env, "INSERT INTO pro (uid, till, askk, askat) VALUES (?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET till = excluded.till, askk = excluded.askk, askat = excluded.askat", u.id, u.pro ? u.pro.till : null, u.ask ? u.ask.k : null, u.ask ? u.ask.at : null);
const payCfg = async (env) => JSON.parse(await cfgGet(env, "pro", "null"));
const proOf = (env, u) => ({adm: isAdmin(env, u.id), pro: live(u.pro) ? {till: u.pro.till} : null, ask: u.ask ? u.ask.at : null});
async function proInfo(env) {
  const c = (await payCfg(env)) || {p: ["", "", ""], card: "", owner: ""}, a = admins(env)[0], u = a && await one(env, "SELECT uname FROM users WHERE id = ?", a);
  return {ok: true, pro: {p: c.p, card: c.card, owner: c.owner, contact: (u && u.uname) || ""}};
}
async function proAsk(env, u0, term) {
  const u = await proRow(env, u0); let k = Number(term); if (!(k >= 0 && k <= 2)) k = 0;
  if (isAdmin(env, u.id) || (u.pro && u.pro.till === 0)) return {ok: true, result: proOf(env, u)};
  if (!(u.ask && u.ask.k === k && now() - u.ask.at < 600)) {   // qayta-qayta bosilsa adminga bitta xabar
    u.ask = {k, at: now()}; await proSave(env, u);
    const c = await payCfg(env), pr = c && c.p[k];
    await toAdmins(env, `${live(u.pro) ? "🔄 <b>Pro uzaytirish so'rovi</b>" : "🆕 <b>Pro so'rovi</b>"}\n${who(u)}\nMuddat: ${TERMS[k][0]}${pr ? ` · ${pr} so'm` : ""}${live(u.pro) ? `\nHozirgi ruxsat: ${tillTxt(u.pro)}` : ""}\n\nTo'lov kelganini tekshirib, ruxsat bering.`, askKb(u.id, k, u.pro));
  }
  return {ok: true, result: proOf(env, u)};
}
async function proList(env, chat) {
  const L = [];
  for (const u of await all(env, "SELECT * FROM users WHERE st = 'ok' ORDER BY name")) if (!isAdmin(env, u.id)) L.push(await proRow(env, u));
  const rank = (u) => (u.ask ? 0 : live(u.pro) ? 1 : 2); L.sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name)));
  const on = L.filter((u) => live(u.pro));
  const text = `💎 <b>Pro rejim</b>\nRuxsati borlar: ${on.length} ta\nSo'rov kutmoqda: ${L.filter((u) => u.ask).length} ta`
    + (on.length ? "\n\n" + on.slice(0, 60).map((u) => `• ${esc(u.name)} — ${tillTxt(u.pro)}`).join("\n") : "")
    + (L.length > 60 ? "\n\nRo'yxatda birinchi 60 ta o'qituvchi." : "") + (L.length ? "\n\nRuxsat berish yoki olib tashlash uchun ismni bosing." : "");
  return say(env, chat, text, {reply_markup: {inline_keyboard: [[{text: "💳 Narx va karta", callback_data: "pp:0"}], ...L.slice(0, 60).map((u) => [{text: (u.ask ? "⏳ " : live(u.pro) ? "💎 " : "") + u.name, callback_data: `pu:${u.id}`}])]}});
}
async function payAsk(env, chat) {
  const c = await payCfg(env); await cfgSet(env, "payw:" + chat, now());
  return say(env, chat, `💳 <b>Narx va karta</b>\n${c ? "Hozir:\n" + payTxt(c) : "Hali yozilmagan."}\n\nShu ko'rinishda bitta xabar yozing (nusxalab, raqamlarni almashtiring):\n\n<pre>${PAY_TPL}</pre>\n\nKarta raqamini Pro oynasini ochgan har kim ko'radi. Bekor qilish: /bekor`);
}
// admin «Narx va karta»ni bosgandan keyingi xabari; true — xabar shu yerda ishlandi
async function payMsg(env, id, text) {
  const w = Number(await cfgGet(env, "payw:" + id, "0")); if (!w || now() - w > 3600) return false;
  const end = () => cfgSet(env, "payw:" + id, "0");
  if (/^\/bekor/.test(text)) { await end(); await say(env, id, "Bekor qilindi."); return true; }
  if (text[0] === "/") return false;
  const c = parsePay(text);
  if (!c) { await say(env, id, `Tushunmadim. Kamida bitta narx va 16 xonali karta raqami kerak. Namuna:\n\n<pre>${PAY_TPL}</pre>\n\nBekor qilish: /bekor`); return true; }
  await cfgSet(env, "pro", JSON.stringify(c)); await end(); await say(env, id, "✅ Saqlandi. O'qituvchilar Pro oynasida shuni ko'radi:\n\n" + payTxt(c)); return true;
}
// Pro tugmalari: pp narx, pu o'qituvchi, pm boshqa muddat, pg ruxsat, pn rad etish, pr olib tashlash
async function onPro(env, act, u0, parts, q, answer, mark) {
  const chat = q.from.id, u = await proRow(env, u0), uid = u.id;
  if (act === "pu") {
    await say(env, chat, `💎 ${who(u)}\nPro: ${live(u.pro) ? tillTxt(u.pro) : "ruxsat yo'q"}${u.ask ? `\nSo'radi: ${TERMS[u.ask.k][0]}` : ""}\n\n${live(u.pro) ? "Muddatni uzaytirish:" : "Qancha muddatga ruxsat berasiz?"}`, {reply_markup: termKb(uid, u.pro)});
    return answer("");
  }
  if (act === "pm") { if (q.message) await tg(env, "editMessageReplyMarkup", {chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: termKb(uid, u.pro)}); return answer("Muddatni tanlang"); }
  if (act === "pg") {
    const k = Number(parts[2]); if (!TERMS[k]) return answer("");
    if (u.st !== "ok") return answer("O'qituvchi bloklangan yoki tasdiqlanmagan");
    if (parts[3] !== proMark(u.pro)) { await mark("Pro: " + (live(u.pro) ? tillTxt(u.pro) : "ruxsat yo'q")); return answer("Bu tugma eskirgan. Ruxsat holati o'zgargan"); }
    u.pro = {till: addTerm(u.pro, k)}; u.ask = null; await proSave(env, u);
    await say(env, uid, `💎 Pro rejim ochildi: <b>${tillTxt(u.pro)}</b>.\nIlovada hamma funksiya yoqiladi. Ochilmasa, ilovani yopib qayta oching.`, {reply_markup: APP_BTN});
    await mark(`✅ ${u.name}: ${tillTxt(u.pro)}`); return answer("Ruxsat berildi: " + tillTxt(u.pro));
  }
  if (act === "pn") {
    if (!u.ask) { await mark("So'rov yopilgan"); return answer("So'rov allaqachon yopilgan"); }
    u.ask = null; await proSave(env, u);
    await say(env, uid, "❌ Pro so'rovingiz tasdiqlanmadi. To'lov bo'yicha adminga yozing."); await mark(`❌ ${u.name}: rad etildi`); return answer("Rad etildi");
  }
  if (!live(u.pro)) { await mark("Pro ruxsati yo'q"); return answer("Ruxsat allaqachon yo'q"); }
  u.pro = null; await proSave(env, u);
  await say(env, uid, "Pro ruxsati olib tashlandi. Dastur Oddiy rejimda ishlaydi, ma'lumotlaringiz saqlangan."); await mark(`🚫 ${u.name}: Pro olib tashlandi`); return answer("Olib tashlandi");
}

async function usersList(env, chat) {
  const L = await all(env, "SELECT * FROM users ORDER BY st, name");
  if (!L.length) return say(env, chat, "Hali o'qituvchi ulanmagan.");
  const st = {ok: "faol", wait: "kutmoqda", blocked: "bloklangan"};
  const text = `👥 <b>O'qituvchilar: ${L.length} ta</b>\n` + L.slice(0, 60).map((u, i) => `${i + 1}. ${esc(u.name)}${u.uname ? ` @${esc(u.uname)}` : ""} — ${st[u.st] || u.st}`).join("\n");
  const kb = L.filter((u) => !isAdmin(env, u.id)).slice(0, 40).map((u) => [u.st === "blocked" ? {text: `↩ ${u.name}`, callback_data: `ub:${u.id}`}
    : u.st === "wait" ? {text: `✅ ${u.name}`, callback_data: `ok:${u.id}`} : {text: `🚫 ${u.name}`, callback_data: `bl:${u.id}`}]);
  return say(env, chat, text + (kb.length ? "\n\nTugma: 🚫 bloklash · ↩ blokdan chiqarish · ✅ tasdiqlash" : ""), kb.length ? {reply_markup: {inline_keyboard: kb}} : {});
}
async function status(env, chat) {
  const c = async (st) => ((await one(env, "SELECT COUNT(*) AS n FROM users WHERE st = ?", st)) || {}).n || 0;
  const g = ((await one(env, "SELECT COUNT(*) AS n FROM groups")) || {}).n || 0;
  return say(env, chat, `📈 <b>Holat</b>\nFaol o'qituvchilar: ${await c("ok")}\nTasdiq kutmoqda: ${await c("wait")}\nBloklangan: ${await c("blocked")}\nOta-onalar guruhlari: ${g}\nUlanish: ${(await manual(env)) ? "🔒 admin tasdig'i bilan" : "🟢 tasdiqsiz"}`);
}

async function onCallback(env, q) {
  const from = q.from.id, parts = String(q.data || "").split(":"), [act, id] = parts, uid = Number(id);
  const answer = (text) => tg(env, "answerCallbackQuery", {callback_query_id: q.id, text});
  if (!isAdmin(env, from)) return answer("Faqat admin uchun");
  if (act === "pp") { await payAsk(env, from); return answer(""); }
  const u = await one(env, "SELECT * FROM users WHERE id = ?", uid);
  if (!u) return answer("O'qituvchi topilmadi");
  const mark = (txt) => q.message ? tg(env, "editMessageReplyMarkup", {chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: {inline_keyboard: [[{text: txt, callback_data: "x:0"}]]}}) : null;
  if (/^p[umgnr]$/.test(act)) return onPro(env, act, u, parts, q, answer, mark);
  if (act === "ok") {
    await run(env, "UPDATE users SET st = 'ok' WHERE id = ?", uid);
    for (const l of await all(env, "SELECT * FROM links WHERE uid = ? AND st = 'wait'", uid)) await run(env, "UPDATE links SET st = 'ok', k = ? WHERE t = ?", await issueKey(env, uid, l.dev), l.t);
    await say(env, uid, welcome(false)); await mark(`✅ ${u.name} tasdiqlandi`); return answer("Tasdiqlandi");
  }
  if (act === "no") {
    await run(env, "UPDATE users SET st = 'blocked' WHERE id = ?", uid); await run(env, "UPDATE links SET st = 'no' WHERE uid = ? AND st = 'wait'", uid);
    await say(env, uid, "❌ Admin so'rovingizni rad etdi. Savol bo'lsa, maktab adminiga murojaat qiling."); await mark(`❌ ${u.name} rad etildi`); return answer("Rad etildi");
  }
  if (act === "bl") {
    await run(env, "UPDATE users SET st = 'blocked' WHERE id = ?", uid); await run(env, "DELETE FROM keys WHERE uid = ?", uid);
    await say(env, uid, "⛔ Admin ulanishingizni to'xtatdi. Ilova endi bu botga yubormaydi."); await mark(`🚫 ${u.name} bloklandi`); return answer("Bloklandi");
  }
  if (act === "ub") {
    await run(env, "UPDATE users SET st = 'ok' WHERE id = ?", uid);
    await say(env, uid, "↩ Admin blokni olib tashladi. Ilovada «✈️ Telegram'ni ulash» tugmasini qayta bosing."); await mark(`↩ ${u.name} blokdan chiqarildi`); return answer("Blokdan chiqarildi");
  }
  return answer("");
}

async function onMyChat(env, m) {   // bot guruhga qo'shildi yoki chiqarildi
  const ch = m.chat, st = m.new_chat_member && m.new_chat_member.status;
  if (!ch || (ch.type !== "group" && ch.type !== "supergroup")) return;
  if (st === "left" || st === "kicked") { await run(env, "DELETE FROM groups WHERE id = ?", ch.id); return; }
  const u = await one(env, "SELECT * FROM users WHERE id = ? AND st = 'ok'", m.from.id);
  if (!u) { await say(env, ch.id, "Bu botni faqat ulangan o'qituvchi guruhga qo'sha oladi."); await tg(env, "leaveChat", {chat_id: ch.id}); return; }
  await run(env, "INSERT INTO groups (id, uid, title) VALUES (?, ?, ?) ON CONFLICT(id, uid) DO UPDATE SET title = excluded.title", ch.id, u.id, ch.title || String(ch.id));
  await say(env, u.id, `👥 «${esc(ch.title || ch.id)}» guruhiga qo'shildim. Ilovada «Kunlik hisobot → Ota-onalar guruhlari» ichida uni sinfga biriktiring.`);
}

async function onMessage(env, m) {
  if (m.migrate_to_chat_id) { await run(env, "UPDATE groups SET id = ? WHERE id = ?", m.migrate_to_chat_id, m.chat.id); return; }
  if (!m.from || !m.chat || m.chat.type !== "private" || typeof m.text !== "string") return;
  const id = m.from.id, text = m.text.trim(), adm = isAdmin(env, id);
  const s = text.match(/^\/start(?:@\w+)?(?:\s+(\S+))?$/);
  if (s) { await onStart(env, m.from, s[1] || "", m.date); if (adm) await say(env, id, "Siz adminsiz. Pastdagi tugmalar faqat sizga ko'rinadi.", {reply_markup: await ADMIN_KB(env)}); return; }
  if (adm && (text === "💎 Pro" || text === "/pro")) return proList(env, id);
  if (adm && text === "👥 O'qituvchilar") return usersList(env, id);
  if (adm && text === "📈 Holat") return status(env, id);
  if (adm && (text === "🔒 Tasdiq bilan" || text === "🟢 Tasdiqsiz ulanish")) {
    const m2 = !(await manual(env)); await cfgSet(env, "manual", m2 ? "1" : "0");
    return say(env, id, m2 ? "🔒 Endi yangi o'qituvchi siz tasdiqlagandan keyin ulanadi." : "🟢 Endi o'qituvchi bitta tugma bilan darhol ulanadi, sizga faqat xabar keladi.", {reply_markup: await ADMIN_KB(env)});
  }
  if (adm && await payMsg(env, id, text)) return;
  {
    const u = await one(env, "SELECT * FROM users WHERE id = ?", id), n = u ? ((await one(env, "SELECT COUNT(*) AS n FROM keys WHERE uid = ?", id)) || {}).n : 0;
    return say(env, id, !u ? "Siz hali ulanmagansiz. Ilovada «Sozlamalar → Ma'lumotlar → ✈️ Telegram'ni ulash» tugmasini bosing."
      : u.st === "ok" ? `✅ Ulangansiz. Ulangan qurilmalar: ${n} ta.` : u.st === "wait" ? "⏳ Admin tasdig'i kutilmoqda." : "⛔ Ulanish to'xtatilgan.", {reply_markup: APP_BTN});
  }
}

async function webhook(req, env) {
  const want = (await sha("wh" + env.SETUP_SECRET)).slice(0, 48);
  if (req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== want) return new Response("forbidden", {status: 403});
  const up = await req.json().catch(() => ({}));
  try {
    if (up.message) await onMessage(env, up.message);
    else if (up.callback_query) await onCallback(env, up.callback_query);
    else if (up.my_chat_member) await onMyChat(env, up.my_chat_member);
  } catch (e) { console.error("webhook", e && e.stack || e); }
  return new Response("ok");
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname.replace(/\/+$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, {status: 204, headers: CORS});
    try {
      if (p === "/tg" && req.method === "POST") return await webhook(req, env);
      if (p === "/pro") return json(await proInfo(env));
      if (p === "/mini" && req.method === "POST") return await mini(req, env);
      if (p === "/setup") return await setup(req, env);
      let m;
      if ((m = p.match(/^\/go\/([^/]+)$/))) return await goLink(env, m[1], req);
      if ((m = p.match(/^\/link\/([^/]+)$/))) return await pollLink(env, m[1]);
      if ((m = p.match(/^\/api\/(\w+)$/)) && req.method === "POST") return await relay(req, env, m[1]);
      if (p === "/") return json({ok: true, name: "Yo'qlama jurnali boti", bot: await cfgGet(env, "bot", "").catch(() => "")});
      return fail(404, "topilmadi");
    } catch (e) { console.error(e && e.stack || e); return fail(500, "Server xatosi: " + (e && e.message || e)); }
  },
};
