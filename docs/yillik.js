/* Jurnal → «Yillik» (Akmal tasdiqlagan maket, 2027-01-02): chorak (1–4) yoki «Yil» tanlanadi, har o'quvchi — bitta qator.
   Chorak: jami ball (BSB · CHSB · FB) yonida 5/4/3/2 — kompyuterda qatorning o'zida, telefonda qator bosilsa pastki panelda
   (baho qo'yilgach keyingi bahosiz o'quvchiga o'tadi). «Yil»: to'rt chorak, yillik va (imtihon bo'lsa) yakuniy baho.
   Punktir — tavsiya, hali qo'yilmagan. Chorak S.sq da (jurnalning boshqa bo'limlari bilan bitta). Asosiy skriptdan OLDIN ulanadi. */
const YIL = (() => {
  const bi = (n) => `<i class="bi bi-${n}" aria-hidden="true"></i>`, mq = typeof matchMedia === "function" ? matchMedia("(max-width:820px)") : null, tel = () => !!mq && mq.matches;
  let yr = false, key = "", F = "", qs = "", so = false, p = null, pk = null, menu = false, root = null;
  const C = () => D.classes[S.ci], started = (q) => !!qRange(q) && qRange(q)[0] <= todayIso();
  const K = () => yr ? (C().has_exam ? "final:f" : "final:y") : `final:q${curQuarter()}`;   // asosiy baho kaliti
  const val = (s, k) => { const v = +((s.scores || {})[k] ?? ""); return v >= 2 && v <= 5 ? v : 0; };

  function data() {
    const c = C(), q = curQuarter(), t = todayIso(), W = [1, 2, 3, 4].map((k) => qRange(k) ? worksInQuarter(c, k) : []);
    const R = c.students.map((s, i) => {
      if (yr) { const y = yearResult(c, s); return {s, i, y, rec: {"final:y": y.year_grade || 0, "final:f": y.final_grade || 0}, qr: y.q.map((r) => (r && r.grade) || 0), miss: []}; }
      const x = quarterResult(c, s, q, W[q - 1]);
      return {s, i, x, rec: {[`final:q${q}`]: x.grade || 0}, miss: W[q - 1].filter((w) => w.date <= t && !isNum((s.scores || {})[w.id]))};
    });
    return {c, q, k: K(), R, works: W[q - 1], lock: !yr && ARX.lockedQ(q), end: !!qRange(q) && qRange(q)[1] < t};
  }
  const FX = {no: (A, x) => !val(x.s, A.k), lo: (A, x) => yr ? !x.y.ready : x.miss.length > 0, df: (A, x) => { const v = val(x.s, A.k), r = x.rec[A.k]; return !!v && !!r && v !== r; }};
  const fits = (A, x) => (!F || (FX[F] ? FX[F](A, x) : (val(x.s, A.k) || x.rec[A.k]) === +F)) && (!qs || normName(x.s.name).includes(normName(qs)));
  const keysOf = (A) => yr && A.c.has_exam ? ["final:y", "final:f"] : [A.k];
  const ready = (A, x) => keysOf(A).filter((k) => x.rec[k] && ((x.s.scores || {})[k] ?? "") === "");   // tavsiya bor, baho yo'q

  const chip = (g, r) => g ? `<b class="ck-g g${g}">${g}</b>` : r ? `<b class="ck-g v" title="Tavsiya, hali qo'yilmagan">${r}</b>` : `<b class="ck-g z">–</b>`;
  const nmH = (s) => `${s.star ? "⭐ " : ""}${esc(s.name)}`, no = (x) => `<i class="yl-no">${x.i + 1}</i>`;
  const sum3 = (x) => `BSB ${fmtNum(x.bsb)} · CHSB ${fmtNum(x.chsb)} · FB ${x.n_fb >= fbMin() ? x.fb : "–"}`;
  const missT = (A, x) => x.miss.map((w) => `${SMV.wname(A.c, w)} ${SMV.off(A.c, w, x.s) ? "qatnashmadi" : "yo'q"}`).join(", ");
  const parts = (A, x) => x.miss.length ? `<small class="bad">${esc(missT(A, x))}</small>` : `<small>${sum3(x.x)}</small>`;
  const cur = (x) => p === x.i ? "cur" : "";
  const four = (attr, v, r, off) => [5, 4, 3, 2].map((g) => `<button type="button" class="${v === g ? `on g${g}` : !v && r === g ? "rc" : ""}" ${attr(g)} aria-label="${g}${!v && r === g ? ", tavsiya" : ""}" aria-pressed="${v === g}" ${off ? "disabled" : ""}>${g}</button>`).join("");
  const exIn = (x) => `<input class="yl-ex" data-ex="${x.i}" value="${esc(fmtNum((x.s.scores || {}).exam ?? ""))}" inputmode="decimal" autocomplete="off" aria-label="${esc(x.s.name)}: imtihon bali">`;

  function rows(A) {
    const L = A.R.filter((x) => fits(A, x)), ph = tel(), ex = A.c.has_exam;
    if (!L.length) return `<div class="card ck-emp"><b>Bunday o'quvchi yo'q</b></div>`;
    if (!yr) return `<div class="yl-cd yl-ls">${L.map((x) => {
      const v = val(x.s, A.k), r = x.rec[A.k], t = `<span class="yl-tt ${x.x.complete ? "" : "z"}">${fmtNum(x.x.total)}</span>`, n = `${no(x)}<span class="yl-nm"><span>${nmH(x.s)}</span>${parts(A, x)}</span>${t}`;
      return ph ? `<button type="button" class="yl-w ${cur(x)}" data-p="${x.i}" ${A.lock ? "disabled" : ""}>${n}${chip(v, r)}</button>`
        : `<div class="yl-w" data-r="${x.i}">${n}<span class="yl-gs" role="group" aria-label="${esc(x.s.name)}: chorak bahosi">${four((g) => `data-g="${x.i}|${g}"`, v, r, A.lock)}</span></div>`;
    }).join("")}</div>`;
    const q4 = (x, k) => [val(x.s, `final:q${k}`), x.qr[k - 1]], ball = (v) => v === null || v === undefined ? "" : fmtNum(v);
    if (ph) return `<div class="yl-cd">${L.map((x) => { const tx = (l, g, r) => `<span>${l} ${g ? `<b>${g}</b>` : r ? `<i>${r}</i>` : "–"}</span>`, e = (x.s.scores || {}).exam;
      return `<button type="button" class="yl-y ${cur(x)}" data-p="${x.i}">${no(x)}<span class="yl-nm">${nmH(x.s)}</span><span class="yl-yr">${x.y.ready ? `<b>${ball(ex && x.y.final !== null ? x.y.final : x.y.year)}</b>` : ""}${chip(val(x.s, A.k), x.rec[A.k])}</span>
        <span class="yl-q">${[1, 2, 3, 4].map((k) => tx(`${k}-ch.`, ...q4(x, k))).join("")}${ex ? `${tx("Yillik", val(x.s, "final:y"), x.rec["final:y"])}<span>Imtihon ${isNum(e) ? `<b>${fmtNum(e)}</b>` : "–"}</span>` : ""}</span></button>`; }).join("")}</div>`;
    const pick = (x, k) => `<button type="button" data-p="${x.i}" data-k="${k}" aria-label="${esc(x.s.name)}: ${k === "final:y" ? "yillik" : "yakuniy"} bahoni tanlash">${chip(val(x.s, k), x.rec[k])}</button>`;
    return `<div class="yl-cd"><table class="yl-t"><thead><tr><th class="n">O'quvchi</th>${[1, 2, 3, 4].map((k) => `<th>${k}-ch.</th>`).join("")}<th>Yillik ball</th><th>Yillik baho</th>${ex ? `<th>Imtihon<small>/100</small></th><th class="z">Yakuniy</th>` : ""}</tr></thead><tbody>${L.map((x) => `<tr class="${cur(x)}" data-r="${x.i}"><td class="n"><div>${no(x)}<span>${nmH(x.s)}</span></div></td>${[1, 2, 3, 4].map((k) => `<td>${chip(...q4(x, k))}</td>`).join("")}<td><b>${x.y.ready ? ball(x.y.year) : "–"}</b></td><td>${pick(x, "final:y")}</td>${ex ? `<td>${exIn(x)}</td><td class="z"><span class="yl-z"><b>${ball(x.y.final)}</b>${pick(x, "final:f")}</span></td>` : ""}</tr>`).join("")}</tbody></table></div>`;
  }

  /* baho paneli va «⋯» */
  function panel(A) {
    const li = (k, v) => `<div class="yl-li"><span>${k}</span><b>${v}</b></div>`, ex = A.c.has_exam;
    if (menu) return `<div class="yl-p" role="dialog" aria-label="Yillik"><div class="yl-ph"><h3 class="l">Yillik</h3><button type="button" class="btn ck-ib" data-x aria-label="Yopish">${bi("x-lg")}</button></div>
      <button type="button" class="yl-it" data-hx role="checkbox" aria-checked="${!!ex}">${bi(ex ? "check-square-fill" : "square")} Yil oxirida imtihon bor</button>
      <button type="button" class="yl-it" data-undo ${UNDO.length ? "" : "disabled"}>${bi("arrow-counterclockwise")} Oxirgi o'zgarishni qaytarish</button>
      <div class="yl-fm">${li("Chorak bali", `BSB ${BSB_TOTAL} + CHSB ${CHSB_TOTAL} + FB ${FB_TOTAL}`)}${li("Yillik ball", "(BSB + CHSB) o'rtachasi + FB")}${li("Yakuniy ball", "70% yillik + 30% imtihon")}${li("Punktir baho", "tavsiya, hali qo'yilmagan")}</div></div>`;
    const x = p === null ? null : A.R[p]; if (!x) return "";
    const k = yr ? pk || A.k : A.k, v = val(x.s, k), y = x.y;
    const sub = !yr ? `Jami ${fmtNum(x.x.total)}${x.miss.length ? `, ${missT(A, x)}` : `: ${sum3(x.x)}`}` : k === "final:f" ? (y.final !== null ? `Yakuniy ball ${fmtNum(y.final)}` : y.ready ? "Imtihon bali kiritilmagan" : "Choraklar ballari to'liq emas") : y.ready ? `Yillik ball ${fmtNum(y.year)}` : "Choraklar ballari to'liq emas";
    return `<div class="yl-p" role="dialog" aria-label="Baho qo'yish"><div class="yl-ph"><button type="button" class="btn ck-ib" data-st="-1" aria-label="Oldingi o'quvchi">${bi("chevron-left")}</button><h3>${x.i + 1}. ${esc(x.s.name)}<small>${esc(sub)}</small></h3><button type="button" class="btn ck-ib" data-st="1" aria-label="Keyingi o'quvchi">${bi("chevron-right")}</button></div>
      ${yr && ex && tel() ? `<div class="seg" role="group" aria-label="Qaysi baho">${[["final:y", "Yillik baho"], ["final:f", "Yakuniy baho"]].map(([kk, n]) => `<button type="button" data-pk="${kk}" class="${k === kk ? "on" : ""}">${n}</button>`).join("")}</div>${k === "final:f" ? `<label class="yl-li"><span>Imtihon bali /100</span>${exIn(x)}</label>` : ""}` : ""}
      <div class="yl-bg">${four((g) => `data-pg="${g}"`, v, x.rec[k])}</div><div class="yl-pa"><button type="button" class="btn" data-pg="0" ${v ? "" : "disabled"}>Bahoni olish</button><button type="button" class="btn btn-primary" data-x>Tayyor</button></div></div>`;
  }

  function body() {
    const A = data(), n = A.R.length;
    if (yr ? !started(1) : !started(A.q)) return `<div class="card ck-emp">${!yr && !qRange(A.q) ? `${A.q}-chorak sanalari belgilanmagan. «Sozlamalar → Dars kunlari va choraklar»da kiriting.` : yr ? "O'quv yili hali boshlanmagan" : `${A.q}-chorak hali boshlanmagan`}</div>${panel(A)}`;
    const set = A.R.filter((x) => val(x.s, A.k)).length, rd = A.lock ? 0 : A.R.filter((x) => ready(A, x).length).length, cnt = (g) => A.R.filter((x) => (val(x.s, A.k) || x.rec[A.k]) === g).length;
    const gb = [5, 4, 3, 2].filter(cnt).map((g) => `<button type="button" class="g${g} ${F === String(g) ? "on" : ""}" style="flex:${cnt(g)}" data-f="${g}" aria-pressed="${F === String(g)}">«${g}» ${cnt(g)}</button>`).join("");
    const fl = [["no", "Qo'yilmagan"], ["lo", yr ? "Chorak yetmaydi" : "Ball yetmaydi"], ["df", "Tavsiyadan farqli"]].map(([k, l]) => [k, l, A.R.filter((x) => FX[k](A, x)).length]).filter(([k, , c]) => c || F === k);
    return `${A.lock ? `<div class="ck-nt">${bi("lock-fill")} <span>${A.q}-chorak arxivda, baholar faqat ko'rinadi</span><button type="button" class="btn btn-sm" data-axopen="${A.q}">Vaqtincha ochish</button></div>` : ""}${yr ? ([1, 2, 3, 4].every(qRange) ? "" : `<div class="card warnbox">⚠ Hamma 4 chorak sanalari belgilanmagan, yillik ball hisoblanmaydi.</div>`) : CHK.warn(A)}
      <section class="card ck-sm"><span class="ck-st"><b>${set}/${n}</b> ${yr ? (A.c.has_exam ? "yakuniy" : "yillik") : `${A.q}-chorak`} bahosi qo'yilgan</span>${gb ? `<div class="ck-gb" role="group" aria-label="Baholar bo'yicha filtr">${gb}</div>` : yr ? `<span class="muted">${A.R.some((x) => x.y.ready) ? "Yakuniy baho imtihon bali kiritilgach chiqadi" : "Yillik baho to'rtala chorak ballari to'lgach chiqadi"}</span>` : ""}${rd ? `<button type="button" class="btn btn-primary ck-yr" data-all>Tavsiyani qo'yish: ${rd} ta</button>` : ""}${fl.length ? `<div class="ck-fl">${fl.map(([k, l, c]) => `<button type="button" data-f="${k}" class="${F === k ? "on" : ""}" aria-pressed="${F === k}">${l} ${c}</button>`).join("")}</div>` : ""}</section>${rows(A)}${panel(A)}`;
  }

  // faqat ro'yxat qayta chiziladi (qidiruv maydoni joyida qoladi); fokus o'sha tugma yoki maydonga qaytadi
  function draw(see) {
    const b = root && root.isConnected ? $(".yl-b", root) : null; if (!b) return render();
    const a = document.activeElement, at = a && b.contains(a) ? ["data-ex", "data-g", "data-pg", "data-st", "data-pk", "data-p", "data-f"].find((n) => a.hasAttribute(n)) : null;
    const sel = at && `[${at}="${a.getAttribute(at)}"]${a.dataset.k ? `[data-k="${a.dataset.k}"]` : ""}`;
    b.innerHTML = body(); bindEx(b);
    if (sel) { const el = $(sel, b); if (el && !el.disabled) { el.focus({preventScroll: true}); if (el.select) el.select(); } }
    if (see) { const c = $(".cur", b); if (c) c.scrollIntoView({block: "center"}); }
  }
  function bindEx(b) {
    b.querySelectorAll("[data-ex]").forEach((i) => {
      i.onchange = async () => {
        const v = parseScore(i.value); if (v === null || v !== "" && (!isNum(v) || v > 100 || v < 0)) { toast("Imtihon bali 0–100"); i.classList.add("bad"); return; }
        await putScore(C(), C().students[+i.dataset.ex], "exam", v); setTimeout(draw, 0);   // fokus keyingi maydonga o'tib bo'lgach
      };
      i.onkeydown = (e) => { if (e.key !== "Enter") return; e.preventDefault(); const L = [...b.querySelectorAll("[data-ex]")], n = L[L.indexOf(i) + 1]; if (n) { n.focus(); n.select(); } else i.blur(); };
    });
  }
  async function setAll() {
    const A = data(); if (A.lock) return ARX.deny(A.q);
    const bt = []; let n = 0;
    for (const x of A.R) { const ks = ready(A, x); if (ks.length) n++; for (const k of ks) await putScore(A.c, x.s, k, x.rec[k], bt); }
    pushUndo(bt); draw(); toast(n ? `${n} ta o'quvchiga baho qo'yildi` : "Qo'yiladigan baho yo'q", n ? ["Qaytarish", undoLast] : null);
  }
  async function setOne(g) {   // panel: baho qo'yilgach keyingi bahosiz o'quvchiga o'tadi
    const A = data(), x = A.R[p], k = yr ? pk || A.k : A.k, L = A.R.filter((o) => o === x || fits(A, o)), j = L.indexOf(x);
    if (!await putScore(A.c, x.s, k, g || "")) return draw();
    if (g) { const nx = L.slice(j + 1).concat(L.slice(0, j)).find((o) => !val(o.s, k)); p = nx ? nx.i : null; }
    draw(true);
  }
  async function click(e) {
    const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
    if (d.f) { F = F === d.f ? "" : d.f; return draw(); }
    if (d.g) { const [i, g] = d.g.split("|").map(Number), s = C().students[i], k = K(); await putScore(C(), s, k, val(s, k) === g ? "" : g); return draw(); }
    if (d.p !== undefined) { p = +d.p; pk = d.k || null; menu = false; return draw(tel()); }
    if (d.pk) { pk = d.pk; return draw(); }
    if (d.pg !== undefined) return setOne(+d.pg);
    if (d.st) { const A = data(), L = A.R.filter((x) => x.i === p || fits(A, x)); p = L[(L.findIndex((x) => x.i === p) + +d.st + L.length) % L.length].i; return draw(true); }
    if (d.all !== undefined) return setAll();
    if (d.x !== undefined) { p = null; menu = false; return draw(); }
    if (d.undo !== undefined) { menu = false; return undoLast(); }
    if (d.hx !== undefined) { const c = C(); c.has_exam = !c.has_exam; menu = false; if (c.has_exam) yr = true; save(); return render(); }
  }

  function page(m) {
    const c = C(), q = S.sq = curQuarter(), k2 = `${S.ci}|${yr ? "y" : q}`;
    if (key !== k2 || !root || !root.isConnected) { if (key.split("|")[0] !== String(S.ci)) { qs = ""; so = false; } if (key !== k2) F = ""; key = k2; p = pk = null; menu = false; }
    if (p !== null && !c.students[p]) p = null;
    const per = `<div class="seg ck-qs" role="group" aria-label="Davr">${[1, 2, 3, 4].map((n) => `<button type="button" class="${!yr && n === q ? "on" : ""}" data-v="${n}" aria-label="${n}-chorak">${!yr && n === q ? `${n}-chorak` : n}${ARX.lockedQ(n) ? bi("lock") : ""}</button>`).join("")}<button type="button" class="${yr ? "on" : ""}" data-v="y">Yil</button></div>`;
    m.innerHTML = `<div class="vcol yl" style="gap:10px"><div class="jhead ck-hd" style="${ccOf(S.ci)}"><div class="hrow jr1">${classChips()}</div><div class="hrow jr3">${jpSeg()}</div>
      <div class="ck-bar">${per}<span class="sp"></span><input class="form-control yl-s ${so || qs ? "op" : ""}" type="search" placeholder="O'quvchi ismi" value="${esc(qs)}" aria-label="O'quvchini qidirish"><button type="button" class="btn ck-ib yl-so" data-so aria-label="O'quvchini qidirish">${bi("search")}</button><button type="button" class="btn ck-ib" data-m aria-label="Yana">${bi("three-dots")}</button></div></div>
      <div class="vcol yl-b" style="gap:10px">${body()}</div></div>`;
    root = m.firstElementChild; bindTop(m);
    const b = $(".yl-b", m), i = $(".yl-s", m); bindEx(b); b.onclick = click;
    i.oninput = () => { qs = i.value; draw(); };
    m.querySelectorAll("[data-v]").forEach((x) => x.onclick = () => { yr = x.dataset.v === "y"; if (!yr) S.sq = +x.dataset.v; render(); });
    $("[data-so]", m).onclick = () => { so = !so; i.classList.toggle("op", so); if (so) i.focus(); else if (qs) { qs = i.value = ""; draw(); } };
    $("[data-m]", m).onclick = () => { menu = !menu; p = null; draw(); };
  }
  if (mq && mq.addEventListener) mq.addEventListener("change", () => { if (root && root.isConnected) draw(); });
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (p !== null || menu) && root && root.isConnected && !$(".modal")) { p = null; menu = false; draw(); }
  });
  // boshqa joydan (Chorak, Arxiv) aynan chorak bahosiga o'tish
  return {page, quarter: () => { yr = false; }};
})();
