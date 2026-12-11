/* ───────── To'garak: maktab talablari va «To'garak jurnali» (alohida fayl) ─────────
   guruhlar.js dan oldin yuklanadi; guruhlar.js o'z yordamchilarini TGR.init(...) bilan beradi. Faqat c.kind === "club" uchun.

   Talablar (2026-12): to'garak rahbari yillik reja, mashg'ulotlar jurnali va ota-onalar arizasini yuritadi.
     Jurnal: nomi, direktor tasdiqlagan jadval, rahbar F.I.Sh., sardor, a'zolar ro'yxati, mavzu / soat / sana;
     2-bet — jadval o'zgarishlari; davomat: «−» sababsiz, «+» sababli kelmagan. «Kelajak» tarmoq to'garagi (VM 776-son):
     kamida 10 a'zo, haftasiga 4 akademik soat, 15-sentabr – 25-may. Musiqa va san'at: haftasiga 2 soat.

   Ma'lumot (D.classes ichidagi to'garakda):
     c.gkind "kel" | "mak" | "mus"   to'garak turi;   c.gfrom, c.gto — mashg'ulotlar davri;   c.groom — xona
     c.gsar  sardor (o'quvchi id);   c.gchg [{d, t}] — jadval o'zgarishlari (sozlamalarda kun/vaqt o'zgarganda o'zi yoziladi)
     c.grh.dird — jadval tasdiqlangan sana (grh.dir — direktor, grh.tch — rahbar, grh.org — maktab)
     s.marks[d] = "ot" — keldi;  s.abs[d] = "sb" — sababli (+), "sz" — sababsiz (−);  s.cls — sinfi;  s.ar — ota-ona arizasi sanasi */
const TGR = (() => {
  let H = null;
  const ISO = /^\d{4}-\d\d-\d\d$/;
  // [nomi, izoh, haftalik akademik soat (0 — talab yo'q), kamida a'zo, taklif qilinadigan kunlar, davomiylik]
  const KIND = {kel: ["Kelajak tarmoq to'garagi", "4 soat/hafta · ≥10 a'zo", 4, 10, [2, 4], 90], mak: ["Maktab fan to'garagi", "jadvalni maktab belgilaydi", 0, 10, null, null], mus: ["Musiqa va san'at", "2 soat/hafta · 72 soat", 2, 10, [3], 90]};
  const kindOf = (c) => KIND[c.gkind] ? c.gkind : "mak";
  const isClub = (c) => !!c && c.kind === "club";
  const durOf = (c) => +c.gdur || 90;
  const hrs = (c) => Math.round(H.daysOf(c).length * durOf(c) / 45 * 10) / 10;
  const n1 = (x) => String(Math.round(x * 10) / 10).replace(".", ",");
  const yr0 = () => { const t = H.today(); return +t.slice(0, 4) - (+t.slice(5, 7) < 8 ? 1 : 0); };
  const period = (c) => ({from: ISO.test(String(c.gfrom || "")) ? c.gfrom : `${yr0()}-09-15`, to: ISO.test(String(c.gto || "")) ? c.gto : `${yr0() + 1}-05-25`});
  const dd = (d) => d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : "";
  const sardor = (c) => c.gsar ? c.students.find((s) => s.id === c.gsar) || null : null;
  const hdr0 = () => { try { return Object.assign({school: "", teacher: ""}, (D.web || {}).bsb_hdr || {}); } catch (err) { return {school: "", teacher: ""}; } };
  const head = (c) => { const g = c.grh || {}, h = hdr0(); return {org: g.org != null ? g.org : h.school, tch: g.tch != null ? g.tch : h.teacher, dir: g.dir || "", dird: ISO.test(String(g.dird || "")) ? g.dird : ""}; };

  /* ── davomat: keldi / sababli / sababsiz ── */
  const st = (s, d) => (s.marks || {})[d] === "ot" ? "c" : (s.abs || {})[d] || "";
  function setSt(s, d, v) {
    s.marks = s.marks || {};
    if (v === "c") s.marks[d] = "ot"; else if (s.marks[d] === "ot") delete s.marks[d];
    if (v === "sb" || v === "sz") s.abs = Object.assign({}, s.abs, {[d]: v}); else if (s.abs) { delete s.abs[d]; if (!Object.keys(s.abs).length) delete s.abs; }
  }
  // kun yo'qlama qilinganmi: kimdir belgilangan (keldi, sababli yoki sababsiz)
  const marked = (c, d) => H.allOf(c).some((s) => H.inG(s, d) && st(s, d));
  // o'tgan dars kunlari (bugungacha) — belgilanmaganlari
  function unmarkedLessons(c, days) {
    const out = [], x = H.pd(H.today()), P = period(c);
    for (let i = 1; i <= (days || 30); i++) { x.setDate(x.getDate() - 1); const d = H.iso(x); if (d < P.from) break; if (H.lessonDay(c, d) && H.actOn(c, d).length && !marked(c, d)) out.push(d); }
    return out;
  }

  /* ── talablar ── */
  function reqs(c) {
    const k = KIND[kindOf(c)], n = c.students.length, ar = c.students.filter((s) => s.ar).length, h = hrs(c), sd = sardor(c), hd = head(c), um = unmarkedLessons(c, 30);
    const t = H.today(), todayLes = H.lessonDay(c, t), un = todayLes ? c.students.filter((s) => H.inG(s, t) && !st(s, t)).length : 0;
    return [
      [n >= k[3], `A'zolar: ${n} nafar`, `talab — kamida ${k[3]} nafar`, "stu"],
      [!!sd, "Sardor", sd ? sd.name : "tayinlanmagan — A'zolar ro'yxatida ★ ni bosing", "stu"],
      [!k[2] || h === k[2], `Haftasiga ${n1(h)} akademik soat`, k[2] ? `${k[0]}: ${k[2]} soat kerak (kunlar × daqiqa ÷ 45)` : "kunlar × daqiqa ÷ 45", "set"],
      [n > 0 && ar === n, `Ota-ona arizasi: ${ar}/${n}`, ar === n ? (n ? "hammasida bor" : "a'zo yo'q") : `${n - ar} a'zoda belgilanmagan`, "stu"],
      [!!(hd.tch && hd.dir && hd.dird), "Rahbar va tasdiqlangan jadval", hd.tch && hd.dir && hd.dird ? `${hd.tch} · tasdiq: ${hd.dir}, ${dd(hd.dird)}` : "Sozlamalar → «Jurnal sarlavhasi uchun»", "set"],
      [typeof TPTM !== "undefined" && TPTM.has(c), "Yillik reja", typeof TPTM !== "undefined" && TPTM.has(c) ? `${c.gplan.topics.length} mavzu kiritilgan` : "Mavzular bo'limida kiriting", "top"],
      [!um.length && !un, "Yo'qlama", um.length ? `${um.length} ta dars belgilanmagan (${um.slice(0, 3).map(H.dm).join(", ")}${um.length > 3 ? " …" : ""})` : un ? `bugun ${un} a'zo belgilanmagan` : "to'liq", "att"]];
  }
  const badN = (c) => isClub(c) ? reqs(c).filter((r) => !r[0]).length : 0;
  function reqBar(c, open) {
    const R = reqs(c), ok = R.filter((r) => r[0]).length, bad = R.length - ok;
    return `<div class="tg-rqw"><button type="button" class="tg-rq" data-tgrq aria-expanded="${!!open}"><b>Maktab talablari</b><span class="tg-bar" aria-hidden="true"><i style="width:${Math.round(ok / R.length * 100)}%"></i></span><span class="g-muted g-num">${ok}/${R.length}</span><span class="g-sp"></span>${bad ? `<span class="g-pill p-warn">${bad} ta kamchilik</span>` : `<span class="g-pill p-ok">joyida</span>`}<span class="g-muted" aria-hidden="true">${open ? "▴" : "▾"}</span></button>
      ${open ? `<div class="tg-rql">${R.map(([o, t, s, go]) => `<div><i class="${o ? "y" : "n"}" aria-hidden="true">${o ? "✓" : "!"}</i><span><b>${H.e(t)}</b>${s ? `<small>${H.e(s)}</small>` : ""}</span>${o ? "" : `<button type="button" class="g-btn sm" data-tgfix="${go}">Tuzatish</button>`}</div>`).join("")}</div>` : ""}</div>`;
  }

  /* ── «To'garak jurnali» A4 ── */
  const PARTS = [["Tashkiliy bet", "1-bet: sarlavha, jadval"], ["Jadval o'zgarishlari", "2-bet"], ["A'zolar ro'yxati", "sinfi, arizasi"], ["Davomat", "oy bo'yicha, + / −"], ["Mashg'ulotlar hisobi", "mavzu, soat, imzo"]];
  const J = {parts: [1, 1, 1, 1, 1], mo: "", cur: 0};
  try { const o = JSON.parse(localStorage.getItem("yoqlama_tgjur")); if (o && Array.isArray(o.parts) && o.parts.length === 5) J.parts = o.parts.map((x) => x ? 1 : 0); } catch (err) { /* sozlama yo'q */ }
  const keepJ = () => { try { localStorage.setItem("yoqlama_tgjur", JSON.stringify({parts: J.parts})); } catch (err) { /* saqlanmadi */ } };
  const page = (body, no) => `<div class="bx-pg g-a4p dc tg-pg" style="--fs:12px"><div class="g-a4i">${body}<div class="tg-pno">${no}</div></div></div>`;
  const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o.length ? o : [[]]; };
  const WDF = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
  const endT = (t, m) => { if (!t) return ""; const x = (+t.slice(0, 2)) * 60 + (+t.slice(3, 5)) + m; return `${String(Math.floor(x / 60) % 24).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
  // o'tkazilgan mashg'ulotlar: davr ichida, bugungacha, kimdir belgilangan kunlar
  function held(c) {
    const P = period(c), t = H.today(), set = new Set();
    for (const s of H.allOf(c)) { for (const d of Object.keys(s.marks || {})) if (s.marks[d] === "ot") set.add(d); for (const d of Object.keys(s.abs || {})) set.add(d); }
    return [...set].filter((d) => ISO.test(d) && d >= P.from && d <= P.to && d <= t).sort();
  }
  function changes(c) {
    const P = period(c), t = H.today(), o = (c.gchg || []).map((x) => ({d: x.d, t: x.t, why: x.why || ""}));
    for (const [d, v] of Object.entries(c.gtop || {})) if (v && v.off && d >= P.from && d <= t) o.push({d, t: "Mashg'ulot o'tkazilmadi, mavzu keyingi darsga surildi", why: ""});
    const x = H.pd(P.from);
    for (let i = 0; i < 400; i++, x.setDate(x.getDate() + 1)) { const d = H.iso(x); if (d > t || d > P.to) break; if (H.isLesson(c, d) && H.holi(d) && !marked(c, d)) o.push({d, t: "Mashg'ulot o'tkazilmadi", why: "Bayram (dam olish kuni)"}); }
    return o.sort((a, b) => a.d.localeCompare(b.d));
  }
  const months = (c) => { const P = period(c), t = H.today(), end = (P.to < t ? P.to : t).slice(0, 7), o = []; let m = P.from.slice(0, 7); while (m <= end && o.length < 13) { o.push(m); const x = H.pd(m + "-01"); x.setMonth(x.getMonth() + 1); m = H.iso(x).slice(0, 7); } return o; };
  function pages(c) {
    const P = period(c), hd = head(c), sd = sardor(c), k = KIND[kindOf(c)], n = c.students.length, out = [];
    const all = H.allOf(c), yr = `${P.from.slice(0, 4)}–${P.to.slice(0, 4)}`;
    if (J.parts[0]) {
      const ds = [1, 2, 3, 4, 5, 6, 0].filter((d) => H.daysOf(c).includes(d)), tm = H.timeOf(c);
      out.push(`<div class="tg-t">To'garak mashg'ulotlari jurnali</div><div class="tg-c">${yr} o'quv yili</div>
        <div class="tg-tas">TASDIQLAYMAN<br>Maktab direktori: ____________ ${H.e(hd.dir)}<br>${hd.dird ? `«${hd.dird.slice(8, 10)}» ${H.MG[+hd.dird.slice(5, 7) - 1]} ${hd.dird.slice(0, 4)}-yil` : "«____» ____________ 20___-yil"}</div>
        <table class="tg-kv"><tbody><tr><td>Ta'lim muassasasi</td><td>${H.e(hd.org)}</td></tr><tr><td>To'garak nomi</td><td>${H.e(c.name)}</td></tr><tr><td>To'garak turi</td><td>${k[0]}</td></tr>
          <tr><td>To'garak rahbari (F.I.Sh.)</td><td>${H.e(hd.tch)}</td></tr><tr><td>To'garak sardori</td><td>${sd ? `${H.e(sd.name)}${sd.cls ? ` (${H.e(sd.cls)})` : ""}` : ""}</td></tr>
          <tr><td>A'zolar soni</td><td>${n} nafar</td></tr><tr><td>Mashg'ulotlar davri</td><td>${dd(P.from)} – ${dd(P.to)}</td></tr><tr><td>Haftalik yuklama</td><td>${n1(hrs(c))} akademik soat</td></tr></tbody></table>
        <b>Mashg'ulotlar jadvali</b><table><thead><tr><th>Hafta kuni</th><th>Vaqti</th><th>Davomiyligi</th><th>Xona</th></tr></thead><tbody>${ds.map((d) => `<tr><td>${WDF[d]}</td><td class="tg-c">${tm ? `${tm} – ${endT(tm, durOf(c))}` : ""}</td><td class="tg-c">${durOf(c)} daqiqa</td><td class="tg-c">${H.e(c.groom || "")}</td></tr>`).join("") || `<tr><td colspan="4">Dars kunlari belgilanmagan</td></tr>`}</tbody></table>
        <b>Tashkiliy ishlar</b><table><thead><tr><th class="n">№</th><th>Ish mazmuni</th><th>Sana</th></tr></thead><tbody>${[["A'zolar ro'yxati tuzildi, ota-onalar arizalari yig'ildi", ""], ["To'garak sardori saylandi", ""], ["Yillik kalendar-tematik reja tuzildi", ""], ["Mashg'ulotlar jadvali tasdiqlandi", dd(hd.dird)]].map((r, i) => `<tr><td class="n">${i + 1}</td><td>${r[0]}</td><td class="tg-c tg-w">${r[1]}</td></tr>`).join("")}</tbody></table>`);
    }
    if (J.parts[1]) {
      const ch = changes(c), rows = ch.map((x, i) => `<tr><td class="n">${i + 1}</td><td class="tg-c">${dd(x.d)}</td><td>${H.e(x.t)}</td><td>${H.e(x.why)}</td><td class="tg-w"></td></tr>`);
      while (rows.length < 12) rows.push(`<tr><td class="n">&nbsp;</td><td></td><td></td><td></td><td></td></tr>`);
      chunk(rows, 34).forEach((p, i) => out.push(`<div class="tg-t">Mashg'ulotlar jadvalidagi o'zgarishlar${i ? " (davomi)" : ""}</div><div class="tg-c">(o'quv ishlari bo'yicha direktor o'rinbosari bilan kelishilgan holda)</div>
        <table><thead><tr><th class="n">№</th><th>Sana</th><th>O'zgarish</th><th>Sababi</th><th>Kelishildi (imzo)</th></tr></thead><tbody>${p.join("")}</tbody></table>`));
    }
    if (J.parts[2]) {
      const L = all.map((s) => ({s, off: s.off_at || ""}));
      chunk(L, 38).forEach((p, pi) => out.push(`<div class="tg-t">To'garak a'zolari ro'yxati${pi ? " (davomi)" : ""}</div><table><thead><tr><th class="n">№</th><th>Familiya, ismi (to'liq)</th><th>Sinfi</th><th>Ota-ona arizasi</th><th>Qabul qilingan</th><th>Chiqqan</th></tr></thead>
        <tbody>${p.map(({s, off}, i) => `<tr><td class="n">${pi * 38 + i + 1}</td><td>${H.e(s.name)}${sd === s ? " (sardor)" : ""}</td><td class="tg-c">${H.e(s.cls || "")}</td><td class="tg-c">${dd(s.ar)}</td><td class="tg-c">${dd(H.since(s))}</td><td class="tg-c">${dd(off)}</td></tr>`).join("")}</tbody></table>`));
    }
    if (J.parts[3]) {
      const ms = J.mo === "all" ? months(c) : [months(c).includes(J.mo) ? J.mo : months(c).pop() || H.today().slice(0, 7)], t = H.today(), hs = new Set(held(c));
      for (const mo of ms) {
        const f = H.pd(mo + "-01"), nd = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), ds = [];
        for (let i = 1; i <= nd; i++) { const d = `${mo}-${String(i).padStart(2, "0")}`; if (d <= t && (hs.has(d) || H.lessonDay(c, d))) ds.push(d); }
        const who = all.filter((s) => ds.some((d) => H.inG(s, d)) || (!ds.length && c.students.includes(s)));
        chunk(who, 36).forEach((p, pi) => out.push(`<div class="tg-t">Davomat — ${H.MG[f.getMonth()]} ${f.getFullYear()}${pi ? " (davomi)" : ""}</div><div class="tg-c tg-sm">«−» sababsiz kelmagan · «+» sababli kelmagan · bo'sh katak — qatnashgan</div>
          <table class="tg-dt"><thead><tr><th class="n" rowspan="2">№</th><th rowspan="2" class="tg-nm">A'zo</th>${ds.map((d) => `<th>${H.WDS[H.wdOf(d)]}</th>`).join("")}<th rowspan="2">Kel-<br>madi</th></tr><tr>${ds.map((d) => `<th>${+d.slice(8, 10)}</th>`).join("")}</tr></thead>
          <tbody>${p.map((s, i) => { const v = ds.map((d) => !H.inG(s, d) ? "·" : ({sb: "+", sz: "−"})[st(s, d)] || ""); return `<tr><td class="n">${pi * 36 + i + 1}</td><td class="tg-nm">${H.e(s.name)}</td>${v.map((x) => `<td>${x}</td>`).join("")}<td>${v.filter((x) => x === "+" || x === "−").length || ""}</td></tr>`; }).join("")}
          ${pi === Math.ceil(who.length / 36) - 1 || !who.length ? `<tr><td></td><td class="tg-nm"><b>Qatnashdi</b></td>${ds.map((d) => `<td>${H.cntOn(c, d) || ""}</td>`).join("")}<td></td></tr>` : ""}</tbody></table>`));
      }
    }
    if (J.parts[4]) {
      const L = typeof TPTM !== "undefined" && TPTM.has(c) ? TPTM.layout(c).map : {}, h1 = durOf(c) / 45;
      const rows = held(c).map((d, i) => { const m = L[d], tp = m ? m.off ? "" : m.own ? m.own : m.s ? (m.s.h > 1 ? `${m.s.t} (${m.s.k + 1}/${m.s.h})` : m.s.t) : "" : "";
        return `<tr><td class="n">${i + 1}</td><td class="tg-c">${dd(d)}</td><td>${H.e(tp)}</td><td class="tg-c">${n1(h1)}</td><td class="tg-c">${H.cntOn(c, d)}/${H.actOn(c, d).length}</td><td class="tg-w"></td></tr>`; });
      const tot = n1(held(c).length * h1), ps = chunk(rows, 34);
      ps.forEach((p, i) => out.push(`<div class="tg-t">Mashg'ulotlar hisobi${i ? " (davomi)" : ""}</div><table><thead><tr><th class="n">№</th><th>Sana</th><th>Mashg'ulot mavzusi</th><th>Soat</th><th>Qatnashdi</th><th>Rahbar imzosi</th></tr></thead>
        <tbody>${p.join("") || `<tr><td colspan="6">Hali mashg'ulot o'tkazilmagan</td></tr>`}${i === ps.length - 1 ? `<tr><td></td><td></td><td><b>Jami</b></td><td class="tg-c"><b>${tot}</b></td><td></td><td></td></tr>` : ""}</tbody></table>
        ${i === ps.length - 1 ? `<div class="tg-sig"><span>To'garak rahbari: ____________ ${H.e(hd.tch)}</span><span>Tekshirdi: ____________</span></div>` : ""}`));
    }
    return out.map((b, i) => page(b, i + 1));
  }
  function jurHtml(c) {
    const ms = months(c); if (!J.mo || (J.mo !== "all" && !ms.includes(J.mo))) J.mo = ms[ms.length - 1] || "";
    const P = pages(c), cur = Math.min(J.cur, Math.max(0, P.length - 1));
    return `<div class="g-card tg-jo">
      <div class="g-row"><h2 style="flex:1">To'garak jurnali — A4</h2><span class="g-muted g-num">${P.length} varaq</span></div>
      <div class="tg-parts">${PARTS.map(([t, s], i) => `<label class="tg-part ${J.parts[i] ? "on" : ""}"><input type="checkbox" data-tgpt="${i}" ${J.parts[i] ? "checked" : ""}><span>${t}<small>${s}</small></span></label>`).join("")}</div>
      ${J.parts[3] ? `<div class="g-row" style="gap:6px"><span class="g-muted" style="font-size:13px">Davomat oyi:</span><div class="tg-mos">${ms.map((m) => `<button type="button" class="g-btn sm ${J.mo === m ? "pri" : ""}" data-tgmo="${m}">${H.MN[+m.slice(5) - 1].slice(0, 3)}</button>`).join("")}<button type="button" class="g-btn sm ${J.mo === "all" ? "pri" : ""}" data-tgmo="all">Hamma oylar</button></div></div>` : ""}
      <div class="g-row"><button type="button" class="g-btn pri" data-tgprint ${P.length ? "" : "disabled"}>Chop etish (${P.length} varaq)</button><button type="button" class="g-btn" data-tgpdf ${P.length ? "" : "disabled"}>PDF — Telegram'ga</button><button type="button" class="g-btn" data-tgxls>Excel</button></div>
      <span class="g-muted" style="font-size:12.5px">Sarlavha ma'lumotlari — Sozlamalar → «Jurnal sarlavhasi uchun». Varaq raqamini bosing — pastda ko'rinadi.</span>
      ${P.length > 1 ? `<div class="tg-pgs">${P.map((_, i) => `<button type="button" class="g-btn sm ${i === cur ? "pri" : ""}" data-tgcur="${i}">${i + 1}</button>`).join("")}</div>` : ""}</div>
    ${P.length ? `<div class="g-a4w"><div class="g-a4s">${P[cur]}</div></div>` : `<div class="g-card g-muted">Kamida bitta bo'limni belgilang.</div>`}`;
  }
  const fname = (c) => `${c.name} to'garak jurnali`;
  async function excel(c) {
    try {
      const X = await loadXlsx(), wb = X.utils.book_new(), all = H.allOf(c), hd = head(c), sd = sardor(c), add = (aoa, nm, cols) => { const ws = X.utils.aoa_to_sheet(aoa); ws["!cols"] = cols.map((w) => ({wch: w})); X.utils.book_append_sheet(wb, ws, nm); };
      add([["To'garak", c.name], ["Turi", KIND[kindOf(c)][0]], ["Rahbar", hd.tch], ["Sardor", sd ? sd.name : ""], ["Davr", `${dd(period(c).from)} – ${dd(period(c).to)}`], [], ["№", "Familiya, ismi", "Sinfi", "Ota-ona arizasi", "Qabul qilingan", "Chiqqan"],
        ...all.map((s, i) => [i + 1, s.name, s.cls || "", dd(s.ar), dd(H.since(s)), dd(s.off_at || "")])], "A'zolar", [5, 32, 8, 14, 14, 12]);
      const ds = held(c);
      add([["№", "A'zo", ...ds.map(dd), "Sababli", "Sababsiz"], ...all.map((s, i) => { const v = ds.map((d) => !H.inG(s, d) ? "·" : ({c: "", sb: "+", sz: "−"})[st(s, d)] ?? ""); return [i + 1, s.name, ...v, v.filter((x) => x === "+").length, v.filter((x) => x === "−").length]; })], "Davomat", [5, 32, ...ds.map(() => 6), 8, 8]);
      const L = typeof TPTM !== "undefined" && TPTM.has(c) ? TPTM.layout(c).map : {};
      add([["№", "Sana", "Mavzu", "Soat", "Qatnashdi"], ...ds.map((d, i) => { const m = L[d]; return [i + 1, dd(d), m ? m.own || (m.s ? m.s.t : "") : "", durOf(c) / 45, `${H.cntOn(c, d)}/${H.actOn(c, d).length}`]; })], "Mashg'ulotlar", [5, 12, 50, 6, 10]);
      X.writeFile(wb, fname(c).replace(/[\\/:*?"<>|]+/g, " ") + ".xlsx");
    } catch (err) { H.toast(err && err.message ? err.message : "Excel faylini yaratib bo'lmadi"); }
  }
  function fit(m) { H.qa(".tg-pg", m).forEach((pg) => { const w = pg.parentElement; if (!w || !w.classList.contains("g-a4s")) return; const k = Math.min(1, w.clientWidth / 794); pg.style.transform = `scale(${k})`; pg.style.transformOrigin = "0 0"; w.style.height = Math.ceil(1123 * k) + "px"; }); }
  function jurBind(m, c) {
    H.qa("[data-tgpt]", m).forEach((i) => i.onchange = () => { J.parts[+i.dataset.tgpt] = i.checked ? 1 : 0; J.cur = 0; keepJ(); H.draw(); });
    H.qa("[data-tgmo]", m).forEach((b) => b.onclick = () => { J.mo = b.dataset.tgmo; H.draw(); });
    H.qa("[data-tgcur]", m).forEach((b) => b.onclick = () => { J.cur = +b.dataset.tgcur; H.draw(); });
    const pr = H.q("[data-tgprint]", m); if (pr) pr.onclick = () => { if (typeof printDoc !== "function") return H.toast("Chop etib bo'lmadi"); printDoc(`<div class="tpt g-a4print">${pages(c).join("")}</div>`, false, false, fname(c)); };
    const pf = H.q("[data-tgpdf]", m); if (pf) pf.onclick = () => { if (typeof PTG === "undefined") return H.toast("PDF yuborib bo'lmadi"); PTG.run(() => PTG.pagesPdf([`<div class="tpt">${pages(c).join("")}</div>`], false), fname(c), `📒 ${fname(c)}`, pf); };
    const xl = H.q("[data-tgxls]", m); if (xl) xl.onclick = () => excel(c);
    fit(m);
  }
  return {init: (h) => { H = h; }, KIND, kindOf, isClub, hrs, period, sardor, head, st, setSt, marked, unmarkedLessons, reqs, badN, reqBar, pages, jurHtml, jurBind, _J: J};
})();
