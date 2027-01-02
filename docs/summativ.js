/* «Summativ tahlili» bo'limi: ishlar va ularning ma'lumoti (ko'rinishi — summativ-oyna.js, Loyiha ishi — loyiha.js).
   Ishlar nomsiz: o'quv yili boshidan tartib raqami (Akmal, 2026-12-10) — 1-chorakda BSB-1, BSB-2 bo'lsa, 2-chorakda BSB-3, BSB-4.
   BSB va Loyiha ishi — topshiriq (mezon) bo'yicha ballar (c.analyses, a.w = ish id si), CHSB — test (w.test). Ballar «Umumiy» sahifasiga o'zi yoziladi. */
const SMV = (() => {
  const TYPES = ["bsb", "chsb", "loyiha"];
  const NAME = {bsb: "BSB", chsb: "CHSB", loyiha: "Loyiha ishi"};
  const DEF_MAX = {bsb: 25, chsb: 40, loyiha: 25};
  const LOYIHA_NAMES = ["Mavzuning yoritilishi", "Mustaqillik va ijodkorlik", "Rasmiylashtirish", "Taqdimot va himoya", "Savollarga javob"];
  const type = () => TYPES.includes(S.smt) ? S.smt : (S.smt = "bsb");
  const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : String(a.id).localeCompare(String(b.id), undefined, {numeric: true});
  const worksOf = (c, t) => (c.works || []).filter((w) => w.type === t).sort(byDate);
  // ish nomi: o'quv yili boshidan tartib raqami (choraklar sanasi bo'yicha); hech bir chorakka tushmagan (ta'til) sanali ishlar — o'zaro
  function wname(c, w) {
    const inQ = quarterOf(w.date) !== null, L = worksOf(c, w.type).filter((x) => (quarterOf(x.date) !== null) === inQ);
    return `${NAME[w.type] || String(w.type).toUpperCase()}-${L.indexOf(w) + 1}`;
  }
  const hasPts = (a) => Object.values(a.rows || {}).some((r) => r && (r.pts || []).some((p) => p !== null && p !== undefined && p !== ""));
  // ishga tegishli tahlil: a.w bo'yicha, eski yozuvlarda — shu sanadagi bog'lanmagan tahlil
  function anOf(c, w) {
    const A = c.analyses || [];
    return A.find((a) => a.w === w.id) || A.find((a) => !a.w && a.date === w.date && !worksOf(c, "bsb").concat(worksOf(c, "loyiha")).some((x) => x !== w && x.date === w.date && A.some((b) => b.w === x.id))) || null;
  }
  // o'quvchi ishda «Qatnashmadi» deb belgilangan (Chorak, Qarzdorlar, tayyorlik hisoboti uchun)
  function off(c, w, s) {
    if (w.type === "chsb") return !!(w.test && (w.test.out || []).includes(s.id));
    const a = anOf(c, w), r = a && a.rows && a.rows[s.name]; return !!r && r.in === false;
  }
  // hech bir BSB / Loyiha ishiga bog'lanmagan, ball kiritilgan eski tahlillar — yo'qolib qolmasin (BSB ro'yxatida alohida)
  function orphans(c, q = null) {
    const linked = new Set(["bsb", "loyiha"].flatMap((t) => worksOf(c, t)).map((w) => { const a = anOf(c, w); return a && a.id; }).filter(Boolean));
    return (c.analyses || []).filter((a) => !linked.has(a.id) && hasPts(a) && (q === null || quarterOf(a.date) === q)).sort(byDate);
  }
  /* Har chorak — alohida: sahifa faqat tanlangan chorak (S.sq, «Umumiy» sahifasi bilan bitta) ishlarini ko'rsatadi */
  const qSel = () => (S.sq = curQuarter());
  // teng bo'lib: 25 → 5×5, 23 → 4,5×4 + 5
  function split(max, n) {
    n = Math.max(1, n | 0); const b = Math.floor(max / n * 2) / 2;
    if (!(b > 0)) return [max];
    const a = Array(n).fill(b); a[n - 1] = Math.round((max - b * (n - 1)) * 100) / 100; return a;
  }
  function ensureAn(c, w) {
    let a = anOf(c, w);
    if (!a) { workAnalysis(c, w); a = anOf(c, w); }
    if (a && !a.w) a.w = w.id;
    if (a && w.type === "loyiha" && !hasPts(a) && !(a.names || []).some(Boolean)) a.names = LOYIHA_NAMES.slice(0, a.q).concat(Array(Math.max(0, a.q - LOYIHA_NAMES.length)).fill(""));
    return a;
  }
  // joriy tanlov: S.smt — tur, S.smw — ish id si (yoki "a:<tahlil id>" — ishsiz eski tahlil). Faqat tanlangan chorak ishlari;
  // shu turdagi ish bo'lmasa — chorakdagi oxirgi ish (hamma turlar bitta qatorda ko'rinadi)
  function cur(c) {
    const t = type(), q = qSel(), inQ = (k) => worksOf(c, k).filter((x) => quarterOf(x.date) === q), O = orphans(c, q);
    if (String(S.smw || "").startsWith("a:") && t === "bsb") { const a = O.find((x) => x.id === S.smw.slice(2)); if (a) return {t, w: null, a}; }
    const L = inQ(t), w = L.find((x) => x.id === S.smw) || L.at(-1) || TYPES.flatMap(inQ).sort(byDate).at(-1) || null;
    if (!w && O.length) { S.smt = "bsb"; S.smw = "a:" + O.at(-1).id; return {t: "bsb", w: null, a: O.at(-1)}; }
    if (w) S.smt = w.type;
    S.smw = w ? w.id : null;
    return {t: S.smt, w, a: null};
  }
  // BSB / Loyiha: sahifa ishlaydigan B (har ish uchun xotirada)
  function bFor(c, w, a0) {
    const a = a0 || ensureAn(c, w); if (!a) return null;
    S.smB = S.smB || {};
    const key = `${label(c)}|${a.id}`;
    let B = S.smB[key];
    // saqlangan tahlil — asosiy manba (boshqa sahifada o'zgargan bo'lishi mumkin); «Taxminiy ball» holati saqlanib qoladi
    if (!B || B.id !== a.id || !B.dirty) { const tx = B && B.id === a.id ? B.tx : undefined; B = S.smB[key] = baFrom(a); if (tx) B.tx = tx; }
    B.kind = w ? (w.type === "loyiha" ? "Loyiha ishi" : "BSB") : "BSB";
    B.wid = w ? w.id : null; B.title = w ? wname(c, w) : (a.title || "");
    if (w) B.date = w.date;
    return B;
  }

  const item = (attr, icon, text, cls = "") => `<button type="button" class="${cls}" ${attr}><i class="bi bi-${icon}" aria-hidden="true"></i> ${text}</button>`;
  /* ── «⋯» menyusi (Loyiha ishi sahifasi) ── */
  function bind(m, c, ctx) {
    const more = $("[data-smmore]", m), mn = $(".sm-menu", m);
    if (more && mn) {
      more.onclick = (e) => { e.stopPropagation(); mn.hidden = !mn.hidden; more.setAttribute("aria-expanded", String(!mn.hidden)); };
      mn.addEventListener("click", () => { mn.hidden = true; more.setAttribute("aria-expanded", "false"); });
      if (bind.off) bind.off();
      const close = (e) => { if (!mn.contains(e.target) && e.target !== more) { mn.hidden = true; more.setAttribute("aria-expanded", "false"); } };
      document.addEventListener("click", close); bind.off = () => document.removeEventListener("click", close);
    }
    const dl = $("[data-smdel]", m); if (dl) dl.onclick = () => ctx && delWork(c, ctx);
  }

  /* ── yangi ish ── */
  // ish va bo'sh tahlil (yoki test) yaratish; max — faqat CHSB uchun boshqacha bo'lishi mumkin. Oddiy rejim (rejim.js) ham shu bilan yaratadi
  function create(c, t, d, n, max) {
    reviveWork(c, t, d);
    const w = {id: newWorkId(c), type: t, date: d, max: max || DEF_MAX[t], title: ""};
    c.works.push(w);
    if (t === "chsb") { if (n > 1) { w.test = testBlank(); w.test.n = n; w.test.key = ".".repeat(n); cleanTest(w); } return w; }
    workAnalysis(c, w); const a = ensureAn(c, w);
    if (a) { a.q = n; a.max = split(w.max, n); a.names = t === "loyiha" ? LOYIHA_NAMES.slice(0, n).concat(Array(Math.max(0, n - LOYIHA_NAMES.length)).fill("")) : []; a.rows = {}; }
    return w;
  }

  /* ── o'chirish ── */
  async function delWork(c, ctx) {
    const {w, a} = ctx;
    if (!w) {   // ishsiz eski tahlil
      if (!await confirmBox("O'chirish", `${fmt(a.date)} dagi tahlil o'chirilsinmi?`, "O'chirish")) return;
      c.analyses = c.analyses.filter((x) => x.id !== a.id); S.smw = null; save(); render(); return;
    }
    if (ARX.dateLocked(w.date)) { ARX.deny(quarterOf(w.date)); return; }
    const scored = c.students.some((s) => ((s.scores || {})[w.id] ?? "") !== "");
    if (scored && isLocked() && !await unlock()) return;
    if (!await confirmBox("Ishni o'chirish", `${esc(wname(c, w))} (${fmt(w.date)}) o'chirilsinmi? Kiritilgan ballar va «Chorak» sahifasidagi ustun ham o'chadi.`, "O'chirish")) return;
    const an = w.type !== "chsb" && anOf(c, w);
    removeWork(c, w);
    if (an) c.analyses = c.analyses.filter((x) => x.id !== an.id);
    S.smw = null; save(); render(); toast("O'chirildi");
  }

  /* ── avtomatik saqlash: tahlil + «Umumiy» sahifasidagi ball ── */
  let queue = Promise.resolve();
  function autosave(c, B) { queue = queue.then(() => doSave(c, B)).catch(() => {}); return queue; }
  async function doSave(c, B) {
    if (!B.dirty) return;
    const only = B.only; B.only = null;   // faqat shu o'quvchilar o'zgargan (summativ-oyna.js); yo'q bo'lsa — hammasi
    if (!baSave(c, B, true)) return;
    const a = c.analyses.find((x) => x.id === B.id), w = B.wid && c.works.find((x) => x.id === B.wid);
    if (!a || !w) return;
    a.w = w.id; a.title = ""; if (a.date !== w.date) a.date = w.date;
    const tot = Math.round(sumOf(B.max) * 100) / 100;
    if (tot > 0 && Math.abs(tot - w.max) > 1e-9) {
      // ish maksimali topshiriqlar yig'indisiga teng bo'ladi (agar boshqa ballar undan oshmasa)
      const over = c.students.some((s) => { const r = baRow(B, s.name), v = (s.scores || {})[w.id]; return !(r.pts || []).some((p) => p != null) && isNum(v) && v > tot; });
      if (!over && !ARX.dateLocked(w.date)) w.max = tot;
    }
    if (ARX.scoreLocked(c, w.id)) { save(); return; }
    const scale = tot > 0 && Math.abs(w.max - tot) > 1e-9, batch = [];
    for (const s of c.students) {
      if (only && !only.has(s.name)) continue;
      const r = baRow(B, s.name); if (r.in === false || !(r.pts || []).some((p) => p !== null && p !== undefined)) continue;
      const total = sumOf(B.max.map((mx, i) => Math.min(Math.max(+(r.pts[i] || 0), 0), mx)));
      const v = Math.round((scale ? total * w.max / tot : total) * 10) / 10;
      if ((s.scores || {})[w.id] !== v) await putScore(c, s, w.id, v, batch);
    }
    if (batch.length) pushUndo(batch);
    save();
  }
  // ✓ olib tashlanganda — «Umumiy»dagi ball ham o'chadi
  async function absent(c, B, s, isIn) {
    const w = B.wid && c.works.find((x) => x.id === B.wid);
    if (!w || isIn || ARX.scoreLocked(c, w.id)) return;
    if (((s.scores || {})[w.id] ?? "") !== "") await putScore(c, s, w.id, "");
  }

  /* ── sahifa ── */
  function page(m) {
    const c = D.classes[S.ci], {t, w, a} = cur(c);
    // Loyiha ishi — rasmiy mezonlar bo'yicha (loyiha.js, tasdiqlangan maket v9, 2026-11-08)
    if (t === "loyiha" && w) { LYH.page(m); return ARX.decorate(m, c); }
    if (t === "chsb" && w) S.tw = w.id;
    else if (w || a) { const B = bFor(c, w, a); S.bas = S.bas || {}; S.bas[label(c)] = B; if (B.dirty) autosave(c, B); }
    SMO.page(m);
  }
  return {page, item, bind, autosave, absent, wname, off, anOf, orphans, cur, NAME, split, bFor, create, delWork};
})();
