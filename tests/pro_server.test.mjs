// Pro ruxsati (Akmal, 2026-12-26): so'rov, narx va karta, ruxsat, uzaytirish, rad etish, olib tashlash.
// Bitta ssenariy ikkala serverda ham o'tadi: Apps Script (bot-server/gas/Code.gs) va Cloudflare (bot-server/worker.js).
import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {makeGas, initData} from "./gas_harness.mjs";
import worker from "../bot-server/worker.js";

const ADMIN = 100, T1 = 200, T2 = 300;
const msg = (id, text) => ({message: {from: {id, first_name: id === ADMIN ? "Akmal" : "Dilnoza Karimova", username: "u" + id}, chat: {id, type: "private"}, text}});
const cb = (data, from = ADMIN) => ({callback_query: {id: "q", from: {id: from}, data, message: {chat: {id: from}, message_id: 7}}});

function gas() {
  const S = makeGas(); S.get({a: "setup", s: "sir"});
  return {
    up: async (u) => { S.push(u); S.ctx.tick(); },
    connect: async (id, t) => { S.post({a: "new", t, d: "Chrome"}); S.push(msg(id, "/start " + t)); return S.get({a: "link", t}); },
    api: async (k, m, p = {}) => S.post({a: "api", k, m, p}),
    pro: async () => S.get({a: "pro"}),
    mini: async (d) => S.post({a: "mini", d, dev: "Telegram · android"}),
    token: "TOK",
    log: () => S.log.filter((x) => x.m !== "getUpdates"),
  };
}
async function cloudflare(t0) {
  const db = new DatabaseSync(":memory:"), sent = [], real = globalThis.fetch;
  t0.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async (url, opt = {}) => { const m = String(url).match(/\/(\w+)$/)[1]; sent.push({m, p: JSON.parse(opt.body || "{}")}); return new Response(JSON.stringify({ok: true, result: m === "getMe" ? {id: 1, username: "Bot"} : {message_id: 1}})); };
  const st = (sql, a = []) => ({bind: (...b) => st(sql, b), first: async () => db.prepare(sql).get(...a) ?? null, all: async () => ({results: db.prepare(sql).all(...a)}), run: async () => { db.prepare(sql).run(...a); }});
  const env = {BOT_TOKEN: "TOKEN", ADMIN_IDS: String(ADMIN), SETUP_SECRET: "sir", DB: {prepare: (s) => st(s)}};
  const call = (path, init) => worker.fetch(new Request("https://b.example" + path, init), env);
  await call("/setup?s=sir");
  const secret = sent.find((x) => x.m === "setWebhook").p.secret_token;
  const up = (u) => call("/tg", {method: "POST", headers: {"X-Telegram-Bot-Api-Secret-Token": secret}, body: JSON.stringify(u)});
  return {
    up,
    connect: async (id, t) => { await call("/go/" + t); await up(msg(id, "/start " + t)); return (await call("/link/" + t)).json(); },
    api: async (k, m, p = {}) => { const fd = new FormData(); fd.append("_k", k); for (const x in p) fd.append(x, p[x]); return (await call("/api/" + m, {method: "POST", body: fd})).json(); },
    pro: async () => (await call("/pro")).json(),
    mini: async (d) => (await call("/mini", {method: "POST", body: JSON.stringify({d, dev: "Telegram · android"})})).json(),
    token: "TOKEN",
    log: () => sent,
  };
}

const uzDay = (ts) => { const d = new Date((ts + 18000) * 1000).toISOString(); return `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`; };
const months = (ts, n) => { const d = new Date(ts * 1000), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return Math.floor(d / 1000); };

for (const [name, make] of [["Apps Script", gas], ["Cloudflare", cloudflare]]) {
  test(`Pro ruxsati (${name}): so'rov → ruxsat → uzaytirish → olib tashlash`, async (t) => {
    const S = await make(t), to = (id) => S.log().filter((x) => x.m === "sendMessage" && x.p.chat_id === id);
    const adm = await S.connect(ADMIN, "tAdm34567890abcdefXY"), a = await S.connect(T1, "tTch34567890abcdefXY");
    assert.equal(a.pro, null);
    const me = async (k = a.key) => (await S.api(k, "whoAmI")).result;
    assert.deepEqual(await me(), {adm: false, pro: null, ask: null});
    assert.ok(to(ADMIN).some((x) => JSON.stringify(x.p.reply_markup || "").includes("💎 Pro")), "admin klaviaturasida Pro bor");
    assert.ok(!to(T1).some((x) => JSON.stringify(x.p.reply_markup || "").includes("💎 Pro")), "o'qituvchida yo'q");

    // narx va karta
    assert.deepEqual((await S.pro()).pro, {p: ["", "", ""], card: "", owner: "", contact: "u100"});
    await S.up(cb("pp:0", T1)); assert.equal((await S.pro()).pro.card, "");
    await S.up(cb("pp:0")); await S.up(msg(ADMIN, "salom")); assert.match(to(ADMIN).at(-1).p.text, /Tushunmadim/);
    await S.up(msg(ADMIN, "1 oy: 30000\n3 oy: 80 000 so'm\n1 yil - 250000\nKarta: 8600123412341234\nEgasi: A <B>"));
    assert.deepEqual((await S.pro()).pro, {p: ["30 000", "80 000", "250 000"], card: "8600 1234 1234 1234", owner: "A <B>", contact: "u100"});
    assert.match(to(ADMIN).at(-1).p.text, /A &lt;B&gt;/);
    await S.up(msg(ADMIN, "1 oy: 1\nKarta: 1111111111111111")); assert.equal((await S.pro()).pro.p[0], "30 000", "faqat tugmadan keyin o'zgaradi");

    // so'rov: takror bosish adminga ikkinchi xabar yubormaydi
    let n = to(ADMIN).length;
    const r = await S.api(a.key, "proAsk", {term: "1"}); assert.ok(r.ok && r.result.ask > 0 && r.result.pro === null);
    await S.api(a.key, "proAsk", {term: "1"});
    assert.equal(to(ADMIN).length, n + 1);
    const q = to(ADMIN).at(-1).p; assert.match(q.text, /Pro so'rovi[\s\S]*3 oy · 80 000 so'm/);
    const give = q.reply_markup.inline_keyboard[0][0]; assert.equal(give.text, "✅ 3 oyga ruxsat berish");
    assert.deepEqual(q.reply_markup.inline_keyboard[1].map((b) => b.callback_data), [`pm:${T1}`, `pn:${T1}`]);

    // begona bosa olmaydi; admin bosadi; ikkinchi bosish muddatni qayta uzaytirmaydi
    await S.up(cb(give.callback_data, T1)); assert.equal((await me()).pro, null);
    const now = Math.floor(Date.now() / 1000);
    await S.up(cb(give.callback_data)); const g1 = await me();
    assert.ok(Math.abs(g1.pro.till - months(now, 3)) < 5); assert.equal(g1.ask, null);
    assert.ok(to(T1).at(-1).p.text.includes(uzDay(g1.pro.till)));
    await S.up(cb(give.callback_data)); assert.equal((await me()).pro.till, g1.pro.till);

    // yangi qurilma: ruxsat saqlanadi va ulanish javobida keladi
    const b = await S.connect(T1, "tTc234567890abcdefXY"); assert.equal(b.pro.till, g1.pro.till);
    assert.equal((await me(b.key)).pro.till, g1.pro.till);

    // uzaytirish mavjud muddat ustiga qo'shiladi, «Boshqa muddat» tugmalari
    await S.api(a.key, "proAsk", {term: "0"}); assert.match(to(ADMIN).at(-1).p.text, /uzaytirish so'rovi/);
    await S.up(cb(`pm:${T1}`)); const kb = S.log().filter((x) => x.m === "editMessageReplyMarkup").at(-1).p.reply_markup.inline_keyboard.flat();
    assert.deepEqual(kb.map((x) => x.text), ["1 oy", "3 oy", "1 yil", "Muddatsiz", "🚫 Ruxsatni olib tashlash"]);
    await S.up(cb(kb[2].callback_data)); assert.ok(Math.abs((await me()).pro.till - months(g1.pro.till, 12)) < 5);

    // rad etish mavjud ruxsatni olmaydi
    await S.api(a.key, "proAsk", {term: "2"}); await S.up(cb(`pn:${T1}`));
    const g2 = await me(); assert.ok(g2.pro && g2.ask === null); assert.match(to(T1).at(-1).p.text, /tasdiqlanmadi/);

    // ro'yxat, muddatsiz, olib tashlash
    await S.connect(T2, "tT2234567890abcdefXY"); await S.up(msg(ADMIN, "💎 Pro"));
    const l = to(ADMIN).at(-1).p; assert.match(l.text, /Ruxsati borlar: 1 ta\nSo'rov kutmoqda: 0 ta/); assert.equal(l.reply_markup.inline_keyboard.length, 3);
    await S.up(cb(`pu:${T1}`)); const card = to(ADMIN).at(-1).p.reply_markup.inline_keyboard.flat();
    await S.up(cb(card[3].callback_data)); assert.deepEqual((await me()).pro, {till: 0});
    await S.up(cb(`pr:${T1}`)); assert.equal((await me()).pro, null); assert.match(to(T1).at(-1).p.text, /ma'lumotlaringiz saqlangan/);

    // admin o'zi so'ramaydi
    n = to(ADMIN).length; assert.equal((await S.api(adm.key, "proAsk", {term: "0"})).result.adm, true); assert.equal(to(ADMIN).length, n);
  });
}

test("Pro muddati: oy oxiri va muddati o'tgan ruxsat", () => {
  const {ctx} = makeGas(), at = (s) => Date.parse(s) / 1000;
  const far = at("2099-01-31T10:00:00Z");
  assert.equal(ctx.addTerm_({till: far}, 0), at("2099-02-28T10:00:00Z"));
  assert.equal(ctx.addTerm_({till: 0}, 0), 0, "muddatsiz qisqarmaydi");
  assert.ok(ctx.addTerm_({till: 1000}, 0) > Date.now() / 1000, "eskirgan muddat bugundan hisoblanadi");
  assert.equal(ctx.day_(at("2026-12-26T20:00:00Z")), "27.12.2026", "Toshkent kuni");
  assert.equal(ctx.live_({till: 1000}), false);
});

for (const [name, make] of [["Apps Script", gas], ["Cloudflare", cloudflare]]) {
  test(`Mini App (${name}): imzoli initData bilan ulanish, soxta va eskirgani rad etiladi, tasdiq va bloklash`, async (t) => {
    const S = await make(t), U = {id: T1, first_name: "Dilnoza +&= o'g'li", last_name: "Ёқуб", username: "u200"}, token = S.token;
    const to = (id) => S.log().filter((x) => x.m === "sendMessage" && x.p.chat_id === id);
    const btn = S.log().find((x) => x.m === "setChatMenuButton"); assert.equal(btn.p.menu_button.type, "web_app"); assert.match(btn.p.menu_button.web_app.url, /^https:/);
    const d = initData(U, {token}), a = await S.mini(d);
    assert.equal(a.st, "ok"); assert.equal(a.chat, T1); assert.equal(a.name, "Dilnoza +&= o'g'li Ёқуб"); assert.equal(a.adm, false); assert.equal(a.pro, null);
    assert.equal((await S.api(a.key, "whoAmI")).ok, true);
    assert.equal(to(ADMIN).length, 1); assert.equal(to(T1).length, 0, "o'qituvchiga ortiqcha xabar yo'q");
    await S.mini(initData(U, {token})); assert.equal(to(ADMIN).length, 1, "qayta ochilganda adminga xabar yo'q");
    // imzo: begona token, o'zgartirilgan ID, eskirgan vaqt, bo'sh
    for (const bad of [initData(U, {token: "BOSHQA"}), d.replace("200", "100"), initData(U, {token, at: Math.floor(Date.now() / 1000) - 90000}), "", "hash=1", "%"]) { const r = await S.mini(bad); assert.equal(r.ok, false); assert.equal(r.error_code, 401); assert.ok(!r.key); }
    // Pro ruxsati saqlanadi
    await S.up(cb(`pg:${T1}:3:n`)); assert.deepEqual((await S.mini(initData(U, {token}))).pro, {till: 0});
    // «Tasdiq bilan»
    await S.up(msg(ADMIN, "🟢 Tasdiqsiz ulanish"));
    const V = {id: T2, first_name: "Yangi"}; assert.equal((await S.mini(initData(V, {token}))).st, "wait");
    await S.up(cb(`ok:${T2}`)); assert.equal((await S.mini(initData(V, {token}))).st, "ok");
    await S.up(cb(`bl:${T2}`)); assert.equal((await S.mini(initData(V, {token}))).error_code, 403);
    assert.equal((await S.mini(initData({id: ADMIN, first_name: "Akmal"}, {token}))).adm, true);
  });
}

test("Mini App: kod yangilangach menyu tugmasini tick o'zi bir marta o'rnatadi", () => {
  const S = makeGas(), n = () => S.log.filter((x) => x.m === "setChatMenuButton").length;
  S.ctx.tick(); S.ctx.tick(); assert.equal(n(), 1);
});
