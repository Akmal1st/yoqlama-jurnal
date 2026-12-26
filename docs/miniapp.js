/* Telegram Mini App (Akmal, 2026-12-26): dastur Telegram ichida, botning «Jurnal» tugmasidan ochiladi.
   Brauzerda hech narsa o'zgarmaydi: TMA.on faqat Telegram ochganda rost (manzildagi tgWebApp… belgisi).
   - Ulanish: Telegram bergan imzoli initData serverga boradi (bot-server: mini), server imzoni tekshirib shaxsiy kalit beradi —
     «Boshlash»ni bosish kerak emas. Botda zaxira bo'lsa va bu yerda jurnal bo'sh (yoki o'zgarmagan) bo'lsa, o'zi yuklanadi.
   - Telegram oynasi fayl saqlay olmaydi va chop eta olmaydi: yuklab olinadigan har fayl (Excel, PDF, zaxira) bot chatiga boradi.
   - Telegram xotirasi brauzernikidan alohida va tozalanishi mumkin: zaxira tez-tez yuboriladi.
   - «Orqaga» tugmasi oynani yopadi yoki «Bugun»ga qaytaradi; sarlavha rangi dastur mavzusiga mos.
   SDK — docs/vendor/telegram-web-app-8.0.js (telegram.org'ga bog'liq bo'lmaslik uchun o'zimizda). Asosiy skriptdan oldin ulanadi. */
const TMA = (() => {
  const ss = () => { try { return /tgWebApp/.test(sessionStorage.getItem("__telegram__initParams") || ""); } catch (e) { return false; } };
  const on = /[#&]tgWebApp(Data|Version)=/.test(location.hash) || ss();
  const GAP = 10 * 6e4;   // shu oraliqdan ko'p o'zgarish zaxirasiz turmasin
  let W = null;
  const user = () => (W && W.initDataUnsafe && W.initDataUnsafe.user) || null;
  const can = (v) => !!W && W.isVersionAtLeast(v);
  const dark = () => (on && W ? W.colorScheme === "dark" : null);   // null — Telegram emas: brauzer sozlamasi
  if (!on) return {on, dark, boot: () => tgAuto()};

  document.documentElement.classList.add("tma");
  const sdk = new Promise((ok) => {
    const s = document.createElement("script"); s.src = "vendor/telegram-web-app-8.0.js";
    s.onload = () => { W = window.Telegram && window.Telegram.WebApp || null; try { start(); } catch (e) { console.warn("Mini App:", e); } ok(); };
    s.onerror = () => ok(); document.head.append(s);
  });
  function start() {
    W.ready(); W.expand();
    if (can("7.7")) W.disableVerticalSwipes();   // jadvalni pastga surganda ilova yopilib ketmasin
    W.onEvent("themeChanged", () => { if (typeof D !== "undefined" && D) render(); });
    if (can("6.1")) W.BackButton.onClick(back);
    look(); new MutationObserver(later).observe(document.body, {childList: true});
    const m = document.getElementById("main"); if (m) new MutationObserver(later).observe(m, {childList: true});
  }

  /* ───────── ko'rinish: orqaga tugmasi va ranglar ───────── */
  let lt = 0, col = "", bk = null;
  function later() { clearTimeout(lt); lt = setTimeout(look, 60); }
  const layers = () => document.querySelector("body > :is(.modal:not(.anm-out),.g-shade,.yng-scrim,#ly-ov,[role=dialog])");
  function look() {
    if (!W || typeof S === "undefined") return;
    const b = !!layers() || S.page !== "today";
    if (b !== bk && can("6.1")) { bk = b; b ? W.BackButton.show() : W.BackButton.hide(); }
    const cs = getComputedStyle(document.documentElement), hex = (k) => { const v = cs.getPropertyValue(k).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : /^#[0-9a-f]{3}$/i.test(v) ? "#" + [...v.slice(1)].map((x) => x + x).join("") : ""; };
    const c = hex("--base"), w = hex("--win"); if (!c || c + w === col) return; col = c + w;
    if (can("6.9")) W.setHeaderColor(c);
    if (can("6.1") && w) W.setBackgroundColor(w);
    if (can("7.10")) W.setBottomBarColor(c);
  }
  function back() {
    const n = document.body.childElementCount, e = new KeyboardEvent("keydown", {key: "Escape", bubbles: true, cancelable: true});
    if (layers()) { (document.activeElement || document.body).dispatchEvent(e); if (e.defaultPrevented || document.body.childElementCount < n) return later(); const x = layers(), b = x && x.querySelector("[data-x]"); if (b) { b.click(); return later(); } }
    const t = typeof TPT !== "undefined" && TPT._state;
    if (S.page === "groups" && t && t.scr !== "home") { t.scr = "home"; render(); } else go("today");
    later();
  }

  /* ───────── havolalar, fayllar, chop etish ───────── */
  function open(url) {
    const u = String(url);
    if (!W || !/^https?:/i.test(u)) return false;
    if (/^https:\/\/(t|telegram)\.me\//i.test(u) && can("6.1")) W.openTelegramLink(u.replace(/^https:\/\/telegram\.me/i, "https://t.me")); else W.openLink(u);
    return true;
  }
  const wopen = window.open;
  window.open = function (u, ...a) { return open(u) ? {closed: false, close() {}, focus() {}, postMessage() {}} : wopen.call(window, u, ...a); };
  const isFile = (a) => a.hasAttribute("download") && /^(blob|data):/.test(a.href);
  async function toChat(href, name) {
    try {
      const b = await (await fetch(href)).blob();   // manzil bekor qilinishidan oldin o'qib olamiz
      if (!tgOn()) { toast("Telegram ichida fayl chatga yuboriladi, buning uchun Telegram ulanishi kerak", ["Ulash", () => link(true)]); return; }
      toast("Fayl chatingizga yuborilmoqda…");
      const fd = new FormData(); fd.append("chat_id", tgCfg().chat); fd.append("document", b, name || "fayl"); fd.append("caption", "📎 " + (name || "fayl"));
      await tgApi("sendDocument", fd); toast(`Fayl bot chatiga yuborildi: ${name}`);
    } catch (e) { toast(tgErrTxt(e)); }
  }
  const aclick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (isFile(this)) { toChat(this.href, this.download); return; } return aclick.call(this); };
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]"); if (!a || e.defaultPrevented) return;
    if (isFile(a)) { e.preventDefault(); toChat(a.href, a.download); } else if (a.target === "_blank" && open(a.href)) e.preventDefault();
  });
  window.print = () => {
    toast("Telegram ichida chop etib bo'lmaydi. Varaqni PDF qilib chatga yuboring va faylni ochib chop eting");
    setTimeout(() => window.dispatchEvent(new Event("afterprint")));
  };

  /* ───────── ulanish va jurnalni olish ───────── */
  let why = "";   // jim ulanish nega bo'lmadi: nodata — Telegram imzoli ma'lumot bermagan, old — server yangilanmagan, net — tarmoq, no — server rad etdi
  async function link(loud) {
    why = "nodata"; if (!W || !W.initData) { if (loud) TGU.connect(1); return false; }
    let r = null;
    try {
      const f = TGU.gas() ? [TGU.url(), {a: "mini", d: W.initData, dev: "Telegram · " + (W.platform || "")}] : [TGU.url() + "/mini", {d: W.initData, dev: "Telegram · " + (W.platform || "")}];
      r = await (await tgFetch(f[0], {method: "POST", body: JSON.stringify(f[1])})).json();
    } catch (e) { why = "net"; if (loud) toast(e.net ? e.message : "Serverga ulanib bo'lmadi. Birozdan keyin qayta urinib ko'ring"); return false; }
    if (r.st === "ok") {
      tgSet({key: r.key, chat: r.chat, bot: r.bot, mode: "shared", token: undefined, pend: null, hash: "", seen: 0, adm: !!r.adm, admAt: Date.now(), pro: r.pro || null});
      TG_NEW = null; why = ""; render(); toast("Telegram o'zi ulandi"); return true;
    }
    why = r.error_code === 404 ? "old" : "no";
    if (r.st === "wait") toast("So'rovingiz adminga yuborildi. Tasdiqlangach dasturni qayta oching");
    else if (r.error_code === 404) { if (loud) TGU.connect(1); }   // server hali yangilanmagan — avvalgi usul («Boshlash» bilan)
    else toast(r.description || "Telegram ulanmadi");
    return false;
  }
  // jim ulanish: server uyg'onmagan yoki tarmoq uzilgan bo'lsa qayta urinadi; umuman bo'lmasa sababini aytib, bitta tugma ko'rsatadi
  let linking = false, tried = 0;
  async function auto(again) {
    if (linking || tgOn()) return tgOn();
    linking = true; tried = Date.now();
    try {
      for (const ms of again ? [0] : [0, 3000, 8000]) {
        if (ms) await new Promise((ok) => setTimeout(ok, ms));
        if (tgOn() || await link()) return true;
        if (why !== "net") break;
      }
    } finally { linking = false; }
    if (again) return false;
    if (why === "net") toast("Telegram hali ulanmadi, internet tiklansa o'zi ulanadi", ["Ulash", () => TGU.connect()]);
    else if (why !== "no" && !TGU.pend()) ask();
    return false;
  }
  function ask() {
    const K = "yoqlama_tma_ask", d = todayIso(); try { if (localStorage.getItem(K) === d) return; localStorage.setItem(K, d); } catch (e) { /* xotira yopiq */ }   // kuniga bir marta
    modal(`<h2>Telegram hali ulanmadi</h2><div>${why === "old" ? "Bot serveri hali yangilanmagan, shuning uchun jurnal o'zi ulana olmadi." : "Jurnal botning «Jurnal» tugmasidan ochilmagan, shuning uchun o'zi ulana olmadi."}</div>
      <div class="muted">«Ulash»ni bosing va botda «Boshlash»ni bosing. Bu bir marta kerak.</div>
      <div class="hrow wrap"><button class="btn" data-x>Keyinroq</button><span class="sp"></span><button class="btn btn-primary" data-ok>Ulash</button></div>`,
      (m, close) => { m.querySelector("[data-x]").onclick = () => close(false); m.querySelector("[data-ok]").onclick = () => { close(true); TGU.connect(1); }; });
  }
  const retry = () => { if (why === "net" && W && typeof D !== "undefined" && D && !tgOn() && Date.now() - tried > 15000) auto(true).then((ok) => ok && sync()).catch((e) => console.warn("Mini App:", e)); };
  window.addEventListener("online", retry);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") retry(); });
  // bitta telefonda ikki Telegram hisobi bitta xotiradan foydalanishi mumkin: begona jurnal o'zi ochilib, aralashib ketmasin
  async function otherUser() {
    const u = user(), c = tgCfg(); if (!u || !c.chat || String(c.chat) === String(u.id)) return true;
    const k = await modal(`<h2>Boshqa Telegram hisobi</h2><div>Bu yerda boshqa Telegram hisobiga ulangan jurnal turibdi.</div>
      <div class="muted">Yangi hisobga o'tsangiz, hozirgi jurnal avval o'z egasining bot chatiga saqlanadi va bu yerdan olinadi.</div>
      <div class="hrow wrap"><button class="btn" data-x>Shu jurnalda qolish</button><span class="sp"></span><button class="btn btn-primary" data-ok>Hozirgi hisobga o'tish</button></div>`,
      (m, close) => { m.querySelector("[data-x]").onclick = () => close(false); m.querySelector("[data-ok]").onclick = () => close(true); });
    if (!k) return true;
    if (D.classes.length) try { if (!await tgBackup(true)) throw new Error("zaxira yuborilmadi"); } catch (e) { toast("Jurnal saqlanmadi, shuning uchun hisob almashtirilmadi: " + (e.message || "")); return false; }
    await tgKeyDrop(); try { localStorage.removeItem(TG_KEY); localStorage.removeItem("yoqlama_pro"); } catch (e) { /* xotira yopiq */ }
    D = migrate(normalize({classes: []})); save(); await SINX.setBase(JSON.stringify(D)); RJM.booted(); S.ci = 0; go("today"); return true;
  }
  async function sync() {
    if (!tgOn() || navigator.onLine === false) return;
    let pm;
    try { pm = await tgPinned(); }
    catch (e) { if (e.code !== 401 || !tgCfg().key) throw e; tgSet({key: null}); if (!await auto()) return; pm = await tgPinned(); }   // kalit bekor qilingan — yangisini o'zi oladi
    const dev = pm && ((pm.caption || "").match(/#q(\w+)/) || [])[1];
    if (pm && dev !== tgDev() && pm.message_id > (tgCfg().seen || 0) && (!D.classes.length || !tgLocalChanged())) {
      await tgPull(pm); RJM.restored(); S.ci = 0; go("today"); toast(`Jurnalingiz ochildi: ${D.classes.length} ta sinf`); return;
    }
    if (pm || D.classes.length) await tgAuto();   // bo'sh jurnal zaxira qilinmaydi
  }
  async function boot() {
    await sdk;
    let el = null;
    const veil = () => { if (D.classes.length || el) return; el = document.createElement("div"); el.className = "tma-veil"; el.innerHTML = `<div><b>Jurnal ochilmoqda…</b><small>Botdagi nusxangiz tekshirilmoqda</small></div>`; document.body.append(el); setTimeout(unveil, 20000); };
    const unveil = () => { if (el) el.remove(); };
    try {
      if (!await otherUser()) return;
      const u = user(); if (u && u.allows_write_to_pm === false && can("6.9")) await new Promise((ok) => W.requestWriteAccess(() => ok()));
      veil(); if (!tgOn() && !await auto()) return;
      await sync();
    } catch (e) { console.warn("Mini App:", e); toast(tgErrTxt(e)); } finally { unveil(); look(); }
  }
  async function keep(gap) {
    const l = tgCfg().last; if (!tgOn() || TG_NEW || !D.classes.length || (l && Date.now() - Date.parse(l) < gap) || !tgLocalChanged()) return;
    try { await tgBackup(false); } catch (e) { console.warn("Telegram:", e.message); }
  }
  setInterval(() => { retry(); if (typeof D !== "undefined" && D && document.visibilityState === "visible") keep(GAP); }, 60000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && typeof D !== "undefined" && D) keep(60000); });
  return {on, dark, boot, back, link, sync, look, app: () => W};
})();
