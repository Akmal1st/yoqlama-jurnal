/* «Summativ tahlili» oynasi — tasdiqlangan maket v5 (Akmal, 2027-01-02). summativ.js dan keyin, asosiy skriptdan OLDIN ulanadi.
   Tepada chorak va shu chorakdagi hamma ishlar (BSB, CHSB, Loyiha) bitta qatorda. Maksimal ball ustun sarlavhasida, qoidalar — joyida ochiladigan oynada.
   «Ball qo'yish» — bitta o'quvchining hamma topshirig'i: har ball bitta bosish, to'lgach keyingi to'liq bo'lmagan o'quvchiga o'tadi.
   Har topshiriqning o'z maksimali bor; ball tugmalari faqat butun son (kasr — klaviaturadan yoki topshiriq raqamini bosib).
   Ma'lumot: BSB — SMV.bFor (c.analyses), CHSB — w.test (w.test.tot — savollarsiz, faqat jami ball: to'g'ridan-to'g'ri s.scores). Har o'zgarish act() orqali: nusxa (bekor qilish uchun) → yozish → «Umumiy»dagi ball.
   Loyiha ishining jadvali va usullari — loyiha.js; u shu fayldan faqat head() va strip() ni oladi. */
const SMO = (() => {
  const bi = (n) => `<i class="bi bi-${n}" aria-hidden="true"></i>`;
  const r2 = (v) => Math.round(v * 100) / 100, nf = (v) => v == null ? "" : String(r2(v)).replace(".", ",");
  const NM = {bsb: "BSB", chsb: "CHSB", loyiha: "Loyiha ishi"}, UN = {bsb: "topshiriq", chsb: "savol"}, DM = {bsb: 25, chsb: 40}, DN = {bsb: 5, chsb: 20};
  const SUB = {bsb: "topshiriqlar", chsb: "test", loyiha: "mezonlar"};
  const cap = (s) => s[0].toUpperCase() + s.slice(1), filled = (r) => r.p.some((v) => v != null);
  const tel = () => typeof matchMedia === "function" && matchMedia("(max-width:820px)").matches;
  const here = () => S.page === "journal" && S.jpage === "sm" && !RJM.simple();
  const colr = (p) => `var(--g${p >= 86 ? 5 : p >= 66 ? 4 : p >= 45 ? 3 : 2})`;
  const PEND = new Map();   // jami ball: yozilishi navbatda turgan qiymatlar (o'quvchi id → ball)
  let H = [], key = "", cur = null, buf = "", last = null, hl = -1, popJ = null, crd = "", nx = 0, queue = Promise.resolve();

  // CHSB: test (savollar, kalit) yoki faqat jami ball (X.one — X.ch o'chiq, bitta ustun)
  function fillT(X) {
    const w = X.w, T = X.T = w.test || testBlank(); X.M = w.max; X.one = T.tot ? 1 : 0; X.ch = !X.one;
    if (X.ch) { X.un = UN.chsb; X.max = testPts(w, T); X.names = T.names || []; X.L = TEST_L.slice(0, T.o).split(""); X.keys = [...T.key].map((k) => k === "." ? "" : k); return X; }
    X.un = "ball"; X.max = [w.max]; X.names = ["Jami ball"]; X.keys = 0;
    X.v = new Map(X.c.students.map((s) => [s.id, PEND.has(s.id) ? PEND.get(s.id) : emOf(X, s)]));
    X.B = {kind: "CHSB", one: 1, wid: w.id, id: w.id, title: SMV.wname(X.c, w), date: w.date, q: 1, max: [w.max], names: [], rows: Object.fromEntries(X.c.students.map((s) => [s.name, {in: !(T.out || []).includes(s.id), pts: [X.v.get(s.id)]}]))};
    return X;
  }
  /* ── joriy ish: BSB va CHSB uchun bir xil ko'rinishdagi ma'lumot ── */
  function ctx() {
    if (!here()) return null;
    const c = D.classes[S.ci], {t, w, a} = SMV.cur(c);
    if ((!w && !a) || t === "loyiha") return null;
    const X = {c, t, w, a, ch: t === "chsb", un: UN[t], key: `${label(c)}|${w ? w.id : "a:" + a.id}`, date: w ? w.date : a.date};
    if (X.ch) fillT(X);
    else { X.B = SMV.bFor(c, w, a); X.max = X.B.max; X.names = X.B.names || []; X.M = r2(sumOf(X.max)); }
    X.n = X.max.length; X.lock = !!ARX.dateLocked(X.date);
    X.name = w ? SMV.wname(c, w) : "Tahlil" + (a.title ? " · " + a.title : "");
    return X;
  }
  const qn = (X, j) => X.names[j] || `${j + 1}-${X.un}`;
  function row(X, i) {
    const s = X.c.students[i];
    if (X.ch) { const a = X.T.ans[s.id] || ""; return {s, off: (X.T.out || []).includes(s.id), p: X.max.map((_, j) => a[j] && a[j] !== "." ? a[j] : null)}; }
    if (X.one) return {s, off: (X.T.out || []).includes(s.id), p: [X.v.get(s.id) ?? null]};
    const r = baRow(X.B, s.name); return {s, off: r.in === false, p: X.max.map((_, j) => (r.pts || [])[j] ?? null)};
  }
  const ansStr = (r) => r.p.map((v) => v || ".").join("");
  const total = (X, r) => r.off || !filled(r) ? null : X.ch ? testScore(X.w, X.T, ansStr(r)).score : r2(sumOf(r.p.map((v, j) => Math.min(Math.max(+v || 0, 0), X.max[j]))));
  // «Umumiy»ga yoziladigan ball (summativ.js doSave bilan bir xil)
  const scoreOf = (X, t) => t == null ? null : X.ch || !(X.M > 0) ? t : Math.round((Math.abs(X.w.max - X.M) > 1e-9 ? t * X.w.max / X.M : t) * 10) / 10;
  const emOf = (X, s) => { const v = X.w && (s.scores || {})[X.w.id]; return isNum(v) ? v : null; };
  const isEst = (X, s, j) => X.ch ? !!(TXB.chsb && TXB.chsb.cls(X.w, s)) : /tx-est/.test(TXB.cls(X.B, s.name, j));
  function an(X) {
    const st = baAnalysis(X.c, X.ch ? chsbB(X.c, X.w) : X.B), wait = X.B && X.B.only;
    const R = X.c.students.map((s, i) => { const r = row(X, i), t = total(X, r), pc = t == null || !X.M ? null : 100 * t / X.M, em = emOf(X, s);
      return {i, s, r, t, pc, g: pc == null ? null : grade5(pc), em, bo: !r.off && (X.ch ? t == null : r.p.some((v) => v == null)), df: !r.off && t != null && em != null && !(wait && wait.has(s.name)) && Math.abs(em - scoreOf(X, t)) > 1e-9}; });
    const L = R.filter((x) => x.t != null), pt = (r, j) => X.ch ? (r.p[j] && r.p[j] === X.keys[j] ? X.max[j] : 0) : +r.p[j] || 0;
    const Q = X.max.map((m, j) => { const q = st.questions[j]; return {j, m, n: qn(X, j), pc: q ? Math.round(q.pct) : null, mean: q ? q.mean : 0, fu: q ? q.full : 0, ze: q ? q.zero : 0, d: q ? q.d : null, lo: L.filter((x) => pt(x.r, j) < m / 2)}; });
    return {R, L, Q, st, avg: L.length ? st.mean_total : null, pc: L.length ? Math.round(st.mean_pct) : null, g: (k) => L.filter((x) => x.g === k).length};
  }
  // keyingi bahogacha yetmagan ball (butun ballarda)
  function need(X, x) { const g = x.g + 1; let t = x.t; while (t < X.M && grade5(100 * t / X.M) < g) t = Math.min(X.M, Math.floor(t) + 1); return r2(t - x.t); }

  /* ── o'zgartirish va bekor qilish ── */
  const stateC = (X) => TXB.chsb && TXB.chsb.state;
  function snap(X) {
    const o = {key: X.key, sc: X.w ? X.c.students.map((s) => [s, (s.scores || {})[X.w.id] ?? ""]) : [], wm: X.w && X.w.max, date: X.date};
    o.one = X.one || 0;
    if (X.ch || X.one) { o.test = clone(X.w.test || null); const st = stateC(X); o.tc = st && st[X.w.id] ? structuredClone(st[X.w.id]) : null; }
    else { const B = X.B; o.b = clone({rows: B.rows, max: B.max, names: B.names || [], q: B.q, tx: B.tx ? {...B.tx, undo: null} : null}); }
    o.tot = X.c.students.map((_, i) => { const r = row(X, i); return {j: JSON.stringify(r.off ? 0 : r.p), v: X.w ? scoreOf(X, total(X, r)) : null}; });
    o.shape = JSON.stringify([X.max, X.keys || 0]);
    return o;
  }
  function act(X, fn) {
    if (X.lock) { ARX.deny(quarterOf(X.date)); return false; }
    const b = snap(X); fn(); commit(X, b); return true;
  }
  const push = (b) => { H.push(b); if (H.length > 40) H.shift(); };
  function commit(X, b) {
    push(b); if (X.ch || X.one) cleanTest(X.w);
    const Y = ctx2(X), {c, w} = Y, B = Y.one ? null : Y.B, sw = (Y.one || 0) !== b.one, all = JSON.stringify([Y.max, Y.keys || 0]) !== b.shape, ch = [], gone = [];
    c.students.forEach((s, i) => {
      const r = row(Y, i), same = JSON.stringify(r.off ? 0 : r.p) === b.tot[i].j; if (same && !all) return;
      if (r.off) { if (!same) gone.push(s); return; }
      if (sw) { if (Y.ch && filled(r)) ch.push([s, r]); return; }   // «Test» ↔ «Faqat jami ball»: eski ballar joyida qoladi
      if (filled(r)) ch.push([s, r]);
      else if (!same && b.tot[i].v != null && emOf(Y, s) === b.tot[i].v) gone.push(s);   // tozalangan qatorning o'zi hisoblagan bali ham ketadi, eMaktabdan kelgani qoladi
    });
    if (Y.one) for (const s of gone) PEND.set(s.id, null);
    if (B) { B.dirty = true; B.only = new Set([...(B.only || []), ...ch.map(([s]) => s.name)]); } else save();
    job(async () => {
      if (w) for (const s of gone) if (((s.scores || {})[w.id] ?? "") !== "") await putScore(c, s, w.id, "", []);
      if (B) await SMV.autosave(c, B); else for (const [s, r] of ch) await putScore(c, s, w.id, Y.one ? r.p[0] : testScore(w, w.test, ansStr(r)).score, []);
      if (Y.one) { for (const s of gone) if (PEND.get(s.id) === null) PEND.delete(s.id); for (const [s, r] of ch) if (PEND.get(s.id) === r.p[0]) PEND.delete(s.id); }
    });
  }
  // yozilgandan keyingi holat (shu B / w bilan)
  function ctx2(X) { return X.ch || X.one ? fillT({...X}) : {...X, max: X.B.max, M: r2(sumOf(X.B.max))}; }
  function job(fn) { queue = queue.then(fn).catch((e) => { console.error(e); }).then(() => { if (here() && document.querySelector("#main .so")) draw(); }); return queue; }
  function undo() {
    clearTimeout(nx); const u = H.pop(), X = ctx(); if (!u || !X || u.key !== X.key) { toast("Bekor qilinadigan o'zgarish yo'q"); return; }
    if (X.lock) { H.push(u); ARX.deny(quarterOf(X.date)); return; }
    const {c, w} = X, B = X.one ? null : X.B;
    if (w && u.date !== w.date) { w.date = u.date; if (B) B.date = u.date; syncWorkAnalyses(c); S.sq = quarterOf(u.date) || S.sq; }
    if (X.ch || X.one) { if (u.test) w.test = u.test; else delete w.test; const st = stateC(X); if (st) { if (u.tc) st[w.id] = u.tc; else delete st[w.id]; } }
    else { Object.assign(B, {rows: u.b.rows, max: u.b.max, names: u.b.names, q: u.b.q, dirty: true, only: new Set()}); if (u.b.tx) B.tx = u.b.tx; else delete B.tx; }
    if (w) w.max = u.wm; save();
    if (u.one) for (const [s, v] of u.sc) PEND.set(s.id, v === "" ? null : v);
    job(async () => { if (u.one) PEND.clear(); for (const [s, v] of u.sc) if (c.students.includes(s) && ((s.scores || {})[w.id] ?? "") !== v) await putScore(c, s, w.id, v, []); if (B) await SMV.autosave(c, B); });
    if (cur && row(ctx(), cur[0]).off) cur = null;
    if (!cur) { close(); toast("Bekor qilindi"); } else draw();
  }

  /* ── yozish amallari ── */
  function setPts(X, i, j, v) {   // j yo'q — butun qator (v — massiv)
    const s = X.c.students[i];
    if (X.one) { const x = j == null ? v[0] : v; X.v.set(s.id, x ?? null); PEND.set(s.id, x ?? null); delete X.w.test.ans[s.id]; return; }   // eski javoblari endi mos emas
    if (X.ch) {
      const t = X.w.test = X.w.test || testBlank(), a = (t.ans[s.id] || ".".repeat(t.n)).split("");
      if (j == null) v.forEach((x, k) => { a[k] = x || "."; }); else a[j] = v || ".";
      if (a.every((x) => x === ".")) delete t.ans[s.id]; else t.ans[s.id] = a.join("");
      if (TXB.chsb) TXB.chsb.touch(X.w, s); return;
    }
    const r = X.B.rows[s.name] = X.B.rows[s.name] || {in: true, pts: []};
    r.pts = X.max.map((_, k) => j == null ? v[k] ?? null : k === j ? v : (r.pts || [])[k] ?? null);
    TXB.touch(X.B, s.name, j == null ? undefined : j);
  }
  function setOff(X, i, off) {
    const s = X.c.students[i];
    if (X.ch || X.one) { const t = X.w.test = X.w.test || testBlank(), o = new Set(t.out || []); if (off) o.add(s.id); else o.delete(s.id); t.out = [...o]; }
    else (X.B.rows[s.name] = X.B.rows[s.name] || {in: true, pts: []}).in = !off;
  }
  const keyOk = (X) => { if (!X.ch || X.keys.every(Boolean)) return true; toast("Avval to'g'ri javoblarni belgilang"); return false; };
  // import qilingan (javobsiz) ball yangi maksimaldan katta bo'lib qolmasin
  function maxOk(X, M, all) {   // all — «Faqat jami ball»ga o'tishda hamma ball tekshiriladi
    if ((!X.ch && !X.one) || X.c.students.every((s, i) => (X.ch && !all && filled(row(X, i))) || !(emOf(X, s) > M))) return true;
    toast("Ba'zi o'quvchilarning bali yangi maksimaldan katta"); return false;
  }
  function setMax(X, m) {
    if (X.one) { X.w.max = r2(sumOf(m)); return; }
    // CHSB: savol ballari va ish maksimali; BSB: topshiriqlar maksimali
    if (X.ch) { const t = X.w.test = X.w.test || testBlank(), eq = m.every((v) => Math.abs(v - m[0]) < 1e-9), p = eq ? m : m.map(r2); X.w.max = r2(sumOf(p)); if (eq) delete t.pts; else t.pts = p; return; }
    X.B.max = m.map(r2); X.B.q = m.length;
    for (const r of Object.values(X.B.rows)) r.pts = m.map((x, k) => (r.pts || [])[k] == null ? null : Math.min(x, r.pts[k]));
  }

  /* ── tepa qism (Loyiha ishi sahifasida ham) ── */
  function head(c) {
    const q = S.sq = curQuarter(), T = tel(), L = (c.works || []).filter((w) => NM[w.type] && quarterOf(w.date) === q).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const qs = `<div class="seg so-qs" role="group" aria-label="Chorak">${[1, 2, 3, 4].map((k) => { const lk = ARX.lockedQ(k); return `<button type="button" data-sma="q" data-v="${k}" class="${k === q ? "on" : ""}" title="${k}-chorak${lk ? " (arxivda)" : ""}" aria-label="${k}-chorak${lk ? ", arxivda" : ""}" aria-pressed="${k === q}">${k}${lk ? bi("lock-fill") : ""}</button>`; }).join("")}${T ? "" : "<span>chorak</span>"}</div>`;
    const chip = (v, t, on, nm, d, pc) => `<button type="button" class="so-wk t-${t}${on ? " on" : ""}" data-sma="w" data-v="${esc(v)}" aria-pressed="${on}"><i class="so-dot"></i><span><b>${esc(T ? nm.replace(" ishi", "") : nm)}</b><small>${fmt(d).slice(0, 5)} ${T ? "" : "· "}${pc == null ? (T ? "bo'sh" : "ball kiritilmagan") : pc + "%"}</small></span></button>`;
    const wp = (w) => { const v = c.students.map((s) => (s.scores || {})[w.id]).filter(isNum); return v.length && w.max > 0 ? Math.round(100 * sumOf(v) / v.length / w.max) : null; };
    const chips = L.map((w) => chip(w.id, w.type, w.id === S.smw, SMV.wname(c, w), w.date, wp(w))).concat(SMV.orphans(c, q).map((a) => { const st = baAnalysis(c, baFrom(a)); return chip("a:" + a.id, "bsb", S.smw === "a:" + a.id, "Tahlil", a.date, st.n ? Math.round(st.mean_pct) : null); }));
    return `<div class="so-hr">${classChips()}${T ? qs : ""}</div><div class="hrow">${jpSeg()}</div>
      <div class="so-r1">${T ? "" : qs}<div class="so-ws">${chips.join("")}${chips.length ? `<button type="button" class="so-new" data-sma="new">${bi("plus-lg")} Yangi</button>` : ""}</div></div>`;
  }
  // arxivdagi chorak: bitta qator
  function strip(d) {
    const q = quarterOf(d); if (!q) return "";
    if (ARX.lockedQ(q)) return `<div class="so-lock">${bi("lock-fill")}<span>${q}-chorak arxivda</span><span class="sp"></span><button type="button" class="so-b" data-axopen="${q}">Vaqtincha ochish</button></div>`;
    return ARX.isOpen(q) ? `<div class="so-lock">${bi("unlock")}<span>${q}-chorak vaqtincha ochiq, ${ARX.untilTxt()} gacha</span><span class="sp"></span><button type="button" class="so-b" data-axrelock>Hozir qulflash</button></div>` : "";
  }
  const types = (t) => `<div class="so-ty">${Object.keys(NM).map((k) => `<button type="button" class="t-${k}${k === t ? " on" : ""}" data-sma="${t ? "nt" : "new"}" data-v="${k}"><i class="so-dot"></i> ${NM[k]}<small>${SUB[k]}</small></button>`).join("")}</div>`;

  /* ── sahifa ── */
  function page(m) {
    const c = D.classes[S.ci], X = ctx();
    sync(X); m.innerHTML = `<div class="vcol sm-page so" style="gap:12px">${inner(c, X)}</div>`; bindTop(m);
    if (m.isConnected) after(X); else requestAnimationFrame(() => { if (document.querySelector("#main .so")) after(ctx()); });
  }
  // boshqa ishga o'tilganda: filtr, saralash va bekor qilish ro'yxati yangidan
  function sync(X) {
    const k = X ? X.key : ""; if (k === key) return;
    key = k; H = []; crd = ""; hl = -1; S.smf = "all"; S.smso = 0; S.smoq = -1; hide();
    if (X && X.ch && X.w.test) {   // eski, butunga yaxlitlanmagan ballar bir marta yangilanadi
      const old = X.c.students.map((s, i) => [s, row(X, i)]).filter(([s, r]) => { const t = total(X, r), v = emOf(X, s); return t != null && v != null && v !== t && Math.ceil(v - 1e-9) === t; });
      if (old.length && !X.lock) job(async () => { for (const [s, r] of old) await putScore(X.c, s, X.w.id, total(X, r), []); });
    }
  }
  const inner = (c, X) => head(c) + (X ? work(X) : `<div class="so-emp"><h2>${S.sq}-chorakda hali ish yo'q</h2>${types("")}</div>`);
  const isTwo = (X) => !tel() && X.n < 11 && ($("#main") || {}).clientWidth > 900;
  const side = (X) => !X.ch && isTwo(X);   // kompyuterda BSB paneli natija ustuni o'rnida, CHSB niki pastda
  function work(X) {
    const a = an(X), two = isTwo(X), f = S.smf || "all", T = tel(), tab = S.smtab === "an" ? "an" : "tbl";
    const em = a.R.filter((x) => !x.r.off && x.em != null && !filled(x.r)).length, kt = X.ch && !X.keys.some(Boolean) && !a.L.length, pan = cur && side(X);
    const ib = (k, ic, l, cls = "", dis = "") => `<button type="button" class="so-ib ${cls}" data-sma="${k}" title="${l}" aria-label="${l}" ${dis}>${bi(ic)}</button>`;
    return `<div class="so-r2"><button type="button" class="so-ttl" data-sma="set" aria-label="Ish sozlamalari"><b>${esc(X.name)}</b><span>${fmt(X.date)} · ${nf(X.M)} ball</span>${bi("pencil")}</button>
      ${X.w ? `<span class="so-sv" title="Ballar «Chorak» sahifasida o'zi chiqadi">${bi("check2")} Chorakka yozildi</span>` : ""}<span class="sp"></span>
      <button type="button" class="so-b p" data-sma="go1">${bi("pencil-square")} Ball qo'yish</button>
      <div class="seg"><button type="button" data-sma="tab" data-v="tbl" class="${tab === "tbl" ? "on" : ""}">Jadval</button><button type="button" data-sma="tab" data-v="an" class="${tab === "an" ? "on" : ""}">Tahlil</button></div>
      ${ib("undo", "arrow-counterclockwise", "Oxirgi o'zgarishni bekor qilish", "so-ho", H.length ? "" : "disabled")}${ib("exp", "printer", "Chop etish va yuborish", "so-ho")}${ib("more", "three-dots", "Amallar")}${ib("help", "question-lg", "Belgilar ma'nosi", "so-ho")}</div>
      ${strip(X.date)}${tab === "an" ? tahlil(X, a) : `${em && !X.lock && (!T || f === "bo" || kt) ? `<div class="so-tip"><span>${T ? `${em} o'quvchida faqat eMaktab jami bor` : `${em} o'quvchining eMaktabda jami bali bor, topshiriqlari bo'sh`}</span><span class="sp"></span>${kt ? `<button type="button" class="so-b" data-sma="tot">Faqat jami ball</button>` : ""}<button type="button" class="so-b" data-sma="est">${T ? "To'ldirish" : "Taxminiy to'ldirish"}</button></div>` : ""}
      <div class="so-bd${two ? " two" : ""}">${pan ? `<section class="so-sm so-pan" aria-label="Ball qo'yish">${pad(X)}</section>` : summ(X, a)}${tbl(X, a)}</div>`}`;
  }
  const gbar = (a) => `<div class="so-gb" role="group" aria-label="Baholar">${[5, 4, 3, 2].map((k) => { const n = a.g(k); return n ? `<button type="button" class="g${k}${S.smf === "g" + k ? " on" : ""}" style="flex:${n}" data-sma="f" data-v="g${k}" aria-label="${k} baho: ${n} o'quvchi" title="«${k}»: ${n} o'quvchi">«${k}» ${n}</button>` : ""; }).join("")}</div>`;
  const brow = (p) => `<span class="so-br"><i style="width:${p || 0}%;--b:${colr(p || 0)}"></i></span><span class="so-rt">${p ?? 0}%</span>`;
  function summ(X, a) {
    const f = S.smf || "all", ch = (k, l, n) => (k === "all" ? !tel() || f !== "all" : n || f === k) ? `<button type="button" data-sma="f" data-v="${k}" class="${f === k ? "on" : ""}" aria-pressed="${f === k}">${l} ${n}</button>` : "";
    return `<section class="so-sm"><div class="so-av"><b>${a.pc == null ? "—" : a.pc + "%"}</b><span class="muted">${a.avg == null ? "" : `${pyFixed(a.avg, 1).replace(".", ",")} / ${nf(X.M)}`}</span></div>${a.L.length ? gbar(a) : "<span></span>"}
      <div class="so-fl">${ch("all", "Hammasi", a.R.length)}${ch("bo", "Bo'sh", a.R.filter((x) => x.bo).length)}${ch("df", "eMaktabdan farq", a.R.filter((x) => x.df).length)}${ch("of", "Qatnashmagan", a.R.filter((x) => x.r.off).length)}</div>
      ${a.L.length && !X.one ? `<div class="so-qb">${a.Q.map((q) => `<button type="button" data-sma="oq" data-v="${q.j}" title="${esc(q.n)}"><span>${q.j + 1}</span>${brow(q.pc)}</button>`).join("")}</div>` : ""}</section>`;
  }
  function tbl(X, a) {
    const f = S.smf || "all", T = tel(), eq = X.max.every((m) => Math.abs(m - X.max[0]) < 1e-9), cards = T && !X.one && (X.n > 6 || crd === crdKey(X));
    let R = a.R.filter((x) => f === "all" || (f === "bo" && x.bo) || (f === "df" && x.df) || (f === "of" && x.r.off) || f === "g" + x.g || (cur && cur[0] === x.i));
    if (S.smso) R = R.slice().sort((x, y) => S.smso * ((y.t ?? -1) - (x.t ?? -1)) || x.i - y.i);
    const cell = (x, j) => { const v = x.r.p[j]; return `<button type="button" class="so-c ${v == null ? "e" : X.ch ? (v === X.keys[j] ? "ok" : X.keys[j] ? "no" : "") : v === 0 ? "z" : ""}${v != null && isEst(X, x.s, j) ? " est" : ""}${cur && cur[0] === x.i && cur[1] === j ? " cur" : ""}" data-sma="c" data-v="${x.i},${j}" aria-label="${esc(x.s.name)}, ${j + 1}-${X.un}: ${v == null ? "bo'sh" : nfv(v)}">${v == null ? "·" : nfv(v)}</button>`; };
    const res = (x) => x.t == null ? (x.em != null && !x.r.off ? `<button type="button" class="so-rs" data-sma="g" data-v="${x.i}"><span class="so-em" title="Faqat eMaktabdagi jami ball">eM ${nf(x.em)}</span></button>` : "") : `<button type="button" class="so-rs" data-sma="g" data-v="${x.i}">${x.df ? `<span class="so-df" title="eMaktabda ${nf(x.em)}">eM ${nf(x.em)}</span>` : ""}${nf(x.t)}${x.df ? "" : `<small>${Math.round(x.pc)}%</small>`}<span class="so-pl g${x.g}">${x.g}</span></button>`;
    const cls = (x) => `${x.r.off ? "off" : ""}${(cur && cur[0] === x.i) || hl === x.i ? " cr" : ""}`, none = "Bu filtrda o'quvchi yo'q";
    const qh = (j, h2) => `<button type="button" data-sma="qh" data-v="${j}" aria-label="${j + 1}-${X.un} sozlamasi" title="${esc(X.names[j] || "")}">${h2}</button>`, ky = (j) => `<small class="ky">${X.keys[j] || "?"}</small>`;
    if (cards) {
      const K = X.n > 10 ? 10 : X.n;
      return `<div class="so-list"><div class="so-kh so-kr" style="--k:${K}">${X.max.map((m, j) => qh(j, `${j + 1}${X.ch ? ky(j) : `<small>/${nf(m)}</small>`}`)).join("")}</div>${R.map((x) => `<div class="so-rw ${cls(x)}" data-r="${x.i}"><div class="so-rh"><button type="button" data-sma="nm" data-v="${x.i}"><em>${x.i + 1}</em>${esc(x.s.name)}</button>${x.r.off ? '<span class="muted">Qatnashmadi</span>' : res(x)}</div>${x.r.off ? "" : `<div class="so-kr" style="--k:${K}">${X.max.map((_, j) => cell(x, j)).join("")}</div>`}</div>`).join("") || `<p class="muted">${none}</p>`}</div>`;
    }
    const nm = (s) => { if (!T) return esc(s.name); const [p, ...q] = s.name.split(" "); return `${esc(p)}${q.length ? `<small>${esc(q.join(" "))}</small>` : ""}`; };
    return `<div class="so-tw${X.n > 10 ? " sc" : ""}"><table class="so-t${X.one ? " one" : ""}"><thead><tr><th class="n"><button type="button" data-sma="so" data-v="0">O'quvchi</button></th>${X.max.map((m, j) => `<th>${qh(j, X.one ? `Ball${T ? `<small>/${nf(m)}</small>` : ` <span class="muted">/${nf(m)}</span>`}` : X.ch ? `${j + 1}${ky(j)}${eq ? "" : `<small>/${nf(m)}</small>`}` : `${X.names[j] && !T ? `<small>${esc(X.names[j])}</small>` : ""}${j + 1}${T ? `<small>/${nf(m)}</small>` : ` <span class="muted">/${nf(m)}</span>`}`)}</th>`).join("")}<th class="r"><button type="button" data-sma="so" data-v="1">Natija ${S.smso ? bi(S.smso > 0 ? "arrow-down" : "arrow-up") : ""}</button></th></tr></thead>
      <tbody>${R.map((x) => `<tr data-r="${x.i}" class="${cls(x)}"><td class="n"><button type="button" data-sma="nm" data-v="${x.i}" title="${esc(x.s.name)}"><em>${x.i + 1}</em><span>${nm(x.s)}</span>${bi("three-dots")}</button></td>${x.r.off ? `<td colspan="${X.n}" class="so-ab">Qatnashmadi</td>` : X.max.map((_, j) => `<td>${cell(x, j)}</td>`).join("")}<td class="r">${res(x)}</td></tr>`).join("") || `<tr><td colspan="${X.n + 2}" class="so-ab">${none}</td></tr>`}</tbody>
      ${a.L.length ? `<tfoot><tr><td class="n">O'rtacha</td>${a.Q.map((q) => `<td${q.pc < 50 ? ' style="color:var(--ert)"' : ""}>${q.pc}%</td>`).join("")}<td class="r">${a.pc}%</td></tr></tfoot>` : ""}</table></div>`;
  }
  const nfv = (v) => typeof v === "string" ? v : nf(v), crdKey = (X) => `${X.key}|${X.n}|${innerWidth}`;

  /* ── tahlil: avval xulosa, keyin qiyin topshiriqlar ── */
  function tahlil(X, a) {
    if (!a.L.length) return `<div class="so-emp"><h2>Ball kiritilgach tahlil chiqadi</h2><button type="button" class="so-b p" data-sma="go1">Ball qo'yish</button></div>`;
    const n = a.L.length, Q = a.Q.slice().sort((x, y) => x.pc - y.pc || x.j - y.j), h0 = Q[0], opt = X.ch ? chsbOptions(X.c, X.w) : null, near = a.L.filter((x) => x.g < 5 && need(X, x) <= 1);
    const nb = (x) => `<button type="button" data-sma="go" data-v="${x.i}">${esc(x.s.name)}</button>`;
    const td = (t, d, l) => l.length ? `<div class="so-td"><b>${t}</b><span class="muted">${d}</span><div class="so-nm">${l.slice(0, 8).map(nb).join("")}${l.length > 8 ? `<span class="muted" style="padding:5px">va yana ${l.length - 8} ta</span>` : ""}</div></div>` : "";
    const bad = n >= 10 ? a.Q.filter((q) => q.d != null && q.d < 0) : [];
    return `<div class="so-tl"><p class="so-fnd">Sinf ${a.pc}% o'zlashtirgan. ${X.one ? "" : h0.lo.length ? `Eng qiyini: ${esc(h0.n)} (${h0.pc}%), ${h0.lo.length} o'quvchi ${X.ch ? "xato qildi" : "yarmidan kam ball oldi"}.` : `Hamma ${X.un}da natija yaxshi.`}</p>
      <div class="so-kp"><span><b>${pyFixed(a.avg, 1).replace(".", ",")}</b>/ ${nf(X.M)} o'rtacha ball</span><span><b>${pct0(a.st.quality)}</b>«4» va «5» olganlar</span><span><b>${n}</b>/ ${a.R.length} baholangan</span></div>${gbar(a)}
      <div class="so-tg">${X.one ? "" : `<section class="so-cd"><h3>Qiyinidan osoniga</h3>${Q.map((q) => { const o = S.smoq === q.j; return `<div class="so-tq"><button type="button" data-sma="tq" data-v="${q.j}" aria-expanded="${o}"><span>${X.names[q.j] ? `${q.j + 1}. ` : ""}${esc(q.n)}</span>${brow(q.pc)}${bi(o ? "chevron-up" : "chevron-down")}</button>${o ? `<div><span class="muted">${X.ch ? `To'g'ri javob: ${X.keys[q.j] || "belgilanmagan"}. Xato qilganlar: ${q.lo.length}${opt[q.j].top ? `. Eng ko'p tanlangan xato javob: ${opt[q.j].top} (${opt[q.j].cnt[opt[q.j].top]})` : ""}` : `To'liq ball: ${q.fu} · 0 ball: ${q.ze} · yarmidan kam: ${q.lo.length}`}</span><div class="so-nm">${q.lo.map(nb).join("")}</div></div>` : ""}</div>`; }).join("")}</section>`}
      <section class="so-cd"><h3>Nima qilish kerak</h3>${bad.map((q) => `<div class="so-td"><b>${esc(q.n)}: ${X.ch ? "javob kalitini" : "shartini"} tekshiring</b><span class="muted">Kuchsiz o'quvchilar uni kuchlilardan yaxshiroq bajargan.</span></div>`).join("")}
        ${X.one ? "" : h0.pc < 70 ? `<div class="so-td"><b>${esc(h0.n)}${Q[1] && Q[1].pc < 60 ? ` va ${esc(Q[1].n)}` : ""}ni qayta tushuntiring</b><span class="muted">Keyin 10 daqiqalik qisqa ish bilan tekshiring.</span></div>` : `<div class="so-td"><b>Keyingi bo'limga o'tish mumkin</b><span class="muted">Hamma ${X.un} 70% dan yuqori bajarilgan.</span></div>`}
        ${td(`«2» olganlar: ${a.g(2)}`, "Alohida ishlash kerak.", a.R.filter((x) => x.g === 2))}${td(`Keyingi bahoga 1 ball yetmadi: ${near.length}`, "Qisqa takrorlash yetarli.", near)}${td(`Ballari to'liq emas: ${a.R.filter((x) => x.bo).length}`, "Bo'sh kataklarni to'ldiring.", a.R.filter((x) => x.bo))}${td(`Qatnashmagan: ${a.R.filter((x) => x.r.off).length}`, "Qayta topshirish kunini belgilang.", a.R.filter((x) => x.r.off))}</section></div>
      ${X.one ? "" : `<details class="so-cd"><summary>Batafsil raqamlar</summary><div class="so-dt"><table><tr><th>${cap(X.un)}</th><th>Maks.</th><th>O'rtacha</th><th>To'liq ball</th><th>0 ball</th><th>Ajratish</th></tr>${a.Q.map((q) => `<tr><td>${esc(q.n)}</td><td>${nf(q.m)}</td><td>${nf(q.mean)}</td><td>${q.fu}</td><td>${q.ze}</td><td>${q.d == null ? "—" : nf(q.d)}</td></tr>`).join("")}</table></div>
        <p class="muted" style="margin:10px 0 0">Mediana ${pct0(a.st.median_pct)}. Ajratish: kuchli va kuchsiz o'quvchilar natijasi farqi, 0,2 dan past bo'lsa ${X.un} ularni yaxshi ajratmaydi.</p></details>`}</div>`;
  }

  /* ── chizish ── */
  function draw() {
    const host = document.querySelector("#main .so"), c = D.classes[S.ci]; if (!host || !here()) return;
    const X = ctx(); if (!X) { render(); return; }
    const tmp = document.createElement("div"), sc = $(".so-tw.sc", host), x = sc ? sc.scrollLeft : 0, y = sc ? sc.scrollTop : 0, dt = $("details", host);
    tmp.innerHTML = inner(c, X); if (dt && dt.open && $("details", tmp)) $("details", tmp).open = true;
    morphKids(host, tmp); bindTop(host); { const s2 = $(".so-tw.sc", host); if (s2) { s2.scrollLeft = x; s2.scrollTop = y; } }
    after(X);
  }
  function after(X) {
    if (!X) { hide(); return; }
    // telefonda jadval sig'masa — kartochkalar
    if (tel() && !X.one && X.n <= 6 && crd !== crdKey(X) && S.smtab !== "an") {
      const ov = (q) => [...document.querySelectorAll(q)].some((e) => e.scrollWidth > e.clientWidth + 1), c0 = document.querySelector(".so-t .so-c");
      if (document.querySelector(".so-t") && (ov(".so .so-tw") || ov(".so-t .n span") || ov(".so-t .so-rs") || (c0 && c0.offsetWidth < 27))) { crd = crdKey(X); draw(); return; }
    }
    if (cur && S.smtab === "an") cur = null;
    if (cur && !side(X)) {
      const P = pop(), y = ($(".so-pq", P) || {}).scrollTop || 0; P.className = "so-p dk" + (X.ch ? " cq" : ""); P.innerHTML = pad(X); P.hidden = false; P.style.left = P.style.top = ""; popJ = null;
      const q = $(".so-pq", P), now = $(".now", P); if (q) { q.scrollTop = y; if (now && q.scrollHeight > q.clientHeight) { const a = now.offsetTop - q.offsetTop; if (a < q.scrollTop || a + now.offsetHeight > q.scrollTop + q.clientHeight) q.scrollTop = a - 50; } }
    } else if (cur) { const P = document.getElementById("sop"); if (P) P.hidden = true; }
    document.body.classList.toggle("so-open", !!cur && !side(X));
  }
  function pop() {
    let P = document.getElementById("sop");
    if (!P) { P = document.createElement("div"); P.id = "sop"; P.hidden = true; P.setAttribute("role", "dialog"); document.body.append(P); }
    return P;
  }
  function hide() { clearTimeout(nx); cur = null; buf = ""; last = null; popJ = null; const P = document.getElementById("sop"); if (P) P.hidden = true; document.body.classList.remove("so-open"); }
  function close() { const c = !!cur || hl >= 0; hide(); hl = -1; if (c) draw(); }
  // sahifadan chiqilganda (render)
  function leave() { if (!here()) { if (key || cur) hide(); key = ""; H = []; } }
  function show(html, v) {   // v — bosilgan tugma (joylashuv uchun)
    const P = pop(); P.className = "so-p"; P.innerHTML = html; P.hidden = false; document.body.classList.remove("so-open");
    if (tel()) return;
    const r = v && v.isConnected ? v.getBoundingClientRect() : {left: innerWidth / 2, width: 0, top: 120, bottom: 120}, w = P.offsetWidth, h0 = P.offsetHeight; let y = r.bottom + 8; if (y + h0 > innerHeight - 8) y = Math.max(8, r.top - h0 - 8);
    P.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; P.style.top = y + "px";
  }
  const ph = (t) => `<div class="so-ph"><span>${esc(t)}</span><span class="sp"></span><button type="button" class="so-ib" data-sma="x" aria-label="Yopish">${bi("x-lg")}</button></div>`;
  const it = (k, v, ic, t, cls = "", dis = "") => `<button type="button" class="so-it ${cls}" data-sma="${k}" data-v="${v}" ${dis}>${bi(ic)} ${t}</button>`;
  // tanlangan katak ko'rinib tursin
  function reveal() {
    draw(); const e = cur && document.querySelector(".so .so-c.cur"); if (!e) return;
    const P = document.getElementById("sop"), low = innerHeight - (P && !P.hidden ? P.offsetHeight + 24 : 60), t = e.closest(".so-tw.sc");
    if (t) {
      const b = e.getBoundingClientRect(), tb = t.getBoundingClientRect(), l = $("th.n", t).offsetWidth, r = $("th.r", t).offsetWidth;
      if (b.left < tb.left + l) t.scrollLeft -= tb.left + l - b.left + 8; if (b.right > tb.right - r) t.scrollLeft += b.right - tb.right + r + 8;
      if (b.top < tb.top + 60) t.scrollTop -= tb.top + 60 - b.top; const vb = Math.min(tb.bottom - 44, low); if (b.bottom > vb) t.scrollTop += b.bottom - vb;
    }
    const b = e.getBoundingClientRect(), dy = b.bottom > low ? b.bottom - low : b.top < 60 ? b.top - 60 : 0; if (dy) window.scrollBy(0, dy);
  }

  /* ── ball paneli ── */
  function pad(X) {
    const [i, j] = cur, r = row(X, i), t = total(X, r), pc = t == null ? null : 100 * t / X.M, full = r.p.every((v) => v != null), big = Math.max(...X.max), dif = X.max.some((m) => Math.abs(m - X.max[0]) > 1e-9);
    const K = X.one ? (tel() ? 8 : 7) : big < 8 ? Math.floor(big) + 1 + (X.max.some((m) => m % 1) ? 1 : 0) : 6;
    const top = `<div class="so-pt"><button type="button" class="so-ib" data-sma="st" data-v="-1" aria-label="Oldingi o'quvchi">${bi("chevron-left")}</button><span><b><em>${i + 1}.</em> ${esc(r.s.name)}</b><span class="muted">${t == null ? "0" : nf(t)} / ${nf(X.M)}${pc == null ? "" : ` · ${Math.round(pc)}% · «${grade5(pc)}»`}${X.ch && dif ? ` · ${j + 1}-savol: ${nf(X.max[j])} ball` : ""}</span></span><button type="button" class="so-ib${full ? " go" : ""}" data-sma="st" data-v="1" aria-label="Keyingi o'quvchi">${bi("chevron-right")}</button></div>`;
    const mid = X.ch ? `<div class="so-qn">${X.max.map((_, k) => `<button type="button" data-sma="jq" data-v="${k}" class="${r.p[k] == null ? "" : r.p[k] === X.keys[k] ? "ok" : "no"}${k === j ? " now" : ""}" aria-label="${k + 1}-savol"><small>${k + 1}</small>${r.p[k] || "·"}</button>`).join("")}</div><div class="so-lt" style="--k:${X.L.length}">${X.L.map((x) => `<button type="button" data-sma="p" data-v="${x}" class="${r.p[j] === x ? "on" : ""}" aria-label="${j + 1}-savol: ${x}">${x}</button>`).join("")}</div>`
      : `<div class="so-pq">${X.max.map((m, k) => { const v = r.p[k], o = Array.from({length: Math.floor(m) + 1}, (_, x) => x); if (m % 1) o.push(m); if (v != null && !o.includes(v)) { o.push(v); o.sort((a, b) => a - b); }
        return `<div class="${k === j ? "now" : ""}"><button type="button" class="no" data-sma="ex" data-v="${k}" title="${esc(qn(X, k))}: aniq ball yozish" aria-label="${esc(qn(X, k))}: aniq ball yozish"><span>${X.one ? bi("pencil") : k + 1}<small>/${nf(m)}</small></span></button><span class="so-vs" style="--k:${Math.max(K, o.length < 8 ? o.length : 0)}">${o.map((x) => `<button type="button" data-sma="pv" data-v="${k},${x}" class="${v === x ? "on" : x === m ? "mx" : ""}" aria-label="${esc(qn(X, k))}: ${nf(x)} ball">${nf(x)}</button>`).join("")}</span></div>`; }).join("")}</div>`;
    return `${top}${mid}<div class="so-pa"><button type="button" class="so-b" data-sma="all">${X.ch ? "Hammasi to'g'ri" : X.one ? "Maksimal" : "Hammasi maks."}</button><button type="button" class="so-b" data-sma="ab">Qatnashmadi</button><button type="button" class="so-ib" data-sma="undo" ${H.length ? "" : "disabled"} aria-label="Bekor qilish">${bi("arrow-counterclockwise")}</button><button type="button" class="so-ib" data-sma="x" aria-label="Yopish">${bi("x-lg")}</button></div>`;
  }
  const blankAt = (r) => r.p.findIndex((v) => v == null);
  function step(d, un) {
    const X = ctx(), n = X.c.students.length; let i = cur[0] + d;
    for (; i >= 0 && i < n; i += d) { const r = row(X, i); if (!r.off && !(un && blankAt(r) < 0)) break; }
    if (i < 0 || i >= n) { if (d > 0) { close(); toast(X.c.students.some((_, k) => { const r = row(X, k); return !r.off && blankAt(r) >= 0; }) ? "Ro'yxat tugadi" : "Hamma o'quvchi baholandi"); } return; }
    cur = [i, Math.max(0, blankAt(row(X, i)))]; buf = ""; last = null; reveal();
  }
  function move(dx, dy) {
    const X = ctx(), vis = [...document.querySelectorAll(".so [data-r]:not(.off)")].map((e) => +e.dataset.r);
    let [i, j] = cur, r = vis.indexOf(i); j += dx; r += dy;
    if (j >= X.n) { j = 0; r++; } if (j < 0) { j = X.n - 1; r--; } if (r < 0) return; if (r >= vis.length) { if (!dy) close(); return; }
    cur = [vis[r], j]; buf = ""; reveal();
  }
  function setv(v, adv) { const X = ctx(), c0 = cur.slice(); if (!act(X, () => setPts(X, cur[0], cur[1], v))) return; if (adv) { move(1, 0); last = c0; } else draw(); }

  /* ── yangi ish / sozlash ── */
  // chorakdagi BSB (Loyiha bilan) 50, CHSB 40 ball bo'lsagina chorak bahosi chiqadi: shu ish qo'shilganda yig'indi
  function limit(c, t, d, M, w) {
    const q = quarterOf(d), ch = t === "chsb", lim = ch ? CHSB_TOTAL : BSB_TOTAL, L = (c.works || []).filter((x) => x !== w && (x.type === "chsb") === ch && quarterOf(x.date) === q);
    if (!q || !(M > 0)) return `<div class="so-lim" id="sml" role="status"></div>`;
    const s = r2(sumOf(L.map((x) => +x.max || 0)) + M), df = r2(s - lim), nm = ch ? "CHSB" : L.some((x) => x.type === "loyiha") || t === "loyiha" ? "BSB + Loyiha" : "BSB";
    return `<div class="so-lim${df > 0 ? " bad" : df ? "" : " ok"}" id="sml" role="status">${bi(df > 0 ? "exclamation-triangle" : df ? "info-circle" : "check2")} <span>${q}-chorakda ${nm}: <b>${L.length ? `${L.map((x) => nf(+x.max)).join(" + ")} + ${nf(r2(M))} = ${nf(s)}` : nf(s)} / ${lim}</b>${df > 0 ? `. ${nf(df)} ball ortiq, chorak bahosi hisoblanmaydi.` : df ? `, yana ${nf(-df)} ball qoladi.` : ""}</span></div>`;
  }
  function even(M, k, ch) {   // CHSB savollari chindan teng (40 ball / 25 savol = 1,6), BSB topshiriqlari butun
    if (ch) return Array(k).fill(M / k);
    if (k <= M && !(M % 1)) { const b = Math.floor(M / k); return Array.from({length: k}, (_, j) => b + (j < M % k ? 1 : 0)); }
    const b = r2(M / k), a = Array(k).fill(b); a[k - 1] = r2(M - b * (k - 1)); return a[k - 1] > 0 ? a : Array(k).fill(b);
  }
  function dialog(X, t) {
    const c = D.classes[S.ci], ch = t === "chsb", U = UN[t], lim = ch ? 100 : 30, m0 = X ? (X.one ? even(X.M, X.T.n, 1) : X.max.slice()) : even(DM[t], DN[t], ch);
    let tt = X ? !!X.one : false, m = m0.slice(), own = !!X, tot = r2(sumOf(m0)), d0;
    if (X) d0 = X.date; else { const r = qRange(newWorkQuarter()) || [todayIso(), todayIso()], td = todayIso(); d0 = r[0] <= td && td <= r[1] ? td : r[0]; }
    modal(`<h2>${X ? esc(X.name) : "Yangi ish"}</h2>${X ? "" : types(t)}${ch ? `<div class="seg so-tt" role="group" aria-label="Ball kiritish usuli"><button type="button" data-tt="">Test savollari</button><button type="button" data-tt="1">Faqat jami ball</button></div>` : ""}
      <div class="so-row"><label class="so-f" data-ts>${cap(U)}lar soni<input class="form-control" id="smn" type="number" min="1" max="${lim}" value="${m.length}" inputmode="numeric"></label>${ch ? `<label class="so-f" data-ts>Variantlar<input class="form-control" id="smo" type="number" min="2" max="6" value="${X ? X.T.o : 4}" inputmode="numeric"></label>` : ""}${X && !X.w ? "" : `<label class="so-f">Sana<input class="form-control" id="smd" type="date" value="${d0}"></label>`}</div>
      <div style="font-weight:600;font-size:14px" data-ts>Har bir ${U}ning maksimal bali</div><div class="so-ms" id="smm" data-ts></div>
      <div class="so-jm"><label>Jami <input class="form-control" id="smj" type="text" inputmode="decimal" autocomplete="off"> ball</label><span class="sp"></span><button type="button" class="so-b s" data-even data-ts>Teng bo'lish</button></div>${X && !X.w ? "" : `<div class="so-lim" id="sml" role="status"></div>`}
      <div class="so-row"><button type="button" class="so-b" data-x>Bekor qilish</button><button type="button" class="so-b p" data-ok>${X ? "Saqlash" : "Yaratish"}</button></div>`, (mm, done) => {
      mm.classList.add("sod"); const B = $("#smm", mm), N = $("#smn", mm);
      const dr = () => { const y = B.scrollTop; B.innerHTML = m.map((v, j) => `<div><small>${j + 1}</small><button type="button" data-d="-1" data-j="${j}" aria-label="${j + 1}-${U}: kamaytirish">−</button><input class="form-control" type="text" inputmode="decimal" autocomplete="off" data-m="${j}" value="${nf(v)}" aria-label="${j + 1}-${U}: maksimal ball"><button type="button" data-d="1" data-j="${j}" aria-label="${j + 1}-${U}: oshirish">+</button></div>`).join(""); B.scrollTop = y; }, J = $("#smj", mm), lm = () => { const e = $("#sml", mm); if (e) e.outerHTML = limit(c, t, ($("#smd", mm) || {}).value || d0, sumOf(m), X && X.w); }, sj = () => { J.value = nf(sumOf(m)); lm(); },
        ts = () => { mm.querySelectorAll("[data-tt]").forEach((b) => { const on = !!b.dataset.tt === tt; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); mm.querySelectorAll("[data-ts]").forEach((e) => { e.hidden = tt; }); };
      B.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const j = +b.dataset.j, d = +b.dataset.d, h = ch ? 2 : 1, x = r2(m[j]) * h, v = (d > 0 ? Math.floor(x) + 1 : Math.ceil(x) - 1) / h; own = true; m = m.map(r2); if (v > 0 && v <= 1000) m[j] = v; dr(); sj(); $(`[data-j="${j}"][data-d="${d}"]`, B).focus(); };
      // ball yozib ham kiritiladi (1,5 yoki 2,25); ro'yxat qayta chizilmaydi — keyingi bosish yo'qolmasin
      const okv = (v) => v > 0 && v <= 1000, bad = () => toast("Ball 0 dan katta son bo'lsin, masalan 1,5");
      B.oninput = (e) => { const v = numIn(e.target.value); if (!okv(v)) return; own = true; m = m.map(r2); m[+e.target.dataset.m] = v; sj(); };
      if ($("#smd", mm)) $("#smd", mm).addEventListener("change", lm);
      mm.querySelectorAll("[data-tt]").forEach((b) => b.onclick = () => { tt = !!b.dataset.tt; ts(); if (tt) J.focus(); });
      B.onchange = (e) => { if (!okv(numIn(e.target.value))) bad(); e.target.value = nf(m[+e.target.dataset.m]); };
      J.oninput = () => { const v = numIn(J.value); if (!okv(v)) return; tot = v; own = false; m = even(v, m.length, ch); dr(); lm(); };
      J.onchange = () => { if (!okv(numIn(J.value))) bad(); sj(); };
      mm.addEventListener("focusin", (e) => { if (e.target === J || e.target.dataset.m) e.target.select(); });
      B.onkeydown = (e) => { if (e.key !== "Enter" || !e.target.dataset.m) return; e.preventDefault(); e.stopPropagation(); ($(`[data-m="${+e.target.dataset.m + 1}"]`, B) || $("[data-ok]", mm)).focus(); };
      $("[data-even]", mm).onclick = () => { tot = r2(sumOf(m)); own = false; m = even(tot, m.length, ch); dr(); sj(); };
      N.oninput = () => { const k = Math.min(lim, Math.trunc(+N.value) || 0); if (k < 1) return; m = own ? Array.from({length: k}, (_, j) => m[j] ?? m[m.length - 1]) : even(tot, k, ch); dr(); sj(); };
      dr(); sj(); ts();
      mm.querySelectorAll("[data-sma=nt]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); if (b.dataset.v === t) return; done(); ACT.new(b.dataset.v); });
      $("[data-x]", mm).onclick = () => done();
      $("[data-ok]", mm).onclick = () => {
        const D0 = $("#smd", mm), d = D0 ? D0.value : d0, o = ch ? Math.max(2, Math.min(6, Math.trunc(+$("#smo", mm).value) || 4)) : 0;
        if (!d) { toast("Sanani tanlang"); return; }
        if (!m.every((v) => r2(v) > 0)) { bad(); return; }
        if (!X || d !== d0) {
          if (!quarterOf(d)) { toast(`${fmt(d)} biror chorakka kirmaydi — «Sozlamalar → Dars kunlari va choraklar»da choraklarni belgilang`); return; }
          if (ARX.dateLocked(d)) { ARX.deny(quarterOf(d)); return; }
        }
        if (!X) {
          const w = SMV.create(c, t, d, m.length, r2(sumOf(m)));
          if (ch) { w.test = Object.assign(testBlank(), {n: m.length, o, key: ".".repeat(m.length)}); if (tt) w.test.tot = 1; else setMax({ch, w}, m); cleanTest(w); } else { const a = SMV.anOf(c, w); a.max = m.slice(); a.q = m.length; }
          S.smt = t; S.smw = w.id; S.sq = quarterOf(d); S.smtab = "tbl"; save(); done(); render(); toast(`${SMV.wname(c, w)} yaratildi`); return;
        }
        const Y = ctx(); if (!Y || Y.key !== X.key) { done(); return; }
        const ms = JSON.stringify(m) !== JSON.stringify(m0); if ((ms || (tt && !Y.one)) && !maxOk(Y, r2(sumOf(m)), tt)) return;
        act(Y, () => {
          if (ch && tt) { const T = Y.w.test = Y.w.test || testBlank(); T.tot = 1; delete T.pts; Y.w.max = r2(sumOf(m)); }
          else if (ch) { const T = Y.w.test = Y.w.test || testBlank(), sw = !!T.tot; delete T.tot; if (T.n !== m.length || T.o !== o) { T.n = m.length; T.o = o; delete T.pts; } if (ms || sw) setMax({ch, w: Y.w}, m); cleanTest(Y.w); }
          else { if (ms) setMax(Y, m); Y.B.names = Array.from({length: m.length}, (_, j) => Y.names[j] || ""); }
          if (Y.w && d !== d0) { Y.w.date = d; if (Y.B) Y.B.date = d; syncWorkAnalyses(c); S.sq = quarterOf(d); }
        });
        save(); done(); render(); toast("Saqlandi");
      };
    });
  }

  /* ── amallar ── */
  const deny = (X) => { if (!X.lock) return false; ARX.deny(quarterOf(X.date)); return true; };
  const ACT = {
    q: (v) => { if (S.sq === +v) return; S.sq = +v; S.smw = null; hide(); render(); },
    w: (v) => { const w = D.classes[S.ci].works.find((x) => x.id === v); S.smw = v; S.smt = w ? w.type : "bsb"; hide(); render(); },
    new: (v) => { close(); const t = NM[v] ? v : "bsb"; if (t === "loyiha") LYH.newDialog(D.classes[S.ci]); else dialog(null, t); },
    tab: (v) => { S.smtab = v; hide(); draw(); window.scrollTo(0, Math.min(window.scrollY, 200)); },
    f: (v) => { S.smf = S.smf === v ? "all" : v; S.smtab = "tbl"; hide(); draw(); },
    so: (v) => { S.smso = v === "0" ? 0 : S.smso === 1 ? -1 : 1; hide(); draw(); },
    oq: (v) => { S.smoq = +v; S.smtab = "an"; hide(); draw(); }, tq: (v) => { S.smoq = S.smoq === +v ? -1 : +v; draw(); },
    go: (v) => { S.smtab = "tbl"; S.smf = "all"; hide(); hl = +v; draw(); const e = document.querySelector(`.so [data-r="${v}"]`); if (e) e.scrollIntoView({block: "center"}); },
    undo, x: close,
    set: (v, e, X) => { if (deny(X)) return; close(); dialog(X, X.t); },
    exp: (v, e, X) => { close(); const B = X.ch ? chsbB(X.c, X.w) : X.B; if (!B.max.every((y) => y > 0)) { toast(`Hamma ${X.un} uchun ball (0 dan katta) kiriting`); return; } baExportDialog(X.c, B); },
    est: (v, e, X) => {
      if (deny(X)) return; close(); const b = snap(X), ok = () => { commit(X, b); draw(); };
      if (!X.ch) return TXB.dialog(X.c, X.B, ok);
      if (keyOk(X)) TXB.chsb.dialog(X.c, X.w, () => { X.w.test = X.w.test || testBlank(); cleanTest(X.w); return X.w.test; }, async () => {}, ok);
    },
    go1: (v, e, X) => {
      if (deny(X)) return; hide(); S.smtab = "tbl"; S.smf = "all";
      if (!keyOk(X)) { draw(); const j = X.keys.findIndex((k) => !k); return ACT.qh(j, document.querySelector(`.so [data-sma=qh][data-v="${j}"]`), X); }
      const R = X.c.students.map((_, i) => row(X, i)); let i = R.findIndex((r) => !r.off && blankAt(r) >= 0); if (i < 0) i = R.findIndex((r) => !r.off); if (i < 0) { draw(); return; }
      hl = -1; cur = [i, Math.max(0, blankAt(R[i]))]; reveal();
    },
    c: (v, e, X) => { if (deny(X)) return; clearTimeout(nx); hl = -1; cur = v.split(",").map(Number); buf = ""; last = null; reveal(); },
    pv: (v, e, X) => {
      clearTimeout(nx); const [k, x] = v.split(",").map(Number), i = cur[0], was = blankAt(row(X, i)) < 0; cur[1] = k; buf = ""; last = null;
      if (!act(X, () => setPts(X, i, k, x))) return;
      const e2 = blankAt(row(ctx(), i)); if (e2 >= 0) cur[1] = e2; reveal();
      if (!was && e2 < 0) nx = setTimeout(() => { if (cur && cur[0] === i && here()) step(1, true); }, 700);
    },
    p: (v, e, X) => {
      if (!keyOk(X)) return; clearTimeout(nx); const i = cur[0], was = blankAt(row(X, i)) < 0; if (!act(X, () => setPts(X, i, cur[1], v))) return;
      const full = blankAt(row(ctx(), i)) < 0; if (cur[1] < X.n - 1) cur[1]++; else if (!full) cur[1] = blankAt(row(ctx(), i)); reveal();
      if (!was && full) nx = setTimeout(() => { if (cur && cur[0] === i && here()) step(1, true); }, 700);
    },
    ex: async (v, e, X) => {
      clearTimeout(nx); const k = +v, i = cur[0], s = await ask(qn(X, k), `0 dan ${nf(X.max[k])} gacha, masalan 3,5`, nf(row(X, i).p[k])); if (s === null || !cur) return;
      const n = numIn(s), Y = ctx(); if (Number.isNaN(n) || n < 0) { toast("Ball noto'g'ri"); return; }
      cur = [i, k]; if (act(Y, () => setPts(Y, i, k, n == null ? null : Math.min(n, Y.max[k])))) reveal();
    },
    st: (v) => { clearTimeout(nx); step(+v); }, jq: (v) => { cur[1] = +v; reveal(); },
    all: (v, e, X) => { if (!keyOk(X)) return; clearTimeout(nx); if (act(X, () => setPts(X, cur[0], null, X.ch ? X.keys : X.max))) draw(); },
    ab: (v, e, X) => { clearTimeout(nx); const i = cur[0]; if (!act(X, () => setOff(X, i, true))) return; step(1); toast(`${X.c.students[i].name}: qatnashmadi`); },
    nm: (v, e, X) => { if (deny(X)) return; const had = !!cur; close(); const s = X.c.students[+v], el = had ? document.querySelector(`.so [data-sma=nm][data-v="${v}"]`) : e; show(ph(s.name) + (row(X, +v).off ? it("on", v, "person-check", "Qatnashdi") : it("mxr", v, "stars", X.ch ? "Hammasi to'g'ri" : "Hammasiga maksimal") + it("offr", v, "person-x", "Qatnashmadi") + it("clr", v, "eraser", "Ballarini tozalash")), el); },
    on: (v, e, X) => { hide(); act(X, () => setOff(X, +v, false)); draw(); }, offr: (v, e, X) => { hide(); act(X, () => setOff(X, +v, true)); draw(); },
    clr: (v, e, X) => { hide(); act(X, () => setPts(X, +v, null, X.max.map(() => null))); draw(); },
    mxr: (v, e, X) => { hide(); if (keyOk(X)) act(X, () => setPts(X, +v, null, X.ch ? X.keys : X.max)); draw(); },
    tot: (v, e, X) => { if (deny(X) || !X.ch) return; close(); act(X, () => { const T = X.w.test = X.w.test || testBlank(); T.tot = 1; delete T.pts; }); draw(); toast("Endi faqat jami ball yoziladi"); },
    qh: (v, e, X) => {
      if (deny(X)) return; if (X.one) { close(); dialog(X, X.t); return; } const had = !!cur; close(); const j = +v; popJ = j;
      show(ph(`${j + 1}-${X.un}`) + (X.ch ? `<div class="so-f">To'g'ri javob<div class="so-pn" style="--k:${X.L.length}">${X.L.map((k) => `<button type="button" data-sma="key" data-v="${k}" class="${X.keys[j] === k ? "on" : ""}">${k}</button>`).join("")}</div></div>` : "")
        + `<div class="so-row"><label class="so-f" style="flex:0 0 96px">Maks. ball<input class="form-control" id="soqm" type="text" inputmode="decimal" autocomplete="off" value="${nf(X.max[j])}"></label><label class="so-f">Nomi<input class="form-control" id="soqn" type="text" maxlength="40" autocomplete="off" placeholder="ixtiyoriy" value="${esc(X.names[j] || "")}"></label></div><div class="so-row"><button type="button" class="so-b p s" data-sma="qok">Saqlash</button></div>`, had || !e ? document.querySelector(`.so [data-sma=qh][data-v="${j}"]`) : e);
    },
    key: (v, e, X) => {
      const j = popJ; if (!act(X, () => { const t = X.w.test = X.w.test || testBlank(); t.key = t.key.slice(0, j) + v + t.key.slice(j + 1); })) return; draw();
      if (j + 1 < X.n) ACT.qh(j + 1, document.querySelector(`.so [data-sma=qh][data-v="${j + 1}"]`), ctx()); else { hide(); toast("To'g'ri javoblar belgilandi"); }
    },
    qok: (v, e, X) => {
      const m = numIn($("#soqm").value), n = $("#soqn").value.trim(), j = popJ; if (!(m > 0)) { toast("Maksimal ball 0 dan katta bo'lsin"); return; }
      const P = X.max.slice(), dm = Math.abs(m - r2(P[j])) > 1e-9; P[j] = m; if (dm && !maxOk(X, sumOf(P))) return;
      hide(); act(X, () => { if (dm) setMax(X, P); const N = Array.from({length: X.n}, (_, k) => k === j ? n : X.names[k] || ""); if (!X.ch) X.B.names = N; else if (N.some(Boolean)) (X.w.test = X.w.test || testBlank()).names = N; else if (X.w.test) delete X.w.test.names; }); draw();
    },
    g: (v, e, X) => {
      const had = !!cur; close(); const x = an(X).R[+v], el = had ? document.querySelector(`.so [data-sma=g][data-v="${v}"]`) : e;
      if (x.t == null) { show(ph(x.s.name) + `<div style="font-weight:700">eMaktabda ${nf(x.em)} ball</div><div class="muted">${cap(X.un)}lar bo'yicha ball kiritilmagan.</div>`, el); return; }
      show(ph(x.s.name) + `<div style="font-weight:700;margin-bottom:10px">${nf(x.t)} / ${nf(X.M)} = ${Math.round(x.pc)}% → «${x.g}»</div><div class="so-scl"><span class="g2" style="flex:30">2</span><span class="g3" style="flex:36">3</span><span class="g4" style="flex:20">4</span><span class="g5" style="flex:14">5</span><i style="left:calc(${Math.min(99, x.pc)}% - 1px)"></i></div><div class="muted">${x.g < 5 ? `«${x.g + 1}» uchun yana ${nf(need(X, x))} ball kerak` : "Eng yuqori baho"}${x.df ? `<br>eMaktabda ${nf(x.em)} ball` : ""}</div>`, el);
    },
    more: (v, e, X) => {
      close(); const T = tel(), em = an(X).R.some((x) => !x.r.off && x.em != null && !filled(x.r));
      show(ph("Amallar") + it("set", "", "sliders", "Sana va maksimal ballar") + (X.ch ? it("eqb", "", "distribute-vertical", "Hamma savolga teng ball") : "") + (em ? it("est", "", "magic", "Taxminiy to'ldirish") : "")
        + (T ? it("exp", "", "printer", "Chop etish va yuborish") + it("undo", "", "arrow-counterclockwise", "Oxirgi o'zgarishni qaytarish", "", H.length ? "" : "disabled") + it("help", "", "question-lg", "Belgilar") : "") + it("del", "", "trash", X.w ? "Ishni o'chirish" : "Tahlilni o'chirish", "d"), e && e.isConnected ? e : document.querySelector(".so [data-sma=more]"));
    },
    eqb: (v, e, X) => { if (deny(X)) return; hide(); act(X, () => { if (X.w.test) delete X.w.test.pts; }); draw(); toast("Ballar tenglashtirildi"); },
    del: (v, e, X) => { if (deny(X)) return; close(); SMV.delWork(X.c, {w: X.w, a: X.a}); },
    help: (v, e, X) => {
      close(); const C = (cls, t) => `<span class="so-c ${cls}">${t}</span>`, T = tel();
      show(ph("Belgilar") + `<dl class="so-hl">${[X.ch ? [C("ok", "A"), "To'g'ri javob"] : [C("", "4"), "Qo'yilgan ball"], X.ch ? [C("no", "B"), "Xato javob"] : [C("z", "0"), "0 ball"], [C("e", "·"), "Bo'sh, 0 ball hisoblanadi"], [C("est", X.ch ? "A" : "3"), "Taxminiy, tekshiring"], [T ? '<span class="so-rs" style="width:auto"><span class="so-df"></span></span>' : '<span class="so-df">eM 16</span>', "eMaktabdagi bal boshqacha"], [bi("hand-index"), "Ism, ustun va bahoni bosish mumkin"]].concat(X.ch ? [] : [["3,5", "Kasr ball: panelda topshiriq raqamini bosing"]]).map((x) => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join("")}</dl>${T ? "" : `<div class="muted" style="margin-top:10px">Klaviatura: ${X.ch ? "A, B, C, D" : "raqam"}, ↑ ↓ ← →, Del, Ctrl+Z. Excel'dan nusxani ham joylash mumkin.</div>`}`, e && e.isConnected ? e : document.querySelector(".so [data-sma=help]"));
    },
  };
  const FREE = new Set(["q", "w", "new", "x", "undo"]), NEEDCUR = new Set(["pv", "p", "ex", "st", "jq", "all", "ab"]);
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", (e) => {
      if (!here()) return; const b = e.target.closest("[data-sma]");
      if (!b) { const P = document.getElementById("sop"); if ((cur || (P && !P.hidden)) && !e.target.closest("#sop,.so-pan,.modal,.toast")) close(); return; }
      const k = b.dataset.sma, X = FREE.has(k) ? null : ctx(); if (!ACT[k] || b.disabled || (!FREE.has(k) && !X) || (NEEDCUR.has(k) && !cur)) return;
      e.preventDefault(); ACT[k](b.dataset.v, b, X);
    });
    document.addEventListener("keydown", (e) => {
      if (!here() || e.defaultPrevented || $(".modal")) return; const P = document.getElementById("sop"), open = P && !P.hidden, k = e.key, stop = () => { e.preventDefault(); e.stopPropagation(); };
      if (k === "Escape" && (cur || open)) { stop(); close(); return; }
      if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) { if (k === "Enter" && e.target.closest("#sop")) { stop(); ACT.qok("", null, ctx()); } return; }
      if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "z" && H.length) { stop(); undo(); return; }
      if (!cur || e.ctrlKey || e.metaKey || e.altKey) return; const X = ctx(); if (!X) return;
      const ar = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[k];
      if (ar || k === "Enter" || k === "Tab") { stop(); clearTimeout(nx); last = null; move(...(ar || [e.shiftKey ? -1 : 1, 0])); return; }
      if (k === "Delete" || k === "Backspace") { stop(); clearTimeout(nx); buf = ""; setv(null, false); return; }
      if (X.ch) { const L = /^[1-6]$/.test(k) ? X.L[k - 1] : k.toUpperCase(); if (L && X.L.includes(L)) { stop(); if (keyOk(X)) setv(L, true); } return; }
      if (k === "," || k === ".") { stop(); clearTimeout(nx); if (!buf && last) { cur = last; last = null; buf = nf(row(X, cur[0]).p[cur[1]]) + ","; reveal(); } else if (buf && !buf.includes(",")) buf += ","; return; }
      if (/^\d$/.test(k)) { stop(); clearTimeout(nx); const b = buf + k, m = X.max[cur[1]], v = Math.min(m, numIn(b)), full = b.includes(",") || v * 10 > m || v >= m; setv(v, full); buf = full ? "" : b; }
    }, true);
    /* Excel'dan joylash: tanlangan katakdan boshlab, qatorlar — o'quvchilar, ustunlar — topshiriqlar (CHSB da bitta katakdagi «ABCDA» ham) */
    document.addEventListener("paste", (e) => {
      if (!here() || !cur || $(".modal") || /INPUT|TEXTAREA/.test((e.target || {}).tagName)) return; const X = ctx(); if (!X) return;
      let R = ((e.clipboardData || {getData: () => ""}).getData("text") || "").replace(/\r/g, "").replace(/\n$/, "").split("\n").map((l) => l.split("\t")); if (!R[0][0] && R.length < 2 && R[0].length < 2) return;
      e.preventDefault(); if (X.ch && !keyOk(X)) return; if (X.ch) R = R.map((l) => l.length === 1 && l[0].trim().length > 1 ? l[0].trim().split("") : l);
      const [i0, j0] = cur; let put = 0, bad = 0;
      act(X, () => R.forEach((l, dr) => l.forEach((raw, dk) => {
        const i = i0 + dr, j = j0 + dk, x = raw.trim(); if (i >= X.c.students.length || j >= X.n || row(X, i).off) return;
        let v = null; if (x) { if (X.ch) { v = /^[1-6]$/.test(x) ? X.L[x - 1] : x.toUpperCase(); if (!X.L.includes(v)) { bad++; return; } } else { v = numIn(x); if (Number.isNaN(v) || v < 0) { bad++; return; } v = Math.min(v, X.max[j]); } }
        setPts(X, i, j, v); put++;
      })));
      draw(); toast(`${put} ta katak joylandi${bad ? `, ${bad} tasi yaroqsiz — o'tkazib yuborildi` : ""}`);
    });
    let W = typeof innerWidth === "number" ? innerWidth : 0;
    window.addEventListener("resize", () => { if (innerWidth === W) return; W = innerWidth; if (here()) { if (document.querySelector("#main .so")) { hide(); draw(); } else if (document.querySelector("#main .so-r1")) softRender(); } });
  }
  return {page, head, strip, leave, limit, flush: () => queue};
})();
