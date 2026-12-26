// Google Apps Script serverini (bot-server/gas/Code.gs) Node'da ishga tushirish: GAS xizmatlari va Telegram soxta.
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {createHash, createHmac, randomUUID} from "node:crypto";

const CODE = readFileSync(new URL("../bot-server/gas/Code.gs", import.meta.url), "utf8");
const signed = (buf) => [...buf].map((b) => (b > 127 ? b - 256 : b));

// Code.gs multipart_ yig'gan forma → {p: maydonlar (fayl: {size, type, name}), raw: {maydon: {bytes}}}; nom brauzerdagi kabi UTF-8 baytlarda
export function parseMultipart(buf, bd) {
  const p = {}, raw = {}, sep = Buffer.from("--" + bd);
  let i = buf.indexOf(sep);
  if (i !== 0) throw new Error("multipart boshi noto'g'ri");
  for (;;) {
    i += sep.length;
    if (buf.slice(i, i + 4).toString() === "--\r\n") return {p, raw};
    if (buf.slice(i, i + 2).toString() !== "\r\n") throw new Error("multipart chegarasi noto'g'ri");
    const he = buf.indexOf("\r\n\r\n", i), head = buf.slice(i + 2, he).toString("utf8"), next = buf.indexOf(sep, he);
    const body = buf.slice(he + 4, next - 2), name = head.match(/ name="([^"]*)"/)[1], fn = head.match(/ filename="([^"]*)"/);
    if (fn) { const type = (head.match(/Content-Type: (.+)/) || [])[1]; p[name] = {size: body.length, type, name: fn[1]}; raw[name] = {bytes: body}; }
    else p[name] = body.toString("utf8");
    i = next;
  }
}

// emk(url, opt) → {status, headers, body} — soxta emaktab.uz (ilovaning o'zidan import sinovlari uchun)
export function makeGas({token = "TOK", admins = "100", secret = "sir", bot = "YoqlamaJurnalbot", emk = null} = {}) {
  const props = new Map([["BOT_TOKEN", token], ["ADMIN_IDS", admins], ["SETUP_SECRET", secret]]);
  const updates = [], log = [], triggers = [], files = {}, sent = {}, pins = {};
  let uid = 1; const hook = {url: ""};
  const tgResult = (m, p, raw) => {
    if (m === "getUpdates") return updates.filter((u) => u.update_id >= Number(p.offset || 0));
    if (m === "getMe") return {id: 1, username: bot};
    if (m === "getChat") return Object.assign({id: Number(p.chat_id)}, pins[p.chat_id] ? {pinned_message: pins[p.chat_id]} : {});
    if (m === "sendDocument") { const id = 5000 + log.length, fid = "DOC" + id; files[fid] = raw.document && raw.document.bytes; sent[id] = {message_id: id, date: 1761300000, caption: p.caption || "", document: {file_id: fid, file_unique_id: "U" + fid}}; return sent[id]; }
    if (m === "pinChatMessage") { if (sent[p.message_id]) pins[p.chat_id] = sent[p.message_id]; return true; }
    if (m === "getFile") return {file_id: p.file_id, file_path: "documents/" + p.file_id};
    if (m === "sendPhoto") return {message_id: log.length, photo: [{file_id: "s"}, {file_id: "PH" + log.length}]};
    return {message_id: log.length};
  };
  const G = {
    console: {log() {}, warn() {}, error: (...a) => console.error(...a)},
    PropertiesService: {getScriptProperties: () => ({
      getProperty: (k) => (props.has(k) ? props.get(k) : null), setProperty: (k, v) => { props.set(k, String(v)); },
      deleteProperty: (k) => { props.delete(k); }, getProperties: () => Object.fromEntries(props)})},
    Utilities: {
      DigestAlgorithm: {SHA_256: "sha256"}, Charset: {UTF_8: "utf8"},
      computeDigest: (_a, s) => signed(createHash("sha256").update(String(s), "utf8").digest()),
      computeHmacSha256Signature: (v, k) => { const b = (x) => Buffer.from(x.map((n) => (n + 256) % 256)); return signed(createHmac("sha256", b(k)).update(b(v)).digest()); },
      getUuid: () => randomUUID(),
      base64Decode: (b) => signed(Buffer.from(b, "base64")),
      base64Encode: (b) => Buffer.from(b.map((x) => (x + 256) % 256)).toString("base64"),
      newBlob: (bytes, type, name) => {
        const o = {blob: true, type, name, bytes: Buffer.from(typeof bytes === "string" ? Buffer.from(bytes, "utf8") : bytes.map((b) => (b + 256) % 256))};
        o.size = o.bytes.length;
        return Object.assign(o, {getName: () => o.name, getContentType: () => o.type, getBytes: () => signed(o.bytes),
          setDataFromString: (s, cs) => { if (!/^utf-?8$/i.test(cs)) throw new Error("charset"); o.bytes = Buffer.from(String(s), "utf8"); o.size = o.bytes.length; return o; }});
      },
    },
    ContentService: {MimeType: {JSON: "json"}, createTextOutput: (t) => ({t, setMimeType() { return this; }})},
    LockService: {getScriptLock: () => ({tryLock: () => true, releaseLock() {}})},
    ScriptApp: {getProjectTriggers: () => triggers, newTrigger: (fn) => ({timeBased: () => ({everyMinutes: () => ({create: () => triggers.push({getHandlerFunction: () => fn})})})})},
    UrlFetchApp: {fetchAll: (reqs) => { log.push({m: "fetchAll", p: {n: reqs.length}}); return reqs.map((q) => G.UrlFetchApp.fetch(q.url, q)); }, fetch: (url, opt = {}) => {
      if (/^https:\/\/([a-z0-9-]+\.)*emaktab\.uz\//.test(String(url))) {
        if (!emk) throw new Error("emaktab soxtasi yo'q");
        log.push({m: "emk", p: {url, method: opt.method, payload: opt.payload, cookie: (opt.headers || {}).Cookie, redirects: opt.followRedirects}});
        const r = emk(String(url), opt), body = Buffer.isBuffer(r.body) ? r.body : Buffer.from(String(r.body || ""), "utf8");
        return {getResponseCode: () => r.status || 200, getAllHeaders: () => r.headers || {}, getContentText: () => body.toString("utf8"), getContent: () => signed(body)};
      }
      const fm = String(url).match(/^https:\/\/api\.telegram\.org\/file\/bot([^/]+)\/documents\/(\w+)$/);
      if (fm) { log.push({m: "file", p: {id: fm[2]}}); const b = fm[1] === token && files[fm[2]]; return {getResponseCode: () => (b ? 200 : 404), getContentText: () => (b ? b.toString("utf8") : "")}; }
      const m = String(url).match(/\/bot([^/]+)\/(\w+)$/);
      if (!m || m[1] !== token) throw new Error("faqat Telegram'ga: " + url);
      let p = {}, raw = opt.payload || {};
      if (opt.contentType === "application/json") p = JSON.parse(opt.payload);
      else if (/^multipart\/form-data; boundary=/.test(opt.contentType || "")) { const f = parseMultipart(Buffer.from(opt.payload.map((b) => (b + 256) % 256)), opt.contentType.split("boundary=")[1]); p = f.p; raw = f.raw; }
      else for (const [k, v] of Object.entries(opt.payload || {})) p[k] = v && v.blob ? {size: v.size, type: v.type, name: v.name} : v;
      log.push({m: m[2], p});
      if (m[2] === "getUpdates" && hook.url) return {getResponseCode: () => 409, getContentText: () => JSON.stringify({ok: false, error_code: 409, description: "Conflict: can't use getUpdates method while webhook is active"})};
      if (m[2] === "deleteWebhook") hook.url = "";
      const result = tgResult(m[2], p, raw);
      return {getResponseCode: () => 200, getContentText: () => JSON.stringify({ok: true, result})};
    }},
  };
  const ctx = vm.createContext(G);
  vm.runInContext(CODE, ctx, {filename: "Code.gs"});
  return {
    ctx, log, props, triggers, pins, hook,
    push(u) { u.update_id = 1000 + uid++; updates.push(u); },
    get: (params) => JSON.parse(ctx.doGet({parameter: params}).t),
    post: (obj) => JSON.parse(ctx.doPost({postData: {contents: typeof obj === "string" ? obj : JSON.stringify(obj)}}).t),
    // brauzer so'rovini (Playwright route) bajarish
    handle(method, url, body) {
      const q = Object.fromEntries(new URL(url).searchParams);
      const out = method === "GET" ? ctx.doGet({parameter: q}) : ctx.doPost({parameter: q, postData: {contents: body || ""}});
      return out.t;
    },
  };
}

// Telegram Mini App initData: bot tokeni bilan imzolangan (Telegram qiladigandek)
export function initData(user, {token = "TOK", at = Math.floor(Date.now() / 1000), extra = {}} = {}) {
  const f = {auth_date: String(at), query_id: "AAE", signature: "x_Y-1", user: JSON.stringify(user), ...extra};
  const hm = (k, v) => createHmac("sha256", k).update(v, "utf8").digest(), str = Object.keys(f).sort().map((k) => `${k}=${f[k]}`).join("\n");
  return new URLSearchParams({...f, hash: hm(hm("WebAppData", token), str).toString("hex")}).toString();
}
