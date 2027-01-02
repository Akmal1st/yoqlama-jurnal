/* ───────── Guruh mavzulari (to'garak va pullik ta'lim): «Mavzular» va «Ro'yxat» sahifalari, mavzu va kun oynalari ─────────
   Akmal tasdiqlagan maket (2027-01-03). togarak-oyna.js dan oldin yuklanadi; u yordamchilarini TMV.init(...) bilan beradi.
   Hisob tpt-mavzu.js da (TPTM.layout): c.gplan = {topics: [{t, h}], start}, c.gtop = {sana: {t} | {off: true}} — saqlash shakli o'zgarmagan.

   Ro'yxat bitta ekranga sig'adi: size() nechta qator sig'ishini o'lchaydi, qolgani ‹ › bilan varaqlanadi.
   Har o'zgarishdan keyin sarlavhada «Qaytarish» 7 soniya turadi (note). */
const TMV = (() => {
  let H = null, U = null, tm = 0;
  const S = {n: 0, pg: -1};
  const IC = {l: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01", x: "M6 3h9l4 4v14H6zM9 11l6 6M15 11l-6 6", c: "M8 8h12v12H8zM16 8V4H4v12h4", m: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", d: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"};
  const ico = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
  const ds = (d) => `${+d.slice(8)}-${H.MN[+d.slice(5, 7) - 1].slice(0, 3).toLowerCase()}`;
  const has = (c) => TPTM.has(c), copy = (L) => L.map((x) => ({t: x.t, h: Math.max(1, +x.h || 1)}));

  /* ── o'zgartirish va «Qaytarish» ── */
  const snap = (c) => JSON.stringify([c.gplan || null, c.gtop || null]);
  function clear() { U = null; clearTimeout(tm); }
  function put(c, msg, fn) {
    const was = snap(c); fn();
    if (c.gtop && !Object.keys(c.gtop).length) delete c.gtop;
    U = {msg, was}; H.save(); H.closeLayer(); wait(); H.draw();
  }
  function wait() { clearTimeout(tm); tm = setTimeout(() => { if (document.querySelector(".g-shade")) return wait(); const on = !!U && !!document.querySelector("[data-o=tundo]"); U = null; if (on) H.draw(); }, 7000); }
  function undo(c) { if (!U) return; const [p, t] = JSON.parse(U.was); clear(); if (p) c.gplan = p; else delete c.gplan; if (t) c.gtop = t; else delete c.gtop; S.pg = -1; H.save(); H.draw(); H.say("Qaytarildi"); }
  const note = () => U && U.msg;
  const undoBtn = `<button class="o-b" type="button" data-o="tundo">Qaytarish</button>`;

  /* ── hisob: har mavzuning sanalari ── */
  function dates(c, topics) {
    const L = TPTM.layout(topics ? Object.assign({}, c, {gplan: Object.assign({}, c.gplan, {topics})}) : c), at = (topics || c.gplan.topics).map(() => []);
    L.rows.forEach((r) => { if (r.n) at[r.s.i].push(r.d); });
    return Object.assign(L, {at});
  }
  function stat(c) { if (!has(c)) return "kiritilmagan"; const t = H.today(), L = TPTM.layout(c); return `${L.rows.filter((r) => r.n && r.d < t).length} / ${L.total} dars o'tildi`; }

  /* ── «Mavzular» ── */
  const way = (k, ic, t, s, cl) => `<button type="button" data-o="tw" data-v="${k}" class="${cl || ""}">${ico(ic)}<span>${t}<small>${s}</small></span><i>›</i></button>`;
  const ways = (c) => way("yoz", "l", "Ro'yxatni yozish yoki qo'yish", "Har qatorda bitta mavzu") + way("x", "x", "Excel fayldan olish", "«Mavzu» ustuni bor fayl") +
    (others(c).length ? way("nus", "c", "Boshqa guruhdan olish", "Mavzular nusxalanadi, sanalari shu guruhga moslanadi") : "");
  const others = (c) => H.groups().map((x) => x.c).filter((x) => x !== c && has(x));
  function mav(c) {
    if (!has(c)) return H.head("Mavzular", "Hali kiritilmagan") + `<div class="o-ways">${ways(c)}</div>`;
    const t = H.today(), L = dates(c), T = c.gplan.topics, done = L.rows.filter((r) => r.n && r.d < t).length, left = L.total - L.placed;
    let cur = L.at.findIndex((a) => a.some((d) => d >= t)); if (cur < 0) cur = left > 0 ? L.at.findIndex((a) => !a.length) : T.length - 1;
    const n = S.n || (H.phone() ? 9 : 16), P = Math.ceil(T.length / n); if (S.pg < 0) S.pg = Math.floor(Math.max(0, cur) / n); S.pg = Math.min(S.pg, P - 1);
    const a = S.pg * n, rows = T.slice(a, a + n).map((x, j) => {
      const i = a + j, D = L.at[i], h = Math.max(1, +x.h || 1), ok = D.length >= h && D[h - 1] < t, now = i === cur && !ok;
      return `<button type="button" data-o="tt" data-v="${i}" class="${ok ? "ok" : now ? "cur" : ""}"><i class="g-num">${ok ? "✓" : i + 1}</i><span>${H.e(x.t)}</span><small class="g-num ${D.length ? "" : "bad"}">${h > 1 ? `<em>${h} dars</em>` : ""}${!D.length ? "kun yo'q" : now && D.includes(t) ? "Bugun" : D.length > 1 ? `${ds(D[0])} – ${ds(D[D.length - 1])}` : ds(D[0])}</small></button>`; }).join("");
    return H.head("Mavzular", `${done} / ${L.total} dars · ${left > 0 ? `${left} darsga kun yo'q` : `${H.dm(L.end)}da tugaydi`}`, `<button class="o-b" type="button" data-o="go" data-v="roy">Ro'yxat</button>`) +
      `<div class="o-pb" aria-hidden="true"><i style="width:${L.total ? done / L.total * 100 : 0}%"></i></div><div class="o-tl" style="--n:${n};--q:${Math.min(n, T.length)}">${rows}</div>
      <div class="o-ft o-pgr">${P > 1 ? `<button class="o-b ic" type="button" data-o="tpg" data-v="-1" aria-label="Oldingi mavzular" ${S.pg ? "" : "disabled"}>‹</button><span class="g-num">${a + 1}–${Math.min(a + n, T.length)} / ${T.length}</span><button class="o-b ic" type="button" data-o="tpg" data-v="1" aria-label="Keyingi mavzular" ${S.pg < P - 1 ? "" : "disabled"}>›</button>` : ""}<button class="o-b p" type="button" data-o="tnew">＋ Mavzu</button></div>`;
  }
  // nechta qator sig'ishini o'lchaydi; o'zgarsa shu joydagi mavzu ko'rinib turgancha qayta chiziladi
  let busy = false;
  function size(el) {
    const b = H.q(".o-tl", el); if (!b || busy || !el.style.height) return;
    const k = el.getBoundingClientRect().height / parseFloat(el.style.height) || 1, two = getComputedStyle(b).gridTemplateColumns.split(" ").length > 1;
    const top = b.getBoundingClientRect().top, foot = H.q(".o-pgr", el).getBoundingClientRect().height, hh = (el.getBoundingClientRect().bottom - top - foot) / k - 16;
    const r = Math.max(4, Math.floor(hh / (two ? 42 : 45))), n = two ? Math.min(24, r * 2) : Math.min(14, r);
    if (n === S.n) return;
    S.pg = S.n && S.pg >= 0 && S.seen ? Math.floor(S.pg * S.n / n) : -1; S.n = n; S.seen = true;
    busy = true; try { H.draw(); } finally { busy = false; }
  }

  /* ── «Ro'yxat» ── */
  function roy(c) {
    if (!has(c)) return mav(c);
    return H.head("Ro'yxat", `${c.gplan.topics.length} mavzu`) + `<div class="o-ways">${ways(c)}${way("kun", "m", "Boshlanish kuni", `${H.dm(start(c))}, mavzular shu kundan qo'yiladi`)}${way("och", "d", "Hamma mavzuni o'chirish", "Yo'qlama va to'lovlarga tegilmaydi", "d")}</div>`;
  }
  const start = (c) => (c.gplan || {}).start || TPTM.schoolStart();

  /* ── bitta mavzu: matni, darslar soni, o'rni ── */
  function topicD(c, i, isNew) {
    const L0 = copy(c.gplan.topics), e0 = TPTM.layout(c).end; let at = i; if (isNew) L0.splice(i, 0, {t: "", h: 1});
    const paint = (foc) => {
      const L = dates(c, L0), D = L.at[at], x = L0[at], n = L0.length, sp = !isNew && typeof TGRP !== "undefined" && TGRP.on(c) && L.at[at][0];
      H.layer(isNew ? "Yangi mavzu" : `${i + 1}-mavzu`, `${H.fld("Mavzu", `<input class="g-inp" id="o-tt" value="${H.e(x.t)}" maxlength="200" placeholder="Masalan: Takrorlash" ${isNew && !foc ? "autofocus" : ""}>`)}
        <div class="o-sr"><b>Necha dars</b><button class="o-b ic" type="button" data-l="hm" aria-label="Darsni kamaytirish" ${x.h < 2 ? "disabled" : ""}>−</button><strong class="g-num">${x.h}</strong><button class="o-b ic" type="button" data-l="hp" aria-label="Darsni ko'paytirish" ${x.h > 9 ? "disabled" : ""}>＋</button></div>
        <div class="o-sr"><b>O'rni: ${at + 1} / ${n}</b><button class="o-b ic" type="button" data-l="up" aria-label="Oldinga surish" ${at ? "" : "disabled"}>↑</button><strong></strong><button class="o-b ic" type="button" data-l="dn" aria-label="Keyinga surish" ${at < n - 1 ? "" : "disabled"}>↓</button></div>
        <div class="o-inf"><div><b>${D.length ? D.map(ds).join(", ") : "Kun yo'q"}</b><span>${!L.end || L.end === e0 ? `Reja ${H.dm(L.end || H.today())}da tugaydi` : `Reja tugashi: ${e0 ? `${H.dm(e0)} o'rniga ` : ""}${H.dm(L.end)}`}</span></div>${sp ? `<button class="o-b" type="button" data-l="si">SI prompt</button>` : ""}</div>
        ${isNew ? "" : `<div class="o-2"><button class="o-b" type="button" data-l="bf">Oldidan qo'shish</button><button class="o-b" type="button" data-l="af">Keyin qo'shish</button></div>`}
        <div class="o-2">${isNew ? `<button class="o-b" type="button" data-x>Bekor qilish</button>` : `<button class="o-b d" type="button" data-l="dl">O'chirish</button>`}<button class="o-b p" type="button" data-l="ok">Saqlash</button></div>`, (w) => {
        const inp = H.q("#o-tt", w), b = (k, f) => { const x = H.q(`[data-l=${k}]`, w); if (x) x.onclick = f; }, read = () => { L0[at].t = inp.value.replace(/\s+/g, " ").trim().slice(0, 200); };
        const hh = (k) => () => { read(); L0[at].h += k; paint(k > 0 ? "hp" : "hm"); }, mv = (k) => () => { read(); const [y] = L0.splice(at, 1); at += k; L0.splice(at, 0, y); paint(k < 0 ? "up" : "dn"); };
        b("hm", hh(-1)); b("hp", hh(1)); b("up", mv(-1)); b("dn", mv(1));
        const sv = () => { read(); if (!L0[at].t) { inp.focus(); H.toast("Mavzuni yozing"); return false; }
          if (!isNew && JSON.stringify(L0) === JSON.stringify(copy(c.gplan.topics))) { H.closeLayer(); return true; }
          if (S.n) S.pg = Math.floor(at / S.n); put(c, isNew ? "Mavzu qo'shildi" : "Saqlandi", () => { c.gplan = Object.assign({}, c.gplan, {topics: L0}); }); return true; };
        b("ok", sv); inp.onkeydown = (ev) => { if (ev.key === "Enter") { ev.preventDefault(); sv(); } };
        b("bf", () => { if (sv()) topicD(c, at, true); }); b("af", () => { if (sv()) topicD(c, at + 1, true); });
        b("dl", () => del(c, i)); b("si", () => { read(); TGRP.open(c, "one", D[0]); });
        const f = foc && H.q(`[data-l=${foc}]`, w); if (f && !f.disabled) f.focus();
      });
    };
    paint();
  }
  function del(c, i) {
    const T = copy(c.gplan.topics), [x] = T.splice(i, 1);
    put(c, `«${x.t.length > 24 ? x.t.slice(0, 23) + "…" : x.t}» o'chirildi`, () => { if (T.length) c.gplan = Object.assign({}, c.gplan, {topics: T}); else delete c.gplan; });
  }

  /* ── bitta kun ── */
  const op = (k, t, s, on) => `<button type="button" class="o-op ${on ? "on" : ""}" data-k="${k}" ${on == null ? "" : `aria-pressed="${!!on}"`}><span>${t}<small>${s}</small></span>${on ? "<i>✓</i>" : ""}</button>`;
  function dayD(c, d) {
    const o = (c.gtop || {})[d] || {}, rest = Object.assign({}, c.gtop); delete rest[d];
    // shu kunga rejadan qaysi mavzu tushardi (o'zgartirish bo'lmasa)
    const r = has(c) ? TPTM.layout(Object.assign({}, c, {gtop: rest})).map[d] : null, s = r && r.s, ch = o.off || o.t;
    H.layer(`${H.dm(d)}, ${H.WL[H.wdOf(d)]}`, `${s ? op("plan", H.e(TPTM.sTxt(s)), "Reja bo'yicha", !ch) : ch ? op("plan", "Oddiy dars", "Bu kundagi o'zgartirish olib tashlanadi") : ""}
      ${s && s.h < 10 ? op("more", "Shu mavzu yana bir dars davom etadi", "Keyingi mavzular bir darsga suriladi") : ""}
      ${op("off", "Dars bo'lmadi", has(c) ? "Mavzular bir darsga suriladi" : "Kun darslar hisobiga kirmaydi", !!o.off)}
      <form class="o-ow">${H.fld("Boshqa mavzu o'tildi", `<input class="g-inp" id="g-to" value="${H.e(o.t || "")}" maxlength="200" placeholder="Masalan: nazorat ishi">`)}<button class="o-b p" data-save>Saqlash</button></form>`, (w) => {
      const set = (v, msg, fn) => put(c, msg, () => { c.gtop = v ? Object.assign({}, rest, {[d]: v}) : rest; if (fn) fn(); });
      H.qa("[data-k]", w).forEach((b) => b.onclick = () => { const k = b.dataset.k;
        if (k === "off") return o.off ? H.closeLayer() : set({off: true}, has(c) ? "Dars bo'lmadi, mavzular surildi" : "Dars bo'lmadi");
        if (k === "plan") return ch ? set(null, s ? "Rejadagi mavzu qoldi" : "O'zgartirish olib tashlandi") : H.closeLayer();
        set(null, "Mavzuga yana bir dars qo'shildi", () => { const T = copy(c.gplan.topics); T[s.i].h = Math.min(10, T[s.i].h + 1); c.gplan = Object.assign({}, c.gplan, {topics: T}); }); });
      H.q("form", w).onsubmit = (ev) => { ev.preventDefault(); const v = H.q("#g-to", w).value.trim().slice(0, 200); if (!v) { H.q("#g-to", w).focus(); H.toast("Mavzuni yozing"); return; } set({t: v}, "Shu kunga boshqa mavzu yozildi"); };
    });
  }

  /* ── ro'yxatni birdan kiritish ── */
  const startBtns = (v) => { const a = TPTM.schoolStart(), t = H.today(), x = v !== a && v !== t; return `<div class="o-seg">${[[a, "1-sentabr", v === a], [t, "Bugundan", v === t && v !== a]].map((k) => `<button type="button" data-tps="${k[0]}" class="${k[2] ? "on" : ""}" aria-pressed="${k[2]}">${k[1]}</button>`).join("")}<button type="button" data-tpo class="${x ? "on" : ""}" aria-pressed="${x}">${x ? H.dm(v) : "Boshqa kun"}</button></div>`; };
  const startBind = (w, v, pick, back) => { H.qa("[data-tps]", w).forEach((b) => b.onclick = () => pick(b.dataset.tps)); H.q("[data-tpo]", w).onclick = () => H.dayPicker({title: "Reja boshlanadigan kun", cur: v, future: true, pick, back}); };
  function textD(c, F) {
    F = F || {text: TPTM.toText(c.gplan), start: start(c)};
    const cnt = (x) => { const p = TPTM.parse(x); return `${p.length} mavzu · ${p.reduce((a, y) => a + y.h, 0)} dars`; }, first = !has(c);
    H.layer("Ro'yxatni yozish", `${H.fld("Har qatorda bitta mavzu", `<textarea id="g-tt" class="g-inp o-ta o-big ${first ? "sm" : ""}" placeholder="Tanishuv. Alifbo&#10;Present Simple | 2&#10;Oila haqida suhbat">${H.e(F.text)}</textarea>`)}
      <p class="o-m">«| 2» ikki dars degani. <b id="g-tc" class="g-num">${cnt(F.text)}</b></p>${first ? `<div class="o-f">Qaysi kundan boshlanadi${startBtns(F.start)}</div>` : ""}
      <button class="o-b p" type="button" data-save>Saqlash</button>`, (w) => {
      const ta = H.q("#g-tt", w); ta.oninput = () => { F.text = ta.value; H.q("#g-tc", w).textContent = cnt(ta.value); };
      if (first) startBind(w, F.start, (d) => { F.start = d; textD(c, F); }, () => textD(c, F));
      H.q("[data-save]", w).onclick = () => { const topics = TPTM.parse(ta.value); if (!topics.length) { ta.focus(); H.toast("Kamida bitta mavzu yozing"); return; }
        S.pg = -1; H.T.tab = "mav"; put(c, `${topics.length} mavzu dars kunlariga qo'yildi`, () => { c.gplan = {topics, start: F.start}; }); };
    });
  }
  const WAY = {
    yoz: (c) => textD(c),
    x: (c) => TPTM.fromExcel(c, (text) => textD(c, {text, start: start(c)})),
    nus: (c) => { const L = others(c);
      H.layer("Boshqa guruhdan olish", `<div class="o-sc">${L.map((x, i) => op(i, H.e(x.name), `${x.gplan.topics.length} mavzu, ${x.gplan.topics.reduce((a, y) => a + Math.max(1, +y.h || 1), 0)} dars`)).join("")}</div>${has(c) ? `<p class="o-m">Hozirgi ${c.gplan.topics.length} mavzu o'rniga yoziladi.</p>` : ""}`, (w) => H.qa("[data-k]", w).forEach((b) => b.onclick = () => {
        const x = L[+b.dataset.k]; if (!has(c)) return textD(c, {text: TPTM.toText(x.gplan), start: start(c)});
        S.pg = -1; H.T.tab = "mav"; put(c, `«${x.name}» mavzulari olindi`, () => { c.gplan = {topics: copy(x.gplan.topics), start: start(c)}; }); })); },
    kun: (c) => { const v = start(c), pick = (d) => { if (d === v) return H.closeLayer(); S.pg = -1; put(c, `Mavzular ${H.dm(d)}dan qo'yildi`, () => { c.gplan = Object.assign({}, c.gplan, {start: d}); }); };
      H.layer("Boshlanish kuni", `<p class="o-m">Mavzular shu kundan boshlab dars kunlariga tartib bilan qo'yiladi.</p>${startBtns(v)}`, (w) => startBind(w, v, pick, () => WAY.kun(c))); },
    och: (c) => H.confirmG("Mavzularni o'chirish", "Hamma mavzu va kunlarga yozilgan o'zgartirishlar o'chiriladi. Yo'qlama va to'lovlarga tegilmaydi.", "O'chirish", () => put(c, "Hamma mavzu o'chirildi", () => { delete c.gplan; delete c.gtop; }))};
  const act = {tundo: (c) => undo(c), tt: (c, v) => topicD(c, +v), tnew: (c) => topicD(c, c.gplan.topics.length, true), tpg: (c, v) => { clear(); S.pg += +v; H.draw(); }, tw: (c, v) => WAY[v](c)};
  return {init: (h) => { H = h; }, mav, roy, stat, dayD, size, act, note, undoBtn, ico, leave: () => { clear(); S.pg = -1; }, _S: S};
})();
