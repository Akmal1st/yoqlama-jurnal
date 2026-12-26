// Umumiy bot — Google Apps Script serveri (bot-server/gas/Code.gs): ulanish, ruxsatlar, admin, guruhlar.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {makeGas} from "./gas_harness.mjs";

const ADMIN = 100, T1 = 200, T2 = 300;
const start = (S, id, t, name = "Dilnoza Karimova") => S.push({message: {from: {id, first_name: name, username: "u" + id}, chat: {id, type: "private"}, text: t ? "/start " + t : "/start"}});
function connect(S, id, t) { S.post({a: "new", t, d: "Chrome · Android"}); start(S, id, t); return S.get({a: "link", t}); }
const api = (S, k, m, p = {}, f) => S.post({a: "api", k, m, p, f});
function mk() { const S = makeGas(); assert.equal(S.get({a: "setup", s: "sir"}).ok, true); return S; }

test("sozlash: webhook o'chiriladi, har daqiqalik trigger bir marta qo'shiladi", () => {
  const S = makeGas();
  assert.equal(S.get({a: "setup", s: "xato"}).ok, false);
  const r = S.get({a: "setup", s: "sir"});
  assert.equal(r.bot, "YoqlamaJurnalbot");
  assert.ok(S.log.some((x) => x.m === "deleteWebhook"));
  S.get({a: "setup", s: "sir"});
  assert.deepEqual(S.triggers.map((t) => t.getHandlerFunction()), ["tick"]);
  assert.equal(S.get({}).bot, "YoqlamaJurnalbot");
});

test("bitta tugma: /start ilova so'raganda qayta ishlanadi, kalit bir marta beriladi", () => {
  const S = mk(), t = "tA1234567890abcdefXY";
  assert.equal(S.get({a: "link", t}).st, "none", "hali Boshlash bosilmagan");
  S.post({a: "new", t, d: "Chrome · Android"});
  assert.equal(S.get({a: "link", t}).st, "new");
  start(S, T1, t);
  const r = S.get({a: "link", t});
  assert.equal(r.st, "ok"); assert.equal(r.chat, T1); assert.equal(r.bot, "YoqlamaJurnalbot"); assert.ok(r.key.length >= 60);
  assert.ok(S.log.some((x) => x.m === "sendMessage" && x.p.chat_id === T1 && /Ilova ulandi/.test(x.p.text)));
  const adm = S.log.find((x) => x.m === "sendMessage" && x.p.chat_id === ADMIN);
  assert.match(adm.p.text, /Yangi o'qituvchi ulandi/); assert.match(adm.p.text, /Chrome · Android/);
  assert.equal(S.get({a: "link", t}).st, "none");
  // ilova «new» ni yubora olmagan bo'lsa ham ulanadi
  const t2 = "tB1234567890abcdefXY"; start(S, T2, t2);
  assert.equal(S.get({a: "link", t: t2}).st, "ok");
  // yangilanish ikki marta qayta ishlanmaydi
  const n = S.log.length; S.ctx.tick(); assert.equal(S.log.filter((x) => x.m !== "getUpdates").length, S.log.slice(0, n).filter((x) => x.m !== "getUpdates").length);
});

test("uzatish: o'z chati va o'zi qo'shgan guruh, fayl base64 dan blob bo'ladi", () => {
  const S = mk();
  const {key} = connect(S, T1, "tC1234567890abcdefXY"), {key: key2} = connect(S, T2, "tD1234567890abcdefXY");
  const doc = {document: {n: "journal.json", t: "application/json", b: Buffer.from('{"classes":[]}').toString("base64")}};
  let r = api(S, key, "sendDocument", {chat_id: String(T1), caption: "zaxira"}, doc);
  assert.equal(r.ok, true);
  const sd = S.log.at(-1); assert.equal(sd.m, "sendDocument"); assert.deepEqual(sd.p.document, {size: 14, type: "application/json", name: "journal.json"}); assert.equal(sd.p.k, undefined);
  r = api(S, key, "sendMessage", {chat_id: String(T1), text: "x", reply_markup: {inline_keyboard: []}});
  assert.equal(r.ok, true); assert.equal(typeof S.log.at(-1).p.reply_markup, "string");
  assert.equal(api(S, key, "sendMessage", {chat_id: String(T2), text: "x"}).error_code, 403);
  assert.equal(api(S, "soxta", "sendMessage", {chat_id: String(T1), text: "x"}).error_code, 401);
  assert.equal(api(S, key, "getUpdates", {}).error_code, 403);
  S.push({my_chat_member: {chat: {id: -555, type: "group", title: "7-A ota-onalar"}, from: {id: T1}, new_chat_member: {status: "member", user: {id: 1}}}});
  assert.deepEqual(api(S, key, "myGroups").result, [{id: -555, title: "7-A ota-onalar"}], "myGroups yangilanishlarni o'zi oladi");
  assert.equal(api(S, key, "sendPhoto", {chat_id: "-555", photo: "PH1"}).ok, true);
  assert.equal(api(S, key2, "sendPhoto", {chat_id: "-555", photo: "PH1"}).error_code, 403);
  assert.equal(api(S, key, "getChat", {chat_id: "-555"}).error_code, 403);
  S.push({message: {chat: {id: -555, type: "group"}, migrate_to_chat_id: -100555}}); S.ctx.tick();
  assert.equal(api(S, key, "sendMessage", {chat_id: "-100555", text: "x"}).ok, true);
  S.push({my_chat_member: {chat: {id: -100555, type: "supergroup", title: "7-A"}, from: {id: T1}, new_chat_member: {status: "kicked", user: {id: 1}}}}); S.ctx.tick();
  assert.equal(api(S, key, "sendMessage", {chat_id: "-100555", text: "x"}).error_code, 403);
  S.push({my_chat_member: {chat: {id: -9, type: "group", title: "Begona"}, from: {id: 999}, new_chat_member: {status: "member", user: {id: 1}}}}); S.ctx.tick();
  assert.ok(S.log.some((x) => x.m === "leaveChat" && x.p.chat_id === -9));
});

test("admin: bloklash, Tasdiq bilan rejimi, ro'yxat va holat", () => {
  const S = mk();
  const {key} = connect(S, T1, "tE1234567890abcdefXY");
  S.push({callback_query: {id: "q1", from: {id: ADMIN}, data: "bl:" + T1}}); S.ctx.tick();
  assert.equal(api(S, key, "sendMessage", {chat_id: String(T1), text: "x"}).error_code, 401);
  S.push({callback_query: {id: "q2", from: {id: T2}, data: "ub:" + T1}}); S.ctx.tick();
  assert.equal(S.log.filter((x) => x.m === "answerCallbackQuery").at(-1).p.text, "Faqat admin uchun");
  S.push({message: {from: {id: ADMIN}, chat: {id: ADMIN, type: "private"}, text: "🟢 Tasdiqsiz ulanish"}}); S.ctx.tick();
  const t = "tF1234567890abcdefXY";
  S.post({a: "new", t, d: ""}); start(S, T2, t);
  assert.equal(S.get({a: "link", t}).st, "wait");
  const req = S.log.find((x) => x.p.chat_id === ADMIN && /Yangi o'qituvchi<\/b>/.test(x.p.text || ""));
  assert.deepEqual(req.p.reply_markup.inline_keyboard[0].map((b) => b.callback_data), ["ok:" + T2, "no:" + T2]);
  S.push({callback_query: {id: "q3", from: {id: ADMIN}, data: "ok:" + T2, message: {chat: {id: ADMIN}, message_id: 5}}});
  const r = S.get({a: "link", t});
  assert.equal(r.st, "ok"); assert.equal(api(S, r.key, "sendMessage", {chat_id: String(T2), text: "x"}).ok, true);
  S.push({message: {from: {id: ADMIN}, chat: {id: ADMIN, type: "private"}, text: "👥 O'qituvchilar"}}); S.ctx.tick();
  assert.match(S.log.filter((x) => x.m === "sendMessage").at(-1).p.text, /O'qituvchilar: 2 ta/);
  S.push({message: {from: {id: ADMIN}, chat: {id: ADMIN, type: "private"}, text: "📈 Holat"}}); S.ctx.tick();
  assert.match(S.log.filter((x) => x.m === "sendMessage").at(-1).p.text, /Bloklangan: 1/);
  // eski havolalar tozalanadi
  S.props.set("l:eskiHavola1234567890", JSON.stringify({st: "new", at: 1})); S.ctx.tick();
  assert.equal(S.props.has("l:eskiHavola1234567890"), false);
});

test("zaxira faylini server o'qib beradi: faqat o'z chatidagi qadalgan hujjat", () => {
  const S = mk();
  const {key} = connect(S, T1, "tG1234567890abcdefXY"), {key: key2} = connect(S, T2, "tH1234567890abcdefXY");
  assert.equal(api(S, key, "backupFile", {file_id: "-"}).error_code, 404, "hali qadalgan zaxira yo'q");
  const json = JSON.stringify({classes: [{name: "7-A", students: [{name: "Ali Valiyev"}]}]});
  const m = api(S, key, "sendDocument", {chat_id: String(T1)}, {document: {n: "j.json", t: "application/json", b: Buffer.from(json).toString("base64")}}).result;
  api(S, key, "pinChatMessage", {chat_id: String(T1), message_id: String(m.message_id)});
  const r = api(S, key, "backupFile", {file_id: m.document.file_id});
  assert.equal(r.ok, true); assert.equal(r.result.text, json); assert.equal(r.result.message_id, m.message_id);
  assert.equal(api(S, key, "backupFile", {file_id: "-"}).error_code, 404, "boshqa file_id — yo'q");
  assert.equal(api(S, key2, "backupFile", {file_id: m.document.file_id}).error_code, 404, "boshqa o'qituvchi o'qiy olmaydi");
  assert.ok(!S.log.some((x) => x.m === "getChat" && x.p.chat_id !== T1 && x.p.chat_id !== T2));
});

test("havola: Telegram xabari kechikib qayta ishlansa ham eskirmaydi (xabar vaqti hisoblanadi)", () => {
  const S = mk(), t = "tL1234567890abcdefXY", real = Date.now, clock = (ms) => vm.runInContext(`Date.now = () => ${ms}`, S.ctx);
  vm.runInContext("this.__now = Date.now", S.ctx);
  try {
    const t0 = real(); S.post({a: "new", t, d: "Chrome · Android"});
    // «Boshlash» 1 daqiqadan keyin bosildi, server esa xabarni 25 daqiqadan keyin oldi (telefonda brauzer fonda, trigger yo'q)
    S.push({message: {from: {id: T1, first_name: "Dilnoza"}, chat: {id: T1, type: "private"}, date: Math.floor(t0 / 1000) + 60, text: "/start " + t}});
    clock(t0 + 25 * 60e3);
    const r = S.get({a: "link", t});
    assert.equal(r.st, "ok", JSON.stringify(r));
    // 31 daqiqadan keyin bosilgan «Boshlash» — eskirgan
    const t2 = "tM1234567890abcdefXY"; S.post({a: "new", t: t2, d: ""});
    S.push({message: {from: {id: T2, first_name: "Ali"}, chat: {id: T2, type: "private"}, date: Math.floor((t0 + 25 * 60e3) / 1000) + 31 * 60, text: "/start " + t2}});
    clock(t0 + 57 * 60e3);
    S.ctx.tick();
    assert.ok(S.log.some((x) => x.m === "sendMessage" && x.p.chat_id === T2 && /Havola eskirgan/.test(x.p.text)));
  } finally { vm.runInContext("Date.now = this.__now", S.ctx); }
  assert.equal(S.get({}).v, 10); assert.equal(S.get({}).tick, true);
});

test("eski Cloudflare webhook'i qolgan bo'lsa (409), server uni o'zi o'chiradi va xabarni oladi", () => {
  const S = mk(), t = "tN1234567890abcdefXY";
  S.hook.url = "https://jurnal-bot.example.workers.dev/tg";
  S.post({a: "new", t, d: ""}); start(S, T1, t);
  assert.equal(S.get({a: "link", t}).st, "ok");
  assert.equal(S.hook.url, "");
});

test("eMaktab: server faqat emaktab.uz so'rovlarini uzatadi, cookie va qayta yo'naltirish ilovaga qaytadi", () => {
  const S = makeGas({emk: (url, opt) => {
    if (url === "https://login.emaktab.uz/") return {status: 302, headers: {Location: "/login", "Set-Cookie": ["a=1; path=/", "b=2; domain=.emaktab.uz"]}};
    if (url.endsWith("/excel")) return {status: 200, headers: {"content-type": "application/vnd.ms-excel"}, body: Buffer.from([0xd0, 0xcf, 0x11, 0xe0])};
    return {status: 200, headers: {"Content-Type": "text/html"}, body: `<p>${opt.method} ${opt.payload || ""}</p>`};
  }});
  const r = S.post({a: "emk", r: [{u: "https://login.emaktab.uz/"}, {u: "https://schools.emaktab.uz/v2/excel", bin: 1},
    {u: "https://login.emaktab.uz/login", m: "post", d: "login=x&password=y", c: "a=1"}, {u: "https://evil.example/emaktab.uz/"}, {u: "http://emaktab.uz/"}]}).r;
  assert.equal(r[0].s, 302); assert.equal(r[0].l, "/login"); assert.deepEqual(r[0].c, ["a=1; path=/", "b=2; domain=.emaktab.uz"]);
  assert.equal(r[1].b, Buffer.from([0xd0, 0xcf, 0x11, 0xe0]).toString("base64"));
  assert.match(r[2].b, /post login=x&password=y/);
  assert.equal(r[3].e, "faqat emaktab.uz"); assert.equal(r[4].e, "faqat emaktab.uz");
  const calls = S.log.filter((x) => x.m === "emk");
  assert.equal(S.log.filter((x) => x.m === "fetchAll").length, 1, "bir yo'la (parallel)");
  assert.equal(calls.length, 3); assert.equal(calls[2].p.cookie, "a=1"); assert.ok(calls.every((x) => x.p.redirects === false));
  assert.equal(S.log.filter((x) => x.m === "fetchAll").length, 1, "bir yo'la (parallel)");
  assert.equal(S.get({}).v, 10);
  assert.ok(![...S.props.keys()].some((k) => /emk|pass|cook/i.test(k)), "hech narsa saqlanmaydi");
});

test("admin: ulanishda va whoAmI bilan ilova adminni o'zi aniqlaydi (Ota-onalar eMaktab'i doim yoqiq)", () => {
  const S = mk();
  const a = connect(S, ADMIN, "tAdm34567890abcdefXY"), t = connect(S, T1, "tTch34567890abcdefXY");
  assert.equal(a.adm, true); assert.equal(t.adm, false);
  assert.deepEqual(api(S, a.key, "whoAmI").result, {adm: true, pro: null, ask: null});
  assert.deepEqual(api(S, t.key, "whoAmI").result, {adm: false, pro: null, ask: null});
  assert.equal(api(S, "soxta", "whoAmI").error_code, 401);
  assert.equal(S.log.filter((x) => x.m === "whoAmI").length, 0, "Telegram'ga so'rov ketmaydi");
});

test("fayl nomi: yangi alifbo harflari (ö ğ ş ç), kirill va tutuq Telegram'ga UTF-8 bo'lib boradi", () => {
  const S = mk();
  const {key} = connect(S, T1, "tE1234567890abcdefXY");
  const name = "7-A Çorak hisoboti — Ödamlar, Ğalaba, Şarq, Ma'rifat, Кирилл \"q\".pdf", pdf = Buffer.from("%PDF-1.4 ö");
  const r = api(S, key, "sendDocument", {chat_id: String(T1), caption: "📄 Ç ş"}, {document: {n: name, t: "application/pdf", b: pdf.toString("base64")}});
  assert.equal(r.ok, true);
  const sd = S.log.at(-1);
  assert.deepEqual(sd.p.document, {size: pdf.length, type: "application/pdf", name: name.replace(/"/g, "%22")});
  assert.equal(sd.p.caption, "📄 Ç ş"); assert.equal(sd.p.chat_id, String(T1));
});
