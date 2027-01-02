/* Oddiy va Pro rejimi (tasdiqlangan maket v5, Akmal 2026-12-26: /mnt/project-files/oddiy-pro/oddiy-pro-maket.html).
   Oddiy — hamma uchun ochiq, uch sahifa: Ballar, Sozlamalar (hammasi ochiq bo'limlarda), Rejim (farqlar jadvali) — tasdiqlangan maket
   /mnt/project-files/oddiy-pro/oddiy-menyusiz-maket.html. Menyu yo'q va oyna ustidan oyna ochilmaydi. Ish: o'quvchilar ismi, BSB / CHSB / Loyiha ishi balini topshiriqlar bo'yicha kiritish, natijani chop etish,
   yuklab olish yoki Telegram'ga yuborish, chorak sanalari (2-maket: /mnt/project-files/oddiy-pro/oddiy-qoshimcha-maket.html).
   Pro — dasturning to'liq holati, hamma funksiya yoqiq. Pro pullik: o'qituvchi adminga to'laydi, admin botda «💎 Pro» orqali ruxsat beradi
   (bot-server/gas/Code.gs: whoAmI → pro {till}, proAsk; narx va karta — GET ?a=pro). Admin (TGU.adm) uchun Pro doim ochiq.
   Ma'lumot ikkala rejimda bitta: ballar SMV / LYH bilan bir xil joyga yoziladi (c.analyses, scores), varaq — BEX «Rasmiy shakl» (EXP).
   Shu qurilmadagi holat — localStorage "yoqlama_pro": m — tanlangan rejim, g — sinov muddati oxiri (ms; yangilanishgacha ishlatganlarga 14 kun),
   a — «hamma funksiya yoqildi» bajarildi, ask — yuborilgan so'rov {t, till}, h — eslatma yopilgan kun.
   Asosiy skriptdan oldin ulanadi; undagi nomlar (D, S, render, …) faqat chaqirilganda ishlatiladi. */
const RJM = (() => {
  const KEY = "yoqlama_pro", DAY = 864e5, GRACE = 14 * DAY, MAXQ = 12;
  const TERMS = ["1 oy", "3 oy", "1 yil"], TN = {bsb: "BSB", chsb: "CHSB", loyiha: "Loyiha ishi"};
  const I = (n) => `<i class="bi bi-${n}" aria-hidden="true"></i>`;
  const has = (v) => v !== null && v !== undefined && v !== "", r1 = (v) => Math.round(v * 10) / 10;

  /* ───────── rejim va ruxsat ───────── */
  const rec = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const put = (p) => { const r = Object.assign(rec(), p); try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) { /* xotira to'la */ } return r; };
  const adm = () => typeof TGU !== "undefined" && TGU.adm();
  // admin bergan ruxsat: {till: soniya, 0 — muddatsiz} yoki null; oxirgi javob qurilmada turadi — internetsiz ham ishlaydi
  const grant = () => { const c = tgCfg(), p = c.key && c.pro; return p && (p.till === 0 || p.till * 1000 > Date.now()) ? p : null; };
  // sinov oxiri jurnalda ham turadi (D.web.pro_g): Telegram ichida yoki boshqa qurilmada tiklanganda qolgan muddat davom etadi
  const webG = () => { const g = typeof D !== "undefined" && D && D.web && +D.web.pro_g; return g && g < Date.now() + GRACE + DAY ? g : 0; };
  const trial = () => { const g = Math.max(rec().g || 0, webG()); return g > Date.now() ? g : 0; };
  const allowed = () => adm() || !!grant() || !!trial();
  // yangilanishgacha ishlatib kelganlar (jurnalida sinf bor): Pro 14 kun ochiq turadi
  function init() { const r = rec(); if (r.g === undefined && r.m === undefined && D.classes.length) put({g: D.web.pro_g ? webG() : Date.now() + GRACE, m: "pro"}); }
  function simple() { init(); return !(rec().m === "pro" && allowed()); }
  // Pro'ga birinchi kirish: hamma funksiya yoqiladi (Akmal, 2026-12-26); keraksizini keyin Sozlamalar → Funksiyalar'da o'chirish mumkin
  function allOn() {
    if (rec().a) return; put({a: 1}); if (D.web.pro_all) return;
    D.web.off = {}; D.web.on = Object.fromEntries([...FEAT_OPTIN].map((k) => [k, 1])); D.web.pro_all = 1; save();
  }
  function boot() {
    if (!simple()) allOn();
    const g = rec().g; if (g > Date.now() && g < Date.now() + GRACE + DAY && !D.web.pro_g) { D.web.pro_g = g; save(); }
  }
  // jurnal Telegram'dan tiklandi (miniapp.js): rejim hali tanlanmagan bo'lsa — ruxsat yoki sinov bor bo'lsa Pro, aks holda Oddiy
  function restored() { if (rec().m === undefined) put({g: rec().g || 0, m: allowed() ? "pro" : "oddiy"}); boot(); }
  function booted() { const r = rec(); if (r.g === undefined && !D.classes.length) put({g: 0}); boot(); if (rec().ask) sync(); }   // zaxira xotira o'qib bo'lingach
  function setMode(k) {
    if (k === "pro" && !allowed()) { if (!rec().m) put({g: rec().g || 0}); return proDialog(); }
    const was = rec().m; flush(); put({m: k, g: rec().g || 0}); if (k === "pro") allOn();
    cur = null; tab = "b"; if (k === "oddiy" && was === "pro") leavePro();
    go("today");
    if (was) toast(k === "pro" ? "Pro rejim: hamma funksiya yoqilgan" : "Oddiy rejim. Ma'lumotlar joyida");
  }
  function leavePro() { document.body.classList.remove("jonly"); if (typeof clearPrintDoc === "function") clearPrintDoc(); }

  const dt = (ms) => fmt(iso(new Date(ms)));
  const LOCK = `<i class="bi bi-lock-fill rj-lk" role="img" aria-label="Qulflangan"></i>`;
  const seg = () => { const m = simple() ? "oddiy" : "pro"; return `<div class="rj-seg" role="group" aria-label="Ish rejimi">${[["oddiy", "Oddiy"], ["pro", "Pro"]].map(([k, t]) => `<button type="button" data-rjm="${k}" aria-pressed="${m === k}" class="${m === k ? "on" : ""}">${t}${k === "pro" && !allowed() ? LOCK : ""}</button>`).join("")}</div>`; };
  /* Farqlar jadvali: birinchi ochilishda, Oddiy → Rejim va Pro → Sozlamalar → Ish rejimi. [guruh, [[imkoniyat, Oddiy'da bormi, izoh]]].
     Funksiya qo'shilsa yoki olib tashlansa — shu ro'yxatni ham yangilang (sonlar o'zi hisoblanadi) */
  const CMP = [
    ["Asosiy", [["Sinf va o'quvchilarni eMaktab'dan olish", 1, "Excel fayli yoki login bilan"], ["Sinf va o'quvchini qo'lda qo'shish, faolsizlantirish"], ["Sinf nomi va fanini tahrirlash"], ["Chorak sanalarini o'zgartirish", 1], ["Dam olish kunlarini belgilash"], ["Zaxira: faylga saqlash va tiklash", 1], ["Zaxira: Telegram'ga avtomatik", 1, "Telegram ulangan bo'lsa"], ["Telegram zaxirasini parol bilan shifrlash"], ["Kunlik nusxalardan qaytarish", 0, "Oxirgi 14 kun"], ["Jurnal Telegram ichida", 1], ["Yangi alifbo", 1], ["Kunduzgi va tungi ko'rinish", 1], ["Mavzu, rang, shrift, tugma va animatsiyalar"], ["Baholarga parol qo'yish"], ["Qidiruv va oxirgi amalni qaytarish"], ["Yangi o'quv yiliga o'tish, o'zgarishlar tarixi"]]],
    ["Summativ ishlar", [["BSB: topshiriqlar bo'yicha ball", 1, "Oddiy'da 2–12 ta topshiriq"], ["Loyiha ishi: mezonlar bo'yicha ball", 1], ["CHSB: bitta umumiy ball", 1], ["CHSB: savollar va javob kaliti bo'yicha"], ["Jami ball va 5 ballik baho", 1, "O'zi hisoblanadi"], ["Qatnashmaganni belgilash", 1], ["Rasmiy shaklni Telegram'ga yuborish", 1, "PDF yoki Excel"], ["Chop etish va yuklab olish", 1, "PDF yoki Excel"], ["Tahlil, xatolar va tahlil hisoboti"], ["Taxminiy ball", 0, "Jami ballni topshiriqlarga taqsimlash"], ["Umumiy va Yillik jadvallar"]]],
    ["Jurnal", [["Kundalik baho va davomat: ko'rish va tahlil", 0, "emaktab.uz'dan olinadi, shu yerda o'zgartirilmaydi"], ["Hafta, oy va chorak ko'rinishi"], ["Chorak bahosi"], ["Maqsad bahosi", 0, "Keyingi bahogacha qancha ball kerak"], ["Uy vazifasi tekshiruvi"], ["Qarzdorlar"], ["Xavf turlari va baho ranglari"], ["Tugagan chorakni avtomatik qulflash", 1, "Muddatini Pro'da o'zgartirasiz"]]],
    ["Darsda", [["Doskaga chaqirish"], ["Guruhlarga bo'lish"], ["O'rindiq xaritasi"], ["Dars taymeri"]]],
    ["«Bugun» va eslatmalar", [["«Bugun» sahifasi va dars jadvali"], ["Mavzusi yozilmagan darslar"], ["Chorak yakuni eslatmasi", 0, "2 hafta qolganda"], ["Tug'ilgan kunlar"], ["Dars eslatmasi", 0, "Sozlamalarda o'zingiz yoqasiz"], ["Kechki eslatma", 0, "Sozlamalarda o'zingiz yoqasiz"]]],
    ["Hisobotlar", [["Sinf hisoboti"], ["Grafik va statistika"], ["Davomat varag'i"], ["BSB va CHSB hisoboti"], ["Chorakka tayyorlik"], ["Ota-onalar majlisi varaqlari"], ["Bo'sh varaq"], ["Sinflarni solishtirish"], ["Kunlik hisobot rasmi", 0, "Sozlamalarda o'zingiz yoqasiz"]]],
    ["Reja va guruhlar", [["KTR (kalendar-tematik reja)"], ["To'garak: jurnal, reja, SI uchun prompt"], ["Pullik ta'lim guruhlari"]]],
    ["Ota-onalar", [["Kontaktlar va xabarlar"], ["Kelmaganlar ota-onasiga xabar"], ["Ota-onalar eMaktab'i", 0, "«Kelajak soati» fani bor sinflarda"]]]];
  const COND = [["Narxi", "Bepul", "Pullik: 1 oy, 3 oy yoki 1 yil"],
    ["Kim ochadi", "Hamma uchun ochiq", "To'lovdan keyin admin ruxsat beradi"],
    ["Sinov muddati", "Kerak emas", "Dasturni avvaldan ishlatganlarga 14 kun"],
    ["Ko'rinishi", "Ballar, Sozlamalar, Rejim", "Bugun, Jurnal, Guruhlar, Hisobotlar, Sozlamalar"],
    ["Muddat tugasa", "O'zgarmaydi", "Oddiy rejimga o'tadi, ma'lumotlar saqlanadi"]];
  const ALLF = CMP.flatMap((x) => x[1]), NP = ALLF.length, NO = ALLF.filter((x) => x[1]).length;
  const cards = (set) => `<div class="rj-two">${[["oddiy", "Oddiy", "Bepul", "Summativ ballarni kiritib, rasmiy varaqni chop etish yoki yuborish uchun.", NO], ["pro", "Pro", "Pullik", "Kundalik baho va davomat tahlili, hisobotlar, KTR va qolgan hamma narsa.", NP]].map(([k, t, c, p, n]) => {
    const on = set && (simple() ? "oddiy" : "pro") === k, lk = k === "pro" && !allowed();
    return `<button type="button" class="rj-md ${on ? "on" : ""}" data-rjm="${k}" ${set ? `aria-pressed="${on}"` : ""}><b><span>${t}${lk ? LOCK : ""}</span>${on ? "<em>Tanlangan</em>" : `<small>${c}</small>`}</b><p>${p}</p><span class="cn"><b>${n}</b> ta imkoniyat</span>${on ? "" : `<span class="btn ${set && k === "oddiy" ? "" : "btn-primary"}">${lk ? "Pro'ni ochish" : set ? "Shunga o'tish" : "Tanlash"}</span>`}</button>`; }).join("")}</div>`;
  let flt = "all";
  const yn = (v) => v ? `<span class="y" role="img" aria-label="bor">${I("check-lg")}</span>` : `<span class="n" role="img" aria-label="yo'q">—</span>`;
  const compare = () => `<div class="rj-seg rj-flt" role="group" aria-label="Farqlarni saralash">${[["all", `Hammasi ${NP}`], ["pro", `Faqat Pro'da ${NP - NO}`], ["both", `Ikkalasida ${NO}`]].map(([k, t]) => `<button type="button" data-flt="${k}" aria-pressed="${flt === k}" class="${flt === k ? "on" : ""}">${t}</button>`).join("")}</div>
    <div class="rj-cmp" data-f="${flt}"><div class="cr h"><span>Farqlari</span><span>Oddiy</span><span>Pro</span></div>
    ${COND.map((x) => `<div class="cr t"><span>${x[0]}</span><span class="tx"><small>Oddiy</small>${x[1]}</span><span class="tx"><small>Pro</small>${x[2]}</span></div>`).join("")}
    ${CMP.map(([g, L]) => { const k = L.filter((x) => x[1]).length; return `<div class="cr g ${k ? "" : "p"} ${k === L.length ? "o" : ""}"><span>${g}</span><span>${k} / ${L.length}</span><span>${L.length} / ${L.length}</span></div>${L.map((x) => `<div class="cr ${x[1] ? "o" : "p"}"><span>${x[0]}${x[2] ? `<small>${x[2]}</small>` : ""}</span>${yn(x[1])}${yn(1)}</div>`).join("")}`; }).join("")}</div>`;
  function bindMode(root) {
    root.querySelectorAll("[data-rjm]").forEach((b) => b.onclick = () => { if (rec().m !== b.dataset.rjm || (b.dataset.rjm === "pro" && !allowed())) setMode(b.dataset.rjm); });
    root.querySelectorAll("[data-flt]").forEach((b) => b.onclick = () => {
      flt = b.dataset.flt; root.querySelector(".rj-cmp").dataset.f = flt;
      root.querySelectorAll("[data-flt]").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
    });
  }

  // Sozlamalar → Ish rejimi
  function status() { const g = grant(); return [adm() ? "Pro · admin" : g ? `Pro · ${g.till ? dt(g.till * 1000) + " gacha" : "muddatsiz"}` : `Pro · sinov ${dt(trial())} gacha`, !adm() && !g ? 1 : 0]; }
  function secBody() {
    const g = grant(), t = trial();
    const okb = adm() ? `<div class="rj-okb"><span>Siz adminsiz: <b>Pro doim ochiq</b><small>O'qituvchilarga ruxsatni botdagi «💎 Pro» tugmasidan berasiz.</small></span></div>`
      : g ? `<div class="rj-okb"><span>Pro ruxsati: <b>${g.till ? dt(g.till * 1000) + " gacha" : "muddatsiz"}</b>${g.till ? "<small>Tugashiga 3 kun qolganda eslatma chiqadi</small>" : ""}</span>${g.till ? `<button type="button" class="btn" data-rja="pro">Uzaytirish</button>` : ""}</div>`
      : `<div class="rj-warn"><span>Pro <b>${dt(t)}</b> gacha sinov uchun ochiq. Keyin admin ruxsati kerak bo'ladi.</span><button type="button" class="btn" data-rja="pro">Ruxsat olish</button></div>`;
    return {body: `<div class="rj-set">${okb}${cards(true)}${compare()}</div>`, acts: []};
  }
  function bindSec(m) { bindMode(m); m.querySelectorAll('[data-rja="pro"]').forEach((b) => b.onclick = () => proDialog()); }
  // «Bugun» tepasidagi eslatma: sinov muddati yoki ruxsat tugashiga 3 kun qolganda
  function mount(m) {
    if (S.page !== "today" || adm() || rec().h === todayIso()) return;
    const g = grant(), left = g && g.till ? g.till * 1000 : 0; let t = "";
    if (g) { if (left && left - Date.now() < 3 * DAY) t = `Pro ruxsati <b>${dt(left)}</b> kuni tugaydi. Uzaytirmasangiz, dastur Oddiy rejimga o'tadi.`; }
    else if (trial()) t = `Pro rejim <b>${dt(trial())}</b> gacha ochiq. Keyin davom etish uchun admin ruxsati kerak, aks holda Oddiy rejim qoladi. Ma'lumotlar saqlanadi.`;
    if (!t || m.querySelector(".rj-ban")) return;
    const b = h(`<div class="rj-ban" role="status"><span>${t}</span><button type="button" class="btn btn-primary" data-p>${g ? "Uzaytirish" : "Ruxsat olish"}</button><button type="button" class="rj-x" data-c aria-label="Yopish">${I("x-lg")}</button></div>`);
    b.querySelector("[data-p]").onclick = () => proDialog(); b.querySelector("[data-c]").onclick = () => { put({h: todayIso()}); b.remove(); };
    m.prepend(b);
  }

  /* ───────── serverdan ruxsat holati ───────── */
  let dlg = null;   // ochiq oyna: {refresh} — Telegram ulanganda yoki ruxsat kelganda o'zi yangilanadi
  const refresh = () => { if (dlg) dlg.refresh(); };
  async function sync() {
    const c = tgCfg(); if (!c.key) return;
    await TGU.admCheck(true);
    const a = rec().ask; if (!a) return refresh();
    const n = tgCfg(), g = grant(), was = a.till;
    if (g && (was === null || g.till !== was)) { put({ask: null, h: null}); if (dlg) dlg.close(); const ren = !simple(); if (!ren) { put({m: "pro"}); allOn(); go("today"); } else render(); toast(ren ? "Pro muddati uzaytirildi" : "Pro rejim ochildi: hamma funksiya yoqilgan"); return; }
    if (n.ask === null) { put({ask: null}); toast("Admin Pro so'rovini rad etdi"); }
    refresh();
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { if (rec().ask) sync(); } else flush(); });
    window.addEventListener("pagehide", () => flush());
    setInterval(() => { if (rec().ask && document.visibilityState === "visible" && navigator.onLine !== false) sync(); }, 30000);
  }
  // narx va karta (admin botda yozadi). Eski serverda bu yo'q — null
  async function info() {
    try { const r = await (await fetch(TGU.gas() ? `${TGU.url()}?a=pro` : `${TGU.url()}/pro`, {cache: "no-store"})).json(); return r && r.ok && r.pro ? r.pro : null; } catch (e) { return null; }
  }
  // o'z oynamiz: refresh bilan qayta chiziladi
  function sheet(html, bind, cls = "") {
    let my = null; document.querySelectorAll(".toast").forEach((x) => x.remove());
    return modal(`<div class="rj-sh ${cls}"></div>`, (m, close) => {
      const root = m.querySelector(".rj-sh"); m.classList.add("rj-dlg");
      const draw = () => { root.innerHTML = html(); root.querySelectorAll("[data-x]").forEach((b) => b.onclick = () => close(null)); bind(root, close, draw); };
      my = dlg = {refresh: () => { if (root.isConnected) draw(); }, close: () => close(null)}; draw();
    }).then((v) => { if (dlg === my) dlg = null; return v; });
  }
  const hd = (t) => `<div class="rj-hd"><h2>${t}</h2><button type="button" class="btn rj-ic" data-x aria-label="Yopish">${I("x-lg")}</button></div>`;
  function proDialog() {
    let P, trf = 1, busy = false;
    const load = () => info().then((x) => { P = x; refresh(); });
    load();
    return sheet(() => {
      const ren = !!grant(), a = rec().ask, on = !!tgCfg().key, pr = (k) => P && P.p && P.p[k] ? `${esc(P.p[k])} so'm` : P === undefined ? "…" : "narxi botda";
      const wr = P && P.contact ? `<a class="rj-lnk" href="https://t.me/${encodeURIComponent(P.contact)}" target="_blank" rel="noopener">adminga yozing</a>` : "adminga murojaat qiling";
      if (a) return `${hd(ren ? "Pro muddatini uzaytirish" : "Pro rejim")}<div class="rj-warn"><span><b>So'rov yuborildi: ${TERMS[a.k] || ""}.</b> Admin tasdiqlagach ${ren ? "muddat uzayadi" : `Pro o'zi ochiladi. Ungacha ${simple() ? "Oddiy rejimda" : "hozirgidek"} ishlayverasiz`}.</span></div><small>Javob kechiksa ${wr}.</small>`;
      if (P === null) return `${hd("Pro rejim")}<div class="rj-warn"><span>Pro ruxsati hozircha yopiq yoki internet yo'q. Birozdan keyin qayta urinib ko'ring.</span></div><button type="button" class="btn" data-re>Qayta urinish</button>`;
      return `${hd(ren ? "Pro muddatini uzaytirish" : "Pro rejim")}${ren ? "" : `<p>Kundalik baho va davomat tahlili, hisobotlar, KTR, guruhlar va dasturning qolgan hamma funksiyasi ochiladi.</p>`}
        <div class="rj-trf" role="group" aria-label="Muddat">${TERMS.map((t, k) => `<button type="button" data-t="${k}" aria-pressed="${trf === k}" class="${trf === k ? "on" : ""}"><b>${t}</b><small>${pr(k)}</small></button>`).join("")}</div>
        <ol class="rj-steps"><li><span><b>Kartaga to'lang</b><small>${P && P.card ? `<span class="rj-nw">${esc(P.card)}</span>${P.owner ? `<br>${esc(P.owner)}` : ""}` : P === undefined ? "…" : "Karta raqamini admindan so'rang"}</small></span>${P && P.card ? `<button type="button" class="btn" data-cp>Nusxalash</button>` : ""}</li>
        <li class="${on ? "dn" : ""}"><span><b>Telegram'ni ulang</b><small>${on ? "Ulangan" : TGU.pend() ? "Botda «Boshlash»ni bosing, dastur o'zi ulanadi" : "Ruxsat shu hisobga beriladi"}</small></span>${on ? "" : `<button type="button" class="btn" data-tg>${TGU.pend() ? "Qayta ochish" : "Ulash"}</button>`}</li></ol>
        <button type="button" class="btn btn-primary" data-ask ${on && P && !busy ? "" : "disabled"}>${busy ? "Yuborilmoqda…" : "To'ladim, ruxsat so'rash"}</button><small>Savol bo'lsa ${wr}.</small>`;
    }, (root, close, draw) => {
      root.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { trf = +b.dataset.t; draw(); });
      const on = (q, f) => { const b = root.querySelector(q); if (b) b.onclick = f; };
      on("[data-re]", () => { P = undefined; draw(); load(); });
      on("[data-cp]", async () => { try { await navigator.clipboard.writeText(String(P.card).replace(/\s+/g, "")); toast("Karta raqami nusxalandi"); } catch (e) { toast("Nusxalab bo'lmadi, raqamni qo'lda ko'chiring"); } });
      on("[data-tg]", () => { TGU.connect(); draw(); });   // await'siz: oyna bosish paytida ochilishi kerak
      on("[data-ask]", async () => {
        busy = true; draw();
        try { const g = grant(); await tgApi("proAsk", {term: trf}); tgSet({ask: 1}); put({ask: {k: trf, till: g ? g.till : null}}); toast("So'rov adminga yuborildi"); }
        catch (e) { toast(/ruxsat yo'q/.test(e.message || "") ? "Pro so'rovi hozircha yopiq. Adminga murojaat qiling" : tgErrTxt(e)); }
        busy = false; draw();
      });
    });
  }

  /* ───────── joriy ish: uchala tur uchun bir xil ko'rinish ─────────
     get(s) — ballar massivi, abs(s), total(s) — kiritilgan jami, set(s, j, v), full(s), setAbs(s, on), restore — bekor qilish uchun */
  const classes = () => D.classes.map((c, i) => [c, i]).filter(([c]) => !isGrp(c));
  const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
  function pick(c) {
    const t = TN[S.smt] ? S.smt : (S.smt = "bsb"), L = c.works.filter((w) => w.type === t).sort(byDate);
    let w = L.find((x) => x.id === S.smw);
    if (!w) { const past = L.filter((x) => x.date <= todayIso()); w = past.at(-1) || L[0] || null; }
    S.smw = w ? w.id : null; if (w) { const q = quarterOf(w.date); if (q) S.sq = q; }
    return {t, L, w};
  }
  const saves = new Set();   // hali yozilmagan ishlar (yozish paytida har harfda emas, katakdan chiqqanda saqlanadi)
  function flush() { if (saves.size) free(); for (const f of [...saves]) f(); saves.clear(); }
  function model(c, w) {
    if (w.type === "chsb") {
      const T = () => w.test || (w.test = testBlank()), ans = (s) => { const a = w.test && (w.test.ans || {})[s.id]; return !!a && /[^.]/.test(a); };
      const abs = (s) => !!(w.test && (w.test.out || []).includes(s.id)), wait = new Map(), get = (s) => [wait.has(s) ? wait.get(s) : (s.scores || {})[w.id] ?? null];
      return {c, w, one: 1, max: [w.max], n: 1, word: "ball", get, abs, ro: ans, opts: () => null, lockMax: c.students.some(ans),
        set: (s, j, v, later) => {
          const f = () => { if (!wait.has(s)) return; const x = wait.get(s); wait.delete(s); putScore(c, s, w.id, has(x) ? x : "").then((ok) => { if (!ok) render(); }); };
          wait.set(s, has(v) ? v : null); if (later) saves.add(f); else f();
        },
        setAbs: (s, on) => { const t = T(), o = (t.out || []).filter((x) => x !== s.id); t.out = on ? o.concat(s.id) : o; if (on && has(get(s)[0])) putScore(c, s, w.id, ""); save(); },
        setMax: (j, v) => { w.max = v; if (w.test) delete w.test.pts; save(); render(); },
        B: () => ({kind: "CHSB", one: 1, wid: w.id, title: SMV.wname(c, w), date: w.date, q: 1, max: [w.max], names: [], rows: Object.fromEntries(c.students.map((s) => [s.name, {in: !abs(s), pts: get(s)}]))})};
    }
    if (w.type === "loyiha") {
      const M = LYH.simple(c, w); if (!M) return null;
      return {c, w, word: "mezon", one: 0, ro: () => false, ...M, n: M.max.length, set: (s, j, v, later) => { const f = M.set(s, j, v, later); if (later) saves.add(f); }};
    }
    const B = SMV.bFor(c, w); if (!B) return null;
    const row = (s) => B.rows[s.name] = B.rows[s.name] || {in: true, pts: []}, store = () => { SMV.autosave(c, B); }, get = (s) => Array.from({length: B.q}, (_, j) => (baRow(B, s.name).pts || [])[j] ?? null);
    return {c, w, max: B.max, n: B.q, word: "topshiriq", one: B.q === 1, ro: () => false, opts: () => null, get, abs: (s) => baRow(B, s.name).in === false,
      set: (s, j, v, later) => {
        const r = row(s), p = get(s); p[j] = has(v) ? v : null; r.pts = p; r.in = true; B.dirty = true;
        if (B.tx && typeof TXB !== "undefined") TXB.touch(B, s.name);
        const f = () => { saves.delete(f0); store(); if (!get(s).some(has) && has((s.scores || {})[w.id])) putScore(c, s, w.id, ""); }, f0 = f;
        if (later) saves.add(f); else f();
      },
      setAbs: (s, on) => { const r = row(s); r.in = !on; B.dirty = true; store(); if (on) SMV.absent(c, B, s, false); },
      setMax: (j, v) => { B.max[j] = v; B.dirty = true; store(); render(); },
      setN: (n) => {
        B.max = B.max.concat(Array(Math.max(0, n - B.max.length)).fill(B.max.at(-1) || 5)).slice(0, n); B.names = (B.names || []).slice(0, n); B.q = n;
        Object.values(B.rows).forEach((r) => { r.pts = (r.pts || []).slice(0, n); }); B.dirty = true; store(); render();
      },
      B: () => B};
  }
  const sum = (M, s) => { const p = M.get(s); return p.some(has) ? r1(p.reduce((a, v) => a + (+v || 0), 0)) : null; };
  const mx = (M) => r1(M.max.reduce((a, v) => a + v, 0));
  const full = (M, s) => M.get(s).every(has), done = (M, s) => M.abs(s) || full(M, s) || ext(M, s) !== null;   // jami bali bor bo'lsa ham kiritilgan hisoblanadi
  const ext = (M, s) => { const v = (s.scores || {})[M.w.id]; return !M.get(s).some(has) && isNum(v) ? v : null; };   // eMaktab'dan kelgan jami ball (topshiriqlarsiz)

  // yuboriladigan varaq: kimdadir faqat jami ball bo'lsa — hammaga bitta «Jami» ustuni (CHSB'dagidek), aks holda topshiriqlar bilan
  const extN = (M) => M.c.students.filter((s) => !M.abs(s) && ext(M, s) !== null).length;
  function sheetB(M) {
    const B = M.B(); if (B.one || !extN(M)) return B;
    return {...B, one: 1, wid: M.w.id, q: 1, max: [mx(M)], names: [], tx: undefined, rows: Object.fromEntries(M.c.students.map((s) => [s.name, {in: !M.abs(s), pts: [sum(M, s) ?? ext(M, s)]}]))};
  }

  /* ───────── sahifa ───────── */
  let tab = "b";   // b — Ballar, s — Sozlamalar, r — Rejim
  let M = null, cur = null, half = false, phone = false, root = null;
  const sent = {};
  const isPhone = () => window.innerWidth <= 760;
  const usePad = () => phone && M && !M.one && Math.max(...M.max) <= 20;
  function page(m) {
    document.body.classList.add("rj-on"); phone = isPhone();
    const y = window.scrollY, r = rec(), foc = tab === "s" && root && root.contains(document.activeElement) && document.activeElement.id; cur = null; M = null;
    root = document.createElement("div"); root.className = "rj";
    m.replaceChildren(root);
    if (!classes().length) {
      if (r.m === undefined) root.innerHTML = `<div class="rj-wel"><div><h1>Dasturdan qanday foydalanasiz?</h1><p class="muted">Keyin istalgan payt almashtirasiz, ma'lumotlar o'zgarmaydi.</p></div>${cards(false)}${compare()}</div>`;
      else root.innerHTML = `<div class="rj-wel nr">${newer()}<div><h1>O'quvchilar ro'yxatini yuklang</h1><p class="muted">Sinflar va ismlar o'zi qo'shiladi.</p></div>
        <div class="rj-src"><b>eMaktab'dan yuklab olingan fayl</b><small>«Fan jurnali» Excel fayli. Bir nechtasini birga tanlash mumkin. Zaxira fayli ham bo'ladi.</small><button type="button" class="btn btn-primary" data-a="file">Faylni tanlash</button></div>
        <div class="rj-src"><b>Faylsiz, to'g'ridan-to'g'ri</b><small>eMaktab login va paroli bilan.</small><button type="button" class="btn" data-a="emk">eMaktab'ga kirish</button></div>
        <button type="button" class="btn rj-flat" data-a="back">‹ Rejimni o'zgartirish</button></div>`;
      bindMode(root); root.onclick = click; refresh(); return;
    }
    if (!D.classes[S.ci] || isGrp(D.classes[S.ci])) S.ci = classes()[0][1];
    const c = D.classes[S.ci], {t, L, w} = pick(c); M = w && tab === "b" ? model(c, w) : null;
    const opt = (x) => `<option value="${esc(x.id)}" ${w && x.id === w.id ? "selected" : ""}>${esc(SMV.wname(c, x))} · ${fmt(x.date).slice(0, 5)}</option>`;
    const qs = [4, 3, 2, 1, null].map((q) => { const G = L.filter((x) => quarterOf(x.date) === q).reverse(); return G.length ? `<optgroup label="${q ? q + "-chorak" : "Chorakdan tashqari"}">${G.map(opt).join("")}</optgroup>` : ""; }).join("");
    root.innerHTML = `<header class="rj-top"><span class="rj-logo"><img src="icon.svg" alt="" width="34" height="34"></span><b>Yo'qlama jurnali</b><nav class="rj-seg" aria-label="Sahifalar">${[["b", "Ballar"], ["s", "Sozlamalar"], ["r", `Rejim<span class="pc">: Oddiy</span>`]].map(([k, n]) => `<button type="button" data-tab="${k}" ${tab === k ? `aria-current="page"` : ""} class="${tab === k ? "on" : ""}">${n}</button>`).join("")}</nav></header>
      <div class="rj-od">${newer()}${r.m === "pro" ? `<div class="rj-warn"><span><b>Pro muddati tugadi.</b> Ma'lumotlaringiz joyida, ruxsat berilsa hammasi yana ochiladi.</span><button type="button" class="btn" data-a="pro">Pro'ni ochish</button><button type="button" class="rj-x" data-a="proend" aria-label="Yopish">${I("x-lg")}</button></div>` : ""}
      ${tab === "s" ? setts() : tab === "r" ? `<div><h1>Ish rejimi</h1><p class="muted">Istalgan payt almashtirasiz, ma'lumotlar o'zgarmaydi.</p></div>${cards(true)}${compare()}` : `<div class="rj-pick"><label>Sinf<select id="rj-cls">${classes().map(([x, i]) => `<option value="${i}" ${i === S.ci ? "selected" : ""}>${esc(label(x))}</option>`).join("")}</select></label>
        <div class="rj-seg ty" role="group" aria-label="Ish turi">${Object.entries(TN).map(([k, v]) => `<button type="button" data-ty="${k}" class="${t === k ? "on" : ""}" aria-pressed="${t === k}"><i class="sm-dot ${k}"></i>${v}</button>`).join("")}</div>
        <label>Ish<span class="rj-wk"><select id="rj-wrk" ${L.length ? "" : "disabled"}>${L.length ? qs : `<option>${TN[t]} yo'q</option>`}</select>${M ? `<button type="button" class="btn rj-ic" data-a="edit" title="Sana yoki o'chirish" aria-label="${esc(SMV.wname(c, w))}: sana yoki o'chirish">${I("pencil")}</button>` : ""}</span></label><button type="button" class="btn rj-new" data-a="new">+ Yangi</button></div>
      ${M ? table(c) : `<div class="rj-src"><b>${TN[t]} hali yo'q</b><small>«+ Yangi»ni bosing, sana ${t === "chsb" ? "va maksimal ballni" : `va ${t === "loyiha" ? "mezonlar" : "topshiriqlar"} sonini`} kiriting. O'quvchilar ro'yxati shu yerda chiqadi.</small><button type="button" class="btn btn-primary" data-a="new">+ Yangi ${TN[t]}</button></div>`}`}</div><div id="rj-foot"></div>`;
    root.onclick = click; root.oninput = input; root.onchange = change; root.onkeydown = keys; root.onfocusin = null; root.addEventListener("focusin", focus);
    bindMode(root); if (tab === "s") bindSetts(); foot(); window.scrollTo(0, y); refresh();
    const f = foc && document.getElementById(foc); if (f) f.focus({preventScroll: true});
  }
  const newer = () => typeof TG_NEW !== "undefined" && TG_NEW ? `<div class="rj-warn"><span><b>Botda boshqa qurilmadan yangiroq nusxa bor.</b></span><button type="button" class="btn" data-a="tgnew">Yuklash</button>${D.classes.length ? `<button type="button" class="btn" data-a="tgkeep">Shu yerdagisi qolsin</button>` : ""}</div>` : "";
  const locked = () => ARX.dateLocked(M.w.date, M.c);
  function table(c) {
    const n = c.students.length, lk = locked(), pad2 = usePad();
    return `<div class="rj-inf"><span><span class="pc">${n} o'quvchi · </span>jami ${gnum(mx(M))} ball</span><button type="button" class="btn mb" data-a="new">+ Yangi</button>${M.w.type === "chsb" || !M.setN ? "" : `<span class="rj-stp"><span>${M.word === "mezon" ? "Mezon" : "Topshiriq"}</span><button type="button" data-a="qm" aria-label="Kamaytirish">−</button><b>${M.n}</b><button type="button" data-a="qp" aria-label="Ko'paytirish">+</button></span>`}</div>
      ${lk ? `<div class="rj-warn"><span>🔒 Bu chorak arxivda, ballar o'zgarmaydi.</span></div>` : ""}
      <div class="rj-lst ${M.one ? "one" : ""}" style="--q:${M.n}"><div class="rj-r rj-hdr"><i></i><span>Maksimal ball</span><div class="rj-pts">${M.max.map((x, j) => `<label>${M.one ? "" : j + 1}<input data-m="${j}" inputmode="decimal" autocomplete="off" value="${gnum(x)}" ${M.lockMax || !M.setMax || lk ? "readonly" : ""} title="${esc((M.names || [])[j] || "")}" aria-label="${j + 1}-${M.word}, maksimal ball"></label>`).join("")}</div><b class="tot">Jami</b><em></em></div>
      ${c.students.map((s, i) => { const p = M.get(s), ro = lk || M.ro(s); return `<div class="rj-r" id="rj-r${i}"><i>${i + 1}</i><span title="${esc(s.name)}">${esc(s.name)}</span><div class="rj-pts">${M.max.map((x, j) => `<input id="rj-${i}-${j}" data-i="${i}" data-j="${j}" inputmode="${pad2 ? "none" : "decimal"}" enterkeyhint="next" autocomplete="off" value="${has(p[j]) ? gnum(p[j]) : ""}" placeholder="/${gnum(x)}" ${ro ? "readonly" : ""} aria-label="${esc(s.name)}, ${j + 1}-${M.word}">`).join("")}</div><b class="tot" id="rj-t${i}"></b><em id="rj-g${i}"></em></div>`; }).join("")}</div>`;
  }
  const $r = (q) => root.querySelector(q), inp = (i, j) => document.getElementById(`rj-${i}-${j}`);
  function foot() {
    const f = $r("#rj-foot"); if (!f) return; if (!M) { f.innerHTML = ""; f.className = ""; return; }
    const p = cur && usePad(); f.className = p ? "rj-pad" : "rj-send";
    if (p) {
      const [i, j] = cur, s = M.c.students[i], v = M.get(s)[j], op = M.opts(j), L = op || Array.from({length: Math.floor(M.max[j]) + 1}, (_, k) => k);
      f.innerHTML = `<div class="hd"><div><b>${i + 1}. ${esc(s.name)}</b><small>${j + 1}-${M.word} · eng ko'pi ${gnum(M.max[j])}</small></div><button type="button" class="btn rj-ic" data-mv="-1" aria-label="Oldingi">${I("chevron-left")}</button><button type="button" class="btn rj-ic" data-mv="1" aria-label="Keyingi">${I("chevron-right")}</button><button type="button" class="btn" data-a="done">Tayyor</button></div>
        <div class="rj-keys">${L.map((k) => `<button type="button" data-k="${k}" class="${has(v) && (op ? v === k : Math.floor(v) === k) ? "on" : ""}">${gnum(k)}</button>`).join("")}${op ? "" : `<button type="button" data-a="half" class="${half ? "on" : ""}" aria-label="Yarim ball qo'shish">+½</button>`}<button type="button" data-k="" aria-label="O'chirish">${I("backspace")}</button>${M.get(s).some(has) ? "" : `<button type="button" data-mxr="${i}">max</button><button type="button" class="w" data-q="${i}">Qatnashmadi</button>`}</div>`;
    } else f.innerHTML = `<div><button type="button" class="st" id="rj-st" data-a="left"></button>${inTg() ? "" : `<button type="button" class="btn rj-prb" data-a="send" title="Chop etish yoki yuklab olish" aria-label="Chop etish yoki yuklab olish">${I("printer")}<span>Chop etish</span></button>`}<button type="button" class="btn btn-primary" data-a="send">${I("send-fill")} ${sent[M.w.id] ? "Qayta yuborish" : "Telegram'ga yuborish"}</button></div>`;
    M.c.students.forEach((_, i) => rowUp(i)); stat();
  }
  function stat() {
    const e = $r("#rj-st"); if (!e) return; const n = M.c.students.length, k = M.c.students.filter((s) => done(M, s)).length, l = n - k, x = M.one ? 0 : extN(M);
    e.innerHTML = `<b>${l ? `${k} / ${n} kiritildi` : "Hammasi kiritildi"}</b>${sent[M.w.id] ? `<small class="ok">✓ Telegram'ga yuborildi</small>` : l ? `<small>${l} ta${locked() ? "da ball yo'q" : " qoldi ›"}</small>` : x ? `<small>${x === n ? "Faqat jami ball" : `${x} tasida faqat jami ball`}</small>` : ""}`;
  }
  function rowUp(i) {
    const s = M.c.students[i], e = document.getElementById("rj-g" + i), o = document.getElementById("rj-t" + i); if (!e) return;
    const A = M.abs(s), t = sum(M, s), x = ext(M, s), v = t ?? x, F = full(M, s), G = v === null ? 0 : grade5(100 * v / mx(M)), ro = locked() || M.ro(s);
    document.getElementById("rj-r" + i).classList.toggle("ab", A);
    e.className = !A && (F || x !== null) ? "gr g" + G + (x !== null ? " ext" : "") : "";
    e.innerHTML = A || (t === null && x === null && !ro) ? `<button type="button" class="gh" data-q="${i}" title="Qatnashmadi" aria-pressed="${A}" aria-label="${esc(s.name)}: qatnashmadi" ${ro && !A ? "disabled" : ""}>q</button>` : F || x !== null ? G : "";
    o.innerHTML = M.one || A ? "" : t !== null ? gnum(t) : x !== null ? `<span class="ext" title="eMaktab'dan kelgan jami ball. Topshiriqlar kiritilsa yangilanadi">${gnum(x)}</span>` : ro ? "" : `<button type="button" class="gh" data-mxr="${i}" title="Hammasiga maksimal ball" aria-label="${esc(s.name)}: maksimal ball">max</button>`;
  }
  function sel(i, j) {
    const o = $r("input.cur"); if (o) o.classList.remove("cur");
    if (i == null) { cur = null; if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur(); return foot(); }
    cur = [i, j]; half = false; const e = inp(i, j); e.classList.add("cur"); foot();
    const a = e.getBoundingClientRect(), lo = 180, hi = window.innerHeight - $r("#rj-foot").offsetHeight - 14;
    if (a.bottom > hi) window.scrollBy(0, a.bottom - hi + 80); else if (a.top < lo) window.scrollBy(0, a.top - lo);
  }
  function next(d) {
    const q = M.n, N = M.c.students.length * q; let n = cur[0] * q + cur[1] + d;
    while (n >= 0 && n < N && (M.abs(M.c.students[Math.floor(n / q)]) || M.ro(M.c.students[Math.floor(n / q)]))) n += d;
    if (n < 0 || n >= N) return sel(null); sel(Math.floor(n / q), n % q);
  }
  const num = (t) => { const v = Number(String(t).trim().replace(",", ".")); return isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null; };
  // xato qiymat matni yoki "" (yaroqli)
  const bad = (j, v) => { const op = M.opts(j); return v === null ? "Faqat son kiriting" : v > M.max[j] ? `Eng ko'pi ${gnum(M.max[j])} ball` : op && !op.includes(v) ? `Bu mezonda: ${op.map(gnum).join(", ")}` : ""; };
  // parolsiz himoya kiritishga xalal bermasin (parol qo'yilgan bo'lsa — mavjud ballni o'zgartirishda so'raladi)
  const free = () => { if (!D.settings.protect.pin) unlockedUntil = Math.max(unlockedUntil, Date.now() + 6e4); };
  const changed = () => { if (sent[M.w.id]) { delete sent[M.w.id]; foot(); } };
  function setQ(i, on) { M.setAbs(M.c.students[i], on); changed(); }
  function click(e) {
    free();
    const b = e.target.closest("button"); if (!b || !root.contains(b)) return; const d = b.dataset;
    if (d.tab) { flush(); tab = d.tab; qd = null; render(); return window.scrollTo(0, 0); }
    if (d.ty) { flush(); S.smt = d.ty; S.smw = null; return render(); }
    if (d.q != null || d.mxr != null) {
      if (locked()) return ARX.deny(quarterOf(M.w.date));
      const i = +(d.q ?? d.mxr), s = M.c.students[i], was = cur, my = M;
      if (d.q != null) { const on = !M.abs(s); setQ(i, on); rowUp(i); stat(); if (on) toast(`${s.name}: qatnashmadi`, ["Qaytarish", () => { my.setAbs(s, false); render(); }]); }
      else { M.max.forEach((x, j) => { M.set(s, j, x, j < M.n - 1 || undefined); const o = inp(i, j); o.value = gnum(x); o.classList.remove("bad"); }); flush(); changed(); rowUp(i); stat(); toast(`${s.name}: ${gnum(mx(M))} ball`, ["Qaytarish", () => { my.max.forEach((_, j) => my.set(s, j, null, j < my.n - 1 || undefined)); flush(); render(); }]); }
      if (was && usePad()) { cur = [i, M.n - 1]; next(1); } return;
    }
    if (d.mv) return next(+d.mv);
    if (d.k != null) {
      const [i, j] = cur, v = d.k === "" ? null : +d.k + (half ? .5 : 0); if (v !== null) { const x = bad(j, v); if (x) return toast(x); }
      M.set(M.c.students[i], j, v); const o = inp(i, j); o.value = has(v) ? gnum(v) : ""; o.classList.remove("bad"); changed(); if (v === null) return foot(); return next(1);
    }
    const c = M && M.c;
    switch (d.a) {
      case "file": return importJson(true);
      case "emk": return emkDialog();
      case "back": { const r = rec(); delete r.m; localStorage.setItem(KEY, JSON.stringify(r)); return render(); }
      case "pro": return proDialog();
      case "proend": put({m: "oddiy"}); return render();
      case "tgnew": case "tgkeep": return tgAction(d.a);
      case "edit": return workDialog();
      case "file2": return importExcel();
      case "tgsend": case "tgload": case "tgoff": return tgAction(d.a);
      case "tgon": TGU.connect(); return render();   // await'siz: oyna bosish paytida ochilishi kerak
      case "bs": return exportJson();
      case "bl": return importJson();
      case "nt": if (DZN.isDark() !== (d.v === "1")) DZN.toggleNight(); return;
      case "alf": if (ALF.on() !== (d.v === "1")) ALF.toggle(); return;
      case "new": return newWork();
      case "done": return sel(null);
      case "half": half = !half; return foot();
      case "qp": case "qm": {
        if (locked()) return ARX.deny(quarterOf(M.w.date)); flush();
        const n = M.n + (d.a === "qp" ? 1 : -1); if (n > MAXQ && d.a === "qp") return toast(`Eng ko'pi ${MAXQ} ta`); if (n < 2 && d.a === "qm") return;
        if (d.a === "qm" && c.students.some((s) => has(M.get(s)[n]))) return toast(`${n + 1}-${M.word}da ball bor, avval o'chiring`);
        delete sent[M.w.id]; return M.setN(n);
      }
      case "left": {
        const i = c.students.findIndex((s) => !done(M, s) && !M.ro(s)); if (i < 0) return;
        const o = inp(i, M.get(c.students[i]).findIndex((v) => !has(v))); o.focus({preventScroll: true}); if (!usePad()) o.scrollIntoView({block: "center"}); return;
      }
      case "send": flush(); if (!c.students.some((s) => M.get(s).some(has) || ext(M, s) !== null)) return toast("Avval kamida bitta ball kiriting"); return sendDialog();
    }
  }
  function input(e) {
    const t = e.target, d = t.dataset; if (d.i == null) return; const i = +d.i, j = +d.j;
    const v = t.value.trim() === "" ? null : num(t.value), x = t.value.trim() === "" ? "" : bad(j, v);
    t.classList.toggle("bad", !!x); if (x) { if (v === null || v > M.max[j]) toast(x); return; }
    M.set(M.c.students[i], j, v, true); changed(); rowUp(i); stat();
  }
  function change(e) {
    free();
    const t = e.target, d = t.dataset;
    if (t.id === "rj-cls") { flush(); S.ci = +t.value; S.smw = null; return render(); }
    if (t.id === "rj-wrk") { flush(); S.smw = t.value; return render(); }
    if (d.m != null) {
      const j = +d.m, v = num(t.value), top = Math.max(0, ...M.c.students.map((s) => +M.get(s)[j] || 0)); if (v === M.max[j]) return;
      if (!v || v < top) { t.value = gnum(M.max[j]); return toast(top ? `Kiritilgan ball bor: kamida ${gnum(top)}` : "Maksimal ball 0 dan katta bo'lsin"); }
      flush(); delete sent[M.w.id]; return M.setMax(j, v);
    }
    if (d.i != null) { if (t.classList.contains("bad")) { const v = M.get(M.c.students[+d.i])[+d.j], x = bad(+d.j, num(t.value)); t.classList.remove("bad"); t.value = has(v) ? gnum(v) : ""; if (x) toast(x); } flush(); }
  }
  function focus(e) {
    const d = e.target.dataset; if (!M || d.i == null) return;
    if (e.target.readOnly) { if (locked()) ARX.deny(quarterOf(M.w.date)); else toast("Bu ball Pro rejimdagi test javoblaridan hisoblangan"); return; }
    if (usePad()) { if (!cur || cur[0] !== +d.i || cur[1] !== +d.j) sel(+d.i, +d.j); } else e.target.select();
  }
  function keys(e) {
    const t = e.target, d = t.dataset || {}; if (d.i == null || e.ctrlKey || e.metaKey || e.altKey) return;
    const q = M.n, n = {Enter: e.shiftKey ? -q : 1, ArrowRight: 1, ArrowLeft: -1, ArrowDown: q, ArrowUp: -q}[e.key]; if (!n) return;
    if ((e.key === "ArrowRight" && t.selectionEnd < t.value.length) || (e.key === "ArrowLeft" && t.selectionStart > 0)) return;
    e.preventDefault(); const N = M.c.students.length * q; let k = +d.i * q + +d.j + n;
    while (k >= 0 && k < N && M.abs(M.c.students[Math.floor(k / q)])) k += n;
    const x = k >= 0 && k < N && inp(Math.floor(k / q), k % q); if (x) x.focus(); else t.blur();
  }
  let rz = 0; if (typeof window !== "undefined") window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (root && root.isConnected && phone !== isPhone()) render(); }, 200); });

  /* ───────── oynalar ───────── */
  // Telegram ichida (miniapp.js) fayl faqat chatga boradi, chop etish yo'q — u yerda faqat «Telegram'ga»
  const inTg = () => typeof TMA !== "undefined" && !!TMA.on;
  // Sozlamalar: hamma amal shu sahifaning o'zida, ichki menyu va oynalarsiz
  let qd = null;   // saqlanmagan chorak sanalari — sahifa qayta chizilsa ham joyida qoladi
  const HDR = [["school", "Maktab nomi"], ["teacher", "Fan o'qituvchisi"], ["deputy", "Metod birlashma rahbari"]];
  function setts() {
    const H = (D.web && D.web.bsb_hdr) || {}, tg = tgOn(), pn = TGU.pend(); qd = qd || qCopy();
    const sec = (t, d, b) => `<section class="rj-sec"><div><h2>${t}</h2>${d ? `<small>${d}</small>` : ""}</div>${b}</section>`;
    const bt = (L) => `<div class="rj-bt">${L.map(([a, t, x]) => `<button type="button" class="btn ${x || ""}" data-a="${a}">${t}</button>`).join("")}</div>`;
    const two = (t, a, L, on) => `<div class="rj-o2"><span>${t}</span><div class="rj-seg" role="group" aria-label="${t}">${L.map((n, i) => `<button type="button" data-a="${a}" data-v="${i}" aria-pressed="${+on === i}" class="${+on === i ? "on" : ""}">${n}</button>`).join("")}</div></div>`;
    return `<h1>Sozlamalar</h1><div class="rj-secs"><div>${sec("O'quvchilar ro'yxati", "Yangi o'quvchi yoki sinf qo'shilsa, qayta yuklang. Ballar joyida qoladi.", bt([["file2", "Faylni tanlash"], ["emk", "eMaktab'ga kirish"]]))}
      ${sec("Telegram", tg ? `<b class="ok">✓ Ulangan.</b> Natijalar o'z chatingizga boradi.` : pn ? "Telegram ochildi. Botda «Boshlash»ni bosing va shu yerga qayting, dastur o'zi ulanadi." : "Bir marta ulanadi, keyin natijalar o'z chatingizga boradi.", tg ? bt([["tgsend", "Zaxirani yuborish"], ["tgload", "Zaxiradan yuklash"], ["tgoff", "Uzish", "btn-outline-danger"]]) : bt([["tgon", pn ? "Qayta ochish" : "Telegram'ni ulash"]]))}
      ${sec("Zaxira nusxa", "Jurnal fayli shu qurilmaga saqlanadi.", bt([["bs", "Faylga saqlash"], ["bl", "Fayldan tiklash"]]))}
      ${sec("Ko'rinish", "", two("Fon", "nt", ["Kunduzgi", "Tungi"], DZN.isDark()) + two("Alifbo", "alf", ["Hozirgi", "Yangi"], ALF.on()))}</div>
      <div>${sec("Chorak sanalari", "Maktabingizdagi sanalar, hamma sinflar uchun umumiy.", `${qHtml(qd)}<div class="rj-bt" data-qs hidden><button type="button" class="btn" data-qx>Bekor qilish</button><button type="button" class="btn btn-primary" data-qok>Saqlash</button></div>`)}
      ${sec("Varaq sarlavhasi", "Chop etiladigan va yuboriladigan varaqda chiqadi. O'zi saqlanadi.", HDR.map(([k, t]) => `<label class="f">${t}<input class="form-control" type="text" id="rj-h-${k}" data-h="${k}" value="${esc(H[k] || "")}"></label>`).join(""))}</div></div>`;
  }
  function bindSetts() {
    const bar = $r("[data-qs]"), ok = $r("[data-qok]");
    qBind(root, qd, (bad) => { bar.hidden = qSame(qd); ok.disabled = bad; });
    $r("[data-qx]").onclick = () => { qd = null; render(); };
    ok.onclick = () => { D.settings.quarters = qVal(qd); qd = null; save(); render(); toast("Chorak sanalari saqlandi"); };
    // yozayotganda darrov xotiraga, maydondan chiqqanda diskka
    root.querySelectorAll("[data-h]").forEach((n) => { n.oninput = () => { D.web.bsb_hdr = Object.assign({}, D.web.bsb_hdr || {}, {[n.dataset.h]: n.value.trim()}); }; n.onchange = () => save(); });
  }
  /* ───────── chorak sanalari ───────── */
  const d5 = (d) => fmt(d).slice(0, 5);
  // har chorak uchun xato matni yoki "": ikkala sana, tartib, oldingi chorak bilan ustma-ust tushish
  const qErrs = (L) => L.map((x, i) => {
    if (!x[0] && !x[1]) return ""; if (!x[0] || !x[1]) return "Ikkala sanani ham kiriting"; if (x[1] <= x[0]) return "Tugashi boshlanishidan keyin bo'lsin";
    const p = L.slice(0, i).filter((y) => y[0] && y[1]).at(-1); return p && x[0] <= p[1] ? "Oldingi chorak ustiga tushyapti" : "";
  });
  // yangi sanalar bilan hech bir chorakka tushmay qoladigan (hozir tushadigan) ishlar
  const qLost = (L) => classes().flatMap(([c]) => c.works.filter((w) => quarterOf(w.date) && !L.some((x) => x[0] && x[1] && x[0] <= w.date && w.date <= x[1])).map((w) => `${label(c)}: ${SMV.wname(c, w)}`));
  const qCopy = () => [0, 1, 2, 3].map((i) => { const r = D.settings.quarters[i] || []; return [r[0] || "", r[1] || ""]; });
  const qVal = (L) => L.map((x) => x[0] ? [...x] : null), qSame = (L) => JSON.stringify(L) === JSON.stringify(qCopy());
  const qHtml = (L) => `<div class="rj-qd"><div class="q qh"><span></span><span>Boshlanishi</span><span>Tugashi</span></div>${L.map((x, i) => `<div class="q"><b>${i + 1}-chorak<small hidden>hozir</small></b>${[0, 1].map((k) => `<input class="form-control" type="date" id="rj-qd${i}${k}" data-qd="${i}|${k}" value="${x[k]}" aria-label="${i + 1}-chorak ${k ? "tugashi" : "boshlanishi"}">`).join("")}<span class="er" role="alert" hidden></span></div>`).join("")}</div><div class="rj-warn" data-lost hidden><span></span></div>`;
  // maydonlar qayta chizilmaydi: sana klaviaturada bo'laklab yozilayotganda kursor joyida qolsin; cb(xato bormi)
  function qBind(r, L, cb) {
    const rows = [...r.querySelectorAll(".rj-qd .q:not(.qh)")], lost = r.querySelector("[data-lost]");
    const upd = () => {
      const E = qErrs(L), t = todayIso(), bad = E.some(Boolean), W = bad ? [] : qLost(L);
      rows.forEach((x, i) => { const e = x.querySelector(".er"); e.textContent = E[i]; e.hidden = !E[i]; x.querySelectorAll("input").forEach((n) => n.classList.toggle("bad", !!E[i])); x.querySelector("small").hidden = !!E[i] || !(L[i][0] && L[i][0] <= t && t <= L[i][1]); });
      lost.hidden = !W.length; if (W.length) lost.firstChild.textContent = `${W.length} ta ish chorakdan tashqarida qoladi (${W.slice(0, 3).join(", ")}${W.length > 3 ? " …" : ""}). Ballari o'chmaydi, sanalarni yana bir tekshiring.`;
      cb(bad);
    };
    r.querySelectorAll("[data-qd]").forEach((n) => n.oninput = () => { const [i, k] = n.dataset.qd.split("|").map(Number); L[i][k] = n.value; upd(); });
    upd(); return upd;
  }
  // ish sanasi hech bir chorakka tushmasa: ogohlantirish va chorak sanalari shu oynaning o'zida
  const offBox = () => `<div class="rj-off" data-off hidden><div class="rj-warn" data-offw><span></span></div>${qHtml(qCopy())}</div>`;
  function offBind(r) {   // ok(sana) — o'zgargan chorak sanalarini qo'llab, sanani tekshiradi
    const L = qCopy(), n = r.querySelector("#rj-d"), b = r.querySelector("[data-off]"), w = r.querySelector("[data-offw]"), ok = r.querySelector("[data-ok]"), nm0 = ok.textContent;
    const upd = qBind(r, L, (bad) => {
      const d = n.value, off = !!d && L.some((x) => x[0]) && !L.some((x) => x[0] && x[1] && x[0] <= d && d <= x[1]), same = qSame(L);
      b.hidden = !off && same; w.hidden = !off; if (off) w.firstChild.innerHTML = `<b>${d5(d)} hech bir chorakka tushmaydi.</b> Sanani almashtiring yoki chorak sanalarini shu yerda tuzating.`;
      ok.disabled = bad; ok.textContent = same ? nm0 : nm0 === "Saqlash" ? nm0 : `Sanalarni saqlash va ${nm0.toLowerCase()}`;
    });
    n.oninput = upd;
    return {changed: () => !qSame(L), ok: (d) => { const old = D.settings.quarters; if (!qSame(L)) D.settings.quarters = qVal(L); if (okDate(d)) return true; D.settings.quarters = old; return false; }};
  }
  // sana choraklarga tushishi kerak (choraklar umuman belgilanmagan bo'lsa — istalgan sana)
  const okDate = (d) => { if (!d) { toast("Sanani tanlang"); return false; } if (ARX.dateLocked(d)) return ARX.deny(quarterOf(d)); if (!quarterOf(d) && [1, 2, 3, 4].some(qRange)) { toast(`${fmt(d)} hech bir chorakka tushmaydi`); return false; } return true; };
  function newWork() {
    flush(); const c = D.classes[S.ci], t = S.smt, q = newWorkQuarter(), g = qRange(q), td = todayIso(), dd = !g || (g[0] <= td && td <= g[1]) ? td : g[0], ch = t === "chsb";
    return sheet(() => `${hd(`Yangi ${TN[t]}`)}<div class="rj-row2"><label class="f">Sana<input class="form-control" id="rj-d" type="date" value="${dd}"></label>${ch ? `<label class="f">Maksimal ball<input class="form-control" id="rj-n" type="text" inputmode="decimal" value="40"></label>` : `<label class="f">${t === "loyiha" ? "Mezonlar" : "Topshiriqlar"} soni<input class="form-control" id="rj-n" type="text" inputmode="numeric" value="5"></label>`}</div>${ch ? "" : `<small>Har birining maksimal bali jadval tepasida yoziladi.</small>`}${offBox()}<button type="button" class="btn btn-primary" data-ok>Yaratish</button>`, (r, close) => {
      const Q = offBind(r);
      r.querySelector("[data-ok]").onclick = () => {
        const d = r.querySelector("#rj-d").value, n = num(r.querySelector("#rj-n").value);
        if (!n || (!ch && (n < 2 || n > MAXQ || n % 1))) return toast(ch ? "Maksimal ballni kiriting" : `Soni 2 dan ${MAXQ} gacha bo'lsin`);
        if (!Q.ok(d)) return;
        const w = SMV.create(c, t, d, ch ? 1 : n, ch ? n : undefined); S.smw = w.id; const k = quarterOf(d); if (k) S.sq = k;
        save(); close(1); render(); const o = inp(0, 0); if (o) o.focus();
      };
    });
  }
  function workDialog() {
    const {c, w} = M;
    return sheet(() => `${hd(esc(SMV.wname(c, w)))}<label class="f">Sana<input class="form-control" id="rj-d" type="date" value="${w.date}"></label>${offBox()}<button type="button" class="btn btn-primary" data-ok>Saqlash</button><button type="button" class="btn btn-outline-danger" data-del>Ishni o'chirish</button>`, (r, close) => {
      const Q = offBind(r);
      r.querySelector("[data-ok]").onclick = () => {
        const d = r.querySelector("#rj-d").value; if (d === w.date && !Q.changed()) return close(1); if (locked()) return ARX.deny(quarterOf(w.date)); if (!Q.ok(d)) return;
        const a = w.type !== "chsb" && SMV.anOf(c, w); flush(); w.date = d; if (a) { a.w = w.id; a.date = d; } syncWorkAnalyses(c); save(); close(1); render(); toast("Saqlandi");
      };
      r.querySelector("[data-del]").onclick = () => { close(1); SMV.delWork(c, {w}); };
    });
  }
  /* Natija varag'i: chop etish, yuklab olish, Telegram'ga yuborish. Varaq — «Chop etish va eksport»dagi «Rasmiy shakl» (BEX.spec) */
  function sendDialog() {
    const {c, w} = M, one1 = !M.one && extN(M) > 0, X = BXP.data(c, sheetB(M)), nq = X.an.qmax.length, ch = {sch: 1, sg: 1, pn: 1, sum: 1, dist: 1, kpi: 1, leg: 1}, o = {doc: "form", ord: "l", ori_form: nq > 12 ? "l" : "p", ch};
    const G = EXP.state, left = c.students.filter((s) => !done(M, s)).length, my = M; let fmtF = "PDF", zoom = "", busy = false, P = null;
    const s2 = (attr, L, cur) => `<div class="rj-seg" role="group">${L.map(([k, t]) => `<button type="button" data-${attr}="${k}" aria-pressed="${cur === k}" class="${cur === k ? "on" : ""}">${t}</button>`).join("")}</div>`;
    return sheet(() => `${hd(`${esc(SMV.wname(c, w))} natijasi`)}${left ? `<div class="rj-warn"><span>${left} o'quvchining bali to'liq emas.${locked() ? "" : " Kelmagan bo'lsa «q»ni bosing."}</span></div>` : ""}${one1 ? `<small>Topshiriqlar bo'yicha ball hammada yo'q, varaqda faqat jami ball chiqadi.</small>` : ""}
      <div class="rj-opt">${s2("bw", [["c", "Rangli"], ["bw", "Oq-qora"]], G.col)}${s2("zm", [["", "Sig'dirish"], ["1", "100%"]], zoom)}</div><div class="rj-pv exw" tabindex="0" aria-label="Varaq ko'rinishi"></div>
      <div class="rj-opt">${s2("fm", [["PDF", "PDF"], ["Excel", "Excel"]], fmtF)}</div><div class="rj-acts ${inTg() ? "one" : ""}">${inTg() ? "" : `<button type="button" class="btn" data-dl ${busy ? "disabled" : ""}>${I("download")} ${busy === "dl" ? "Tayyorlanmoqda…" : "Yuklab olish"}</button><button type="button" class="btn" data-pr ${busy ? "disabled" : ""}>${I("printer")} Chop etish</button>`}<button type="button" class="btn btn-primary" data-go2 ${busy ? "disabled" : ""}>${I("send-fill")} ${busy === "tg" ? "Yuborilmoqda…" : tgOn() || inTg() ? "Telegram'ga" : TGU.pend() ? "Telegram'ni qayta ochish" : "Telegram'ni ulash"}</button></div><small>${tgOn() || inTg() ? "Telegram'da o'z chatingizga boradi, u yerdan sinf guruhiga uzatasiz." : TGU.pend() ? "Telegram ochildi. Botda «Boshlash»ni bosing va shu yerga qayting, dastur o'zi ulanadi." : "Telegram bir marta ulanadi. Chop etish va yuklab olish uchun u kerak emas."}</small>`, (r, close, draw) => {
      P = EXP.build({spec: (x) => BEX.spec(x, X)}, o);
      const pv = r.querySelector(".rj-pv"), k = zoom ? 1 : Math.min(1, (pv.clientWidth - 24) / P.W);
      pv.innerHTML = P.pages.map((x) => `<div class="e-pw" style="width:${Math.floor(P.W * k)}px;height:${Math.floor(P.H * k)}px">${x.replace('style="', `style="transform:scale(${k.toFixed(4)});`)}</div>`).join("");
      r.querySelectorAll("[data-bw]").forEach((b) => b.onclick = () => { G.col = b.dataset.bw; draw(); });
      r.querySelectorAll("[data-zm]").forEach((b) => b.onclick = () => { zoom = b.dataset.zm; draw(); });
      r.querySelectorAll("[data-fm]").forEach((b) => b.onclick = () => { fmtF = b.dataset.fm; draw(); });
      const on = (q, f) => { const b = r.querySelector(q); if (b) b.onclick = f; };
      on("[data-pr]", () => { if (!busy) EXP.printReady(P, EXP.fileName(P.sp)); });
      on("[data-dl]", async () => {
        if (busy) return; const Q = P, nm3 = EXP.fileName(Q.sp); busy = "dl"; draw();
        try { if (fmtF === "PDF") await EXP.savePdf(Q, nm3); else await EXP.excel(Q.sp); toast(`${fmtF} fayl yuklab olindi`); }
        catch (e) { console.warn("Yuklab olish:", e); toast(`${fmtF} tayyorlanmadi: ${e.message}`); }
        busy = false; if (r.isConnected) draw();
      });
      r.querySelector("[data-go2]").onclick = async () => {
        if (busy) return; if (!tgOn()) { TGU.connect(); return draw(); }
        busy = "tg"; draw(); let ok = false; const nm2 = EXP.fileName(P.sp), Q = P;
        try {
          if (fmtF === "PDF") ok = !!(await PTG.run(() => EXP.pdf(Q), nm2, Q.sp.cap));
          else { toast("Excel tayyorlanmoqda…"); const u8 = await Q.sp.xlfn(G.col === "bw", true); await PTG.send(new Blob([u8], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}), nm2, Q.sp.cap, ".xlsx"); ok = true; toast("Excel fayl Telegram'ga yuborildi"); }
        } catch (e) { console.warn("Excel/Telegram:", e); toast(e.net || /Telegram|Bad Request|Forbidden|Unauthorized/.test(e.message || "") ? tgErrTxt(e) : `Excel yuborilmadi: ${e.message}`); }
        busy = false; if (!ok) { if (r.isConnected) draw(); return; }
        sent[w.id] = 1; close(1); if (M === my) foot();
      };
    }, "w");
  }
  return {simple, page, seg, bindMode, mount, boot, booted, restored, secBody, bindSec, status, proDialog, setMode, sync, allowed};
})();
