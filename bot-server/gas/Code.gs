/* Umumiy Telegram bot serveri — Google Apps Script varianti (Akmal, 2026-11-06).
   Cloudflare workers.dev O'zbekistonda VPN'siz ochilmadi, Google manzillari esa ochiladi. Mantiq bot-server/worker.js bilan bir xil:
   bitta tugma bilan ulanish, o'qituvchiga shaxsiy kalit, admin (ro'yxat, bloklash, «Tasdiq bilan»), ota-onalar guruhlari.
   Farqlari:
   - Webhook yo'q: Apps Script Telegram'ga 302 qaytaradi. Yangilanishlarni server o'zi getUpdates bilan oladi —
     ilova ulanishni so'raganda (har 2 soniyada) va har daqiqadagi triggerda (tick). Admin tugmalari ≤1 daqiqada ishlaydi.
   - Ilova so'rovlari JSON matn (text/plain) bo'lib keladi, fayllar base64 da:
       POST {a:"api", k, m, p:{maydonlar}, f:{maydon:{n:nomi, t:turi, b:base64}}}   POST {a:"new", t, d}
       POST {a:"emk", r:[{u, m, d, c, ref, bin}]}  — eMaktab so'rovlari (ilovaning o'zidan import, 2026-11-06)
       POST {a:"mini", d: initData, dev}  — Telegram Mini App: imzo tekshirilib, kalit beriladi (2026-12-26)
       GET  ?a=link&t=…   ?a=info   ?a=pro (Pro narxi va karta)   ?a=setup&s=SETUP_SECRET
   - Ma'lumot Script Properties da: u:<id> o'qituvchi, k:<sha256> kalit, l:<t> ulanish, g:<uid> guruhlar, c:* sozlamalar.
   Script Properties (qo'lda kiritiladi): BOT_TOKEN, ADMIN_IDS ("123,456"), SETUP_SECRET.  Yo'riqnoma: bot-server/gas/README.md */

var APP_URL = "https://akmal1st.github.io/yoqlama-jurnal/";
var VER = 10;   // kod versiyasi: manzil ochilganda ko'rinadi — Apps Script'da yangilangani shu bilan tekshiriladi
var LINK_TTL = 30 * 60;   // soniya: tugma bosilgandan «Boshlash» xabarigacha (xabar vaqti bo'yicha, serverga yetib kelish vaqti emas)
var T_RE = /^[A-Za-z0-9_-]{16,64}$/;
var METHODS = {sendMessage: 0, sendPhoto: 0, sendDocument: 0, pinChatMessage: 0, unpinChatMessage: 0, deleteMessage: 0,
  deleteMessages: "own", editMessageReplyMarkup: "own", getChat: "own", getMe: "none", myGroups: "none", backupFile: "none", whoAmI: "none", proAsk: "none"};

/* ───────── yordamchilar ───────── */
function P_() { return PropertiesService.getScriptProperties(); }
function env_(k) { return P_().getProperty(k) || ""; }
function get_(k) { var v = P_().getProperty(k); if (v == null) return null; try { return JSON.parse(v); } catch (e) { return v; } }
function set_(k, v) { P_().setProperty(k, JSON.stringify(v)); }
function del_(k) { P_().deleteProperty(k); }
function all_(prefix) { var o = P_().getProperties(), out = []; for (var k in o) if (k.indexOf(prefix) === 0) { try { out.push([k, JSON.parse(o[k])]); } catch (e) {} } return out; }
function now_() { return Math.floor(Date.now() / 1000); }
function esc_(s) { return String(s == null ? "" : s).replace(/[&<>]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;"}[c]; }); }
function admins_() { return env_("ADMIN_IDS").split(/[\s,;]+/).filter(Boolean).map(Number); }
function isAdmin_(id) { return admins_().indexOf(Number(id)) >= 0; }
function sha_(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8).map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, "0"); }).join(""); }
function rnd_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""); }
function fullName_(u) { return [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || String(u.id); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(code, d) { return out_({ok: false, error_code: code, description: d}); }
function manual_() { return env_("c:manual") === "1"; }
function bot_() { return env_("c:bot"); }

function tg_(method, params) {   // ichki chaqiriq: JSON
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + env_("BOT_TOKEN") + "/" + method,
    {method: "post", contentType: "application/json", payload: JSON.stringify(params || {}), muteHttpExceptions: true});
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (!j.ok) console.warn("telegram " + method + ": " + j.description);
  return j;
}
function say_(chat, text, extra) {
  var p = {chat_id: chat, text: text, parse_mode: "HTML", disable_web_page_preview: true};
  for (var k in (extra || {})) p[k] = extra[k];
  return tg_("sendMessage", p);
}
function toAdmins_(text, kb) { admins_().forEach(function (a) { say_(a, text, kb ? {reply_markup: kb} : {}); }); }
function adminKb_() { return {keyboard: [[{text: "👥 O'qituvchilar"}, {text: manual_() ? "🔒 Tasdiq bilan" : "🟢 Tasdiqsiz ulanish"}], [{text: "💎 Pro"}, {text: "📈 Holat"}]], resize_keyboard: true}; }
var APP_BTN = {inline_keyboard: [[{text: "📒 Jurnalni ochish", web_app: {url: APP_URL}}], [{text: "🌐 Brauzerda ochish", url: APP_URL}]]};
function who_(u, dev) { return esc_(u.name) + (u.uname ? " (@" + esc_(u.uname) + ")" : "") + "\nTelegram ID: <code>" + u.id + "</code>" + (dev ? " · " + esc_(dev) : ""); }
function welcome_(isAuto) { return (isAuto ? "✅ Ilova ulandi!" : "✅ Admin tasdiqladi. Ilova ulandi!") + "\nEndi zaxiralar, kunlik hisobot rasmlari va PDF hisobotlar shu yerga keladi."; }
function issueKey_(uid, dev) { var k = rnd_(); set_("k:" + sha_(k), {uid: uid, dev: dev || "", at: now_()}); return k; }
function delKeys_(uid) { all_("k:").forEach(function (x) { if (x[1].uid === uid) del_(x[0]); }); }

/* ───────── kirish nuqtalari ───────── */
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.a === "link") return out_(pollLink_(String(p.t || "")));
    if (p.a === "pro") return out_(proInfo_());
    if (p.a === "setup") return out_(setup_(String(p.s || "")));
    var tick = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === "tick"; });
    return out_({ok: true, name: "Yo'qlama jurnali boti", bot: bot_(), v: VER, tick: tick});
  } catch (err) { console.error(err && err.stack || err); return fail_(500, "Server xatosi: " + (err && err.message || err)); }
}
function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (b.a === "api") return relay_(b);
    if (b.a === "emk") return out_(emk_(b));
    if (b.a === "mini") return out_(mini_(String(b.d || ""), String(b.dev || "")));
    if (b.a === "new") { newLink_(String(b.t || ""), String(b.d || "")); return out_({ok: true}); }
    return fail_(404, "topilmadi");
  } catch (err) { console.error(err && err.stack || err); return fail_(500, "Server xatosi: " + (err && err.message || err)); }
}

function setup_(s) {
  if (!env_("SETUP_SECRET") || s !== env_("SETUP_SECRET")) return {ok: false, description: "s= noto'g'ri"};
  var me = tg_("getMe");
  if (!me.ok) return {ok: false, description: "BOT_TOKEN noto'g'ri: " + (me.description || "")};
  P_().setProperty("c:bot", me.result.username);
  tg_("deleteWebhook", {drop_pending_updates: false});   // webhook bo'lsa getUpdates ishlamaydi
  tg_("setMyCommands", {commands: [{command: "start", description: "Ilovani ulash"}, {command: "holat", description: "Ulanish holati"}]});
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === "tick"; });
  if (!has) ScriptApp.newTrigger("tick").timeBased().everyMinutes(1).create();
  menu_();
  processUpdates_();
  return {ok: true, bot: me.result.username, admins: admins_(), trigger: "har daqiqada", v: VER};
}

// har daqiqada: admin tugmalari, guruhlar, eski havolalarni tozalash
function tick() {
  processUpdates_();
  if (env_("c:menu") !== String(VER)) menu_();   // kod yangilangach menyu tugmasi o'zi o'rnatiladi, setup'ni qayta ochish shart emas
  var old = now_() - 86400;
  all_("l:").forEach(function (x) { if ((x[1].at || 0) < old) del_(x[0]); });
}

// bot chatidagi «Jurnal» menyu tugmasi — ilovani Telegram ichida ochadi (Mini App)
function menu_() {
  var r = tg_("setChatMenuButton", {menu_button: {type: "web_app", text: "Jurnal", web_app: {url: APP_URL}}});
  if (r.ok) P_().setProperty("c:menu", String(VER));
}

function processUpdates_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return;
  try {
    var off = Number(env_("c:off") || 0);
    var q = {offset: off, timeout: 0, limit: 100, allowed_updates: ["message", "callback_query", "my_chat_member"]};
    var r = tg_("getUpdates", q);
    // 409: botda boshqa server (masalan, eski Cloudflare) webhook'i turibdi — xabarlar u yerga ketadi. O'chirib, qayta olamiz
    if (r.error_code === 409) { tg_("deleteWebhook", {drop_pending_updates: false}); r = tg_("getUpdates", q); }
    (r.result || []).forEach(function (up) {
      P_().setProperty("c:off", String(up.update_id + 1));
      try {
        if (up.message) onMessage_(up.message);
        else if (up.callback_query) onCallback_(up.callback_query);
        else if (up.my_chat_member) onMyChat_(up.my_chat_member);
      } catch (err) { console.error("update " + up.update_id + ": " + (err && err.stack || err)); }
    });
  } finally { lock.releaseLock(); }
}

/* ───────── eMaktab: ilovaning o'zidan import (Akmal, 2026-11-06) ─────────
   Brauzer ilovaga emaktab.uz ni o'qishga ruxsat bermaydi, shuning uchun so'rovni shu server bajaradi. Server faqat uzatadi:
   login/parol, cookie va javoblar hech qayerda saqlanmaydi va yozib qo'yilmaydi. Kirish, captcha, sinflar va Excel —
   hammasi ilovada (docs/emk-server.js); cookie ilova qurilmasida turadi va har so'rovda shu yerga keladi.
   Faqat *.emaktab.uz manzillari; qayta yo'naltirishni ilova o'zi kuzatadi (Set-Cookie ni ko'rishi uchun). */
var EMK_RE = /^https:\/\/([a-z0-9-]+\.)*emaktab\.uz(\/|$)/i;
var EMK_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
function hdr_(h, name) { for (var k in h) if (k.toLowerCase() === name) return h[k]; return null; }
// Ro'yxatdagi so'rovlar UrlFetchApp.fetchAll bilan parallel bajariladi (VER 6, 2026-11-07: import tezlashdi);
// fetchAll xato bersa (bitta manzil ulanmasa) — har biri alohida, xato faqat o'shanga yoziladi
function emkOpt_(q) {
  var h = {"User-Agent": EMK_UA, "Accept-Language": "uz,ru;q=0.8,en;q=0.5"};
  if (q.c) h.Cookie = String(q.c);
  if (q.ref && EMK_RE.test(String(q.ref))) h.Referer = String(q.ref);
  var opt = {url: String(q.u), method: q.m === "post" ? "post" : "get", headers: h, followRedirects: false, muteHttpExceptions: true};
  if (q.m === "post") { opt.payload = String(q.d || ""); opt.contentType = "application/x-www-form-urlencoded"; }
  return opt;
}
function emkOut_(q, r) {
  var hd = r.getAllHeaders(), sc = hdr_(hd, "set-cookie");
  return {s: r.getResponseCode(), l: String(hdr_(hd, "location") || ""), c: sc ? [].concat(sc).map(String) : [], t: String(hdr_(hd, "content-type") || ""),
    b: q.bin ? Utilities.base64Encode(r.getContent()) : r.getContentText()};
}
function emk_(b) {
  var list = (Array.isArray(b.r) ? b.r.slice(0, 20) : []).map(function (q) { return q || {}; });
  var out = list.map(function (q) { return EMK_RE.test(String(q.u || "")) ? null : {e: "faqat emaktab.uz"}; });
  var idx = [], reqs = [];
  list.forEach(function (q, i) { if (!out[i]) { idx.push(i); reqs.push(emkOpt_(q)); } });
  var res = null;
  if (reqs.length > 1) { try { res = UrlFetchApp.fetchAll(reqs); } catch (err) { res = null; } }
  idx.forEach(function (i, k) {
    try {
      var r = res ? res[k] : UrlFetchApp.fetch(reqs[k].url, reqs[k]);
      out[i] = emkOut_(list[i], r);
    } catch (err) { out[i] = {e: String(err && err.message || err)}; }
  });
  return {ok: true, r: out};
}

/* ───────── ilova uchun ───────── */
function newLink_(t, dev) {
  if (!T_RE.test(t) || get_("l:" + t)) return;
  set_("l:" + t, {st: "new", dev: dev.slice(0, 60), at: now_()});
}
function pollLink_(t) {
  if (!T_RE.test(t)) return {ok: false, description: "havola noto'g'ri"};
  var l = get_("l:" + t);
  if (!l || l.st !== "ok") { processUpdates_(); l = get_("l:" + t); }
  if (!l || now_() - l.at > LINK_TTL + 600) return {ok: true, st: "none"};
  if (l.st !== "ok") return {ok: true, st: l.st};
  var u = get_("u:" + l.uid) || {};
  del_("l:" + t);
  return {ok: true, st: "ok", key: l.k, chat: l.uid, name: u.name || "", bot: bot_(), adm: isAdmin_(l.uid), pro: live_(u.pro) ? {till: u.pro.till} : null};
}

/* ───────── Telegram Mini App (Akmal, 2026-12-26) ─────────
   Telegram ilovaga imzolangan initData beradi. Imzo bot tokeni bilan tekshiriladi, shuning uchun uni soxtalashtirib bo'lmaydi;
   to'g'ri bo'lsa «Boshlash»siz shaxsiy kalit beriladi. Bloklash va «Tasdiq bilan» qoidalari oddiy ulanishdagidek. */
var INIT_TTL = 24 * 3600;
function hex_(b) { return b.map(function (x) { return ("0" + ((x + 256) % 256).toString(16)).slice(-2); }).join(""); }
function initUser_(d) {
  var f = {}, bytes = function (s) { return Utilities.newBlob("").setDataFromString(s, "UTF-8").getBytes(); };
  d.split("&").forEach(function (x) { var i = x.indexOf("="); if (i > 0) f[decodeURIComponent(x.slice(0, i))] = decodeURIComponent(x.slice(i + 1).replace(/\+/g, " ")); });
  var hash = f.hash; delete f.hash;
  if (!hash || !env_("BOT_TOKEN")) return null;
  var key = Utilities.computeHmacSha256Signature(bytes(env_("BOT_TOKEN")), bytes("WebAppData"));
  var str = Object.keys(f).sort().map(function (k) { return k + "=" + f[k]; }).join("\n");
  if (hex_(Utilities.computeHmacSha256Signature(bytes(str), key)) !== hash) return null;
  if (!(now_() - Number(f.auth_date) < INIT_TTL)) return null;
  var u = JSON.parse(f.user || "null");
  return u && u.id && !u.is_bot ? u : null;
}
function mini_(d, dev) {
  var from = null; try { from = initUser_(d); } catch (e) {}
  if (!from) return {ok: false, error_code: 401, description: "Telegram ma'lumoti eskirgan. Jurnalni yopib, botdan qayta oching"};
  var uid = from.id, old = get_("u:" + uid);
  if (old && old.st === "blocked") return {ok: false, error_code: 403, description: "Admin sizni bloklagan"};
  var ok = (old && old.st === "ok") || isAdmin_(uid) || !manual_();
  var u = saveUser_(from, old, ok); dev = dev.slice(0, 60);
  if (!old) newUserMsg_(u, dev, ok);
  if (!ok) return {ok: true, st: "wait"};
  return {ok: true, st: "ok", key: issueKey_(uid, dev), chat: uid, name: u.name, bot: bot_(), adm: isAdmin_(uid), pro: live_(u.pro) ? {till: u.pro.till} : null};
}
function saveUser_(from, old, ok) {
  var rec = {id: from.id, name: fullName_(from), uname: from.username || "", st: ok ? "ok" : "wait", at: (old && old.at) || now_()};
  if (old && old.pro) rec.pro = old.pro;   // yangi qurilma ulanganda Pro ruxsati va so'rovi yo'qolmasin
  if (old && old.ask) rec.ask = old.ask;
  set_("u:" + from.id, rec); return rec;
}
function newUserMsg_(u, dev, ok) {
  if (isAdmin_(u.id)) return;
  if (ok) toAdmins_("🆕 Yangi o'qituvchi ulandi\n" + who_(u, dev), {inline_keyboard: [[{text: "🚫 Bloklash", callback_data: "bl:" + u.id}]]});
  else toAdmins_("🆕 <b>Yangi o'qituvchi</b>\n" + who_(u, dev), {inline_keyboard: [[{text: "✅ Tasdiqlash", callback_data: "ok:" + u.id}, {text: "❌ Rad etish", callback_data: "no:" + u.id}]]});
}

function relay_(b) {
  var m = String(b.m || "");
  if (!METHODS.hasOwnProperty(m)) return fail_(403, "«" + m + "» usuliga ruxsat yo'q");
  if (!b.k) return fail_(401, "Kalit yo'q — ilovada Telegram'ni qayta ulang");
  var key = get_("k:" + sha_(b.k)), u = key && get_("u:" + key.uid);
  if (!u) return fail_(401, "Ulanish bekor qilingan — ilovada Telegram'ni qayta ulang");
  if (u.st === "blocked") return fail_(403, "Admin sizni bloklagan");
  if (u.st !== "ok") return fail_(403, "Admin tasdig'i kutilmoqda");
  var p = b.p || {}, kind = METHODS[m];
  // ilova adminni o'zi aniqlaydi (ADMIN_IDS): admin uchun «Ota-onalar eMaktab'i» doim yoqiq (Akmal, 2026-12-09)
  if (m === "whoAmI") return out_({ok: true, result: proOf_(u)});
  if (m === "proAsk") return out_(proAsk_(u, p));
  if (m === "myGroups") { processUpdates_(); return out_({ok: true, result: get_("g:" + u.id) || []}); }
  if (m === "backupFile") return out_(backupFile_(u, p));
  if (kind !== "none") {
    var chat = String(p.chat_id || "");
    if (chat !== String(u.id)) {
      if (kind === "own") return fail_(403, "Faqat o'z chatingiz");
      var gs = get_("g:" + u.id) || [];
      if (!gs.some(function (g) { return String(g.id) === chat; })) return fail_(403, "Bu guruhga botni siz qo'shmagansiz");
    }
  }
  var payload = {}, f = b.f || {}, files = false;
  for (var k in p) payload[k] = typeof p[k] === "string" ? p[k] : JSON.stringify(p[k]);
  for (var n in f) { payload[n] = Utilities.newBlob(Utilities.base64Decode(f[n].b), f[n].t || "application/octet-stream", f[n].n || n); files = true; }
  var opt = files ? multipart_(payload) : {method: "post", payload: payload, muteHttpExceptions: true};
  if (!files && !Object.keys(payload).length) opt = {method: "post", muteHttpExceptions: true};
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + env_("BOT_TOKEN") + "/" + m, opt);
  return ContentService.createTextOutput(r.getContentText()).setMimeType(ContentService.MimeType.JSON);
}

// Faylli so'rov forma (multipart) qilib qo'lda yig'iladi: UrlFetchApp o'zi yig'sa fayl nomidagi ASCII bo'lmagan harflar
// (yangi alifboning ö ğ ş ç, kirill …) yo'qolardi, Telegram esa nomni faqat UTF-8 baytlarda (filename="…") tushunadi — brauzer ham shunday yuboradi.
function multipart_(payload) {
  var bd = "yj" + Utilities.getUuid().replace(/-/g, ""), out = [];
  function add(s) { var b = Utilities.newBlob("").setDataFromString(s, "UTF-8").getBytes(); for (var i = 0; i < b.length; i += 8192) Array.prototype.push.apply(out, b.slice(i, i + 8192)); }
  function q(s) { return String(s).replace(/"/g, "%22").replace(/\r/g, "%0D").replace(/\n/g, "%0A"); }
  for (var k in payload) {
    var v = payload[k];
    add("--" + bd + "\r\nContent-Disposition: form-data; name=\"" + q(k) + "\"");
    if (typeof v === "string") { add("\r\n\r\n" + v + "\r\n"); continue; }
    add("; filename=\"" + q(v.getName() || k) + "\"\r\nContent-Type: " + (v.getContentType() || "application/octet-stream") + "\r\n\r\n");
    var b = v.getBytes(); for (var i = 0; i < b.length; i += 8192) Array.prototype.push.apply(out, b.slice(i, i + 8192));
    add("\r\n");
  }
  add("--" + bd + "--\r\n");
  return {method: "post", contentType: "multipart/form-data; boundary=" + bd, payload: out, muteHttpExceptions: true};
}

// O'qituvchining o'z chatida qadalgan zaxira faylini o'qib berish. Brauzer api.telegram.org/file/… ni o'qiy olmaydi (CORS),
// shuning uchun avval zaxira chatga siqilgan matn bo'laklari («📦1/11 H4sI…») bo'lib ham borardi. Endi server faylni o'zi o'qiydi.
// Faqat o'z chatidagi qadalgan hujjat: begona file_id bilan boshqa faylni o'qib bo'lmaydi.
function backupFile_(u, p) {
  var ch = tg_("getChat", {chat_id: u.id}), pm = ch.ok && ch.result && ch.result.pinned_message, d = pm && pm.document;
  if (!d) return {ok: false, error_code: 404, description: "Qadalgan zaxira topilmadi"};
  if (p.file_id && String(p.file_id) !== d.file_id && String(p.file_id) !== d.file_unique_id) return {ok: false, error_code: 404, description: "Zaxira yangilangan — qayta urinib ko'ring"};
  var f = tg_("getFile", {file_id: d.file_id});
  if (!f.ok || !f.result.file_path) return {ok: false, error_code: 502, description: f.description || "Faylni olib bo'lmadi"};
  var r = UrlFetchApp.fetch("https://api.telegram.org/file/bot" + env_("BOT_TOKEN") + "/" + f.result.file_path, {muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) return {ok: false, error_code: 502, description: "Faylni yuklab bo'lmadi"};
  return {ok: true, result: {message_id: pm.message_id, text: r.getContentText("UTF-8")}};
}

/* ───────── Telegram yangilanishlari ───────── */
// sent — Telegram xabari yuborilgan vaqt: server xabarni kechikib olsa ham (telefonda brauzer fonda to'xtaydi, trigger daqiqada bir) havola eskirmaydi
function onStart_(from, t, sent) {
  var uid = from.id;
  var old = get_("u:" + uid);
  if (old && old.st === "blocked") return say_(uid, "⛔ Admin sizga bu botdan foydalanishga ruxsat bermagan.");
  var l = null;
  if (t && T_RE.test(t)) { l = get_("l:" + t); if (!l) { l = {st: "new", dev: "", at: now_()}; } }   // ilova «new» ni yuborib ulgurmagan bo'lsa ham
  if (!l || (sent || now_()) - l.at > LINK_TTL || l.st !== "new") {
    if (old && old.st === "ok") return say_(uid, "Siz allaqachon ulangansiz. Yangi qurilmani ulash uchun shu qurilmadagi ilovada «Sozlamalar → Ma'lumotlar → ✈️ Telegram'ni ulash» tugmasini bosing.", {reply_markup: APP_BTN});
    return say_(uid, t ? "⌛ Havola eskirgan. Ilovada «✈️ Telegram'ni ulash» tugmasini qayta bosing."
      : "Assalomu alaykum! Bu «Yo'qlama jurnali» boti.\nUlash uchun ilovada «Sozlamalar → Ma'lumotlar → ✈️ Telegram'ni ulash» tugmasini bosing.", {reply_markup: APP_BTN});
  }
  var ok = (old && old.st === "ok") || isAdmin_(uid) || !manual_();
  var u = saveUser_(from, old, ok);
  if (ok) {
    l.uid = uid; l.st = "ok"; l.k = issueKey_(uid, l.dev); l.at = now_(); set_("l:" + t, l);
    say_(uid, welcome_(true));
    if (!isAdmin_(uid)) toAdmins_((old ? "📱 Yangi qurilma ulandi" : "🆕 Yangi o'qituvchi ulandi") + "\n" + who_(u, l.dev), {inline_keyboard: [[{text: "🚫 Bloklash", callback_data: "bl:" + uid}]]});
  } else {
    l.uid = uid; l.st = "wait"; l.at = now_(); set_("l:" + t, l);
    say_(uid, "📨 So'rovingiz admin'ga yuborildi. Tasdiqlangach ilova o'zi ulanadi.");
    toAdmins_("🆕 <b>Yangi o'qituvchi</b>\n" + who_(u, l.dev), {inline_keyboard: [[{text: "✅ Tasdiqlash", callback_data: "ok:" + uid}, {text: "❌ Rad etish", callback_data: "no:" + uid}]]});
  }
}

/* ───────── Pro ruxsati (Akmal, 2026-12-26) ─────────
   Oddiy rejim hammaga ochiq; Pro — adminga to'langach shu yerda beriladi: 1 oy, 3 oy, 1 yil yoki muddatsiz.
   O'qituvchi yozuvida: pro {till: soniya, 0 — muddatsiz}, ask {k: muddat raqami, at}. Narx va karta — c:pro.
   Ilova ruxsatni whoAmI va ulanish javobida oladi, proAsk bilan so'rov yuboradi. Narx va kartani admin botda yozadi. */
var TERMS = [["1 oy", 1], ["3 oy", 3], ["1 yil", 12], ["muddatsiz", 0]];
var PAY_TPL = "1 oy: 30 000\n3 oy: 80 000\n1 yil: 250 000\nKarta: 8600 0000 0000 0000\nEgasi: Ism Familiya";
function live_(p) { return !!(p && (p.till === 0 || p.till > now_())); }
function day_(ts) { var d = new Date((ts + 18000) * 1000), z = function (n) { return ("0" + n).slice(-2); }; return z(d.getUTCDate()) + "." + z(d.getUTCMonth() + 1) + "." + d.getUTCFullYear(); }   // Toshkent vaqti
function tillTxt_(p) { return p.till === 0 ? "muddatsiz" : day_(p.till) + " gacha"; }
// hozirgi muddat tugamagan bo'lsa ustiga qo'shiladi; kalendar oyi bo'yicha (31-yanvar + 1 oy = 28-fevral)
function addTerm_(p, k) {
  var m = TERMS[k][1]; if (!m || (p && p.till === 0)) return 0;
  var d = new Date((live_(p) ? p.till : now_()) * 1000), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + m);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return Math.floor(d.getTime() / 1000);
}
// takroriy bosish muddatni ikki marta uzaytirmasin: tugmada hozirgi muddat izi turadi
function mark_(p) { return p ? Number(p.till).toString(36) : "n"; }
function askKb_(uid, k, p) {
  return {inline_keyboard: [[{text: "✅ " + TERMS[k][0] + "ga ruxsat berish", callback_data: "pg:" + uid + ":" + k + ":" + mark_(p)}],
    [{text: "Boshqa muddat", callback_data: "pm:" + uid}, {text: "❌ Rad etish", callback_data: "pn:" + uid}]]};
}
function termKb_(uid, p) {
  var b = TERMS.map(function (t, i) { return {text: i === 3 ? "Muddatsiz" : t[0], callback_data: "pg:" + uid + ":" + i + ":" + mark_(p)}; });
  var kb = [b.slice(0, 2), b.slice(2)]; if (live_(p)) kb.push([{text: "🚫 Ruxsatni olib tashlash", callback_data: "pr:" + uid}]);
  return {inline_keyboard: kb};
}
// «1 oy: 30 000 / Karta: … / Egasi: …» — admin yozgan narx xabari; hech bir qator tanilmasa null
function parsePay_(text) {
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
function payTxt_(c) { return ["1 oy", "3 oy", "1 yil"].map(function (t, i) { return t + ": " + (c.p[i] ? c.p[i] + " so'm" : "yozilmagan"); }).join("\n") + "\nKarta: <code>" + esc_(c.card) + "</code>" + (c.owner ? "\nEgasi: " + esc_(c.owner) : ""); }
function proOf_(u) { return {adm: isAdmin_(u.id), pro: live_(u.pro) ? {till: u.pro.till} : null, ask: u.ask ? u.ask.at : null}; }
function proInfo_() {
  var c = get_("c:pro") || {p: ["", "", ""], card: "", owner: ""}, a = admins_()[0], u = a && get_("u:" + a);
  return {ok: true, pro: {p: c.p, card: c.card, owner: c.owner, contact: (u && u.uname) || ""}};
}
function proAsk_(u, p) {
  var k = Number(p.term); if (!(k >= 0 && k <= 2)) k = 0;
  if (isAdmin_(u.id) || (u.pro && u.pro.till === 0)) return {ok: true, result: proOf_(u)};
  var again = u.ask && u.ask.k === k && now_() - u.ask.at < 600;   // qayta-qayta bosilsa adminga bitta xabar
  if (!again) {
    u.ask = {k: k, at: now_()}; set_("u:" + u.id, u);
    var c = get_("c:pro"), pr = c && c.p[k];
    toAdmins_((live_(u.pro) ? "🔄 <b>Pro uzaytirish so'rovi</b>" : "🆕 <b>Pro so'rovi</b>") + "\n" + who_(u) + "\nMuddat: " + TERMS[k][0] + (pr ? " · " + pr + " so'm" : "")
      + (live_(u.pro) ? "\nHozirgi ruxsat: " + tillTxt_(u.pro) : "") + "\n\nTo'lov kelganini tekshirib, ruxsat bering.", askKb_(u.id, k, u.pro));
  }
  return {ok: true, result: proOf_(u)};
}
function proList_(chat) {
  var L = all_("u:").map(function (x) { return x[1]; }).filter(function (u) { return u.st === "ok" && !isAdmin_(u.id); });
  var rank = function (u) { return u.ask ? 0 : live_(u.pro) ? 1 : 2; };
  L.sort(function (a, b) { return rank(a) - rank(b) || String(a.name).localeCompare(String(b.name)); });
  var on = L.filter(function (u) { return live_(u.pro); });
  var text = "💎 <b>Pro rejim</b>\nRuxsati borlar: " + on.length + " ta\nSo'rov kutmoqda: " + L.filter(function (u) { return u.ask; }).length + " ta"
    + (on.length ? "\n\n" + on.slice(0, 60).map(function (u) { return "• " + esc_(u.name) + " — " + tillTxt_(u.pro); }).join("\n") : "")
    + (L.length > 60 ? "\n\nRo'yxatda birinchi 60 ta o'qituvchi." : "") + (L.length ? "\n\nRuxsat berish yoki olib tashlash uchun ismni bosing." : "");
  var kb = [[{text: "💳 Narx va karta", callback_data: "pp:0"}]].concat(L.slice(0, 60).map(function (u) { return [{text: (u.ask ? "⏳ " : live_(u.pro) ? "💎 " : "") + u.name, callback_data: "pu:" + u.id}]; }));
  return say_(chat, text, {reply_markup: {inline_keyboard: kb}});
}
function payAsk_(chat) {
  var c = get_("c:pro"); set_("c:payw:" + chat, now_());
  return say_(chat, "💳 <b>Narx va karta</b>\n" + (c ? "Hozir:\n" + payTxt_(c) : "Hali yozilmagan.") + "\n\nShu ko'rinishda bitta xabar yozing (nusxalab, raqamlarni almashtiring):\n\n<pre>" + PAY_TPL + "</pre>\n\nKarta raqamini Pro oynasini ochgan har kim ko'radi. Bekor qilish: /bekor");
}
// admin «Narx va karta»ni bosgandan keyingi xabari; true — xabar shu yerda ishlandi
function payMsg_(id, text) {
  var w = get_("c:payw:" + id); if (!w || now_() - w > 3600) return false;
  if (/^\/bekor/.test(text)) { del_("c:payw:" + id); say_(id, "Bekor qilindi."); return true; }
  if (text.charAt(0) === "/") return false;
  var c = parsePay_(text);
  if (!c) { say_(id, "Tushunmadim. Kamida bitta narx va 16 xonali karta raqami kerak. Namuna:\n\n<pre>" + PAY_TPL + "</pre>\n\nBekor qilish: /bekor"); return true; }
  set_("c:pro", c); del_("c:payw:" + id); say_(id, "✅ Saqlandi. O'qituvchilar Pro oynasida shuni ko'radi:\n\n" + payTxt_(c)); return true;
}
// Pro tugmalari: pp narx, pu o'qituvchi, pm boshqa muddat, pg ruxsat, pn rad etish, pr olib tashlash
function onPro_(act, u, parts, q, answer, mark) {
  var chat = q.from.id, uid = u.id;
  if (act === "pu") {
    say_(chat, "💎 " + who_(u) + "\nPro: " + (live_(u.pro) ? tillTxt_(u.pro) : "ruxsat yo'q") + (u.ask ? "\nSo'radi: " + TERMS[u.ask.k][0] : "") + "\n\n" + (live_(u.pro) ? "Muddatni uzaytirish:" : "Qancha muddatga ruxsat berasiz?"), {reply_markup: termKb_(uid, u.pro)});
    return answer("");
  }
  if (act === "pm") { if (q.message) tg_("editMessageReplyMarkup", {chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: termKb_(uid, u.pro)}); return answer("Muddatni tanlang"); }
  if (act === "pg") {
    var k = Number(parts[2]); if (!TERMS[k]) return answer("");
    if (u.st !== "ok") return answer("O'qituvchi bloklangan yoki tasdiqlanmagan");
    if (parts[3] !== mark_(u.pro)) { mark("Pro: " + (live_(u.pro) ? tillTxt_(u.pro) : "ruxsat yo'q")); return answer("Bu tugma eskirgan. Ruxsat holati o'zgargan"); }
    u.pro = {till: addTerm_(u.pro, k)}; delete u.ask; set_("u:" + uid, u);
    say_(uid, "💎 Pro rejim ochildi: <b>" + tillTxt_(u.pro) + "</b>.\nIlovada hamma funksiya yoqiladi. Ochilmasa, ilovani yopib qayta oching.", {reply_markup: APP_BTN});
    mark("✅ " + u.name + ": " + tillTxt_(u.pro)); return answer("Ruxsat berildi: " + tillTxt_(u.pro));
  }
  if (act === "pn") {
    if (!u.ask) { mark("So'rov yopilgan"); return answer("So'rov allaqachon yopilgan"); }
    delete u.ask; set_("u:" + uid, u);
    say_(uid, "❌ Pro so'rovingiz tasdiqlanmadi. To'lov bo'yicha adminga yozing."); mark("❌ " + u.name + ": rad etildi"); return answer("Rad etildi");
  }
  if (act === "pr") {
    if (!live_(u.pro)) { mark("Pro ruxsati yo'q"); return answer("Ruxsat allaqachon yo'q"); }
    delete u.pro; set_("u:" + uid, u);
    say_(uid, "Pro ruxsati olib tashlandi. Dastur Oddiy rejimda ishlaydi, ma'lumotlaringiz saqlangan."); mark("🚫 " + u.name + ": Pro olib tashlandi"); return answer("Olib tashlandi");
  }
  return answer("");
}

function usersList_(chat) {
  var L = all_("u:").map(function (x) { return x[1]; }).sort(function (a, b) { return (a.st + a.name).localeCompare(b.st + b.name); });
  if (!L.length) return say_(chat, "Hali o'qituvchi ulanmagan.");
  var st = {ok: "faol", wait: "kutmoqda", blocked: "bloklangan"};
  var text = "👥 <b>O'qituvchilar: " + L.length + " ta</b>\n" + L.slice(0, 60).map(function (u, i) { return (i + 1) + ". " + esc_(u.name) + (u.uname ? " @" + esc_(u.uname) : "") + " — " + (st[u.st] || u.st); }).join("\n");
  var kb = L.filter(function (u) { return !isAdmin_(u.id); }).slice(0, 40).map(function (u) {
    return [u.st === "blocked" ? {text: "↩ " + u.name, callback_data: "ub:" + u.id} : u.st === "wait" ? {text: "✅ " + u.name, callback_data: "ok:" + u.id} : {text: "🚫 " + u.name, callback_data: "bl:" + u.id}]; });
  return say_(chat, text + (kb.length ? "\n\nTugma: 🚫 bloklash · ↩ blokdan chiqarish · ✅ tasdiqlash" : ""), kb.length ? {reply_markup: {inline_keyboard: kb}} : {});
}
function status_(chat) {
  var L = all_("u:").map(function (x) { return x[1]; }), c = function (s) { return L.filter(function (u) { return u.st === s; }).length; };
  var g = all_("g:").reduce(function (n, x) { return n + (x[1] || []).length; }, 0);
  return say_(chat, "📈 <b>Holat</b>\nFaol o'qituvchilar: " + c("ok") + "\nTasdiq kutmoqda: " + c("wait") + "\nBloklangan: " + c("blocked") + "\nOta-onalar guruhlari: " + g + "\nUlanish: " + (manual_() ? "🔒 admin tasdig'i bilan" : "🟢 tasdiqsiz"));
}

function onCallback_(q) {
  var parts = String(q.data || "").split(":"), act = parts[0], uid = Number(parts[1]);
  var answer = function (text) { return tg_("answerCallbackQuery", {callback_query_id: q.id, text: text}); };
  if (!isAdmin_(q.from.id)) return answer("Faqat admin uchun");
  if (act === "pp") { payAsk_(q.from.id); return answer(""); }
  var u = get_("u:" + uid);
  if (!u) return answer("O'qituvchi topilmadi");
  var mark = function (txt) { if (q.message) tg_("editMessageReplyMarkup", {chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: {inline_keyboard: [[{text: txt, callback_data: "x:0"}]]}}); };
  if (/^p[umgnr]$/.test(act)) return onPro_(act, u, parts, q, answer, mark);
  var setSt = function (st) { u.st = st; set_("u:" + uid, u); };
  if (act === "ok") {
    setSt("ok");
    all_("l:").forEach(function (x) { if (x[1].uid === uid && x[1].st === "wait") { x[1].st = "ok"; x[1].k = issueKey_(uid, x[1].dev); x[1].at = now_(); set_(x[0], x[1]); } });
    say_(uid, welcome_(false)); mark("✅ " + u.name + " tasdiqlandi"); return answer("Tasdiqlandi");
  }
  if (act === "no") {
    setSt("blocked");
    all_("l:").forEach(function (x) { if (x[1].uid === uid && x[1].st === "wait") { x[1].st = "no"; x[1].at = now_(); set_(x[0], x[1]); } });
    say_(uid, "❌ Admin so'rovingizni rad etdi. Savol bo'lsa, maktab adminiga murojaat qiling."); mark("❌ " + u.name + " rad etildi"); return answer("Rad etildi");
  }
  if (act === "bl") { setSt("blocked"); delKeys_(uid); say_(uid, "⛔ Admin ulanishingizni to'xtatdi. Ilova endi bu botga yubormaydi."); mark("🚫 " + u.name + " bloklandi"); return answer("Bloklandi"); }
  if (act === "ub") { setSt("ok"); say_(uid, "↩ Admin blokni olib tashladi. Ilovada «✈️ Telegram'ni ulash» tugmasini qayta bosing."); mark("↩ " + u.name + " blokdan chiqarildi"); return answer("Blokdan chiqarildi"); }
  return answer("");
}

function onMyChat_(m) {
  var ch = m.chat, st = m.new_chat_member && m.new_chat_member.status;
  if (!ch || (ch.type !== "group" && ch.type !== "supergroup")) return;
  if (st === "left" || st === "kicked") {
    all_("g:").forEach(function (x) { var gs = (x[1] || []).filter(function (g) { return g.id !== ch.id; }); if (gs.length !== (x[1] || []).length) set_(x[0], gs); });
    return;
  }
  var u = get_("u:" + m.from.id);
  if (!u || u.st !== "ok") { say_(ch.id, "Bu botni faqat ulangan o'qituvchi guruhga qo'sha oladi."); tg_("leaveChat", {chat_id: ch.id}); return; }
  var gs = (get_("g:" + u.id) || []).filter(function (g) { return g.id !== ch.id; });
  gs.push({id: ch.id, title: ch.title || String(ch.id)}); set_("g:" + u.id, gs);
  say_(u.id, "👥 «" + esc_(ch.title || ch.id) + "» guruhiga qo'shildim. Ilovada «Kunlik hisobot → Ota-onalar guruhlari» ichida uni sinfga biriktiring.");
}

function onMessage_(m) {
  if (m.migrate_to_chat_id) {
    all_("g:").forEach(function (x) { var ch = false; (x[1] || []).forEach(function (g) { if (g.id === m.chat.id) { g.id = m.migrate_to_chat_id; ch = true; } }); if (ch) set_(x[0], x[1]); });
    return;
  }
  if (!m.from || !m.chat || m.chat.type !== "private" || typeof m.text !== "string") return;
  var id = m.from.id, text = m.text.trim(), adm = isAdmin_(id);
  var s = text.match(/^\/start(?:@\w+)?(?:\s+(\S+))?$/);
  if (s) { onStart_(m.from, s[1] || "", m.date); if (adm) say_(id, "Siz adminsiz. Pastdagi tugmalar faqat sizga ko'rinadi. Tugmalar 1 daqiqagacha kechikib javob berishi mumkin.", {reply_markup: adminKb_()}); return; }
  if (adm && (text === "💎 Pro" || text === "/pro")) return proList_(id);
  if (adm && text === "👥 O'qituvchilar") return usersList_(id);
  if (adm && text === "📈 Holat") return status_(id);
  if (adm && (text === "🔒 Tasdiq bilan" || text === "🟢 Tasdiqsiz ulanish")) {
    var m2 = !manual_(); P_().setProperty("c:manual", m2 ? "1" : "0");
    return say_(id, m2 ? "🔒 Endi yangi o'qituvchi siz tasdiqlagandan keyin ulanadi." : "🟢 Endi o'qituvchi bitta tugma bilan darhol ulanadi, sizga faqat xabar keladi.", {reply_markup: adminKb_()});
  }
  if (adm && payMsg_(id, text)) return;
  var u = get_("u:" + id), n = u ? all_("k:").filter(function (x) { return x[1].uid === id; }).length : 0;
  return say_(id, !u ? "Siz hali ulanmagansiz. Ilovada «Sozlamalar → Ma'lumotlar → ✈️ Telegram'ni ulash» tugmasini bosing."
    : u.st === "ok" ? "✅ Ulangansiz. Ulangan qurilmalar: " + n + " ta." : u.st === "wait" ? "⏳ Admin tasdig'i kutilmoqda." : "⛔ Ulanish to'xtatilgan.", {reply_markup: APP_BTN});
}
