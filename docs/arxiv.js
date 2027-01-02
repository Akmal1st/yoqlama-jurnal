/* Tugagan chorakni yopish va natijasini arxivda saqlash (Akmal, 2026-11-04; qulf 2027-01-03 da olib tashlandi, v298).
   Chorak tugagach «tuzatish muddati» (standart 3 kun) o'tsa, chorak o'zi arxivlanadi: natijasi saqlanadi, yangi chorak noldan boshlanadi,
   KTR rejasi o'zgarsa ham o'sha chorak mavzulari va rejadan ochilgan summativ ishlari joyidan siljimaydi.
   Ballar, chorak bahosi va mavzular qulflanmaydi: o'qituvchi tuzatsa yoki eMaktab'dan yangilasa, faqat o'sha sinfning arxiv natijasi yangilanadi.
   Ma'lumot: D.web.arx = {auto, grace (0|3|7), q: {1: {r: [boshi, oxiri], at, by: "auto"|"hand", snap: [...], up: [natijasi yangilanadigan sinflar]}}, log: [{t, q, x}], off: ["boshi|oxiri"]}.
   Arxiv yozuvi chorak sanalariga bog'langan (r): sanalar o'zgarsa yoki yangi o'quv yili kiritilsa — eski yozuv amal qilmaydi. Asosiy skriptdan oldin ulanadi. */
const ARX = (() => {
  const GRACE = [0, 3, 7];

  /* ───────── holat ───────── */
  const raw = () => (typeof D !== "undefined" && D && D.web && D.web.arx && typeof D.web.arx === "object") ? D.web.arx : null;
  function cfg() {
    const a = D.web.arx = raw() || {};
    if (typeof a.auto !== "boolean") a.auto = true;
    if (!GRACE.includes(a.grace)) a.grace = 3;
    delete a.ask;   // parol olib tashlangan (v296)
    if (!a.q || typeof a.q !== "object" || Array.isArray(a.q)) a.q = {};
    for (const k of Object.keys(a.q)) { const e = a.q[k]; if (!/^[1-4]$/.test(k) || !e || !Array.isArray(e.r) || e.r.length !== 2 || !e.r.every((x) => /^\d{4}-\d\d-\d\d$/.test(String(x)))) delete a.q[k]; else { if (!Array.isArray(e.snap)) e.snap = []; if (!Array.isArray(e.up)) delete e.up; } }
    if (!Array.isArray(a.log)) a.log = []; a.log = a.log.filter((x) => x && typeof x === "object").slice(-300);
    if (!Array.isArray(a.off)) a.off = []; a.off = a.off.filter((x) => typeof x === "string");
    return a;
  }
  const key = (r) => r ? r[0] + "|" + r[1] : "";
  const gr = () => { const a = raw(); return a && GRACE.includes(a.grace) ? a.grace : 3; };
  const autoOn = () => { const a = raw(); return !a || a.auto !== false; };
  function entry(q) {   // faqat o'qiydi — hisob-kitob (testlar) D ni o'zgartirmasin
    const a = raw(), r = q && qRange(q), e = a && a.q && a.q[q];
    return r && e && Array.isArray(e.r) && key(e.r) === key(r) ? e : null;
  }
  const closed = (q) => !!q && !!entry(q);
  const dateClosed = (d, c) => !(c && isGrp(c)) && closed(quarterOf(d));
  function scoreQ(c, k) { if (/^final:q[1-4]$/.test(k)) return +k.slice(7); const w = (c.works || []).find((x) => x.id === k); return w ? quarterOf(w.date) : null; }
  // arxivlangan chorakda o'zgargan sinf: natijasi keyingi chizishda qayta hisoblanadi
  function touch(c, ...ds) {
    if (!c || isGrp(c)) return;
    for (const q of new Set(ds.map((d) => typeof d === "number" ? d : d ? quarterOf(d) : null))) { const e = q && entry(q), n = label(c); if (e && !(e.up || []).includes(n)) (e.up = e.up || []).push(n); }
  }
  const due = (q) => { const r = qRange(q); return r ? iso(addDays(pdate(r[1]), gr() + 1)) : null; };   // shu kuni arxivlanadi
  const days = (a, b) => Math.round((pdate(b) - pdate(a)) / 864e5);
  const stamp = () => { const n = new Date(); return `${iso(n)} ${pad(n.getHours())}:${pad(n.getMinutes())}`; };
  const shortT = (t) => { const m = String(t || "").match(/^\d{4}-(\d\d)-(\d\d) (\d\d:\d\d)$/); return m ? `${m[2]}.${m[1]} ${m[3]}` : esc(String(t || "")); };
  function addLog(q, x) { const a = cfg(); a.log.push({t: stamp(), q, x}); if (a.log.length > 300) a.log.splice(0, a.log.length - 300); }
  const shown = (v) => v === "" || v === undefined || v === null ? "bo'sh" : typeof v === "number" ? fmtNum(v) : (displayMark(String(v)) || String(v));
  // arxivlangan chorakdagi o'zgarish arxiv tarixiga ham yoziladi
  function noteScore(c, s, k, old, nw) {
    const q = scoreQ(c, k); if (isGrp(c) || !entry(q)) return; touch(c, q);
    const w = (c.works || []).find((x) => x.id === k), what = w ? `${wTypeName(w)} ${fmt(w.date).slice(0, 5)}` : "chorak bahosi";
    addLog(q, `${label(c)} · ${s.name} · ${what}: ${shown(old)} → ${shown(nw)}`);
  }

  /* ───────── natijalar (arxivlangan paytdagi holat saqlanadi) ───────── */
  function stats(q) {
    const r = qRange(q); if (!r) return [];
    return D.classes.filter((c) => !isGrp(c) && c.students.length).map((c) => {
      const {rows} = reportRows(c, r[0], r[1], q), ql = qualityOf(rows);
      const n = rows.reduce((a, x) => a + x.n, 0), sum = rows.reduce((a, x) => a + (x.avg !== null ? x.avg * x.n : 0), 0), at = rows.filter((x) => x.att !== null);
      const set = c.students.filter((s) => isNum((s.scores || {})[`final:q${q}`])).length;
      return {cls: label(c), n: c.students.length, avg: n ? Math.round(100 * sum / n) / 100 : null, att: at.length ? Math.round(at.reduce((a, x) => a + x.att, 0) / at.length) : null,
        q: ql ? Math.round(ql.q) : null, u: ql ? Math.round(ql.u) : null, set};
    });
  }
  // o'zgargan sinflar (e.up) hozirgi holatdan, qolganlari arxivlangan paytdagidek
  function rows(q) {
    const e = entry(q); if (!e) return stats(q);
    if (!(e.up || []).length) return e.snap || [];
    const ch = new Map(stats(q).filter((x) => e.up.includes(x.cls)).map((x) => [x.cls, x]));
    const L = (e.snap || []).map((x) => { const y = ch.get(x.cls) || x; ch.delete(x.cls); return y; });
    return L.concat([...ch.values()]);
  }
  const miss = (q) => D.classes.reduce((a, c) => a + emkMiss(c, q), 0);   // eMaktab'dan olinmagan darslar
  const missTxt = (q) => { const k = miss(q); return k ? `${k} ta dars eMaktab'dan olinmagan` : ""; };
  function archive(q, by) {
    const a = cfg(), r = qRange(q); if (!r) return;
    a.q[q] = {r: r.slice(), at: stamp(), by, snap: stats(q)};
    a.off = a.off.filter((x) => x !== key(r));
    addLog(q, by === "auto" ? "Avtomatik arxivlandi (tuzatish muddati tugadi)" : "Qo'lda arxivlandi");
  }
  // har chizishda: muddati o'tgan chorak arxivlanadi, sanasi o'zgargan yozuv olib tashlanadi, ochiq muddat tugagan bo'lsa — qulf
  function tick() {
    if (typeof D === "undefined" || !D || !D.web) return;
    const t = todayIso(); let ch = false; const done = [];
    for (let q = 1; q <= 4; q++) { const e = entry(q); if (!e) continue;
      if (Array.isArray(e.op)) { const was = new Map(e.op.map((x) => [x.cls, JSON.stringify(x)])); e.up = [...new Set([...(e.up || []), ...stats(q).filter((x) => was.get(x.cls) !== JSON.stringify(x)).map((x) => x.cls)])]; delete e.op; ch = true; }   // v297 dagi «vaqtincha ochish»dan qolgan
      if ((e.up || []).length) { e.snap = rows(q); delete e.up; ch = true; } }
    const a0 = raw();
    for (let q = 1; q <= 4; q++) {
      const r = qRange(q), e = a0 && a0.q && a0.q[q];
      if (e && (!r || !Array.isArray(e.r) || key(e.r) !== key(r))) { delete a0.q[q]; addLog(q, "Chorak sanalari o'zgardi: eski arxiv bekor bo'ldi"); ch = true; }
      if (!r || entry(q) || !autoOn() || r[1] >= t || t < due(q) || (a0 && Array.isArray(a0.off) && a0.off.includes(key(r)))) continue;
      if (!D.classes.some((c) => !isGrp(c))) continue;
      archive(q, "auto"); done.push(q); ch = true;
    }
    if (ch) save();
    if (done.length) setTimeout(() => toast(`🗄 ${done.join(", ")}-chorak arxivlandi, natijasi saqlandi`, ["Arxiv", () => go2()]), 300);
  }

  /* ───────── «Bugun»: chorak tugadi, arxivlashdan oldin tekshiring ───────── */
  function pending() {
    const t = todayIso(), a = raw();
    if (!autoOn()) return null;
    for (let q = 4; q >= 1; q--) { const r = qRange(q); if (r && r[1] < t && !entry(q) && t < due(q) && !(a && (a.off || []).includes(key(r)))) return q; }
    return null;
  }
  function gaps(q) {
    const works = worksInQuarter;
    return D.classes.map((c, ci) => ({c, ci})).filter(({c}) => !isGrp(c) && c.students.length).map(({c, ci}) => {
      const ws = works(c, q), noF = c.students.filter((s) => !isNum((s.scores || {})[`final:q${q}`])).length;
      const noS = ws.length ? c.students.filter((s) => ws.some((w) => (s.scores || {})[w.id] === undefined || (s.scores || {})[w.id] === "")).length : 0;
      return {c, ci, noF, noS};
    });
  }
  /* kamchiligi bor sinflar: kompyuterda jadval, telefonda kartochkalar (arxiv-tekshir.css) — «qo'yilgan / jami» va chiziq
     (Akmal tasdiqlagan maket, 2026-11-06: oldingi «32 o'quvchida chorak bahosi yo'q · …» qatori o'qishga noqulay edi) */
  function meter(miss, n, cap) {
    const has = n - miss, pct = n ? Math.round((has / n) * 100) : 0, cls = !miss ? "ok" : has * 2 < n ? "bad" : "";
    return `<div class="ax-m2 ${cls}">${cap ? `<small>${cap}</small>` : ""}<span>${miss ? `${has} <em>/ ${n}</em>` : "✓ hammasi"}</span><div class="ax-mb"><i style="width:${pct}%"></i></div></div>`;
  }
  function chkList(bad, q) {
    const btn = (g) => `<button class="btn btn-sm${g.noF ? " btn-primary" : ""}" data-axfix="${g.ci}|${q}">${g.noF ? "Qo'yish" : "Kiritish"}</button>`;
    const n = (g) => g.c.students.length;
    return `<table class="ax-ctbl"><thead><tr><th>Sinf</th><th>Chorak bahosi</th><th>BSB/CHSB ballari</th><th></th></tr></thead><tbody>
      ${bad.map((g) => `<tr><td class="ax-cn"><b>${esc(label(g.c))}</b><small>${n(g)} o'quvchi</small></td><td>${meter(g.noF, n(g))}</td><td>${meter(g.noS, n(g))}</td><td class="ax-ca">${btn(g)}</td></tr>`).join("")}</tbody></table>
      <div class="ax-cpl">${bad.map((g) => `<div class="ax-cp"><div class="ax-cph"><b>${esc(label(g.c))}</b><small>${n(g)} o'q.</small>${btn(g)}</div>
        <div class="ax-cpg">${meter(g.noF, n(g), "Chorak bahosi")}${meter(g.noS, n(g), "BSB/CHSB")}</div></div>`).join("")}</div>`;
  }
  function todayCard(tel) {
    const q = pending(); if (!q) return "";
    const r = qRange(q), left = days(todayIso(), due(q)), G = gaps(q), bad = G.filter((g) => g.noF || g.noS), ok = G.filter((g) => !g.noF && !g.noS);
    return `<section class="card ax-today"><div class="ax-ban ax-w"><span class="ax-ic">🗓</span><div class="ax-tx"><b>${q}-chorak ${fmt(r[1]).slice(0, 5)} da tugadi</b>
        <small>${fmt(due(q)).slice(0, 5)} kuni avtomatik arxivlanadi: natijasi saqlanadi, yangi chorak noldan boshlanadi.${missTxt(q) ? ` <b class="ax-ms">${missTxt(q)}, avval yangilang.</b>` : ""}</small>
        <div class="ax-acts"><button class="btn btn-sm btn-primary" data-axnow="${q}">🗄 Hozir arxivlash</button><button class="btn btn-sm" data-axpage="${q}">Batafsil</button></div></div>
        <div class="ax-cd"><b>${left}</b><small>kun</small></div></div>
      <div class="ax-chk"><div class="ax-chh"><b>Arxivlashdan oldin tekshiring</b>${bad.length ? `<span class="ax-chip warn">${bad.length} ta sinfda kamchilik</span>` : `<span class="ax-chip ok">✓ Tayyor</span>`}</div>
        ${bad.length ? chkList(bad, q) : ""}
        ${ok.length ? `<div class="ax-okl">✓ ${ok.map((g) => esc(label(g.c))).join(", ")}: hammasi qo'yilgan</div>` : ""}
        ${bad.length ? `<div class="ax-leg">Raqam: qo'yilganlar / jami o'quvchi. Qizil: yarmidan kami qo'yilgan.</div>` : ""}
      </div></section>`;
  }

  /* ───────── «Choraklar arxivi» sahifasi ───────── */
  const phone = () => matchMedia("(max-width:820px)").matches;
  function status(q) {
    const r = qRange(q), t = todayIso(), a = raw();
    if (!r) return ["none", "Belgilanmagan", "mut"];
    if (entry(q)) return ["arc", "🗄 Arxiv", "arc"];
    if (r[0] <= t && t <= r[1]) return ["now", "Joriy", "acc"];
    if (r[1] < t) return autoOn() && !(a && (a.off || []).includes(key(r))) && t < due(q) ? ["wait", `${days(t, due(q))} kundan keyin arxiv`, "warn"] : ["ended", "Arxivlanmagan", "warn"];
    return r[0] === iso(addDays(pdate(t), 1)) ? ["next", "Ertaga", "acc"] : ["fut", "Keyin", "mut"];
  }
  function pct(r) { if (!r) return 0; const t = todayIso(); if (t < r[0]) return 0; if (t > r[1]) return 100; return Math.round(100 * days(r[0], t) / Math.max(1, days(r[0], r[1]))); }
  const n1 = (v) => v === null || v === undefined ? "—" : String(v).replace(".", ",");
  const pc = (v) => v === null || v === undefined ? "—" : v + "%";
  function summary(L, q, tel) {
    if (!L.length) return `<div class="card ax-pad muted">Sinflar yo'q.</div>`;
    const chip = (x) => x.set >= x.n ? `<span class="ax-chip ok">✓ ${x.set}/${x.n}</span>` : `<span class="ax-chip warn">${x.set}/${x.n}</span>`;
    if (tel) return `<div class="card ax-list">${L.map((x) => `<div class="ax-crow"><div class="ax-ct2"><b>${esc(x.cls)}</b>${chip(x)}</div><div class="ax-m"><span>O'rtacha <b>${n1(x.avg)}</b></span><span>Sifat <b>${pc(x.q)}</b></span><span>O'zl. <b>${pc(x.u)}</b></span><span>Dav. <b>${pc(x.att)}</b></span></div></div>`).join("")}</div>`;
    return `<div class="card ax-tw"><table class="ax-tbl"><thead><tr><th>Sinf</th><th>O'quvchi</th><th>O'rtacha</th><th>Sifat</th><th>O'zlashtirish</th><th>Davomat</th><th>Chorak baholari</th></tr></thead><tbody>
      ${L.map((x) => `<tr><td><b>${esc(x.cls)}</b></td><td>${x.n}</td><td>${n1(x.avg)}</td><td>${pc(x.q)}</td><td>${pc(x.u)}</td><td>${pc(x.att)}</td><td>${chip(x)}</td></tr>`).join("")}</tbody></table></div>`;
  }
  function page(m) {
    tick();
    const a = cfg(), tel = phone(), t = todayIso();
    const cur = [1, 2, 3, 4].includes(S.axq) ? S.axq : ([4, 3, 2, 1].find((q) => entry(q)) || quarterOf(t) || [1, 2, 3, 4].find(qRange) || 1);
    S.axq = cur;
    const qb = [1, 2, 3, 4].map((q) => { const r = qRange(q), [k, txt, cls] = status(q);
      return `<button class="ax-qb ${q === cur ? "on" : ""} ${k === "arc" ? "done" : ""}" data-axq="${q}" aria-pressed="${q === cur}"><b>${q}-chorak</b><small>${r ? `${fmt(r[0]).slice(0, 5)} – ${fmt(r[1]).slice(0, 5)}` : "sanasi yo'q"}</small><span class="ax-chip ${cls}">${txt}</span><span class="ax-bar"><i style="width:${pct(r)}%"></i></span></button>`; }).join("");
    const r = qRange(cur), e = entry(cur), [k] = status(cur);
    const logs = a.log.filter((x) => x.q === cur);
    const logCard = `<section class="card ax-pad ax-log"><h2>Arxiv tarixi</h2>${logs.length ? `<div class="ax-ll">${logs.slice(-40).map((x) => `<div><time>${shortT(x.t)}</time><span>${esc(String(x.x || ""))}</span></div>`).join("")}</div>` : `<p class="muted ax-sm">Hali yozuv yo'q.</p>`}
      ${e ? `<button class="btn btn-link ax-unarc" data-axoff="${cur}">Arxivdan chiqarish…</button>` : ""}</section>`;
    let top, body = "";
    if (!r) top = `<div class="card ax-pad muted">${cur}-chorak sanalari belgilanmagan. «Sozlamalar → Dars kunlari va choraklar»da kiriting.</div>`;
    else if (e) {
      const L = rows(cur), noF = L.filter((x) => x.set < x.n), mt = missTxt(cur);
      top = `<div class="ax-ban"><span class="ax-ic">🗄</span><div class="ax-tx"><b>${cur}-chorak · ${shortT(e.at).slice(0, 5)} da arxivlangan</b>
        <small>Natijalar saqlangan. Baho yoki ballni tuzatsangiz, shu yerda ham yangilanadi.${mt ? ` <b class="ax-ms">${mt}, yangilang.</b>` : ""}${noF.length ? ` ${noF.map((x) => `${esc(x.cls)} da ${x.n - x.set} ta`).join(", ")} chorak bahosi qo'yilmay qolgan.` : ""}</small></div></div>`;
      body = summary(L, cur, tel) + `<div class="ax-row">
        <button class="btn" data-axj="${cur}">📖 Jurnalda ko'rish</button><button class="btn" data-axpdf="${cur}">✈ PDF → Telegram</button><button class="btn" data-axjson>💾 Zaxira nusxa</button>
        ${mt ? `<button class="btn btn-primary" data-ekgo>🔄 eMaktab'dan yangilash</button>` : ""}</div>`;
    } else {
      const txt = {now: `${fmt(r[1])} da tugaydi. ${autoOn() ? `${a.grace ? `${a.grace} kunlik tuzatish muddatidan keyin (${fmt(due(cur))})` : `Ertasi kuni (${fmt(due(cur))})`} avtomatik arxivlanadi.` : "Avtomatik arxivlash o'chiq."}`,
        wait: `${fmt(r[1])} da tugadi. ${fmt(due(cur))} kuni avtomatik arxivlanadi — kamchiliklarni hozir to'g'rilang.`, ended: `${fmt(r[1])} da tugagan, lekin arxivlanmagan.`,
        next: `${fmt(r[0])} da boshlanadi.`, fut: `${fmt(r[0])} da boshlanadi.`}[k] || "";
      top = `<div class="card ax-pad"><b>${cur}-chorak</b><p class="muted ax-sm" style="margin:6px 0 0">${txt}${(k === "wait" || k === "ended") && missTxt(cur) ? ` <b class="ax-ms">${missTxt(cur)}, avval yangilang.</b>` : ""}</p>${k === "wait" || k === "ended" ? `<div class="ax-row" style="margin-top:10px"><button class="btn btn-primary" data-axnow="${cur}">🗄 Hozir arxivlash</button></div>` : ""}</div>`;
      if (k === "wait" || k === "ended" || k === "now") body = `<h2 class="ax-h2">${k === "now" ? "Hozirgi holat" : "Natijalar (hozirgi)"}</h2>` + summary(stats(cur), cur, tel);
    }
    const yr = (() => { const r1 = qRange(1) || qRange(2), y = r1 ? +r1[0].slice(0, 4) : null; return y ? `${y}–${y + 1} o'quv yili · ` : ""; })();
    m.innerHTML = `<div class="ax">
      <div class="ax-hd"><div class="ax-hdt"><h1>Choraklar arxivi</h1><span class="muted">${yr}${D.classes.filter((c) => !isGrp(c)).length} sinf</span></div><button class="btn" data-axset>⚙ Sozlash</button></div>
      <div class="ax-qline">${qb}</div>${top}
      ${tel ? body + logCard : `<div class="ax-grid"><div class="ax-col">${body || ""}</div>${logCard}</div>`}</div>`;
    EMK1.bind(m);
  }
  function go2(q) { if (q) S.axq = +q; S.axBack = S.page === "archive" ? S.axBack : S.page; go("archive"); }

  /* ───────── PDF ───────── */
  function pdfHtml(q) {
    const e = entry(q), r = qRange(q), L = rows(q), td = "padding:7px 9px;border-bottom:1px solid #e3e7ee;text-align:right";
    return `<div class="bx-pg"><div style="font-size:18pt;font-weight:800;margin-bottom:4px">${q}-chorak natijalari</div>
      <div style="color:#667085;margin-bottom:16px">${fmt(r[0])} – ${fmt(r[1])}${e ? ` · ${shortT(e.at)} da arxivlangan` : ""}</div>
      <table style="width:100%;border-collapse:collapse;font-size:10.5pt"><tr>${["Sinf", "O'quvchi", "O'rtacha", "Sifat", "O'zlashtirish", "Davomat", "Chorak baholari"].map((x, i) => `<th style="${td};font-weight:700;color:#667085;${i ? "" : "text-align:left"}">${x}</th>`).join("")}</tr>
      ${L.map((x) => `<tr><td style="${td};text-align:left;font-weight:700">${esc(x.cls)}</td><td style="${td}">${x.n}</td><td style="${td}">${n1(x.avg)}</td><td style="${td}">${pc(x.q)}</td><td style="${td}">${pc(x.u)}</td><td style="${td}">${pc(x.att)}</td><td style="${td}">${x.set}/${x.n}</td></tr>`).join("")}</table>
      <div style="margin-top:14px;color:#667085;font-size:9pt">Sifat — chorak bahosi 4 va 5 olganlar ulushi. O'zlashtirish — o'rtacha natija (to'plangan ball ÷ 100). Yo'qlama jurnali.</div></div>`;
  }

  /* ───────── tugmalar (hamma sahifalar uchun bitta tinglovchi) ───────── */
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-axpage],[data-axnow],[data-axfix],[data-axq],[data-axj],[data-axpdf],[data-axjson],[data-axoff],[data-axset],[data-axback],[data-axsw],[data-axgr]");
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.axpage !== undefined) return go2(d.axpage);
    if (d.axq) { S.axq = +d.axq; return render(); }
    if (d.axnow) {
      const q = +d.axnow;
      if (!await confirmBox(`${q}-chorakni arxivlash`, `${missTxt(q) ? `Diqqat: ${missTxt(q)}. ` : ""}${q}-chorak hozir arxivlanadi va natijasi saqlanadi. Baholarni keyin ham tuzatish mumkin.`, "Arxivlash")) return;
      archive(q, "hand"); save(); render(); toast(`🗄 ${q}-chorak arxivlandi`); return;
    }
    if (d.axfix) { const [ci, q] = d.axfix.split("|").map(Number); S.ci = ci; S.jpage = "year"; YIL.quarter(); S.sq = q; return go("journal"); }
    if (d.axj) { const q = +d.axj, r = qRange(q); if (!r) return; const ci = D.classes.findIndex((c) => !isGrp(c)); if (ci < 0) return; if (isGrp(D.classes[S.ci])) S.ci = ci;
      S.jpage = "j"; V.mode = feat("vquarter") ? "quarter" : "month"; V.anchor = r[1]; return go("journal"); }
    if (d.axpdf) { const q = +d.axpdf; if (!qRange(q)) return; return PTG.run(() => PTG.pagesPdf([pdfHtml(q)], false), `${q}-chorak natijalari`, `🗄 ${q}-chorak natijalari (arxiv)`, b).then((ok) => { if (ok) PTG.markQ(q); }); }
    if (d.axjson !== undefined) return exportJson();
    if (d.axoff) {
      const q = +d.axoff, r = qRange(q);
      if (!await confirmBox("Arxivdan chiqarish", `${q}-chorakning saqlangan natijasi o'chadi (baholar qoladi) va u o'zi qayta arxivlanmaydi. KTR o'zgarsa, shu chorak mavzulari ham qayta taqsimlanadi. Keyin «Hozir arxivlash» bilan qayta arxivlash mumkin.`, "Arxivdan chiqarish")) return;
      const a = cfg(); delete a.q[q]; if (r && !a.off.includes(key(r))) a.off.push(key(r));
      addLog(q, "Arxivdan chiqarildi"); save(); render(); toast(`${q}-chorak arxivdan chiqarildi`); return;
    }
    if (d.axset !== undefined) { S.page = "settings"; S.sel = null; return SZL.goTo(1, "arx"); }
    if (d.axback !== undefined) return go(S.axBack && S.axBack !== "archive" ? S.axBack : "today");
    if (d.axsw) {
      const a = cfg(), k = d.axsw;
      if (k === "auto" && a.auto && !await confirmBox("Avtomatik arxivlash", "O'chirilsa, tugagan choraklar o'zi arxivlanmaydi (arxivdagilari qoladi). O'chirilsinmi?", "O'chirish")) return;
      a[k] = !a[k]; save(); return render();
    }
    if (d.axgr !== undefined) { cfg().grace = GRACE[+d.axgr] ?? 3; save(); tick(); return render(); }
  });

  return {cfg, tick, entry, missTxt, pending, gaps, closed, dateClosed, scoreQ, touch, noteScore, todayCard, page, due, status, GRACE, go: go2};
})();
