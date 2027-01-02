/* ───────── Guruhlar bo'limi: to'garak va pullik ta'lim (alohida fayl) ─────────
   Asosiy ilova (index.html) dan oldin yuklanadi; ilovaning umumiy narsalari (D, save, render, toast, esc, todayIso,
   newSid, normalize, isGrp, MONTHS…) faqat chaqirilganda ishlatiladi.

   Ma'lumot — eski shaklda, D.classes ichida (guruh = c.kind "paid" | "club"):
     c.gdays  [1,3,5]   dars kunlari (0 = yakshanba … 6 = shanba); bo'lmasa eski c.weekdays (0 = dushanba) dan olinadi
     c.gtime  "15:00",  c.gdur 90 (daqiqa),  c.garch true — arxivda
     c.packs  [{id, name, n, sum}]  paketlar: n dars = sum so'm
     s.pkg    tanlangan paket id,  s.marks[sana] = "ot" — o'quvchi kelgan kun,  s.par {phone, tg}
     s.pays   [{id, no, d, m, sum, pk, how}]  pk — shu to'lov bilan nechta dars sotib olingani
   Hisob — bitta qoida: qoldiq = sotib olingan darslar − kelgan kunlar
     > 1 — yashil, 0…1 — to'lov vaqti, < 0 — qarz = |qoldiq| × (paket narxi ÷ darslar soni) */
const TPT = (() => {
  const WDS = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
  const WL = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];
  const MG = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  const MN = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
  const HOW = ["Naqd", "Karta", "Click", "Payme"];
  const AVC = ["#0d8a87", "#6d4fd3", "#d9480f", "#1c7ed6", "#c2255c", "#2b8a3e", "#e67700"];
  const TIMES = Array.from({length: 27}, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
  const DURS = [45, 60, 90, 120];

  const q = (sel, el) => (el || document).querySelector(sel);
  const qa = (sel, el) => (el || document).querySelectorAll(sel);
  const e = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));
  const sp3 = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const som = (n) => `${sp3(n)} so'm`;
  const pd = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = () => todayIso();
  const wdOf = (s) => pd(s).getDay();
  const dm = (s) => `${+s.slice(8, 10)} ${MG[+s.slice(5, 7) - 1]}`;
  const ini = (n) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("") || "?";
  const avs = (n) => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const c = AVC[h % AVC.length]; return `background:${c}1f;color:${c}`; };
  const okTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || ""));

  /* ── ma'lumot ── */
  const isG = (c) => !!(c && (c.kind === "paid" || c.kind === "club"));
  const groups = () => D.classes.map((c, ci) => ({c, ci})).filter((x) => isG(x.c));
  const daysOf = (c) => Array.isArray(c.gdays) && c.gdays.length ? c.gdays : (c.weekdays || []).map((w) => (w + 1) % 7);
  const timeOf = (c) => okTime(c.gtime) ? c.gtime : "";
  const sched = (c) => { const d = daysOf(c); return [d.length ? [1, 2, 3, 4, 5, 6, 0].filter((x) => d.includes(x)).map((x) => WDS[x]).join(" · ") : "Kunlari belgilanmagan", timeOf(c)].filter(Boolean).join(" · "); };
  const isLesson = (c, d) => daysOf(c).includes(wdOf(d));
  // bayram (Sozlamalar → dam olish kunlari) — jadvaldagi kun bo'lsa ham dars yo'q: «belgilanmagan» hisoblanmaydi
  const holi = (d) => { try { return typeof holidaySet === "function" && holidaySet(+d.slice(0, 4)).has(d); } catch (err) { return false; } };
  const lessonDay = (c, d) => isLesson(c, d) && !holi(d);
  const pkgOf = (c, s) => (c.packs || []).find((p) => p.id === s.pkg) || null;
  const came = (s, upto) => Object.keys(s.marks || {}).filter((d) => s.marks[d] === "ot" && d <= (upto || today())).sort();
  // eski to'lovda «nechta dars» yozilmagan bo'lsa: summa ÷ bitta dars narxi
  const payLessons = (c, s, p) => p.pk ? +p.pk : (() => { const k = pkgOf(c, s); return k && k.sum > 0 ? Math.floor((+p.sum || 0) / (k.sum / k.n) + 1e-9) : 0; })();
  function acct(c, s) {
    const k = pkgOf(c, s), used = came(s).length, bought = (s.pays || []).reduce((a, p) => a + payLessons(c, s, p), 0);
    const left = bought - used, one = k && k.n ? k.sum / k.n : 0;
    return {k, used, bought, left, one, money: Math.abs(left) * one, due: !!k && left <= 0};
  }
  // bir marta: oylik/kunlik narxli eski o'quvchiga mos paket yaratiladi
  function prep(c) {
    if (c.kind !== "paid") return false;
    let ch = false;
    for (const s of c.students) {
      if (pkgOf(c, s) || !s.plan || !(+s.plan.sum > 0)) continue;
      const day = s.plan.t === "day", n = day ? 1 : Math.max(1, Math.trunc(+s.pack || +c.pack || 12)), sum = +s.plan.sum;
      c.packs = c.packs || [];
      let k = c.packs.find((p) => p.n === n && p.sum === sum);
      if (!k) { k = {id: "pk" + newSid(), name: day ? "1 dars" : "Oylik", n, sum}; c.packs.push(k); }
      s.pkg = k.id; ch = true;
    }
    return ch;
  }

  /* ── holat ── */
  TPTM.init({e, q, qa, pd, iso, dm, wdOf, today, isLesson, sched, WDS, WL, MN, cntOn: (c, d) => cntOn(c, d), actOn: (c, d) => actOn(c, d), acct: (c, s) => acct(c, s), inG: (s, d) => inG(s, d),
    openLayer: (...a) => openLayer(...a), closeLayer: () => closeLayer(), hdr: (t) => hdr(t), confirmG: (...a) => confirmG(...a), dayPicker: (o) => dayPicker(o),
    save: () => save(), draw: () => draw(), toast: (x) => toast(x)});
  TGR.init({e, q, qa, pd, iso, dm, wdOf, today, isLesson, WDS, MN, MG, timeOf, daysOf: (c) => daysOf(c), lessonDay: (c, d) => lessonDay(c, d), holi: (d) => holi(d),
    allOf: (c) => allOf(c), inG: (s, d) => inG(s, d), since: (s) => since(s), actOn: (c, d) => actOn(c, d), cntOn: (c, d) => cntOn(c, d), save: () => save(), draw: () => draw(), toast: (x) => toast(x)});
  TGRP.init({e, q, qa, pd, today, openLayer: (...a) => openLayer(...a), save: () => save(), toast: (x) => toast(x)});
  const T = {scr: "home", gi: -1, tab: "att", day: "", mo: "", av: "day", flt: "all", arch: false, rqo: false, cf: null};
  const G = () => D.classes[T.gi];

  function statusPill(c, s) {
    if (c.kind === "club") { const m = today().slice(0, 7), n = came(s).filter((d) => d.startsWith(m)).length; return `<span class="g-pill p-club">Bu oy ${n} marta keldi</span>`; }
    const a = acct(c, s);
    if (!a.k) return `<span class="g-pill p-mut">Paket tanlanmagan</span>`;
    if (a.left < 0) return `<span class="g-pill p-bad">Qarz: ${-a.left} dars · ${som(a.money)}</span>`;
    if (a.left === 0) return `<span class="g-pill p-warn">To'lov vaqti</span>`;
    if (a.left === 1) return `<span class="g-pill p-warn">1 dars qoldi</span>`;
    return `<span class="g-pill p-ok">${a.left} dars qoldi</span>`;
  }
  const subTxt = (c, s) => { const a = acct(c, s); if (!a.k) return "paket yo'q"; if (a.left < 0) return `qarz ${-a.left} dars`; if (a.left === 0) return "to'lov vaqti"; return `${a.left} dars qoldi`; };
  // joriy paket: nechtasi ishlatilgan (to'langan darslar ichida)
  function inPack(a) { const n = a.k.n; if (a.left < 0) return {used: n, over: -a.left}; const rest = a.left > 0 ? (a.left % n || n) : 0; return {used: n - rest, over: 0}; }
  function dots(a) {
    const n = a.k.n, p = inPack(a); let h = "";
    for (let i = 0; i < n; i++) h += `<i class="${i < p.used ? "u" : ""}"></i>`;
    for (let i = 0; i < Math.min(p.over, 30); i++) h += `<i class="o"></i>`;
    return `<div class="g-dots" aria-hidden="true">${h}</div>`;
  }

  /* ── 1. ro'yxat ── */
  function homeHtml() {
    const all = groups(), list = all.filter((x) => !!x.c.garch === T.arch), t = today(), mo = t.slice(0, 7);
    const act = all.filter((x) => !x.c.garch), paid = act.filter((x) => x.c.kind === "paid");
    const todayG = act.filter((x) => lessonDay(x.c, t));
    const due = paid.flatMap((x) => x.c.students.filter((s) => acct(x.c, s).due));
    const mon = paid.flatMap((x) => x.c.students.flatMap((s) => s.pays || [])).filter((p) => String(p.d).startsWith(mo)).reduce((a, p) => a + (+p.sum || 0), 0);
    const nArch = all.filter((x) => x.c.garch).length;
    const head = `<div class="g-row"><div class="g-hh" style="flex:1;min-width:0"><h1>${T.arch ? "Arxivdagi guruhlar" : "Guruhlar"}</h1><div class="g-muted">To'garak va pullik ta'lim · ${dm(t)}, ${["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"][wdOf(t)]}</div></div>
      ${T.arch ? `<button class="g-btn" type="button" data-arch="0">‹ Guruhlarga qaytish</button>` : `${all.length ? `<button class="g-btn" type="button" data-allrep>Umumiy hisobot</button>` : ""}<button class="g-btn pri" type="button" data-new>＋ Yangi guruh</button>`}</div>`;
    if (!all.length) return head + `<div class="g-card g-empty"><h2>Hali guruh yo'q</h2><div class="g-muted">To'garak yoki pullik guruh qo'shing: nomi, dars kunlari va paket narxlari. Keyin o'quvchilarni qo'shasiz.</div><button class="g-btn pri" type="button" data-new>＋ Yangi guruh</button></div>`;
    return head + (T.arch ? "" : `<div class="g-stats">
      <div class="g-stat"><small>Bugun dars</small><strong class="g-num">${todayG.length} guruh</strong><span class="g-muted">${todayG.map((x) => e(x.c.name) + (timeOf(x.c) ? " " + timeOf(x.c) : "")).join(", ") || "yo'q"}</span></div>
      <button class="g-stat" type="button" data-due><small>To'lov kutilmoqda</small><strong class="g-num" style="${due.length ? "color:var(--g-bad)" : ""}">${due.length} o'quvchi</strong><span class="g-muted">${due.length ? "bosing — ro'yxat" : "hamma to'lagan"}</span></button>
      <div class="g-stat"><small>${MN[+mo.slice(5) - 1]} tushumi</small><strong class="g-num">${som(mon)}</strong><span class="g-muted">${paid.length} pullik guruh</span></div></div>`) + `
    ${T.arch ? "" : TPTM.homeNote(act.map((x) => x))}
    <div class="g-list">${list.map(({c, ci}) => {
      const dueN = c.kind === "paid" ? c.students.filter((s) => acct(c, s).due).length : 0;
      return `<button class="g-gcard" type="button" data-g="${ci}">
        <div class="g-row" style="gap:8px;flex-wrap:nowrap"><h2 style="flex:1;min-width:0">${e(c.name)}</h2>${c.kind === "paid" ? `<span class="g-pill p-acc">Pullik</span>` : `<span class="g-pill p-club">To'garak</span>`}</div>
        <div class="g-meta">${!c.garch && lessonDay(c, t) ? `<span class="g-pill p-ok">Bugun${timeOf(c) ? " " + timeOf(c) : ""}</span>` : ""}${dueN ? `<span class="g-pill p-bad">${dueN} ta to'lov kutilmoqda</span>` : ""}${c.kind === "club" && !c.garch && TGR.badN(c) ? `<span class="g-pill p-warn">${TGR.badN(c)} ta talab bajarilmagan</span>` : ""}</div>
        ${!c.garch && lessonDay(c, t) && TPTM.todayLine(c) ? `<div class="g-muted g-ttoday">Bugun: ${e(TPTM.todayLine(c))}</div>` : ""}
        <div class="g-foot"><span>${e(sched(c))}</span><span class="g-sp"></span><span class="g-num">${c.students.length} o'quvchi</span></div></button>`;
    }).join("")}${T.arch ? "" : `<button class="g-add" type="button" data-new>＋ Guruh qo'shish</button>`}</div>
    ${!T.arch && nArch ? `<button class="g-link" type="button" data-arch="1">Arxivdagi guruhlar (${nArch})</button>` : ""}`;
  }

  /* ── 2. guruh ── */
  function groupHtml() {
    const c = G(), paid = c.kind === "paid", club = c.kind === "club";
    const tabs = club ? [["att", "Yo'qlama"], ["stu", "A'zolar"], ["top", "Mavzular"], ["jur", "Jurnal"], ["set", "Sozlamalar"]]
      : [["att", "Yo'qlama"], ["stu", "O'quvchilar"]].concat(paid ? [["pay", "To'lovlar"]] : [], [["top", "Mavzular"]]);
    if (!tabs.some(([k]) => k === T.tab)) T.tab = "att";
    return `<div class="g-head"><div class="g-t">
      <button class="g-back" type="button" data-home>‹ Guruhlar</button>
      <h1>${e(c.name)}</h1>
      <div class="g-row" style="gap:6px">${paid ? `<span class="g-pill p-acc">Pullik</span>` : `<span class="g-pill p-club">To'garak</span>`}${club ? `<span class="g-pill p-mut">${TGR.KIND[TGR.kindOf(c)][0]}</span>` : ""}${c.garch ? `<span class="g-pill p-warn">Arxivda</span>` : ""}<span class="g-pill p-mut">${e(sched(c))}</span><span class="g-pill p-mut">${c.students.length} ${club ? "a'zo" : "o'quvchi"}</span>
      ${paid ? (c.packs || []).map((p) => `<span class="g-pill p-mut">${e(p.name)} — ${som(p.sum)}</span>`).join("") : ""}</div></div>
      ${club ? "" : `<button class="g-btn" type="button" data-set>Guruh sozlamalari</button>`}</div>
    ${club ? TGR.reqBar(c, T.rqo) : ""}
    <div class="g-row"><div class="g-tabs ${club ? "tg-tabs" : ""}" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" aria-selected="${T.tab === k}" data-tab="${k}" class="${T.tab === k ? "on" : ""}">${t}</button>`).join("")}</div>
      ${T.tab === "att" && c.students.length ? `<span class="g-sp"></span><div class="g-seg" role="group" aria-label="Ko'rinish"><button type="button" data-av="day" class="${T.av !== "grid" ? "on" : ""}">Kun</button><button type="button" data-av="grid" class="${T.av === "grid" ? "on" : ""}">Oy jadvali</button></div>` : ""}</div>
    ${T.tab === "att" ? attHtml(c) : T.tab === "stu" ? (club ? clubStuHtml(c) : stuHtml(c)) : T.tab === "top" ? TPTM.tabHtml(c) : T.tab === "jur" ? TGR.jurHtml(c) : T.tab === "set" ? `<div class="g-card tg-set" id="tg-set"></div>` : payHtml(c)}`;
  }
  // o'quvchi guruhda qaysi kundan bor: qo'shilgan sana (s.joined) yoki birinchi kelgan kuni — qaysi biri oldin bo'lsa
  const since = (s) => { const f = Object.keys(s.marks || {}).filter((d) => s.marks[d] === "ot").sort()[0] || "", j = /^\d{4}-\d\d-\d\d$/.test(String(s.joined || "")) ? s.joined : ""; return j && f ? (f < j ? f : j) : j || f; };
  // guruhdan chiqarilgan a'zo (c.students_off, s.off_at) chiqarilgan kunigacha guruhda hisoblanadi — o'tgan darslar davomati o'zgarmaydi
  const inG = (s, d) => { const x = since(s); return (!x || d >= x) && !(s.off_at && d >= s.off_at); };
  const offOf = (c) => (c.students_off || []).filter((s) => s && s.off_at);
  const allOf = (c) => c.students.concat(offOf(c));
  const actOn = (c, d) => allOf(c).filter((s) => inG(s, d));
  // kun bo'yicha nechta o'quvchi kelgan
  const cntOn = (c, d) => allOf(c).filter((s) => (s.marks || {})[d] === "ot" && inG(s, d)).length;
  const monthDays = (mo) => { const f = pd(mo + "-01"), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(); return Array.from({length: n}, (_, i) => `${mo}-${String(i + 1).padStart(2, "0")}`); };
  const shiftM = (mo, k) => { const f = pd(mo + "-01"); return iso(new Date(f.getFullYear(), f.getMonth() + k, 1)).slice(0, 7); };
  // oxirgi n ta dars kuni (bugun ham, dars kuni bo'lsa)
  function lastLessons(c, n) { const o = [], ds = daysOf(c); if (!ds.length) return o; const x = pd(today()); for (let i = 0; i < 120 && o.length < n; i++) { if (ds.includes(x.getDay()) && !holi(iso(x))) o.push(iso(x)); x.setDate(x.getDate() - 1); } return o; }
  // guruh ochilganda: bugun dars kuni bo'lmasa — oxirgi dars kuni
  const startDay = (c) => { const t = today(); return !daysOf(c).length || lessonDay(c, t) ? t : lastLessons(c, 1)[0] || t; };
  const mnav = (mo) => `<button class="g-btn sm ghost" type="button" data-mo="-1" aria-label="Oldingi oy">‹</button><button class="g-btn sm ghost" type="button" data-mo="1" aria-label="Keyingi oy" ${shiftM(mo, 1) > today().slice(0, 7) ? "disabled" : ""}>›</button>`;
  function attHtml(c) {
    if (!c.students.length) return `<div class="g-card g-empty"><h2>Guruhda hali o'quvchi yo'q</h2><button class="g-btn pri" type="button" data-addst>＋ O'quvchi qo'shish</button></div>`;
    if (!T.mo) T.mo = T.day.slice(0, 7);
    return T.av === "grid" ? gridHtml(c) : dayHtml(c);
  }
  // Kun: oylik kalendar + tanlangan kun ro'yxati
  function dayHtml(c) {
    const d = T.day, t = today(), n = cntOn(c, d), mo = T.mo, ds = daysOf(c), f = pd(mo + "-01"), off = (f.getDay() + 6) % 7, club = c.kind === "club";
    const mk = (x) => club ? TGR.marked(c, x) : cntOn(c, x) > 0;
    let cal = [1, 2, 3, 4, 5, 6, 0].map((w) => `<span class="h ${ds.includes(w) ? "ls" : ""}">${WDS[w]}</span>`).join("");
    for (let i = 0; i < off; i++) cal += "<span></span>";
    for (const x of monthDays(mo)) {
      const k = cntOn(c, x), fut = x > t, l = lessonDay(c, x), na = actOn(c, x).length;
      const cls = ["g-dc", l ? "les" : "", isLesson(c, x) && holi(x) ? "hol" : "", x === t ? "today" : "", fut ? "fut" : "", x === d ? "sel" : "", !fut && l && mk(x) ? "done" : "", !fut && l && !mk(x) && na && x !== t ? "miss" : ""].join(" ");
      cal += `<button type="button" class="${cls}" ${fut ? "disabled" : ""} data-pick="${x}" aria-pressed="${x === d}" aria-label="${dm(x)}${k ? `, ${k} kishi keldi` : ""}"><b class="g-num">${+x.slice(8, 10)}</b><i class="g-num">${k ? k + "/" + na : ""}</i></button>`;
    }
    const miss = lastLessons(c, 4).filter((x) => x !== t && !mk(x) && actOn(c, x).length), act = c.students.map((s, si) => ({s, si})).filter(({s}) => inG(s, d)), gone = offOf(c).filter((s) => inG(s, d)), na = act.length + gone.length;
    return `<div class="g-dayv">
      <div class="g-card"><div class="g-mh"><h2>${MN[+mo.slice(5) - 1]} ${mo.slice(0, 4)}</h2>${mnav(mo)}</div>
        <div class="g-mcal">${cal}</div>
        <div class="g-legend" style="margin-top:10px"><span><i style="background:var(--g-soft)"></i>dars kuni</span><span><i style="background:var(--g-ok);border-radius:50%;width:8px;height:8px"></i>yo'qlama qilingan</span><span><i style="background:var(--g-warn);border-radius:50%;width:8px;height:8px"></i>dars bo'lgan, belgilanmagan</span>${monthDays(mo).some((x) => isLesson(c, x) && holi(x)) ? `<span><b style="color:var(--g-bad)">12</b> bayram — dars yo'q</span>` : ""}</div></div>
      ${club ? clubDay(c, d, miss) : `<div class="g-card g-dlist"><div class="g-daybar"><span class="g-d">${d === t ? "Bugun, " : ""}${dm(d)}, ${WL[wdOf(d)]}</span>
        <span class="g-pill ${n ? "p-ok" : "p-mut"} g-num">Keldi: ${n} / ${na}</span>
        ${act.length ? `<button class="g-btn sm" type="button" data-all>Hammasi keldi</button>` : ""}</div>
        ${TPTM.dayStrip(c, d)}
        ${lessonDay(c, d) || !ds.length ? "" : `<div class="g-note warn"><b>${isLesson(c, d) ? "Bu kun bayram (dam olish kuni)." : "Bu kun jadvalda dars yo'q."}</b> Belgilasangiz — qo'shimcha dars sifatida hisoblanadi.</div>`}
        ${act.length ? "" : `<div class="g-muted">Bu kunda guruhda hali o'quvchi bo'lmagan. O'quvchilar guruhga qo'shilgan kunidan boshlab ko'rinadi.</div>`}
        <div class="g-att">${act.map(({s, si}) => {
          const on = (s.marks || {})[d] === "ot";
          return `<button class="g-who ${on ? "on" : ""}" type="button" data-came="${si}" aria-pressed="${on}"><span class="g-box">✓</span>
            <span class="g-nm"><b>${e(s.name)}</b><span>${c.kind === "paid" ? subTxt(c, s) : came(s).length + " marta kelgan"}</span></span></button>`;
        }).join("")}</div>
        ${gone.length ? `<span class="g-muted" style="font-size:12.5px">Keyinroq guruhdan chiqarilgan: ${gone.map((s) => `${e(s.name)} (${(s.marks || {})[d] === "ot" ? "keldi" : "kelmadi"})`).join(", ")}.</span>` : ""}
        ${act.length < c.students.length ? `<span class="g-muted" style="font-size:12.5px">${c.students.length - act.length} o'quvchi bu kundan keyin qo'shilgan — ro'yxatda yo'q.</span>` : ""}
        ${miss.length ? `<div class="g-row" style="gap:6px"><span class="g-muted" style="font-size:12.5px">Belgilanmagan darslar:</span>${miss.map((x) => `<button class="g-btn sm" type="button" data-pick="${x}">${dm(x)}</button>`).join("")}</div>` : ""}</div>`}</div>`;
  }
  // to'garak: dars kunlari orasida ‹ › (bugungacha; bayram — o'tkaziladi, lekin belgilangan bo'lsa qoladi)
  function stepLesson(c, d, k) {
    const x = pd(d), t = today();
    for (let i = 0; i < 120; i++) { x.setDate(x.getDate() + k); const y = iso(x); if (y > t) return ""; if (lessonDay(c, y) || TGR.marked(c, y) || !daysOf(c).length) return y; }
    return "";
  }
  // to'garak yo'qlamasi: har a'zoga ✓ keldi / + sababli / − sababsiz — bitta bosish; tepadagi sonlar — filtr
  function clubDay(c, d, miss) {
    const t = today(), act = c.students.map((s, si) => ({s, si})).filter(({s}) => inG(s, d)), gone = offOf(c).filter((s) => inG(s, d)), sd = TGR.sardor(c);
    const cnt = {c: 0, sb: 0, sz: 0, "": 0}; act.forEach(({s}) => cnt[TGR.st(s, d)]++); gone.forEach((s) => { const v = TGR.st(s, d); if (v) cnt[v]++; });
    const L = T.cf == null ? act : act.filter(({s}) => TGR.st(s, d) === T.cf), pv = stepLesson(c, d, -1), nx = stepLesson(c, d, 1), ds = daysOf(c);
    const lab = {c: "keldi", sb: "+ sababli", sz: "− sababsiz", "": "belgisiz"};
    return `<div class="g-card g-dlist tg-day">
      <div class="tg-dnav"><button class="g-btn tg-nv" type="button" data-pick="${pv}" ${pv ? "" : "disabled"} aria-label="Oldingi dars">‹</button><b>${d === t ? "Bugun, " : ""}${dm(d)}, ${WL[wdOf(d)]}</b><button class="g-btn tg-nv" type="button" data-pick="${nx}" ${nx ? "" : "disabled"} aria-label="Keyingi dars">›</button></div>
      ${TPTM.dayStrip(c, d)}
      ${lessonDay(c, d) || !ds.length ? "" : `<div class="g-note warn"><b>${isLesson(c, d) ? "Bu kun bayram (dam olish kuni)." : "Bu kun jadvalda dars yo'q."}</b> Belgilasangiz — qo'shimcha dars sifatida hisoblanadi.</div>`}
      ${act.length ? `<div class="tg-cnt">${["c", "sb", "sz", ""].map((k) => `<button type="button" class="k-${k || "un"} ${T.cf === k ? "on" : ""}" data-tgcf="${k}" aria-pressed="${T.cf === k}"><b class="g-num">${cnt[k]}</b><small>${lab[k]}</small></button>`).join("")}</div>
      ${T.cf != null ? `<div class="g-row"><span class="g-muted" style="font-size:12.5px">Faqat «${lab[T.cf]}» ko'rsatilmoqda</span><button class="g-btn sm ghost" type="button" data-tgcf="x">Hammasini ko'rsatish</button></div>` : ""}
      <div class="g-row tg-bulk"><button class="g-btn sm pri" type="button" data-all ${cnt[""] ? "" : "disabled"}>Belgisizlar — keldi</button><button class="g-btn sm" type="button" data-allsz ${cnt[""] ? "" : "disabled"}>Belgisizlar — sababsiz</button></div>` : `<div class="g-muted">Bu kunda guruhda hali a'zo bo'lmagan. A'zolar guruhga qo'shilgan kunidan boshlab ko'rinadi.</div>`}
      <div class="tg-lst">${L.map(({s, si}) => { const v = TGR.st(s, d);
        return `<div class="tg-mr ${v ? "" : "un"}"><span class="tg-n g-num">${si + 1}</span><span class="tg-t"><b>${e(s.name)}${s === sd ? " ★" : ""}</b><small>${e(s.cls || "")}</small></span>
          <span class="tg-tri" role="group" aria-label="${e(s.name)}">${[["c", "✓", "Keldi"], ["sb", "+", "Sababli kelmadi"], ["sz", "−", "Sababsiz kelmadi"]].map(([k, x, l]) => `<button type="button" class="${k} ${v === k ? "on" : ""}" data-tgm="${si}|${k}" aria-pressed="${v === k}" aria-label="${l}" title="${l}">${x}</button>`).join("")}</span></div>`; }).join("") || (act.length ? `<div class="g-muted" style="padding:8px 0">Bunday a'zo yo'q.</div>` : "")}</div>
      ${gone.length ? `<span class="g-muted" style="font-size:12.5px">Keyinroq guruhdan chiqarilgan: ${gone.map((s) => `${e(s.name)} (${({c: "keldi", sb: "sababli", sz: "sababsiz"})[TGR.st(s, d)] || "belgisiz"})`).join(", ")}.</span>` : ""}
      ${act.length < c.students.length ? `<span class="g-muted" style="font-size:12.5px">${c.students.length - act.length} a'zo bu kundan keyin qo'shilgan — ro'yxatda yo'q.</span>` : ""}
      ${miss.length ? `<div class="g-row" style="gap:6px"><span class="g-muted" style="font-size:12.5px">Belgilanmagan darslar:</span>${miss.map((x) => `<button class="g-btn sm" type="button" data-pick="${x}">${dm(x)}</button>`).join("")}</div>` : ""}
      <div class="g-legend"><span>✓ keldi</span><span>+ sababli kelmadi</span><span>− sababsiz kelmadi</span></div>
      ${act.length ? `<div class="tg-dock"><span class="g-num"><b style="color:var(--g-ok)">${cnt.c}</b> keldi · <b style="color:var(--g-warn)">${cnt.sb}</b> + · <b style="color:var(--g-bad)">${cnt.sz}</b> −${cnt[""] ? ` · <b>${cnt[""]}</b> belgisiz` : ""}</span><button class="g-btn sm pri" type="button" data-all ${cnt[""] ? "" : "disabled"}>Qolgani keldi</button></div>` : ""}</div>`;
  }
  // Oy jadvali: o'quvchilar × dars kunlari (+ kimdir kelgan qo'shimcha kunlar)
  function gridHtml(c) {
    const t = today(), mo = T.mo, paid = c.kind === "paid", club = c.kind === "club";
    const days = monthDays(mo).filter((x) => x <= t && (lessonDay(c, x) || cntOn(c, x) || (club && TGR.marked(c, x)) || !daysOf(c).length) && actOn(c, x).length);
    return `<div class="g-card" style="padding:12px 16px;display:flex;flex-direction:column;gap:4px"><div class="g-mh" style="margin:0"><h2>${MN[+mo.slice(5) - 1]} ${mo.slice(0, 4)} — oylik jadval</h2>${mnav(mo)}</div>
      <span class="g-muted" style="font-size:13px;line-height:1.4">Har bir katak — bitta dars kuni. ${club ? "Bosish: ✓ keldi → + sababli → − sababsiz → bo'sh." : "Bosish: keldi, yana bosish: bekor."} Sariq sarlavha — jadvaldan tashqari qo'shimcha dars. «·» — o'quvchi hali guruhga qo'shilmagan.</span></div>
    ${days.length ? `<div class="g-tw"><table class="g-mtab"><thead><tr><th class="nm">O'quvchi</th>${days.map((x) => `<th class="${lessonDay(c, x) ? "" : "ex"} ${x === t ? "td" : ""}" ${TPTM.has(c) ? `title="${e(TPTM.topicOf(c, x))}"` : ""}>${WDS[wdOf(x)]}<b class="g-num">${+x.slice(8, 10)}</b></th>`).join("")}<th class="r">Oyda</th>${paid ? `<th class="r">Qoldiq</th>` : ""}</tr></thead>
      <tbody>${c.students.map((s, si) => {
        const a = paid ? acct(c, s) : null;
        return `<tr><td class="nm">${e(s.name)}</td>${days.map((x) => { const on = (s.marks || {})[x] === "ot"; if (!inG(s, x)) return `<td><span class="g-pre" title="${e(s.name)} ${dm(since(s))} dan guruhda">·</span></td>`; if (club) { const v = TGR.st(s, x); return `<td><button type="button" class="g-cell ${v === "c" ? "on" : v ? "tg-" + v : ""}" data-cell="${si}|${x}" aria-label="${e(s.name)}, ${dm(x)}: ${({c: "keldi", sb: "sababli", sz: "sababsiz"})[v] || "belgisiz"}"><span>${({c: "✓", sb: "+", sz: "−"})[v] || "✓"}</span></button></td>`; }
          return `<td><button type="button" class="g-cell ${on ? "on" : ""}" data-cell="${si}|${x}" aria-pressed="${on}" aria-label="${e(s.name)}, ${dm(x)}"><span>✓</span></button></td>`; }).join("")}
          <td class="r g-num"><b>${days.filter((x) => (s.marks || {})[x] === "ot").length}</b></td>${paid ? `<td class="r g-num"><b style="color:${!a.k ? "var(--g-muted)" : a.left < 0 ? "var(--g-bad)" : a.left <= 1 ? "var(--g-warn)" : "var(--g-ok)"}">${a.k ? (a.left > 0 ? "+" : "") + a.left : "—"}</b></td>` : ""}</tr>`;
      }).join("")}</tbody>
      <tfoot><tr><td class="nm">Keldi</td>${days.map((x) => `<td class="g-num">${cntOn(c, x)}/${actOn(c, x).length}</td>`).join("")}<td></td>${paid ? "<td></td>" : ""}</tr></tfoot></table></div>` : `<div class="g-card g-muted">Bu oyda guruhda o'quvchi bo'lgan dars kuni yo'q.</div>`}
    <div><button class="g-btn sm" type="button" data-av="day">＋ Qo'shimcha dars kuni (kalendardan)</button></div>`;
  }
  function stuHtml(c) {
    const paid = c.kind === "paid", mo = today().slice(0, 7);
    let list = c.students.map((s, si) => ({s, si}));
    if (paid && T.flt === "due") list = list.filter(({s}) => acct(c, s).due);
    return `<div class="g-row">
      ${paid ? `<div class="g-seg"><button type="button" data-flt="all" class="${T.flt === "all" ? "on" : ""}">Hammasi</button><button type="button" data-flt="due" class="${T.flt === "due" ? "on" : ""}">To'lashi kerak</button></div>` : ""}
      <span class="g-sp"></span><button class="g-btn" type="button" data-addst>＋ O'quvchi qo'shish</button></div>
    <div class="g-slist">${list.map(({s, si}) => {
      const a = paid ? acct(c, s) : null;
      return `<div class="g-srow">
        <button class="g-nmb" type="button" data-open="${si}"><span class="g-av" style="${avs(s.name)}">${e(ini(s.name))}</span><span style="min-width:0"><b>${e(s.name)}</b><small>${paid ? (a.k ? e(a.k.name) + " paketi" : "paket yo'q") : "a'zo"}</small></span></button>
        <div class="g-prog">${paid && a.k ? `<div class="g-lab"><span>Joriy paket</span><span class="g-num">${inPack(a).used} / ${a.k.n}</span></div>${dots(a)}` : `<div class="g-lab"><span>${MN[+mo.slice(5) - 1]}da kelgan</span><span class="g-num">${came(s).filter((d) => d.startsWith(mo)).length} kun</span></div>`}</div>
        <div class="g-st">${statusPill(c, s)}</div>
        <div class="g-act">${paid ? `<button class="g-btn sm ${a.due ? "pri" : ""}" type="button" data-payfor="${si}">To'lov</button>` : `<button class="g-btn sm" type="button" data-open="${si}">Ochish</button>`}</div></div>`;
    }).join("") || `<div class="g-card g-muted">${c.students.length ? "Hamma to'lagan. Qarzdor yo'q." : "Guruhda hali o'quvchi yo'q."}</div>`}</div>
    ${offOf(c).length ? `<button class="g-link" type="button" data-offl>Guruhdan chiqarilganlar (${offOf(c).length})</button>` : ""}
    ${paid && c.students.length ? `<div class="g-legend"><span><i style="background:var(--g-acc)"></i>kelgan dars</span><span><i style="background:var(--g-soft);border:1px solid var(--g-line)"></i>to'langan, hali kelmagan</span><span><i style="background:var(--g-bad)"></i>to'lanmay kelgan (qarz)</span></div>` : ""}`;
  }
  function payHtml(c) {
    const rows = c.students.flatMap((s, si) => (s.pays || []).map((p) => ({s, si, p}))).sort((a, b) => String(b.p.d).localeCompare(String(a.p.d)));
    const tot = rows.reduce((a, r) => a + (+r.p.sum || 0), 0);
    return `<div class="g-row"><span class="g-muted">${rows.length ? `${rows.length} ta to'lov` : "Hali to'lov yo'q"}</span><span class="g-sp"></span>${c.students.length ? `<button class="g-btn pri" type="button" data-payfor="-1">＋ To'lov qabul qilish</button>` : ""}</div>
    ${rows.length ? `<div class="g-tw g-pays"><table>
      <thead><tr><th>Sana</th><th>O'quvchi</th><th>Nima uchun</th><th>Usul</th><th class="r">Summa</th><th>№</th></tr></thead>
      <tbody>${rows.map(({s, si, p}) => `<tr><td class="g-num">${p.d ? dm(p.d) : "—"}</td><td><button class="g-btn sm ghost" type="button" data-open="${si}">${e(s.name)}</button></td><td>${payLessons(c, s, p)} dars</td><td>${e(p.how || "—")}</td><td class="r g-num">${som(p.sum)}</td><td class="g-num g-muted">${e(p.no || "")}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td colspan="4">Jami</td><td class="r g-num">${som(tot)}</td><td></td></tr></tfoot></table></div>` : ""}`;
  }

  /* ── oynalar ── */
  let layer = null;
  function closeLayer() { if (layer) { layer.remove(); layer = null; } document.removeEventListener("keydown", onEsc, true); }
  function onEsc(ev) { if (ev.key === "Escape" && layer) { ev.preventDefault(); ev.stopPropagation(); closeLayer(); } }
  function openLayer(html, mid, bind) {
    closeLayer();
    const wrap = document.createElement("div");
    wrap.className = "tpt g-shade" + (mid ? " mid" : ""); wrap.innerHTML = html;
    wrap.addEventListener("click", (ev) => { if (ev.target === wrap) closeLayer(); });
    document.body.append(wrap); layer = wrap;
    document.addEventListener("keydown", onEsc, true);
    qa("[data-x]", wrap).forEach((b) => b.onclick = closeLayer);
    bind && bind(wrap);
    const f = q("[autofocus]", wrap); if (f) f.focus();
  }
  const hdr = (t) => `<div class="g-row" style="flex-wrap:nowrap"><h2 style="flex:1">${t}</h2><button class="g-btn sm ghost" type="button" data-x aria-label="Yopish">✕</button></div>`;
  function confirmG(title, text, yes, fn) {
    openLayer(`<div class="g-dlg" role="dialog" aria-modal="true">${hdr(e(title))}<div>${e(text)}</div>
      <div class="g-foot2"><button class="g-btn" type="button" data-x>Bekor qilish</button><button class="g-btn pri" type="button" data-yes>${e(yes)}</button></div></div>`, true,
      (w) => { q("[data-yes]", w).onclick = () => { closeLayer(); fn(); }; });
  }

  // kun tanlash — o'z kalendarimiz (brauzerning sana oynasiga bog'liq emas): o'tgan kunlar bosiladi, kelajak — yo'q
  // o = {title, cur, mo, c (dars kunlari va kelganlar soni uchun), pick(d), back()}
  function dayPicker(o) {
    const t = today(), mo = o.mo || (o.cur || t).slice(0, 7), first = pd(mo + "-01"), off = (first.getDay() + 6) % 7, dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const prevM = iso(new Date(first.getFullYear(), first.getMonth() - 1, 1)).slice(0, 7), nextM = iso(new Date(first.getFullYear(), first.getMonth() + 1, 1)).slice(0, 7);
    const c = o.c;
    let cal = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map((x) => `<span class="h">${x}</span>`).join("");
    for (let i = 0; i < off; i++) cal += "<span></span>";
    for (let i = 1; i <= dim; i++) {
      const d = `${mo}-${String(i).padStart(2, "0")}`, k = c ? c.students.filter((s) => (s.marks || {})[d] === "ot").length : 0;
      const cls = d === o.cur ? "s" : k ? "c" : c && lessonDay(c, d) && d <= t ? "l" : "";
      cal += d <= t || o.future ? `<button type="button" class="${cls} g-num" data-day="${d}" aria-label="${dm(d)}${k ? `, ${k} kishi kelgan` : ""}">${i}</button>` : `<span class="g-num g-fut">${i}</span>`;
    }
    const back = () => { if (o.back) o.back(); else closeLayer(); };
    openLayer(`<div class="g-dlg" role="dialog" aria-modal="true" aria-label="${e(o.title)}">${hdr(e(o.title))}
      <div class="g-row" style="flex-wrap:nowrap"><h3 style="flex:1">${MN[+mo.slice(5) - 1]} ${mo.slice(0, 4)}</h3>
        <span class="g-mnav"><button class="g-btn sm ghost" type="button" data-m="${prevM}" aria-label="Oldingi oy">‹</button><button class="g-btn sm ghost" type="button" data-m="${nextM}" aria-label="Keyingi oy" ${nextM > t.slice(0, 7) && !o.future ? "disabled" : ""}>›</button></span></div>
      <div class="g-cal">${cal}</div>
      ${c ? `<div class="g-legend"><span><i style="background:var(--g-ok)"></i>kimdir kelgan</span><span><i style="background:var(--g-soft)"></i>dars kuni</span></div>` : ""}
      <div class="g-foot2"><button class="g-btn" type="button" data-back>Bekor qilish</button><button class="g-btn" type="button" data-day="${t}">Bugun</button></div></div>`, true, (w) => {
      qa("[data-x],[data-back]", w).forEach((b) => b.onclick = back);
      qa("[data-m]", w).forEach((b) => b.onclick = () => dayPicker(Object.assign({}, o, {mo: b.dataset.m})));
      qa("[data-day]", w).forEach((b) => b.onclick = () => { closeLayer(); o.pick(b.dataset.day); });
    });
  }

  // o'quvchi oynasi
  function studentCard(si, month) {
    const c = G(), s = c.students[si]; if (!s) return;
    const paid = c.kind === "paid", a = paid ? acct(c, s) : null, t = today();
    const mo = month || t.slice(0, 7), first = pd(mo + "-01"), off = (first.getDay() + 6) % 7, dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    let cal = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map((x) => `<span class="h">${x}</span>`).join("");
    for (let i = 0; i < off; i++) cal += "<span></span>";
    for (let i = 1; i <= dim; i++) { const d = `${mo}-${String(i).padStart(2, "0")}`, on = (s.marks || {})[d] === "ot", pre = !inG(s, d), ab = c.kind === "club" ? (s.abs || {})[d] : "", cls = on ? "c" : pre ? "g-fut" : ab ? "tg-" + ab : lessonDay(c, d) && d <= t ? "l" : "";
      // o'tgan kunlar — bosiladi: keldi / bekor (tezkor yo'qlama); guruhga qo'shilishdan oldingi kunlar — xira
      cal += d <= t && !pre ? `<button type="button" class="${cls} g-num" data-cd="${d}" aria-pressed="${on}" aria-label="${dm(d)}${on ? " — keldi" : ""}">${i}</button>` : `<span class="${cls} g-num">${i}</span>`; }
    let big = "";
    if (paid) {
      if (!a.k) big = `<span class="g-pill p-mut">Paket tanlanmagan</span><span class="g-muted">«Ma'lumotni tahrirlash» orqali paket tanlang</span>`;
      else if (a.left < 0) big = `<span class="g-pill p-bad">Qarz</span><strong class="g-num" style="color:var(--g-bad)">${som(a.money)}</strong><span class="g-muted">${-a.left} dars to'lanmasdan o'tilgan · 1 dars = ${som(a.one)}</span>`;
      else if (a.left === 0) big = `<span class="g-pill p-warn">To'lov vaqti</span><strong>0 dars qoldi</strong><span class="g-muted">Keyingi darsdan oldin to'lash kerak</span>`;
      else big = `<span class="g-pill ${a.left <= 1 ? "p-warn" : "p-ok"}">Oldindan to'langan</span><strong class="g-num">${a.left} dars qoldi</strong><span class="g-muted">≈ ${som(a.money)} oldindan to'langan</span>`;
    }
    const ph = s.par && s.par.phone ? s.par.phone : "";
    const prevM = iso(new Date(first.getFullYear(), first.getMonth() - 1, 1)).slice(0, 7), nextM = iso(new Date(first.getFullYear(), first.getMonth() + 1, 1)).slice(0, 7);
    openLayer(`<aside class="g-drawer" role="dialog" aria-modal="true" aria-label="${e(s.name)}">
      <div class="g-row" style="flex-wrap:nowrap"><span class="g-av" style="width:44px;height:44px;${avs(s.name)}">${e(ini(s.name))}</span><div style="flex:1;min-width:0"><h2>${e(s.name)}</h2><span class="g-muted">${e(c.name)}${ph ? " · ota-ona: " + (typeof fmtPhone === "function" ? fmtPhone(ph) : e(ph)) : ""}</span></div><button class="g-btn sm ghost" type="button" data-x aria-label="Yopish">✕</button></div>
      ${paid ? `<div class="g-card g-big">${big}</div>
      ${a.k ? `<div class="g-card" style="display:flex;flex-direction:column;gap:8px"><div class="g-row"><h3 style="flex:1">Hisob</h3><span class="g-muted">${e(a.k.name)} · ${som(a.k.sum)}</span></div>
        <div class="g-kv g-num"><span>Sotib olingan darslar</span><b>${a.bought}</b></div>
        <div class="g-kv g-num"><span>Kelgan kunlar</span><b>− ${a.used}</b></div>
        <div class="g-kv tot g-num"><span>Qoldiq</span><b style="color:${a.left < 0 ? "var(--g-bad)" : "var(--g-ok)"}">${a.left > 0 ? "+" : ""}${a.left} dars</b></div></div>` : ""}
      <div class="g-row"><button class="g-btn pri" type="button" data-pay style="flex:1">To'lov qabul qilish</button><button class="g-btn" type="button" data-remind>Ota-onaga eslatma</button></div>` : ""}
      <div class="g-card" style="display:flex;flex-direction:column;gap:10px"><div class="g-row" style="flex-wrap:nowrap"><h3 style="flex:1">${MN[+mo.slice(5) - 1]}: kelgan kunlar</h3>
        <span class="g-mnav"><button class="g-btn sm ghost" type="button" data-m="${prevM}" aria-label="Oldingi oy">‹</button><span class="g-pill p-ok g-num">${came(s).filter((d) => d.startsWith(mo)).length} kun</span><button class="g-btn sm ghost" type="button" data-m="${nextM}" aria-label="Keyingi oy" ${nextM > t.slice(0, 7) ? "disabled" : ""}>›</button></span></div>
        <div class="g-cal">${cal}</div>
        <div class="g-legend"><span><i style="background:var(--g-ok)"></i>keldi</span><span><i style="background:var(--g-soft)"></i>dars bo'lgan, kelmagan</span>${c.kind === "club" ? `<span><i style="background:var(--g-warn)"></i>sababli</span><span><i style="background:var(--g-bad)"></i>sababsiz</span>` : ""}<span>kunni bosing — keldi / bekor</span></div></div>
      ${paid ? `<div class="g-card" style="display:flex;flex-direction:column;gap:8px"><h3>To'lovlar</h3>${(s.pays || []).length ? s.pays.slice().sort((x, y) => String(y.d).localeCompare(String(x.d))).map((p) => `<div class="g-kv g-num"><span>${p.d ? dm(p.d) : "—"}${p.how ? " · " + e(p.how) : ""}</span><span>${payLessons(c, s, p)} dars · <b>${som(p.sum)}</b> <button class="g-btn sm ghost" type="button" data-pdel="${e(p.id)}" aria-label="To'lovni o'chirish" title="O'chirish">✕</button></span></div>`).join("") : `<span class="g-muted">Hali to'lov yo'q</span>`}</div>` : ""}
      <div class="g-row"><button class="g-btn sm" type="button" data-edit>Ma'lumotni tahrirlash</button><span class="g-sp"></span><button class="g-btn sm dang" type="button" data-off>Guruhdan chiqarish</button></div>
    </aside>`, false, (w) => {
      const pb = q("[data-pay]", w); if (pb) pb.onclick = () => payDialog(si);
      qa("[data-m]", w).forEach((b) => b.onclick = () => studentCard(si, b.dataset.m));
      qa("[data-cd]", w).forEach((b) => b.onclick = () => { const d = b.dataset.cd; if (c.kind === "club") setClub(c, s, d, TGR.st(s, d) === "c" ? "" : "c"); else mark(c, s, d, (s.marks || {})[d] !== "ot"); save(); draw(); studentCard(si, mo); });
      const rm = q("[data-remind]", w); if (rm) rm.onclick = () => remind(c, s);
      q("[data-edit]", w).onclick = () => studentDialog(si);
      q("[data-off]", w).onclick = () => removeStu(c, s);
      qa("[data-pdel]", w).forEach((b) => b.onclick = () => {
        const p = s.pays.find((x) => x.id === b.dataset.pdel); if (!p) return;
        confirmG("To'lovni o'chirish", `${p.d ? dm(p.d) : ""} · ${som(p.sum)} to'lov o'chiriladi.`, "O'chirish", () => {
          s.pays.splice(s.pays.indexOf(p), 1); save(); draw(); studentCard(si, mo); toast("To'lov o'chirildi");
        });
      });
    });
  }
  function removeStu(c, s) {
    confirmG("Guruhdan chiqarish", c.kind === "club" ? `${s.name} guruhdan chiqariladi. Kelgan kunlari va o'tgan darslar davomati saqlanadi, jurnaldagi «Chiqqan» ustuniga bugungi sana yoziladi. Keyin «Guruhdan chiqarilganlar»dan qaytarish mumkin.` : `${s.name} guruhdan chiqariladi. Kelgan kunlari va to'lovlari saqlanib qoladi.`, "Chiqarish", () => {
      const i = c.students.indexOf(s); if (i < 0) return;
      c.students.splice(i, 1); s.off_at = today(); (c.students_off = c.students_off || []).push(s);
      if (c.gsar === s.id) delete c.gsar;
      save(); draw(); toast(`${s.name} guruhdan chiqarildi`);
    });
  }
  // to'garak a'zolari: sinfi, ota-ona arizasi, sardor (★), davomat — bitta ro'yxatda
  const schoolCls = () => D.classes.filter((x) => !isG(x) && x.students && x.students.length);
  function attPct(c, s) {
    const P = TGR.period(c), t = today(); let n = 0, k = 0;
    for (const d of Object.keys(Object.assign({}, s.marks, s.abs))) if (d >= P.from && d <= t && inG(s, d)) { n++; if (s.marks && s.marks[d] === "ot") k++; }
    return n ? Math.round(k / n * 100) + "%" : "—";
  }
  function clubStuHtml(c) {
    const sd = TGR.sardor(c), ar = c.students.filter((s) => s.ar).length, off = offOf(c).length;
    return `<div class="g-card tg-stu">
      <div class="g-row"><b class="g-num">${c.students.length} a'zo</b><span class="g-muted" style="font-size:12.5px">· arizasi bor: ${ar} · sardor: ${sd ? e(sd.name) : "yo'q"}</span><span class="g-sp"></span>
        ${schoolCls().length ? `<button class="g-btn sm" type="button" data-tgpick>＋ Sinfdan tanlash</button>` : ""}<button class="g-btn sm" type="button" data-addst>＋ Bittasini qo'shish</button></div>
      ${c.students.length ? `<div class="tg-bulk2"><b style="font-size:12.5px">Hammasiga:</b><button class="g-btn sm" type="button" data-tgallar ${ar === c.students.length ? "disabled" : ""}>Ariza bor</button><span class="g-muted" style="font-size:12.5px">yoki qatordagi tugmani bosing · ★ — sardor</span></div>
      <datalist id="tg-cls">${[...new Set(schoolCls().map((x) => x.name))].map((n) => `<option value="${e(n)}"></option>`).join("")}</datalist>
      <div class="tg-sl"><div class="tg-sr tg-sh"><span>№</span><span>A'zo</span><span>Sinfi</span><span>Ota-ona arizasi</span><span>Sardor</span><span>Davomat</span><span></span></div>
      ${c.students.map((s, si) => `<div class="tg-sr"><span class="tg-n g-num">${si + 1}</span><button class="tg-nm" type="button" data-open="${si}"><b>${e(s.name)}</b></button>
        <input class="g-inp tg-cl" list="tg-cls" data-tgcl="${si}" value="${e(s.cls || "")}" placeholder="sinf" aria-label="${e(s.name)} — sinfi" maxlength="20">
        <button class="tg-ar ${s.ar ? "on" : ""}" type="button" data-tgar="${si}" aria-pressed="${!!s.ar}">${s.ar ? `✓ bor · ${s.ar.slice(8, 10)}.${s.ar.slice(5, 7)}` : "Ariza yo'q"}</button>
        <button class="tg-star ${s === sd ? "on" : ""}" type="button" data-tgsd="${si}" aria-pressed="${s === sd}" aria-label="${e(s.name)} — sardor" title="Sardor">★</button>
        <span class="tg-pc g-num">${attPct(c, s)}</span>
        <button class="g-btn sm ghost tg-out" type="button" data-tgout="${si}">Chiqarish</button></div>`).join("")}</div>` : `<div class="g-muted">Guruhda hali a'zo yo'q.</div>`}
      ${off ? `<button class="g-link" type="button" data-offl>Guruhdan chiqarilganlar (${off})</button>` : ""}</div>`;
  }
  // maktab sinflaridan belgilab qo'shish — sinfi o'zi yoziladi
  function pickDialog(ci0) {
    const c = G(), L = schoolCls(); if (!L.length) return;
    const x = L.find((k) => D.classes.indexOf(k) === ci0) || L[0];
    const have = new Set(allOf(c).map((s) => normName(s.name))), sel = new Set();
    const rows = x.students.map((s) => ({n: s.name, in: have.has(normName(s.name))}));
    openLayer(`<div class="g-dlg" role="dialog" aria-modal="true" aria-label="Sinfdan tanlash">${hdr("Sinfdan tanlash")}
      <div class="tg-mos">${L.map((k) => `<button type="button" class="g-btn sm ${k === x ? "pri" : ""}" data-pc="${D.classes.indexOf(k)}">${e(k.name)}</button>`).join("")}</div>
      <div class="g-row"><span class="g-muted" style="flex:1;font-size:12.5px">${e(x.name)} · ${x.students.length} o'quvchi · ${rows.filter((r) => r.in).length} tasi allaqachon a'zo</span><button class="g-btn sm ghost" type="button" data-pall>Hammasini belgilash</button></div>
      <div class="tg-pl">${rows.map((r, i) => `<label class="tg-ck"><input type="checkbox" data-pi="${i}" ${r.in ? "checked disabled" : ""}><span>${e(r.n)}</span>${r.in ? `<span class="g-pill p-ok">a'zo</span>` : ""}</label>`).join("")}</div>
      <span class="g-muted" style="font-size:12.5px">Sinfi «${e(x.name)}» bo'lib yoziladi, guruhga qo'shilgan sana — bugun.</span>
      <div class="g-foot2"><button class="g-btn" type="button" data-x>Bekor qilish</button><button class="g-btn pri" type="button" data-padd disabled>Qo'shish</button></div></div>`, true, (w) => {
      const upd = () => { const b = q("[data-padd]", w); b.disabled = !sel.size; b.textContent = sel.size ? `${sel.size} tasini qo'shish` : "Qo'shish"; };
      qa("[data-pc]", w).forEach((b) => b.onclick = () => pickDialog(+b.dataset.pc));
      qa("[data-pi]", w).forEach((i) => i.onchange = () => { if (i.checked) sel.add(+i.dataset.pi); else sel.delete(+i.dataset.pi); upd(); });
      q("[data-pall]", w).onclick = () => { qa("[data-pi]:not(:disabled)", w).forEach((i) => { i.checked = true; sel.add(+i.dataset.pi); }); upd(); };
      q("[data-padd]", w).onclick = () => {
        const t = today(); let n = 0;
        for (const i of sel) { const r = rows[i]; if (!r || r.in || c.students.some((s) => normName(s.name) === normName(r.n))) continue; c.students.push({id: newSid(), name: r.n, marks: {}, joined: t, cls: x.name}); n++; }
        save(); closeLayer(); draw(); toast(`${n} a'zo qo'shildi (${x.name})`);
      };
    });
  }
  function remind(c, s) {
    const a = acct(c, s);
    const txt = `Assalomu alaykum! «${c.name}» guruhi: ${s.name}${a.k ? ` — ${a.k.name} paketi` : ""}. ${a.left < 0 ? `${-a.left} dars to'lanmagan, qarz ${som(a.money)}.` : a.left === 0 ? "To'langan darslar tugadi, keyingi paket uchun to'lov qilishingizni so'raymiz." : `${a.left} dars qoldi.`} Rahmat!`;
    const done = () => toast("Eslatma matni nusxalandi — Telegram yoki SMS ga qo'ying");
    try { navigator.clipboard.writeText(txt).then(done, () => toast(txt)); } catch (err) { toast(txt); }
  }

  // to'lov oynasi
  function payDialog(si0) {
    const c = G(); if (!c.students.length) return;
    if (!(c.packs || []).length) { toast("Avval «Guruh sozlamalari»da paket qo'shing"); return setDialog(false); }
    const s0 = c.students[si0 < 0 ? 0 : si0];
    const P = {si: si0 < 0 ? 0 : si0, pk: (pkgOf(c, s0) || c.packs[0]).id, sum: (pkgOf(c, s0) || c.packs[0]).sum, how: "Naqd", dmode: "t", dd: ""};
    const t = today(), y = iso(new Date(pd(t).getFullYear(), pd(t).getMonth(), pd(t).getDate() - 1));
    const draw2 = () => {
      const s = c.students[P.si], a = acct(c, s), k = c.packs.find((x) => x.id === P.pk) || c.packs[0];
      const one = k.n ? k.sum / k.n : 0, lessons = one > 0 ? Math.floor(P.sum / one + 1e-9) : 0;
      // boshqa paketga o'tsa, qoldiq yangi paket narxida hisoblanadi
      const cur = s.pkg === k.id ? a.left : a.left, after = cur + lessons;
      openLayer(`<div class="g-dlg" role="dialog" aria-modal="true" aria-label="To'lov qabul qilish">${hdr("To'lov qabul qilish")}
        <div class="g-fld"><label for="g-ps">O'quvchi</label><select id="g-ps" class="g-inp">${c.students.map((x, i) => `<option value="${i}" ${i === P.si ? "selected" : ""}>${e(x.name)}</option>`).join("")}</select></div>
        <div class="g-fld"><span class="g-lbl">Paket</span><div class="g-chips eq">${c.packs.map((x) => `<button type="button" class="g-chip ${x.id === k.id ? "on" : ""}" data-pk="${e(x.id)}">${e(x.name)}<small>${som(x.sum)} · 1 dars ${som(x.n ? x.sum / x.n : 0)}</small></button>`).join("")}</div></div>
        <div class="g-fld"><label for="g-pm">Summa, so'm</label><input id="g-pm" class="g-inp g-num" inputmode="numeric" value="${sp3(P.sum)}"></div>
        <div class="g-fld"><span class="g-lbl">Sana</span><div class="g-chips eq3">
          <button type="button" class="g-chip ${P.dmode === "t" ? "on" : ""}" data-dm="t">Bugun<small>${dm(t)}</small></button>
          <button type="button" class="g-chip ${P.dmode === "y" ? "on" : ""}" data-dm="y">Kecha<small>${dm(y)}</small></button>
          <button type="button" class="g-chip ${P.dmode === "o" ? "on" : ""}" id="g-pd">${P.dmode === "o" && P.dd ? dm(P.dd) : "Boshqa kun"}<small>kalendardan</small></button></div></div>
        <div class="g-fld"><span class="g-lbl">Usul</span><div class="g-chips eq4">${HOW.map((h) => `<button type="button" class="g-chip ${P.how === h ? "on" : ""}" data-how="${h}">${h}</button>`).join("")}</div></div>
        <div class="g-after">${a.k || s.pkg !== k.id ? `Hozir: <b>${a.left < 0 ? "qarz " + (-a.left) + " dars" : a.left + " dars qoldi"}</b> → to'lovdan keyin: <b style="color:${after < 0 ? "var(--g-bad)" : "var(--g-ok)"}">${after < 0 ? "qarz " + (-after) + " dars" : after + " dars qoladi"}</b><br>` : ""}
          <span class="g-muted">${som(P.sum)} = ${lessons} dars${one > 0 && P.sum - lessons * one > 0.5 ? ` (${som(P.sum - lessons * one)} darsga yetmaydi)` : ""}</span></div>
        <div class="g-foot2"><button class="g-btn" type="button" data-x>Bekor qilish</button><button class="g-btn pri" type="button" data-save>Saqlash</button></div></div>`, true, (w) => {
        q("#g-ps", w).onchange = (ev) => { P.si = +ev.target.value; const kk = pkgOf(c, c.students[P.si]) || c.packs[0]; P.pk = kk.id; P.sum = kk.sum; draw2(); };
        qa("[data-pk]", w).forEach((b) => b.onclick = () => { const kk = c.packs.find((x) => x.id === b.dataset.pk); P.pk = kk.id; P.sum = kk.sum; draw2(); });
        qa("[data-how]", w).forEach((b) => b.onclick = () => { P.how = b.dataset.how; draw2(); });
        qa("[data-dm]", w).forEach((b) => b.onclick = () => { P.dmode = b.dataset.dm; draw2(); });
        q("#g-pd", w).onclick = () => { const pm0 = q("#g-pm", w); P.sum = +pm0.value.replace(/\D/g, "") || 0; dayPicker({title: "To'lov sanasi", cur: P.dd || t, pick: (x) => { P.dmode = "o"; P.dd = x; draw2(); }, back: draw2}); };
        const pm = q("#g-pm", w); pm.onchange = () => { P.sum = +pm.value.replace(/\D/g, "") || 0; draw2(); };
        pm.oninput = () => { const v = pm.value.replace(/\D/g, ""); pm.value = v ? sp3(+v) : ""; };
        q("[data-save]", w).onclick = () => {
          P.sum = +pm.value.replace(/\D/g, "") || 0;
          if (!(P.sum > 0)) { toast("Summani yozing"); return; }
          const s2 = c.students[P.si], k2 = c.packs.find((x) => x.id === P.pk), one2 = k2.n ? k2.sum / k2.n : 0, pk = one2 > 0 ? Math.floor(P.sum / one2 + 1e-9) : 0;
          const d = P.dmode === "y" ? y : P.dmode === "o" && P.dd ? P.dd : t;
          // eski to'lovlarning dars soni avvalgi paket narxida qotiriladi, keyin paket almashtiriladi
          (s2.pays || []).forEach((p) => { if (!p.pk) p.pk = payLessons(c, s2, p) || undefined; });
          s2.pkg = k2.id; c.rc = (Math.trunc(+c.rc) || 0) + 1;
          (s2.pays = s2.pays || []).push({id: "p" + newSid(), no: c.rc, d, m: d.slice(0, 7), sum: P.sum, pk, how: P.how, note: ""});
          save(); closeLayer(); draw(); toast(`${s2.name}: ${som(P.sum)} yozildi (${pk} dars)`);
        };
      });
    };
    draw2();
  }

  // guruh sozlamalari / yangi guruh
  // host — to'garakda «Sozlamalar» tabi ichida (oyna emas)
  function setDialog(isNew, host) {
    const c0 = isNew ? null : G(), P0 = c0 ? TGR.period(c0) : TGR.period({}), h0 = c0 ? TGR.head(c0) : TGR.head({});
    const F = {name: c0 ? c0.name : "", kind: c0 ? c0.kind : "paid", days: c0 ? daysOf(c0).slice() : [1, 3, 5], time: c0 && timeOf(c0) ? timeOf(c0) : "15:00", dur: c0 && c0.gdur ? c0.gdur : 90,
      packs: c0 && c0.packs ? c0.packs.map((p) => Object.assign({}, p)) : [{id: "pk" + newSid(), name: "8 dars", n: 8, sum: 400000}],
      gk: c0 ? TGR.kindOf(c0) : "mak", from: P0.from, to: P0.to, room: c0 && c0.groom || "", tch: h0.tch || "", dir: h0.dir || "", dird: h0.dird || "", org: h0.org || "", jo: false};
    const show = (html, bind) => { if (host) { if (!host.isConnected) return; host.innerHTML = html; bind(host); } else openLayer(html, true, bind); };
    const read = (w) => {
      F.name = q("#g-n", w).value; F.time = q("#g-t", w).value; if (q("#g-l", w)) F.dur = +q("#g-l", w).value;
      for (const [id, k] of [["#g-rm", "room"], ["#g-th", "tch"], ["#g-dr", "dir"], ["#g-or", "org"]]) { const i = q(id, w); if (i) F[k] = i.value; }
      const dt = q("#g-jo", w); if (dt) F.jo = dt.open;
      qa("[data-pki]", w).forEach((r) => { const p = F.packs[+r.dataset.pki]; if (!p) return; p.name = q(".pn", r).value; p.n = Math.trunc(+q(".pc", r).value.replace(/\D/g, "")) || 0; p.sum = +q(".ps", r).value.replace(/\D/g, "") || 0; });
    };
    const club = () => F.kind === "club", K = TGR.KIND;
    const fd = (d) => `${dm(d)} ${d.slice(0, 4)}`;
    const clubF = () => `<div class="g-fld"><span class="g-lbl">To'garak turi</span><div class="g-chips tg-kd">${Object.entries(K).map(([kk, v]) => `<button type="button" class="g-chip ${F.gk === kk ? "on" : ""}" data-gk="${kk}" aria-pressed="${F.gk === kk}">${v[0]}<small>${v[1]}</small></button>`).join("")}</div>
        <span class="g-muted" style="font-size:12.5px">Turini tanlasangiz, dars kunlari va davomiylik talabga mos qilib qo'yiladi — keyin o'zgartirsa bo'ladi.</span></div>`;
    const clubF2 = () => { const k = K[F.gk], h = Math.round(F.days.length * F.dur / 45 * 10) / 10, ok = !k[2] || h === k[2];
      return `<div class="tg-calc">Haftasiga <b class="${ok ? "ok" : "bad"}">${String(h).replace(".", ",")} akademik soat</b>${k[2] ? (ok ? " — talabga mos ✓" : ` — ${k[0]} uchun ${k[2]} soat kerak`) : ""}</div>
      <div class="g-frow"><div class="g-fld"><span class="g-lbl">Mashg'ulotlar boshlanadi</span><button type="button" class="g-inp g-jn g-num" id="g-pf">${fd(F.from)}</button></div><div class="g-fld"><span class="g-lbl">Tugaydi</span><button type="button" class="g-inp g-jn g-num" id="g-pt">${fd(F.to)}</button></div></div>
      <div class="g-fld"><label for="g-rm">Xona (ixtiyoriy)</label><input id="g-rm" class="g-inp" value="${e(F.room)}" placeholder="Masalan: 24-xona" maxlength="40"></div>
      <details class="tg-sec" id="g-jo" ${F.jo || !(F.tch && F.dir && F.dird) ? "open" : ""}><summary>Jurnal sarlavhasi uchun ${F.tch && F.dir && F.dird ? `<span class="g-pill p-ok">to'ldirilgan</span>` : `<span class="g-pill p-warn">to'ldiring</span>`}</summary><div>
        <div class="g-fld"><label for="g-th">To'garak rahbari (F.I.Sh. to'liq)</label><input id="g-th" class="g-inp" value="${e(F.tch)}" placeholder="Masalan: Otaboboyev Akmal" maxlength="160"></div>
        <div class="g-frow"><div class="g-fld"><label for="g-dr">Jadvalni tasdiqlagan direktor</label><input id="g-dr" class="g-inp" value="${e(F.dir)}" placeholder="Masalan: Karimov B." maxlength="160"></div>
          <div class="g-fld"><span class="g-lbl">Tasdiq sanasi</span><button type="button" class="g-inp g-jn g-num" id="g-dd">${F.dird ? fd(F.dird) : "Tanlang"}</button></div></div>
        <div class="g-fld"><label for="g-or">Maktab</label><input id="g-or" class="g-inp" value="${e(F.org)}" placeholder="Masalan: 81-son umumiy o'rta ta'lim maktabi" maxlength="160"></div></div></details>
      <span class="g-muted" style="font-size:12.5px;line-height:1.4">Kunlar, vaqt yoki davomiylik o'zgarsa — sanasi bilan jurnalning «Jadval o'zgarishlari» betiga o'zi yoziladi. Sardor — A'zolar ro'yxatida ★.</span>`; };
    const durF = () => club() ? `<div class="g-fld"><span class="g-lbl">Davomiyligi</span><div class="g-chips tg-du">${[45, 90, 135].concat([45, 90, 135].includes(F.dur) ? [] : [F.dur]).map((x) => `<button type="button" class="g-chip ${F.dur === x ? "on" : ""}" data-du="${x}" aria-pressed="${F.dur === x}">${x} daq<small>${String(Math.round(x / 45 * 10) / 10).replace(".", ",")} soat</small></button>`).join("")}</div></div>`
      : `<div class="g-fld"><label for="g-l">Dars davomiyligi</label><select id="g-l" class="g-inp">${DURS.map((x) => `<option value="${x}" ${x === F.dur ? "selected" : ""}>${x} daqiqa</option>`).join("")}</select></div>`;
    const draw2 = () => show(`<div class="g-dlg ${host ? "tg-inl" : ""}" ${host ? "" : `role="dialog" aria-modal="true" aria-label="${isNew ? "Yangi guruh" : "Guruh sozlamalari"}"`}>${host ? "" : hdr(isNew ? "Yangi guruh" : "Guruh sozlamalari")}
      <div class="g-fld"><label for="g-n">Nomi</label><input id="g-n" class="g-inp" value="${e(F.name)}" placeholder="Masalan: Ingliz tili A1" ${isNew ? "autofocus" : ""}></div>
      <div class="g-fld"><span class="g-lbl">Turi</span><div class="g-chips eq"><button type="button" class="g-chip ${F.kind === "paid" ? "on" : ""}" data-kind="paid">Pullik ta'lim<small>paket va to'lov bor</small></button><button type="button" class="g-chip ${F.kind === "club" ? "on" : ""}" data-kind="club">To'garak<small>bepul, faqat kelgan kunlar</small></button></div></div>
      ${club() ? clubF() : ""}
      <div class="g-fld"><span class="g-lbl">Dars kunlari</span><div class="g-chips wd">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="g-chip ${F.days.includes(d) ? "on" : ""}" data-wd="${d}" aria-pressed="${F.days.includes(d)}">${WDS[d]}</button>`).join("")}</div></div>
      <div class="g-frow"><div class="g-fld"><label for="g-t">Dars vaqti</label><select id="g-t" class="g-inp g-num">${TIMES.concat(TIMES.includes(F.time) ? [] : [F.time]).map((x) => `<option ${x === F.time ? "selected" : ""}>${x}</option>`).join("")}</select></div>
        ${club() ? "" : durF()}</div>
      ${club() ? durF() + clubF2() : ""}
      ${F.kind === "paid" ? `<div class="g-fld"><span class="g-lbl">Paketlar (narxlar)</span>
        <div style="display:flex;flex-direction:column;gap:8px">${F.packs.map((p, i) => `<div class="g-pk" data-pki="${i}"><div class="g-pkh"><input class="g-inp pn" value="${e(p.name)}" placeholder="Masalan: 8 dars" aria-label="Paket nomi"><button class="g-btn sm ghost" type="button" aria-label="Paketni o'chirish" data-pdel="${i}">✕</button></div>
          <div class="g-frow"><div class="g-fld"><label>Darslar soni</label><input class="g-inp g-num pc" inputmode="numeric" value="${p.n || ""}"></div><div class="g-fld"><label>Narxi, so'm</label><input class="g-inp g-num ps" inputmode="numeric" value="${p.sum ? sp3(p.sum) : ""}"></div></div></div>`).join("")}
        <button class="g-btn" type="button" data-padd>＋ Paket qo'shish</button></div>
        <span class="g-muted" style="font-size:12.5px;line-height:1.4">Narxni o'zgartirsangiz, eski to'lovlar o'zgarmaydi — ular nechta dars sotib olingani bilan saqlangan.</span></div>` : ""}
      <div class="g-foot2"><button class="g-btn" type="button" ${host ? "data-reset" : "data-x"}>Bekor qilish</button><button class="g-btn pri" type="button" data-save>Saqlash</button></div>
      ${isNew ? "" : `<button class="g-btn ghost dang" type="button" data-arch>${c0.garch ? "Arxivdan chiqarish" : "Guruhni arxivlash"}</button>`}</div>`, (w) => {
      qa("[data-kind]", w).forEach((b) => b.onclick = () => { read(w); F.kind = b.dataset.kind; if (club() && ![45, 90, 135].includes(F.dur)) F.dur = 90; draw2(); });
      qa("[data-wd]", w).forEach((b) => b.onclick = () => { const d = +b.dataset.wd, on = F.days.includes(d); F.days = on ? F.days.filter((x) => x !== d) : F.days.concat(d); if (club()) { read(w); draw2(); return; } b.classList.toggle("on", !on); b.setAttribute("aria-pressed", String(!on)); });
      qa("[data-gk]", w).forEach((b) => b.onclick = () => { read(w); F.gk = b.dataset.gk; const k = K[F.gk]; if (k[4]) { F.days = k[4].slice(); F.dur = k[5]; } draw2(); });
      qa("[data-du]", w).forEach((b) => b.onclick = () => { read(w); F.dur = +b.dataset.du; draw2(); });
      for (const [id, k, tt] of [["#g-pf", "from", "Mashg'ulotlar boshlanadi"], ["#g-pt", "to", "Mashg'ulotlar tugaydi"], ["#g-dd", "dird", "Jadval tasdiqlangan sana"]]) { const b = q(id, w); if (b) b.onclick = () => { read(w); dayPicker({title: tt, cur: F[k] || today(), future: true, pick: (x) => { F[k] = x; draw2(); }, back: () => { if (!host) draw2(); else closeLayer(); }}); }; }
      const rs = q("[data-reset]", w); if (rs) rs.onclick = () => draw();
      qa("[data-pdel]", w).forEach((b) => b.onclick = () => { read(w); F.packs.splice(+b.dataset.pdel, 1); draw2(); });
      const pa = q("[data-padd]", w); if (pa) pa.onclick = () => { read(w); F.packs.push({id: "pk" + newSid(), name: "", n: 12, sum: 0}); draw2(); };
      qa(".ps", w).forEach((inp) => inp.oninput = () => { const v = inp.value.replace(/\D/g, ""); inp.value = v ? sp3(+v) : ""; });
      const ar = q("[data-arch]", w); if (ar) ar.onclick = () => { c0.garch = !c0.garch || undefined; if (!c0.garch) delete c0.garch; save(); closeLayer(); T.scr = "home"; T.arch = false; draw(); toast(c0.garch ? `«${c0.name}» arxivga olindi` : `«${c0.name}» arxivdan chiqarildi`); };
      q("[data-save]", w).onclick = () => {
        read(w);
        const name = F.name.trim(); if (!name) { toast("Guruh nomini yozing"); return; }
        if (D.classes.some((x) => x !== c0 && x.name === name && isG(x))) { toast("Bunday nomli guruh bor"); return; }
        const packs = F.packs.filter((p) => p.n > 0 && p.sum > 0).map((p) => ({id: p.id, name: p.name.trim() || `${p.n} dars`, n: Math.min(9999, p.n), sum: p.sum}));
        if (F.kind === "paid" && !packs.length) { toast("Kamida bitta paket kiriting: darslar soni va narxi"); return; }
        if (F.kind === "club" && F.from > F.to) { toast("Mashg'ulotlar boshlanishi tugashidan keyin bo'lmasin"); return; }
        // to'garak jadvali o'zgarsa — jurnalning 2-beti uchun yozuv (sana bilan)
        const was = c0 && c0.kind === "club" ? `${sched(c0)}, ${c0.gdur || 90} daqiqa` : "";
        let c = c0;
        if (!c) { c = normalize({classes: [{name, subject: "", dates: [], students: []}]}).classes[0]; D.classes.push(c); }
        c.name = name; c.kind = F.kind; c.gdays = [...new Set(F.days)].sort(); c.gtime = F.time; c.gdur = F.dur;
        if (F.kind === "paid") c.packs = packs;
        if (F.kind === "club") {
          c.gkind = F.gk; c.gfrom = F.from; c.gto = F.to; const rm = F.room.trim().slice(0, 40); if (rm) c.groom = rm; else delete c.groom;
          c.grh = Object.assign({}, c.grh, {tch: F.tch.trim().slice(0, 160), dir: F.dir.trim().slice(0, 160), org: F.org.trim().slice(0, 160)}); if (F.dird) c.grh.dird = F.dird;
          const now = `${sched(c)}, ${c.gdur} daqiqa`;
          if (was && was !== now) (c.gchg = c.gchg || []).push({d: today(), t: `Jadval o'zgardi: ${was} → ${now}`});
        }
        save(); closeLayer();
        if (isNew) { T.gi = D.classes.indexOf(c); T.scr = "grp"; T.tab = "stu"; T.day = startDay(c); T.mo = T.day.slice(0, 7); }
        draw(); toast(isNew ? `«${name}» guruhi qo'shildi — endi o'quvchilarni qo'shing` : "Saqlandi");
      };
    });
    draw2();
  }

  // o'quvchi qo'shish / tahrirlash
  function studentDialog(si) {
    const c = G(), s0 = si == null ? null : c.students[si], paid = c.kind === "paid";
    const club = c.kind === "club";
    const F = {pkg: s0 ? s0.pkg || "" : ((c.packs || [])[0] || {}).id || "", first: true, jn: s0 ? since(s0) || today() : today(), ar: s0 ? !!s0.ar : true};
    const draw2 = (keep) => openLayer(`<div class="g-dlg" role="dialog" aria-modal="true" aria-label="${s0 ? "Ma'lumotni tahrirlash" : "O'quvchi qo'shish"}">${hdr(s0 ? "Ma'lumotni tahrirlash" : "O'quvchi qo'shish")}
      <div class="g-fld"><label for="g-an">Ism familiya</label><input id="g-an" class="g-inp" value="${e(keep ? keep.name : s0 ? s0.name : "")}" placeholder="Masalan: Kamola Saidova" autofocus></div>
      <div class="g-fld"><label for="g-ap">Ota-ona telefoni (ixtiyoriy)</label><input id="g-ap" class="g-inp g-num" type="tel" value="${e(keep ? keep.phone : s0 && s0.par && s0.par.phone || "")}" placeholder="+998 __ ___ __ __"></div>
      ${club ? `<div class="g-frow"><div class="g-fld"><label for="g-ac">Sinfi</label><input id="g-ac" class="g-inp" list="tg-cls2" value="${e(keep ? keep.cls : s0 && s0.cls || "")}" placeholder="Masalan: 7-A" maxlength="20"><datalist id="tg-cls2">${[...new Set(schoolCls().map((x) => x.name))].map((n) => `<option value="${e(n)}"></option>`).join("")}</datalist></div>
        <div class="g-fld"><span class="g-lbl">Guruhga qo'shilgan sana</span><button type="button" class="g-inp g-jn g-num" id="g-aj">${dm(F.jn)} ${F.jn.slice(0, 4)}</button></div></div>
      <label class="g-check"><input type="checkbox" id="g-aa" ${F.ar ? "checked" : ""}> Ota-ona arizasi bor</label>`
      : `<div class="g-fld"><span class="g-lbl">Guruhga qo'shilgan sana</span><button type="button" class="g-inp g-jn g-num" id="g-aj">${dm(F.jn)} ${F.jn.slice(0, 4)}</button></div>`}
      ${paid && (c.packs || []).length ? `<div class="g-fld"><span class="g-lbl">Paket</span><div class="g-chips eq">${c.packs.map((x) => `<button type="button" class="g-chip ${F.pkg === x.id ? "on" : ""}" data-pk="${e(x.id)}">${e(x.name)}<small>${som(x.sum)}</small></button>`).join("")}</div></div>
      ${s0 ? "" : `<label class="g-check"><input type="checkbox" id="g-af" ${F.first ? "checked" : ""}> Birinchi to'lovni hozir qabul qilish</label>`}` : ""}
      <div class="g-foot2"><button class="g-btn" type="button" data-x>Bekor qilish</button><button class="g-btn pri" type="button" data-save>${s0 ? "Saqlash" : "Qo'shish"}</button></div></div>`, true, (w) => {
      const cur = () => { const aa = q("#g-aa", w); if (aa) F.ar = aa.checked; return {name: q("#g-an", w).value, phone: q("#g-ap", w).value, cls: q("#g-ac", w) ? q("#g-ac", w).value : ""}; };
      qa("[data-pk]", w).forEach((b) => b.onclick = () => { const af = q("#g-af", w); if (af) F.first = af.checked; F.pkg = b.dataset.pk; draw2(cur()); });
      q("#g-aj", w).onclick = () => { const af = q("#g-af", w); if (af) F.first = af.checked; const k = cur(); dayPicker({title: "Guruhga qo'shilgan sana", cur: F.jn, pick: (x) => { F.jn = x; draw2(k); }, back: () => draw2(k)}); };
      q("#g-an", w).onkeydown = (ev) => { if (ev.key === "Enter") q("[data-save]", w).click(); };
      q("[data-save]", w).onclick = () => {
        const name = q("#g-an", w).value.trim().replace(/\s+/g, " "); if (!name) { toast("Ismni yozing"); return; }
        if (c.students.some((x) => x !== s0 && x.name.toLowerCase() === name.toLowerCase())) { toast("Bu ism guruhda bor"); return; }
        let ph = q("#g-ap", w).value.replace(/\D/g, ""); if (ph.length === 9) ph = "998" + ph;
        if (ph && !/^\d{9,15}$/.test(ph)) { toast("Telefon raqami noto'g'ri"); return; }
        const s = s0 || {id: newSid(), name, marks: {}};
        s.name = name;
        // qo'shilgan sana; undan oldingi «keldi» belgilari bo'lsa — eng birinchisi hisoblanadi
        const f0 = Object.keys(s.marks || {}).filter((d) => s.marks[d] === "ot").sort()[0];
        if (f0 && f0 < F.jn) { toast(`${dm(f0)} da kelgan belgisi bor — sana ${dm(f0)} qilib saqlandi`); }
        s.joined = f0 && f0 < F.jn ? f0 : F.jn;
        if (ph) s.par = Object.assign({}, s.par, {phone: "+" + ph}); else if (s.par) { delete s.par.phone; if (!Object.keys(s.par).length) delete s.par; }
        if (club) { const k = cur(), cl = k.cls.trim().slice(0, 20); if (cl) s.cls = cl; else delete s.cls; if (F.ar) { if (!s.ar) s.ar = today(); } else delete s.ar; }
        if (paid && F.pkg) {
          // paket almashsa, eski to'lovlarning dars soni avvalgi narxda qotiriladi
          if (s.pkg !== F.pkg) (s.pays || []).forEach((p) => { if (!p.pk) p.pk = payLessons(c, s, p) || undefined; });
          s.pkg = F.pkg;
        }
        const af = q("#g-af", w), pay = !s0 && af && af.checked;
        if (!s0) c.students.push(s);
        save(); closeLayer(); draw();
        if (pay) payDialog(c.students.indexOf(s)); else { toast(s0 ? "Saqlandi" : `${name} qo'shildi`); if (s0) studentCard(si); }
      };
    });
    draw2();
  }

  // guruhdan chiqarilganlar: qaytarish mumkin (kelgan kunlari va to'lovlari saqlangan)
  function offDialog() {
    const c = G(), list = offOf(c);
    openLayer(`<div class="g-dlg" role="dialog" aria-modal="true" aria-label="Guruhdan chiqarilganlar">${hdr("Guruhdan chiqarilganlar")}
      ${list.length ? list.map((s, i) => `<div class="g-row" style="border-bottom:1px solid var(--g-line);padding-bottom:8px"><div style="flex:1;min-width:0"><b>${e(s.name)}</b><div class="g-muted" style="font-size:12.5px">${dm(s.off_at)} ${s.off_at.slice(0, 4)} da chiqarilgan · ${came(s).length} marta kelgan</div></div><button class="g-btn sm" type="button" data-back="${i}">Qaytarish</button></div>`).join("") : `<div class="g-muted">Hech kim yo'q.</div>`}</div>`, true, (w) => {
      qa("[data-back]", w).forEach((b) => b.onclick = () => {
        const s = list[+b.dataset.back]; if (!s) return;
        if (c.students.some((x) => x.name.toLowerCase() === s.name.toLowerCase())) { toast("Guruhda shu ismli o'quvchi bor"); return; }
        c.students_off = c.students_off.filter((x) => x !== s); delete s.off_at; c.students.push(s);
        save(); draw(); toast(`${s.name} guruhga qaytarildi`); if (offOf(c).length) offDialog(); else closeLayer();
      });
    });
  }

  // to'lov kutilayotganlar (hamma guruhlardan)
  function dueDialog() {
    const rows = groups().filter((x) => !x.c.garch && x.c.kind === "paid").flatMap(({c, ci}) => c.students.map((s, si) => ({c, ci, s, si})).filter((r) => acct(c, r.s).due));
    openLayer(`<div class="g-dlg" role="dialog" aria-modal="true" aria-label="To'lov kutilmoqda">${hdr("To'lov kutilmoqda")}
      ${rows.length ? rows.map((r) => `<div class="g-row" style="border-bottom:1px solid var(--g-line);padding-bottom:8px"><div style="flex:1;min-width:0"><b>${e(r.s.name)}</b><div class="g-muted" style="font-size:12.5px">${e(r.c.name)}</div></div>${statusPill(r.c, r.s)}<button class="g-btn sm" type="button" data-goto="${r.ci}|${r.si}">Ochish</button></div>`).join("") : `<div class="g-muted">Hamma to'lagan.</div>`}</div>`, true, (w) => {
      qa("[data-goto]", w).forEach((b) => b.onclick = () => { const [ci, si] = b.dataset.goto.split("|").map(Number); closeLayer(); openGroup(ci, "stu"); studentCard(si); });
    });
  }

  /* ── chizish va bog'lash ── */
  let root = null;
  function openGroup(ci, tab) { T.gi = ci; T.scr = "grp"; T.tab = tab || "att"; T.flt = "all"; T.day = startDay(D.classes[ci]); T.mo = T.day.slice(0, 7); if (prep(G())) save(); draw(); window.scrollTo(0, 0); }
  function draw() { if (root && root.isConnected) paint(root); }
  function paint(m) {
    if (T.scr === "grp" && !isG(G())) T.scr = "home";
    if (T.scr === "grp" && T.day > today()) T.day = today();
    const act = () => groups().filter((x) => !x.c.garch);
    m.innerHTML = `<div class="tpt">${T.scr === "home" ? homeHtml() : T.scr === "all" ? TPTM.allHtml(act()) : groupHtml()}</div>`;
    if (T.scr === "all") TPTM.bindAll(m, act(), (ci) => { TPTM.openRep(TPTM._all.q); openGroup(ci, "top"); });
    bind(m);
  }
  function bind(m) {
    qa("[data-g]", m).forEach((b) => b.onclick = () => openGroup(+b.dataset.g));
    qa("[data-allrep]", m).forEach((b) => b.onclick = () => { T.scr = "all"; draw(); window.scrollTo(0, 0); });
    qa("[data-tphome]", m).forEach((b) => b.onclick = () => { const [ci, q] = b.dataset.tphome.split("|").map(Number); TPTM.openRep(q); openGroup(ci, "top"); });
    qa("[data-home]", m).forEach((b) => b.onclick = () => { T.scr = "home"; draw(); window.scrollTo(0, 0); });
    qa("[data-new]", m).forEach((b) => b.onclick = () => setDialog(true));
    qa("[data-arch]", m).forEach((b) => b.onclick = () => { T.arch = b.dataset.arch === "1"; draw(); });
    const du = q("[data-due]", m); if (du) du.onclick = dueDialog;
    const st = q("[data-set]", m); if (st) st.onclick = () => setDialog(false);
    qa("[data-tab]", m).forEach((b) => b.onclick = () => { T.tab = b.dataset.tab; draw(); });
    qa("[data-flt]", m).forEach((b) => b.onclick = () => { T.flt = b.dataset.flt; draw(); });
    qa("[data-addst]", m).forEach((b) => b.onclick = () => studentDialog(null));
    qa("[data-offl]", m).forEach((b) => b.onclick = offDialog);
    qa("[data-open]", m).forEach((b) => b.onclick = () => studentCard(+b.dataset.open));
    qa("[data-payfor]", m).forEach((b) => b.onclick = () => payDialog(+b.dataset.payfor));
    qa("[data-pick]", m).forEach((b) => b.onclick = () => { if (!b.dataset.pick) return; T.day = b.dataset.pick; T.mo = T.day.slice(0, 7); T.cf = null; draw(); });
    qa("[data-mo]", m).forEach((b) => b.onclick = () => { const x = shiftM(T.mo || today().slice(0, 7), +b.dataset.mo); if (x <= today().slice(0, 7)) { T.mo = x; draw(); } });
    qa("[data-av]", m).forEach((b) => b.onclick = () => { T.av = b.dataset.av; draw(); });
    qa("[data-cell]", m).forEach((b) => b.onclick = () => { const [si, d] = b.dataset.cell.split("|"), c = G(), s = c.students[+si]; if (!s) return;
      if (c.kind === "club") { const nx = {"": "c", c: "sb", sb: "sz", sz: ""}[TGR.st(s, d)]; setClub(c, s, d, nx); } else mark(c, s, d, (s.marks || {})[d] !== "ot"); save(); draw(); });
    qa("[data-came]", m).forEach((b) => b.onclick = () => { const c = G(), s = c.students[+b.dataset.came]; mark(c, s, T.day, s.marks[T.day] !== "ot"); save(); draw(); });
    if (T.scr === "grp" && isG(G())) TPTM.bind(m, G());
    if (T.scr === "grp" && isG(G()) && T.tab === "top") TGRP.bind(m, G());
    qa("[data-all]", m).forEach((al) => al.onclick = () => { const c = G(), club = c.kind === "club"; c.students.filter((s) => inG(s, T.day) && (!club || !TGR.st(s, T.day))).forEach((s) => club ? setClub(c, s, T.day, "c") : mark(c, s, T.day, true)); save(); draw(); toast(club ? "Belgisizlar «keldi» deb belgilandi" : "Hammasi keldi deb belgilandi"); });
    // to'garak
    const gc = () => G();
    qa("[data-tgrq]", m).forEach((b) => b.onclick = () => { T.rqo = !T.rqo; draw(); });
    qa("[data-tgfix]", m).forEach((b) => b.onclick = () => { T.tab = b.dataset.tgfix; T.rqo = false; if (T.tab === "att") { T.av = "day"; const u = TGR.unmarkedLessons(gc(), 30); if (u.length) { T.day = u[0]; T.mo = T.day.slice(0, 7); } } draw(); window.scrollTo(0, 0); });
    qa("[data-tgcf]", m).forEach((b) => b.onclick = () => { const v = b.dataset.tgcf; T.cf = v === "x" || T.cf === v ? null : v; draw(); });
    qa("[data-tgm]", m).forEach((b) => b.onclick = () => { const [si, k] = b.dataset.tgm.split("|"), c = gc(), s = c.students[+si]; if (!s) return; setClub(c, s, T.day, TGR.st(s, T.day) === k ? "" : k); save(); draw(); });
    qa("[data-allsz]", m).forEach((b) => b.onclick = () => { const c = gc(); c.students.filter((s) => inG(s, T.day) && !TGR.st(s, T.day)).forEach((s) => setClub(c, s, T.day, "sz")); save(); draw(); toast("Belgisizlar «sababsiz» deb belgilandi"); });
    qa("[data-tgcl]", m).forEach((i) => i.onchange = () => { const s = gc().students[+i.dataset.tgcl]; if (!s) return; const v = i.value.trim().slice(0, 20); if (v) s.cls = v; else delete s.cls; save(); });
    qa("[data-tgar]", m).forEach((b) => b.onclick = () => { const s = gc().students[+b.dataset.tgar]; if (!s) return; if (s.ar) delete s.ar; else s.ar = today(); save(); draw(); });
    qa("[data-tgallar]", m).forEach((b) => b.onclick = () => { gc().students.forEach((s) => { if (!s.ar) s.ar = today(); }); save(); draw(); toast("Hamma a'zoga «ariza bor» belgilandi"); });
    qa("[data-tgsd]", m).forEach((b) => b.onclick = () => { const c = gc(), s = c.students[+b.dataset.tgsd]; if (!s) return; if (c.gsar === s.id) delete c.gsar; else c.gsar = s.id; save(); draw(); });
    qa("[data-tgout]", m).forEach((b) => b.onclick = () => { const c = gc(), s = c.students[+b.dataset.tgout]; if (s) removeStu(c, s); });
    qa("[data-tgpick]", m).forEach((b) => b.onclick = () => pickDialog(-1));
    if (T.scr === "grp" && gc() && gc().kind === "club" && T.tab === "jur") TGR.jurBind(m, gc());
    const hs = q("#tg-set", m); if (hs) setDialog(false, hs);
  }
  function setClub(c, s, d, v) { TGR.setSt(s, d, v); if (v === "c" && !c.dates.includes(d)) { c.dates.push(d); c.dates.sort(); } }
  function mark(c, s, d, on) {
    s.marks = s.marks || {};
    if (on) { s.marks[d] = "ot"; if (!c.dates.includes(d)) { c.dates.push(d); c.dates.sort(); } } else delete s.marks[d];
  }
  function page(m) {
    root = m;
    if (T.scr === "grp" && !isG(G())) T.scr = "home";
    if (!T.day) T.day = today();
    if (!T.mo) T.mo = T.day.slice(0, 7);
    paint(m);
  }
  // sahifadan chiqilganda ochiq oyna yopiladi
  function leave() { closeLayer(); }

  return {page, leave, acct, came, prep, payLessons, daysOf, groups, _state: T};
})();
