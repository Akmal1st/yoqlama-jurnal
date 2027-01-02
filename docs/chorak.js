/* Jurnal → «Chorak» (Akmal, 2027-01-02: «Kundalik» va «Umumiy» o'rniga bitta bo'lim; «bahoni o'zgartirish emas, faqat ko'rsatsin»).
   Bir o'quvchi — bir qator: kundalik baholar chizig'i, davomat, BSB/CHSB/Loyiha ballari, FB, jami, keyingi baho va chorak bahosi.
   Bu sahifada hech narsa o'zgartirilmaydi: ball — «Summativ tahlili»da, chorak bahosi — «Yillik»da, kunlik jadval — «Kunlar» tugmasida
   (S.jpage "j": Kun / Hafta / Oy / Chorak). Asosiy skriptdan OLDIN ulanadi; hisob-kitob asosiy skriptdagi quarterResult, reportRows, goalBest bilan. */
const CHK = (() => {
  const bi = (n) => `<i class="bi bi-${n}" aria-hidden="true"></i>`, dm = (d) => fmt(d).slice(0, 5);
  let F = "all", so = 0, key = "", jf = "all";
  const serious = (w) => !w.startsWith("baholar soni");
  const finOf = (s, q) => { const v = +((s.scores || {})[`final:q${q}`] ?? ""); return v >= 2 && v <= 5 ? v : null; };
  // chorak davri: kelajak darslar hisobga olinmaydi
  const span = (q) => { const r = qRange(q), t = todayIso(); return [r[0], r[1] < t ? r[1] : t]; };

  // «E'tibor kerak» davri — ko'rilayotgan kunning choragi (boshqa chorak aralashmasin); ta'tilda — joriy davr
  function period(d) { const q = quarterOf(d); if (!q) return periodNow(); const [lo, hi] = span(q); return lo <= hi ? [lo, hi, q] : periodNow(); }

  function data(c, q) {
    const works = worksInQuarter(c, q), t = todayIso(), r = qRange(q), [lo, hi] = span(q);
    const L = c.dates.filter((d) => r[0] <= d && d <= r[1] && !isNoLesson(c, d));
    const rep = lo <= hi ? reportRows(c, lo, hi, q).rows : null, lock = ARX.closed(q);
    const R = c.students.map((s, i) => {
      const x = quarterResult(c, s, q, works), f = finOf(s, q), rr = rep && rep[i];
      const miss = works.filter((w) => w.date <= t && !isNum((s.scores || {})[w.id]));
      const need = x.complete && x.grade < 5 ? Math.round((GOAL_T[x.grade + 1] - x.total) * 10) / 10 : null;
      return {s, i, x, f, miss, need, att: rr ? rr.att : null, avg: rr ? rr.avg : null, why: rr && rr.why.some(serious) ? rr.why : []};
    });
    return {c, q, works, L, R, t, lock, end: r[1] < t, any: R.some((x) => x.x.grade)};
  }
  const FX = {all: () => true, rk: (x) => x.why.length, mi: (x) => x.miss.length, ng: (x) => !x.f, nr: (x) => x.need !== null && x.need <= 4, di: (x) => x.f && x.x.grade && x.f !== x.x.grade};
  const fits = (x) => F[0] === "g" ? (x.f || x.x.grade) === +F[1] : (FX[F] || FX.all)(x);
  const fbTxt = (x) => x.n_fb >= fbMin() ? String(x.fb) : `${x.n_fb}/${fbMin()}`;
  function nextTxt(A, x) {
    const nm = (w) => SMV.wname(A.c, w);
    if (x.miss.length) {   // ishda qatnashmagan — «Summativ tahlili»dagi belgi
      const off = x.miss.filter((w) => SMV.off(A.c, w, x.s)), no = x.miss.filter((w) => !off.includes(w));
      return [[off.length ? `${off.map(nm).join(", ")}: qatnashmadi` : "", no.length ? `${no.map(nm).join(", ")} yo'q` : ""].filter(Boolean).join("; ")];
    }
    if (x.need !== null) return [`«${x.x.grade + 1}» gacha ${fmtNum(x.need)} ball`];
    if (x.x.complete) return [x.x.n_fb < fbMin() ? `Kundalik baho ${fbTxt(x.x)}` : ""];
    if (A.lock || !A.works.length || !feat("goal")) return [""];
    const g = goalBest(A.c, x.s, A.q, A.works); if (!g) return [""];
    return [g.st === "ok" ? `«${g.t}» ta'minlangan` : g.st === "fb" ? `«${g.t}» uchun ${g.k} ta baho` : `«${g.t}» uchun ${fmtNum(g.st === "both" ? g.rem : g.need)} ball`, goalText(g, false)];
  }
  const gradeHtml = (x) => x.f ? `<b class="ck-g g${x.f}" title="Chorak bahosi">${x.f}</b>` : x.x.grade ? `<b class="ck-g v" title="Tavsiya, hali qo'yilmagan">${x.x.grade}</b>` : `<b class="ck-g z" title="Ballar to'liq emas">–</b>`;
  const sq = (s, d, t) => { const mk = d > t ? "" : s.marks[d] || "", col = markColors(mk); return `<i class="${d > t ? "f" : ""}" ${col ? `style="background:${col[0]}"` : ""}></i>`; };
  const scTxt = (v) => v === undefined || v === "" ? "–" : isNum(v) ? fmtNum(v) : String(v).toUpperCase();
  // uchala bo'limda bitta qator: chorak tanlash, bo'limning o'z tugmasi, qidiruv
  const qseg = (on, at, yil = "") => `<div class="seg ck-qs" role="group" aria-label="Davr">${[1, 2, 3, 4].map((k) => `<button type="button" class="${k === on ? "on" : ""}" ${at(k)} aria-pressed="${k === on}" aria-label="${k}-chorak${ARX.closed(k) ? ", arxivda" : ""}">${k}${k === on ? "-chorak" : ""}${ARX.closed(k) ? bi("archive") : ""}</button>`).join("")}${yil}</div>`;
  const bar = (c, seg, own = "", find = true) => `<div class="ck-bar">${seg}${own}<span class="sp"></span>${find ? srBtn(c) : ""}</div>`;
  // «⋯» menyusining boshidagi bo'lim: shu sahifaga tegishli amallar
  function menu(c) {
    if (S.jpage === "sm") return ["Summativ tahlili", SMO.menu()];
    if (S.jpage !== "ch" && S.jpage !== "year") return null;
    return [S.jpage === "ch" ? "Chorak" : "Yillik", [S.jpage === "year" && [`${c.has_exam ? "☑" : "☐"} Yil oxirida imtihon bor`, YIL.exam], ["🖨 Chop etish va yuborish (Hisobotlar)", () => { S.rep = {...S.rep, ci: S.ci, kind: "cls", per: "q" + curQuarter()}; go("reports"); }], ["❓ Baho qanday chiqadi", rule]]];
  }
  const chip = (k, l, n, cur) => n || cur === k ? `<button type="button" data-ckf="${k}" class="${cur === k ? "on" : ""}" aria-pressed="${cur === k}">${l} ${n}</button>` : "";

  function page(m) {
    const c = D.classes[S.ci], q = S.sq = curQuarter(), k2 = `${S.ci}|${q}`;
    if (key !== k2) { key = k2; F = "all"; so = 0; }
    const top = bar(c, qseg(q, (k) => `data-sq="${k}"`), qRange(q) ? `<button type="button" class="btn" data-ck="grid">${bi("table")} Kunlar</button>` : "");
    let body;
    if (!qRange(q)) body = `<div class="card muted">${q}-chorak sanalari belgilanmagan. «Sozlamalar → Dars kunlari va choraklar»da kiriting.</div>`;
    else {
      const A = data(c, q);
      body = !A.L.length && !A.works.length ? `<div class="card ck-emp"><b>${q}-chorakda hali dars ham, summativ ish ham yo'q</b></div>` : `${A.lock ? `<div class="ck-nt">${bi("archive")} ${q}-chorak tugagan, natijasi arxivda saqlangan</div>` : ""}${warn(A)}${sumCard(A)}${table(A)}`;
    }
    m.innerHTML = `<div class="vcol ck" style="gap:10px">${jHead(top)}${body}</div>`;
    bindJHead(m); bindSearch(m);
    m.querySelectorAll("[data-sq]").forEach((b) => b.onclick = () => { S.sq = +b.dataset.sq; render(); });
    m.querySelectorAll("[data-ckf]").forEach((b) => b.onclick = () => { F = F === b.dataset.ckf ? "all" : b.dataset.ckf; render(); });
    m.querySelectorAll("[data-ck]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); act(b.dataset.ck, b.dataset.v, c, q); });
    m.querySelectorAll("tr[data-q]").forEach((tr) => tr.onclick = () => sheet(c, q, +tr.dataset.ckr));
  }
  function act(a, v, c, q) {
    if (a === "grid") return grid(q);
    if (a === "rule") return rule();
    if (a === "sort") { so = v === "tot" ? (so + 1) % 3 : 0; return render(); }
    if (a === "work") return workSheet(c, c.works.find((w) => w.id === v));
    if (a === "year") { YIL.quarter(); S.jpage = "year"; render(); window.scrollTo(0, 0); }
  }
  // «Kunlar»: tanlangan chorakdagi (joriy bo'lsa — bugungi) oy jadvali
  function grid(q) {
    const r = qRange(q), t = todayIso(); S.jpage = "j"; S.sel = null; jf = "all";
    V.mode = feat("vmonth") ? "month" : feat("vquarter") ? "quarter" : "day"; V.anchor = r[1] < t ? r[1] : r[0] > t ? r[0] : t;
    render(); window.scrollTo(0, 0);
  }
  // ballar yig'indisi noto'g'ri bo'lsagina ogohlantiriladi: ortiqcha — darrov, kam — chorak tugagach
  function warn(A) {
    if (!A.works.length) return "";
    const sb = A.works.filter((w) => w.type !== "chsb").reduce((a, w) => a + +w.max, 0), sc = A.works.filter((w) => w.type === "chsb").reduce((a, w) => a + +w.max, 0);
    const [cp] = readiness(A.c, A.q);
    return cp.length && (A.end || sb > BSB_TOTAL || sc > CHSB_TOTAL) ? `<div class="card warnbox">⚠ ${cp.map(esc).join(" · ")}</div>` : "";
  }
  function sumCard(A) {
    const n = A.R.length, set = A.R.filter((x) => x.f).length, rd = A.R.filter((x) => !x.f && x.x.grade).length, cnt = (k) => A.R.filter((x) => (x.f || x.x.grade) === k).length, N = (k) => A.R.filter(FX[k]).length;
    const gb = [5, 4, 3, 2].filter(cnt).map((k) => `<button type="button" class="g${k} ${F === "g" + k ? "on" : ""}" style="flex:${cnt(k)}" data-ckf="g${k}" title="«${k}» baho: ${cnt(k)} ta">«${k}» ${cnt(k)}</button>`).join("");
    return `<section class="card ck-sm"><span class="ck-st"><b>${set}/${n}</b> chorak bahosi qo'yilgan</span>${gb ? `<div class="ck-gb" role="group" aria-label="Baholar">${gb}</div>` : ""}${rd ? `<button type="button" class="btn btn-primary ck-yr" data-ck="year" title="«Yillik» bo'limida qo'yiladi">Baho qo'yish: ${rd} ta ${bi("arrow-right")}</button>` : ""}
      <div class="ck-fl">${A.any || A.end || F === "ng" ? chip("ng", "Baho qo'yilmagan", n - set, F) : ""}${chip("mi", "Ball yetishmaydi", N("mi"), F)}${chip("di", "Tavsiyadan farqli", N("di"), F)}${chip("rk", "E'tibor kerak", N("rk"), F)}${chip("nr", "Oz qoldi", N("nr"), F)}${F !== "all" ? `<button type="button" data-ckf="all">${bi("x-lg")} Hammasi</button>` : ""}</div></section>`;
  }
  function table(A) {
    const R = A.R.filter(fits); if (!R.length) return `<div class="card ck-emp"><b>Bunday o'quvchi yo'q</b></div>`;
    if (so) R.sort((a, b) => (so === 1 ? b.x.total - a.x.total : a.x.total - b.x.total) || a.i - b.i);
    const W = A.works, L = A.L;
    const head = `<tr><th class="n">O'quvchi</th>${L.length ? `<th class="sr"><button type="button" data-ck="grid">Kundalik baholar<small>${dm(L[0])} – ${dm(L.at(-1))} ${bi("arrows-angle-expand")}</small></button></th>` : ""}<th class="at">Davomat</th>
      ${W.map((w) => `<th class="w"><button type="button" data-ck="work" data-v="${esc(w.id)}"><b class="t-${esc(w.type)}">${esc(SMV.wname(A.c, w))}</b><small>${dm(w.date)} /${fmtNum(w.max)}</small></button></th>`).join("")}
      <th class="fb"><button type="button" data-ck="rule"><b class="t-fb">FB</b><small>/${FB_TOTAL}</small></button></th><th class="nx">Keyingi baho</th><th class="tt"><button type="button" data-ck="sort" data-v="tot">Jami<small>${so === 1 ? "yuqoridan" : so === 2 ? "pastdan" : "/100"}</small></button></th><th class="gr">Baho<small>chorak</small></th></tr>`;
    const row = (x) => { const [nt, ti = ""] = nextTxt(A, x), s = x.s;
      return `<tr data-ckr="${x.i}" data-q="${esc(normName(s.name))}"><td class="n"><button type="button"><i class="no ${x.why.length ? "r" : ""}" ${x.why.length ? `title="${esc(x.why.join("; "))}"` : ""}>${x.i + 1}</i><span>${s.star ? "⭐ " : ""}${esc(s.name)}${F === "rk" ? `<small>${esc(x.why.join(", "))}</small>` : ""}</span></button></td>
        ${L.length ? `<td class="sr"><span class="ck-s" style="--k:${L.length}">${L.map((d) => sq(s, d, A.t)).join("")}</span></td>` : ""}<td class="at">${x.att !== null ? Math.round(x.att) + "%" : "–"}</td>
        ${W.map((w) => { const v = (s.scores || {})[w.id], no = !isNum(v) && w.date <= A.t; return `<td class="w ${no ? "mis" : ""}" data-l="${esc(SMV.wname(A.c, w))}">${esc(scTxt(v))}</td>`; }).join("")}
        <td class="fb ${x.x.n_fb < fbMin() ? "lo" : ""}" data-l="FB" title="${x.x.n_fb} ta kundalik baho">${fbTxt(x.x)}</td><td class="nx ${F === "nr" || F === "mi" ? "on" : ""}" title="${esc(ti)}">${esc(nt)}</td><td class="tt">${fmtNum(x.x.total)}</td><td class="gr">${gradeHtml(x)}</td></tr>`; };
    return `<div class="ck-tw"><table class="ck-t w${Math.min(W.length, 6)}"><thead>${head}</thead><tbody>${R.map(row).join("")}</tbody></table></div>`;
  }

  /* ── oynalar (faqat ko'rish) ── */
  const li = (k, v, d = "") => `<div class="ck-li" ${d}><span>${k}</span><b>${v}</b></div>`;
  const openDay = (d) => { S.jpage = "j"; V.mode = "day"; V.anchor = d; S.sel = null; render(); window.scrollTo(0, 0); };
  const sumBtn = (w) => `<button type="button" class="ck-li" data-w="${esc(w.id)}">`;
  function bindSheet(c, mm, close) {
    $(".card", mm).classList.add("ck-sh");
    $("[data-x]", mm).onclick = () => close();
    mm.querySelectorAll("[data-w]").forEach((b) => b.onclick = () => { close(); openAnalysis(D.classes.indexOf(c), b.dataset.w); });
    mm.querySelectorAll("[data-d]").forEach((b) => b.onclick = () => { close(); openDay(b.dataset.d); });
  }
  const ttl = (t, s) => `<div class="ck-ph"><h2>${esc(t)}<small>${s}</small></h2><button type="button" class="btn ck-ib" data-x aria-label="Yopish">${bi("x-lg")}</button></div>`;
  function sheet(c, q, i) {
    const A = data(c, q), x = A.R[i], s = x.s, [nt, ti] = nextTxt(A, x), past = A.L.filter((d) => d <= A.t);
    modal(`${ttl(s.name, `${q}-chorak`)}${x.why.length ? `<div class="ck-why">${esc(x.why.join(", "))}</div>` : ""}
      <div>${A.works.map((w) => `${sumBtn(w)}<span>${esc(SMV.wname(c, w))} · ${dm(w.date)}</span><b>${!isNum((s.scores || {})[w.id]) && SMV.off(c, w, s) ? "qatnashmadi" : esc(scTxt((s.scores || {})[w.id]))}${isNum((s.scores || {})[w.id]) ? ` / ${fmtNum(w.max)}` : ""} ${bi("chevron-right")}</b></button>`).join("")}
      ${li(`Kundalik (FB), ${x.x.n_fb} ta baho`, x.x.n_fb >= fbMin() ? `${x.x.fb} / ${FB_TOTAL}` : `kamida ${fbMin()} ta kerak`)}${li("Jami", `${fmtNum(x.x.total)} / 100`)}${nt ? li("Keyingi baho", esc(ti || nt)) : ""}${x.att !== null ? li("Davomat", Math.round(x.att) + "%") : ""}
      ${li(x.f ? "Chorak bahosi" : x.x.grade ? "Chorak bahosi (tavsiya, hali qo'yilmagan)" : "Chorak bahosi", gradeHtml(x))}</div>
      ${past.length ? `<div class="ck-hs">${past.map((d) => { const mk = s.marks[d] || "", col = markColors(mk); return `<button type="button" data-d="${d}" aria-label="${fmt(d)} kunini ochish"><b style="${col ? `background:${col[0]};color:${col[1]}` : ""}">${displayMark(mk) || "·"}</b><small>${dm(d)}</small></button>`; }).join("")}</div>` : ""}
      <button type="button" class="btn" data-cd>O'quvchi kartochkasi</button>`, (mm, close) => { bindSheet(c, mm, close); $("[data-cd]", mm).onclick = () => { close(); studentCard(D.classes.indexOf(c), s.name, "sum", q); }; });
  }
  function workSheet(c, w) {
    if (!w) return; const L = c.students.map((s) => (s.scores || {})[w.id]).filter(isNum), av = L.length ? L.reduce((a, b) => a + b, 0) / L.length : null;
    modal(`${ttl(SMV.wname(c, w), `${fmt(w.date)} · maksimal ${fmtNum(w.max)} ball`)}<div>${w.title ? li("Mavzu", esc(w.title)) : ""}${li("Ball qo'yilgan", `${L.length}/${c.students.length}`)}${av !== null ? li("O'rtacha", `${fmtNum(av)} (${Math.round(100 * av / w.max)}%)`) : ""}</div>
      <button type="button" class="btn btn-primary" data-w="${esc(w.id)}">Summativda ochish</button>`, (mm, close) => bindSheet(c, mm, close));
  }
  function rule() {
    modal(`${ttl("Baho qanday chiqadi", "")}<div>${li("BSB va Loyiha ishi", BSB_TOTAL)}${li("CHSB", CHSB_TOTAL)}${li(`FB: kundalik baholar o'rtachasi, kamida ${fbMin()} ta`, FB_TOTAL)}${[[5, "86–100"], [4, "66–85"], [3, "30–65"], [2, "0–29"]].map(([g, t]) => li(`<b class="ck-g g${g}">${g}</b>`, `${t} ball`)).join("")}${li(`<b class="ck-g v">4</b>`, "tavsiya, hali qo'yilmagan")}${S.jpage === "year" ? li("Yillik ball", "(BSB + CHSB) o'rtachasi + FB") + li("Yakuniy ball", "70% yillik + 30% imtihon") : ""}</div>
      <p class="muted" style="margin:0">Ball «Summativ tahlili»da, chorak bahosi «Yillik»da qo'yiladi.</p>`, (mm, close) => bindSheet(D.classes[S.ci], mm, close));
  }

  /* ── «Kunlar» uchun umumiy qismlar (asosiy skriptdagi pageJournal va pageDay) ── */
  const srBtn = (c) => c.students.length > 5 ? `${S.jqo ? `<input class="form-control" type="search" id="jq" placeholder="O'quvchi ismi" value="${esc(S.jq || "")}" aria-label="O'quvchini qidirish">` : ""}<button type="button" class="btn ck-ib" data-jqo aria-label="O'quvchini qidirish" title="O'quvchini qidirish" aria-pressed="${!!S.jqo}">${bi("search")}</button>` : "";
  function bindSearch(m) {
    const b = $("[data-jqo]", m); if (b) b.onclick = () => { S.jqo = !S.jqo; if (!S.jqo) S.jq = ""; render(); const i = $("#jq"); if (i) i.focus(); };
    const i = $("#jq", m); if (i) i.oninput = () => { S.jq = i.value; jFilter(m); }; jFilter(m);
  }
  function nav(c, extra = "") {
    return `<div class="ck-bar ck-days"><button type="button" class="btn ck-bk" data-jp="ch" aria-label="Chorak jadvaliga qaytish">${bi("arrow-left")}<span> Orqaga</span></button><div class="seg ck-md" role="group" aria-label="Davr">${viewModes().map(([k, n]) => `<button type="button" class="${V.mode === k ? "on" : ""}" data-mode="${k}">${n}</button>`).join("")}</div>${perNav()}<span class="sp"></span>${srBtn(c)}${extra}</div>`;
  }
  // davr xulosasi va filtr; jdFilter — «E'tibor kerak» / «Kelmagan, kech» / «Bahosiz»
  function daySum(c, o) {
    if (o.on === false) return "";
    if (!["all", ...Object.keys(o.f)].includes(jf)) jf = "all";
    return `<section class="card ck-sm">${o.st.map(([v, l]) => `<span class="ck-st"><b>${v}</b> ${l}</span>`).join("")}<div class="ck-fl">${Object.entries(o.f).map(([k, [l, S0]]) => chip(k, l, S0.size, jf)).join("")}${jf !== "all" ? `<button type="button" data-ckf="all">${bi("x-lg")} Hammasi</button>` : ""}</div></section>`;
  }
  const keep = (o) => { const s = jf !== "all" && o.f[jf] ? o.f[jf][1] : null; return (i) => !s || s.has(i); };
  const bindSum = (m) => m.querySelectorAll("[data-ckf]").forEach((b) => b.onclick = () => { jf = jf === b.dataset.ckf ? "all" : b.dataset.ckf; render(); });
  // jadvaldagi katak: belgi, mavzu va «Shu kunni ochish»
  function cell(c, i, d) {
    const s = c.students[i], mk = s.marks[d] || "", gs = gradesOf(mk), a = attPart(mk), sw = sumOn(c, d), l = c.lessons[d] || {}, nm = (DAY_ATT.find(([k]) => k === a) || [])[1];
    const v = isNoLesson(c, d) ? "dars yo'q" : d > todayIso() ? "dars hali bo'lmagan" : [gs.length ? `${gs.join(" va ")} baho` : "", a && nm ? nm.replace(/ \(.*/, "") : lateOf(mk) ? "kech qoldi" : ""].filter(Boolean).join(", ") || (!emkKnown(c, d) ? "hali eMaktab'dan olinmagan" : "keldi, baho yo'q");
    modal(`${ttl(s.name, `${fmt(d)}, ${WD_FULL[pyWd(d)]}`)}<div>${li("Belgi", esc(v))}${sw ? li("Kun", esc(SMV.wname(c, sw))) : ""}${li("Mavzu", esc(l.topic || "–"))}</div>
      <div class="ck-pa"><button type="button" class="btn" data-cd>O'quvchi</button><button type="button" class="btn btn-primary" data-d="${d}">Shu kunni ochish</button></div>`, (mm, close) => { bindSheet(c, mm, close); $("[data-cd]", mm).onclick = () => { close(); studentCard(D.classes.indexOf(c), s.name); }; });
  }
  return {page, bar, qseg, menu, warn, period, rule, grid, nav, bindSearch, daySum, keep, bindSum, cell, openDay, data};
})();
