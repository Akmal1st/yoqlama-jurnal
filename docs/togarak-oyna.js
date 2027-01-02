/* ───────── Guruh oynasi (to'garak va pullik ta'lim): bosh sahifa, yo'qlama, darslar, a'zolar, davomat, jurnal / to'lovlar ─────────
   guruhlar.js dan oldin yuklanadi; guruhlar.js o'z yordamchilarini TGO.init(...) bilan beradi.
   Pullik guruh (Akmal, 2027-01-03: «pullik ta'limga ham qil»): «Jurnal» o'rnida «To'lovlar», ariza va sardor yo'q,
     kelmagan — bitta belgi (sababli/sababsiz farqi yo'q, hisob faqat kelgan darsdan yuradi).

   Talab (Akmal, 2027-01-03): telefonda har bir sahifa bitta ekranga sig'adi, ortiqcha surish va bosish yo'q.
   Balandlikni fit() o'lchaydi: ekran − yuqoridagi joy − pastki panel; ichidagi setka qatorlari shunga moslashadi.

   Yo'qlama: hamma boshidan «keldi» turadi, faqat kelmagan bosiladi (1 bosish sababsiz, 2 bosish sababli).
     Belgilar «Tayyor» bosilganda yoziladi — belgilanmagan dars bilan «hamma keldi» aralashmaydi.
   Saqlash shakli togarak.js dagidek: s.marks[d] = "ot", s.abs[d] = "sz" | "sb". */
const TGO = (() => {
  let H = null;
  // mo — ochiq oy; ar — ariza belgilash holati; half — davomatning 1- yoki 2-yarmi; doc — tanlangan hujjat; dr — yo'qlama qoralamasi; undo — oxirgi saqlash
  const S = {mo: "", ar: false, half: 0, mh: -1, pg: 0, doc: -1, dr: null, undo: null, ret: "bosh", mret: "bosh", wasOff: false, gi: -1};
  const TABS = {bosh, yoq, mav: (c) => TMV.mav(c), roy: (c) => TMV.roy(c), dars, azo, oy, huj, jur, rep, tol, tar, his}, ONLY = {huj: "club", jur: "club", tol: "paid", tar: "paid", his: "paid"}, LONG = ["jur", "rep"];
  const OLD = {att: "bosh", stu: "azo", top: "rep", set: "bosh", pay: "tol"};
  const LAB = {c: "keldi", sz: "sababsiz", sb: "sababli"}, SGN = {c: "✓", sz: "−", sb: "+"};
  const KSUB = {kel: "haftada 4 soat", mus: "haftada 2 soat"};
  const ICN = {m: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", a: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 3-5 6-5s6 2 6 5M18 8v6M15 11h6", j: "M7 8V3h10v5M5 8h14v8h-3v5H8v-5H5z", p: "M3 7h18v12H3zM3 11h18M7 15h4", u: "M4 20V9M10 20V4M16 20v-8M21 20H3"};
  const ico = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICN[k]}"/></svg>`;
  const phone = () => innerWidth <= 820;
  const isP = (c) => c.kind === "paid", who = (c) => isP(c) ? "o'quvchi" : "a'zo", Who = (c) => isP(c) ? "O'quvchi" : "A'zo";
  // to'garakda o'quv yili davri; pullik guruhda chegara yo'q: birinchi o'quvchidan boshlab, oldinga 10 oy
  function per(c) {
    if (!isP(c)) return TGR.period(c);
    const t = H.today(), x = H.pd(t); x.setMonth(x.getMonth() + 10);
    return {from: H.allOf(c).map((s) => H.since(s)).concat((c.dates || [])[0], (c.gplan || {}).start).filter(Boolean).concat(t.slice(0, 7) + "-01").sort()[0], to: H.iso(x)};
  }
  const unm = (c) => TGR.unmarkedLessons(c, 30, per(c).from);
  // kun belgisi: pullik guruhda yo'qlama qilingan kunda belgisiz qolgan — kelmagan
  const stOf = (c, s, d) => { const v = TGR.st(s, d); return !isP(c) || v === "c" ? v : v || TGR.marked(c, d) ? "sz" : ""; };
  const isOff = (c, d) => !!((c.gtop || {})[d] || {}).off;
  // ism ikki qatorda: familiya / qolgani
  const nm2 = (n) => { const p = String(n).trim().split(/\s+/), a = p.shift(); return `<b>${H.e(a)}</b><b>${H.e(p.join(" "))}</b>`; };
  const grid = (n) => `o-g ${n <= 18 ? "few" : ""}`;
  const head = (t, sub, act) => `<div class="o-hd"><button class="o-b ic" type="button" data-o="back" aria-label="Orqaga">‹</button><div><h1>${t}</h1>${subT(sub)}</div>${TMV.note() ? TMV.undoBtn : act || ""}</div>`;
  // mavzu o'zgargach sarlavhada xabar va «Qaytarish» turadi (mavzu-oyna.js)
  const subT = (x) => TMV.note() ? `<span class="o-m ok" role="status" data-osay>${H.e(TMV.note())}</span>` : `<span class="o-m" data-osay>${x}</span>`;
  const count = (c, d) => { const o = {c: 0, sb: 0, sz: 0, "": 0}; H.actOn(c, d).forEach((s) => o[stOf(c, s, d)]++); return o; };
  const topic = (c, d) => { const t = TPTM.topicOf(c, d); return t.replace(/^\d+\. /, ""); };

  // oydagi darslar: jadval bo'yicha (davr ichida, bayramsiz), «Dars bo'lmadi» kunlari va jadvaldan tashqari belgilangan kunlar
  function lessons(c, mo) {
    const P = per(c);
    return H.monthDays(mo).filter((d) => (H.lessonDay(c, d) && d >= P.from && d <= P.to) || (c.gtop || {})[d] || TGR.marked(c, d));
  }
  function nextLesson(c) { const x = H.pd(H.today()), P = per(c); for (let i = 0; i < 90; i++) { x.setDate(x.getDate() + 1); const d = H.iso(x); if (d > P.to) break; if (d >= P.from && H.lessonDay(c, d) && !isOff(c, d)) return d; } return ""; }

  /* ── 1. bosh sahifa ── */
  function bosh(c) {
    const t = H.today(), n = c.students.length, P = per(c), off = isOff(c, t), mk = TGR.marked(c, t), act = H.actOn(c, t).length, paid = isP(c);
    const les = !off && (mk || (paid && !H.daysOf(c).length) || (H.lessonDay(c, t) && t >= P.from && t <= P.to)), nx = nextLesson(c), um = unm(c), bad = TGR.badN(c), B = paid ? bal(c) : null;
    const ar = c.students.filter((s) => !s.ar).length, low = c.students.filter((s) => parseInt(H.attPct(c, s), 10) < 75).length, fq = TPTM.has(c) ? TPTM.freshQ(c) : 0;
    const tp = topic(c, t) ? `<button class="o-tm" type="button" data-tpe="${t}"><span><small>Bugungi mavzu</small>${H.e(topic(c, t))}</span><b>O'zgartirish</b></button>` : "";
    let h;
    if (!n) h = `<h2>${Who(c)}larni qo'shing</h2><p>${paid ? "Ismi, paketi va birinchi to'lovi bitta oynada yoziladi." : "Sinf ro'yxatidan bir necha bosishda tanlanadi."}</p><div class="o-hb"><button class="o-b" type="button" data-o="add">＋ ${Who(c)} qo'shish</button></div>`;
    else if (!les || !act) h = `<h2>${off ? "Bugun dars bo'lmadi" : "Bugun dars yo'q"}</h2><p>${nx ? `Keyingi dars: ${H.dm(nx)}, ${H.WL[H.wdOf(nx)]}` : ""}</p>${off ? `<div class="o-hb"><button class="o-b" type="button" data-o="unoff">Dars bo'lgan edi</button></div>` : ""}`;
    else if (mk) { const k = count(c, t); h = `<h2>Bugun ${k.c} kishi keldi</h2><p>${k.sz + k.sb ? (paid ? `${k.sz} kishi kelmadi` : `${k.sz} sababsiz, ${k.sb} sababli`) : "Hamma keldi"}</p>${tp}<div class="o-hb"><button class="o-b" type="button" data-o="day" data-v="${t}">O'zgartirish</button>${undoOn(c, t) ? `<button class="o-b o" type="button" data-o="undo">Bekor qilish</button>` : ""}</div>`; }
    else h = `<h2>Bugun hamma keldimi?</h2>${tp || `<p>${[H.timeOf(c), paid && !TPTM.has(c) ? "" : "Mavzusi yozilmagan"].filter(Boolean).join(" · ")}</p>`}<div class="o-hb"><button class="o-b" type="button" data-o="all">Ha, ${act} keldi</button><button class="o-b o" type="button" data-o="day" data-v="${t}">Kelmaganlar bor</button></div>`;
    const list = H.groups().filter((x) => x.c.kind === c.kind && (!x.c.garch || x.c === c));
    const tile = (k, cl, ic, l, s) => `<button class="o-t ${cl}" type="button" data-o="go" data-v="${k}">${ico(ic)}<span>${l}</span><small>${s}</small></button>`;
    return `<div class="o-hd"><button class="o-b ic" type="button" data-home aria-label="Hamma guruhlar">‹</button><div><select class="o-sel" data-osel aria-label="Guruhni almashtirish">${list.map((x) => `<option value="${x.ci}" ${x.c === c ? "selected" : ""}>${H.e(x.c.name)}</option>`).join("")}<option value="+">＋ Yangi ${paid ? "guruh" : "to'garak"}</option></select>${subT(`${c.garch ? "Arxivda · " : ""}${H.e(H.sched(c))} · ${n} ${who(c)}`)}</div>${TMV.note() ? TMV.undoBtn : `<button class="o-b ic" type="button" data-o="set" aria-label="Guruh sozlamalari">⚙</button>`}</div>
      <div class="o-ti"><div class="o-hero">${h}</div>
      ${um.length ? `<button class="o-wn" type="button" data-o="day" data-v="${um[0]}"><span>${H.dm(um[0])} belgilanmagan${um.length > 1 ? `, yana ${um.length - 1} ta` : ""}</span>Belgilash ›</button>` : ""}
      <button class="o-t t5" type="button" data-o="go" data-v="mav">${TMV.ico("l")}<span>Mavzular</span><small>${TMV.stat(c)}</small></button>${tile("dars", "t1", "m", "Darslar", "kunlar bo'yicha")}${tile("azo", "t2", "a", `${Who(c)}lar`, ar && !paid ? `${ar} ariza yo'q` : `${n} nafar`)}
      ${tile("oy", "t3", "u", "Davomat", low ? `${low} ${who(c)} 75% dan past` : "hammasi yaxshi")}${paid ? tile("tol", "t4", "p", "To'lovlar", B.due ? `${B.due} ta to'lashi kerak` : B.no ? `${B.no} ta paketi yo'q` : n ? "hamma to'lagan" : "to'lov yo'q") : tile("huj", "t4", "j", "Jurnal", fq ? `${fq}-chorak hisoboti tayyor` : bad ? `${bad} ta ish qoldi` : "chop etsa bo'ladi")}</div>`;
  }

  /* ── 2. yo'qlama ── */
  function draft(c, d) {
    if (S.dr && S.dr.c === c && S.dr.d === d) return S.dr;
    const mk = TGR.marked(c, d), v = {};
    // belgilangan kunda belgisiz qolganlar avval ham «keldi» deb sanalmagan — sababsiz bo'lib ko'rinadi
    H.actOn(c, d).forEach((s) => { const x = stOf(c, s, d); v[s.id] = x || (mk ? "sz" : "c"); });
    return S.dr = {c, d, v, ch: false};
  }
  // pullik guruh hisobi: kim to'lashi kerak, kimda paket yo'q
  const bal = (c) => { const o = {due: 0, no: 0}; c.students.forEach((s) => { const a = H.acct(c, s); if (!a.k) o.no++; else if (a.due) o.due++; }); return o; };
  const sums = (c, d, v) => { const a = H.actOn(c, d).map((s) => v[s.id]); return [a.filter((x) => x === "c").length, a.filter((x) => x === "sz").length, a.filter((x) => x === "sb").length]; };
  const sumTxt = (c, k) => `<b>${k[0]} keldi</b><span class="o-m">${isP(c) ? `${k[1]} kelmadi` : `${k[1]} sababsiz, ${k[2]} sababli`}</span>`;
  const lab = (c, v) => isP(c) && v === "sz" ? "kelmadi" : LAB[v];
  function yoq(c) {
    const d = H.T.day, t = H.today(), L = H.actOn(c, d), v = draft(c, d).v, extra = !H.lessonDay(c, d) && H.daysOf(c).length;
    return head(`${d === t ? "Bugun" : H.dm(d)}: kim kelmadi?`, extra ? `${H.holi(d) ? "Bayram kuni" : "Jadvalda yo'q kun"}, qo'shimcha dars` : isP(c) ? "Kelmaganini bosing" : "1 bosish sababsiz, 2 bosish sababli", `<button class="o-b ic" type="button" data-tpe="${d}" aria-label="Mavzu va dars amallari">⋯</button>`) +
      (L.length ? `<div class="${grid(L.length)}">${L.map((s) => `<button type="button" data-o="p" data-v="${H.e(s.id)}" class="v-${v[s.id]}" aria-label="${H.e(s.name)}: ${lab(c, v[s.id])}"><span>${nm2(s.name)}</span><i>${SGN[v[s.id]]}</i></button>`).join("")}</div>
      <div class="o-ft"><div data-osum>${sumTxt(c, sums(c, d, v))}</div><button class="o-b p" type="button" data-o="done">Tayyor</button></div>`
      : `<div class="o-box o-pad"><b>Bu kunda ${who(c)} bo'lmagan</b><p class="o-m">${Who(c)}lar guruhga qo'shilgan kunidan boshlab ko'rinadi.</p></div>`);
  }
  const snap = (c, d) => H.actOn(c, d).map((s) => [s, TGR.st(s, d)]);
  const undoOn = (c, d) => !!(S.undo && S.undo.c === c && S.undo.d === d);
  function commit(c, d, get) {
    const u = {c, d, was: snap(c, d), nd: !c.dates.includes(d)};
    // eski pullik guruhlardagi «sababli» belgisi almashtirilmaydi
    H.actOn(c, d).forEach((s) => { const v = get(s); H.setClub(c, s, d, isP(c) && v === "sz" && TGR.st(s, d) === "sb" ? "sb" : v); });
    if (isOff(c, d)) { delete c.gtop[d]; if (!Object.keys(c.gtop).length) delete c.gtop; }
    S.undo = u; S.dr = null; H.save();
  }
  function undo() {
    const u = S.undo; if (!u) return; S.undo = null;
    u.was.forEach(([s, v]) => TGR.setSt(s, u.d, v)); if (u.nd) u.c.dates = u.c.dates.filter((x) => x !== u.d);
    H.save();
  }
  // o'zgartirilgan qoralama yo'qolmasin: «‹» yoki boshqa bo'limga o'tilganda ham yoziladi
  function flush() { const r = S.dr; S.dr = null; if (!r || !r.ch || !D.classes.includes(r.c)) return false; commit(r.c, r.d, (s) => r.v[s.id] || "c"); return true; }

  /* ── 3. darslar ── */
  const mnav = (c, max) => { const min = per(c).from.slice(0, 7); return `<button class="o-b ic" type="button" data-o="mo" data-v="-1" aria-label="Oldingi oy" ${S.mo <= min ? "disabled" : ""}>‹</button><button class="o-b ic" type="button" data-o="mo" data-v="1" aria-label="Keyingi oy" ${S.mo >= max ? "disabled" : ""}>›</button>`; };
  const mname = () => H.MN[+S.mo.slice(5) - 1];
  const HALF = ["1–15-kunlar", "16-kundan"];
  const seg = (k, v, L) => `<div class="o-seg">${L.map((x, i) => `<button type="button" data-o="${k}" data-v="${i}" class="${v === i ? "on" : ""}" aria-pressed="${v === i}">${x}</button>`).join("")}</div>`;
  function dars(c) {
    const t = H.today(), P = per(c);
    const all = lessons(c, S.mo), sp = phone() && all.length > 15, mh = S.mh < 0 ? +(t > S.mo + "-15" && t.startsWith(S.mo)) : S.mh, ls = sp ? all.filter((d) => (d > S.mo + "-15") === !!mh) : all, n = ls.length, rows = ls.map((d) => {
      const off = isOff(c, d), mk = !off && TGR.marked(c, d), n = H.actOn(c, d).length, fut = d > t;
      return `<button type="button" class="${d === t ? "t" : ""}" ${fut || off ? `data-tpe="${d}"` : `data-o="day" data-v="${d}"`}><b class="g-num">${+d.slice(8)} <small>${H.WDS[H.wdOf(d)]}</small></b><span>${off ? "Dars bo'lmadi" : H.e(topic(c, d) || "Mavzusi yozilmagan")}</span>${fut || off || !n ? "" : mk ? `<em class="ok g-num">${H.cntOn(c, d)}/${n}</em>` : `<em class="wa">${d === t ? "Bugun" : "Belgilanmagan"}</em>`}</button>`;
    }).join("");
    return head(mname(), "Darslar va mavzular", mnav(c, P.to.slice(0, 7))) + `<div class="o-box o-rs ${n > 10 ? "many" : ""} ${n > 14 ? "two" : ""}">${rows || `<p class="o-m o-pad">Bu oyda dars yo'q.</p>`}</div>${sp ? seg("mh", mh, HALF) : ""}
      <div class="o-ft"><button class="o-b" type="button" data-o="cal">Boshqa kun</button><button class="o-b" type="button" data-tpl>Mavzular</button>${!TPTM.has(c) ? "" : isP(c) ? `<button class="o-b" type="button" data-o="go" data-v="his">Hisobotlar</button>` : `<button class="o-b" type="button" data-tgrpa>SI prompt</button>`}</div>`;
  }

  /* ── 4. a'zolar ── */
  // pullik guruh kataklari: ism va qolgan darslar soni (qizil — qarz, sariq — to'lov vaqti)
  const cells = (c, o, L) => `<div class="${grid(L.length)} bl">${L.map(([s, i, a]) => `<button type="button" data-o="${o}" data-v="${i}" class="${!a.k || a.left >= 0 && a.left <= 1 ? "na" : a.left < 0 ? "bd" : ""}" aria-label="${H.e(s.name)}: ${H.subTxt(c, s)}"><span>${nm2(s.name)}</span><i>${a.k ? String(a.left).replace("-", "−") : "?"}</i></button>`).join("")}</div>`;
  const rowsP = (c) => c.students.map((s, i) => [s, i, H.acct(c, s)]);
  const noStu = (c) => `<div class="o-box o-pad"><b>Hali ${who(c)} yo'q</b><p class="o-m">${isP(c) ? "«＋ Qo'shish»ni bosib, ismi va paketini yozing." : "«＋ Qo'shish»ni bosib, sinf ro'yxatidan tanlang."}</p></div>`;
  function azoP(c) {
    const n = c.students.length, off = H.offOf(c).length;
    return head("O'quvchilar", n ? "Qolgan darslar" : "", `<button class="o-b p" type="button" data-o="add">＋ Qo'shish</button>`) + (n ? cells(c, "card", rowsP(c)) : noStu(c)) +
      (off ? `<div class="o-ft"><button class="o-b" type="button" data-offl>Chiqarilganlar (${off})</button></div>` : "");
  }
  function azo(c) {
    if (isP(c)) return azoP(c);
    const n = c.students.length, no = c.students.filter((s) => !s.ar).length, off = H.offOf(c).length, A = S.ar && n;
    if (!n) S.ar = false;
    return head("A'zolar", A ? "Ariza keltirganini bosing" : `${n} nafar${no ? `, ${no} arizasi yo'q` : ""}`, `<button class="o-b p" type="button" data-o="add">＋ Qo'shish</button>`) +
      (n ? `<div class="${grid(n)}">${c.students.map((s) => `<button type="button" data-o="${A ? "ar" : "st"}" data-v="${H.e(s.id)}" class="${s.ar ? (A ? "on" : "") : "na"}" ${A ? `aria-pressed="${!!s.ar}"` : ""} aria-label="${H.e(s.name)}${s.ar ? "" : ": ariza yo'q"}"><span>${nm2(s.name)}</span><i>${A ? (s.ar ? "✓" : "") : c.gsar === s.id ? "★" : ""}</i></button>`).join("")}</div>`
        : noStu(c)) +
      (n || off ? `<div class="o-ft">${A ? `<button class="o-b" type="button" data-o="arall">Hammasida bor</button><button class="o-b p" type="button" data-o="arm">Tayyor</button>`
        : `${n ? `<button class="o-b" type="button" data-o="arm">Arizalar${no ? ` (${no} yo'q)` : ""}</button>` : ""}${off ? `<button class="o-b" type="button" data-offl>Chiqarilganlar (${off})</button>` : ""}`}</div>` : "");
  }

  /* ── 5. davomat ── */
  function oy(c) {
    const t = H.today(), all = lessons(c, S.mo).filter((d) => d <= t && !isOff(c, d)), n = c.students.length, tel = phone(), big = n > 18, h = Math.ceil(n / 2), pd = isP(c);
    // har kuni dars bo'lsa oy ikkiga bo'linadi; 18 tadan ko'p ism telefonda ikki qismda, kompyuterda yonma-yon ikki jadvalda
    const sp = all.length > 15 && (tel || big), mh = S.mh < 0 ? +(all[all.length - 1] > S.mo + "-15") : S.mh, ds = sp ? all.filter((d) => (d > S.mo + "-15") === !!mh) : all;
    const tab = (L) => `<div class="o-mt ${ds.length > 9 ? "wide" : ""}"><table><thead><tr><th>${Who(c)}</th>${ds.map((d) => `<th class="g-num">${+d.slice(8)}</th>`).join("")}<th>${pd ? "Qoldi" : "%"}</th></tr></thead><tbody>${L.map((s) => { const p = pd ? "" : H.attPct(c, s), a = pd ? H.acct(c, s) : null;
      return `<tr><td><button type="button" data-o="${pd ? "card" : "st"}" data-v="${pd ? c.students.indexOf(s) : H.e(s.id)}">${H.e(s.name)}</button></td>${ds.map((d) => { const v = H.inG(s, d) ? stOf(c, s, d) : "x"; return `<td class="v-${v}">${SGN[v] || (v === "x" ? "·" : "")}</td>`; }).join("")}<td class="g-num ${pd ? (a.k && a.left < 0 ? "v-sz" : a.k && a.left <= 1 ? "v-sb" : "") : parseInt(p, 10) < 75 ? "v-sz" : ""}">${pd ? (a.k ? String(a.left).replace("-", "−") : "?") : p.replace("%", "")}</td></tr>`; }).join("")}</tbody></table></div>`;
    const A = c.students.slice(0, h), B = c.students.slice(h);
    return head(mname(), pd ? "✓ keldi, − kelmadi" : "✓ keldi, − sababsiz, + sababli", mnav(c, t.slice(0, 7))) +
      (n && all.length ? (!big ? tab(c.students) : tel ? tab(S.half ? B : A) : `<div class="o-dbl">${tab(A)}${tab(B)}</div>`) : `<div class="o-box o-pad"><p class="o-m">Bu oyda hali dars o'tilmagan.</p></div>`) +
      (n && all.length && (big && tel || sp) ? `<div class="o-ft">${big && tel ? seg("half", S.half, [`1–${h}`, `${h + 1}–${n}`]) : ""}${sp ? seg("mh", mh, HALF) : ""}</div>` : "");
  }

  /* ── 6. to'lovlar (pullik guruh) ── */
  function tol(c) {
    const mo = H.today().slice(0, 7), B = bal(c), sum = H.allOf(c).flatMap((s) => s.pays || []).filter((p) => String(p.d).startsWith(mo)).reduce((a, p) => a + (+p.sum || 0), 0);
    // avval to'lashi kerak bo'lganlar
    const L = rowsP(c).sort((a, b) => (a[2].k ? a[2].left : 0.5) - (b[2].k ? b[2].left : 0.5));
    return head("To'lovlar", B.due ? "Raqam: qolgan darslar" : "Qarzdor yo'q") + (L.length ? cells(c, "pay", L) : noStu(c)) +
      `<div class="o-ft"><div data-osum><b class="g-num">${H.som(sum)}</b><span class="o-m">${H.MN[+mo.slice(5) - 1]} tushumi</span></div><button class="o-b" type="button" data-o="go" data-v="tar">To'lovlar tarixi</button></div>`;
  }
  // tarix: ekranga sig'adigan qism, ‹ › bilan varaqlanadi
  function tar(c) {
    const R = c.students.flatMap((s, i) => (s.pays || []).map((p) => ({s, i, p}))).sort((a, b) => String(b.p.d).localeCompare(String(a.p.d))), N = phone() ? 10 : 20, last = Math.max(0, Math.ceil(R.length / N) - 1);
    S.pg = Math.min(S.pg, last); const L = R.slice(S.pg * N, S.pg * N + N), nav = (k, t, l, off) => `<button class="o-b ic" type="button" data-o="pg" data-v="${k}" aria-label="${l}" ${off ? "disabled" : ""}>${t}</button>`;
    return head("To'lovlar tarixi", R.length ? `${S.pg * N + 1}–${S.pg * N + L.length}, jami ${R.length} ta` : "Hali to'lov yo'q", last ? nav(-1, "‹", "Yangiroq to'lovlar", !S.pg) + nav(1, "›", "Eskiroq to'lovlar", S.pg === last) : "") +
      (R.length ? `<div class="o-box o-rs o-pays ${phone() || L.length < 11 ? "" : "two"}">${L.map(({s, i, p}) => `<button type="button" data-o="pcard" data-v="${i}"><b class="g-num">${p.d ? `${+p.d.slice(8)} <small>${H.MN[+p.d.slice(5, 7) - 1].slice(0, 3).toLowerCase()}</small>` : "—"}</b><span>${H.e(s.name)}<small>${H.payLessons(c, s, p)} dars${p.how ? " · " + H.e(p.how) : ""}</small></span><strong class="g-num">${H.som(p.sum)}</strong></button>`).join("")}</div>
      <div class="o-ft"><div data-osum><b class="g-num">${H.som(R.reduce((a, x) => a + (+x.p.sum || 0), 0))}</b><span class="o-m">hammasi bo'lib</span></div></div>` : "");
  }

  /* ── 7. jurnal ── */
  const DOC = [["Jurnal", "Birinchi bet, jadval o'zgarishlari, a'zolar, davomat, darslar hisobi"], ["Ish reja", "Mavzu, soat, o'tilgan sana"], ["Chorak hisoboti", "O'tilgan mavzular va xulosa"]];
  function huj(c) {
    const R = TGR.reqs(c), K = TGR.KIND[TGR.kindOf(c)], um = unm(c), no = c.students.filter((s) => !s.ar).length, fq = TPTM.has(c) ? TPTM.freshQ(c) : 0;
    const X = [[`Kamida ${K[3]} a'zo kerak`, "qo'shish", `data-o="add"`], ["Sardor", "tanlash", `data-o="jad"`], [`Haftasiga ${K[2]} akademik soat`, "sozlash", `data-o="set"`], [`Ota-ona arizasi: ${no} ta yo'q`, "belgilash", `data-o="arz"`],
      ["Rahbar, direktor, tasdiq sanasi", "yozish", `data-o="jad"`], ["Yillik mavzular", "kiritish", "data-tpl"], [`${um.length} ta dars belgilanmagan`, "belgilash", `data-o="day" data-v="${um[0] || ""}"`]]
      .filter((x, i) => !R[i][0] && !(i === 3 && !c.students.length));
    if (S.doc < 0) S.doc = fq ? 2 : 0;
    return head("Jurnal", X.length ? `Tayyor bo'lishiga ${X.length} ta ish qoldi` : "Tayyor, chop etsa bo'ladi") + `<div class="o-box o-todo">${X.map((x) => `<button type="button" ${x[2]}><i>!</i><span>${x[0]}</span><small>${x[1]} ›</small></button>`).join("") || `<p class="y"><i>✓</i><span>Maktab talablari to'liq bajarilgan</span></p>`}</div>
      ${docBox(c, fq)}`;
  }
  // hujjat tanlash va chop etish; pullik guruhda «Jurnal» yo'q (hisobotlar sahifasi)
  const docBox = (c, fq) => { const k = S.doc, P = isP(c); return `<div class="o-box o-doc"><div class="o-seg">${DOC.map((d, i) => P && !i ? "" : `<button type="button" data-o="doc" data-v="${i}" class="${k === i ? "on" : ""}" aria-pressed="${k === i}">${d[0]}</button>`).join("")}</div><p class="o-m">${k === 2 && fq ? `${fq}-chorak tugadi, hisoboti tayyor` : DOC[k][1]}.</p>
      <div class="o-ft"><button class="o-b p" type="button" data-o="print">Chop etish</button><button class="o-b" type="button" data-o="pdf">PDF</button>${k ? "" : `<button class="o-b" type="button" data-o="xls">Excel</button>`}</div>
      <div class="o-ft"><button class="o-b g" type="button" data-o="see">Ko'rish va sozlash</button>${P ? "" : `<button class="o-b g" type="button" data-o="jad">Sardor va rahbar</button>`}</div></div>`; };
  function his(c) { const fq = TPTM.freshQ(c); if (S.doc < 1) S.doc = 2; return head("Hisobotlar", "Mavzular bo'yicha") + docBox(c, fq); }
  function jur(c) { return head("To'garak jurnali", "A4 varaqlar") + TGR.jurHtml(c); }
  function rep(c) { return head("Mavzular va hisobotlar", H.e(c.name)) + TPTM.tabHtml(c); }

  /* ── oynalar ── */
  const layer = (t, body, bind) => H.openLayer(`<div class="g-dlg tgo-d" role="dialog" aria-modal="true" aria-label="${H.e(t)}">${H.hdr(H.e(t))}${body}</div>`, true, bind);
  const fld = (l, x) => `<label class="o-f">${l}${x}</label>`;
  const opts = (L, v) => L.map(([k, l]) => `<option value="${H.e(k)}" ${String(k) === String(v) ? "selected" : ""}>${H.e(l)}</option>`).join("");

  function memberD(c, s) {
    const ds = [...new Set(Object.keys(Object.assign({}, s.marks, s.abs)))].filter((d) => TGR.st(s, d) && d <= H.today()).sort().slice(-60);
    layer(s.name, `<p class="o-m">Davomat ${H.attPct(c, s)}${ds.length ? ` · ${ds.length} dars` : ""}</p>${ds.length ? `<div class="o-dots">${ds.map((d) => `<i class="v-${TGR.st(s, d)}" title="${H.dm(d)}: ${LAB[TGR.st(s, d)]}"></i>`).join("")}</div><p class="o-m">Yashil keldi, qizil sababsiz, sariq sababli.</p>` : ""}
      ${fld("Sinfi", `<input class="g-inp" id="o-cl" value="${H.e(s.cls || "")}" placeholder="Masalan: 7-A" maxlength="20">`)}
      <label class="o-sw"><input type="checkbox" id="o-ar" ${s.ar ? "checked" : ""}>Ota-ona arizasi bor</label><label class="o-sw"><input type="checkbox" id="o-sr" ${c.gsar === s.id ? "checked" : ""}>To'garak sardori</label>
      <div class="o-ft"><button class="o-b" type="button" data-l="more">Batafsil</button><button class="o-b d" type="button" data-l="out">Chiqarish</button></div>`, (w) => {
      const on = (id, fn) => H.q(id, w).onchange = (ev) => { fn(ev.target); H.save(); H.draw(); };
      on("#o-cl", (i) => { const v = i.value.trim().slice(0, 20); if (v) s.cls = v; else delete s.cls; });
      on("#o-ar", (i) => { if (i.checked) s.ar = H.today(); else delete s.ar; });
      on("#o-sr", (i) => { if (i.checked) c.gsar = s.id; else delete c.gsar; });
      H.q("[data-l=more]", w).onclick = () => H.studentCard(c.students.indexOf(s));
      H.q("[data-l=out]", w).onclick = () => H.removeStu(c, s);
    });
  }

  // jurnal sarlavhasi: sardor, rahbar, direktor, tasdiq sanasi
  function jadD(c, F) {
    const h = TGR.head(c);
    F = F || {sar: c.gsar || "", tch: h.tch || "", dir: h.dir || "", dird: h.dird || ""};
    layer("Jurnal uchun ma'lumot", fld("Sardor", `<select class="g-inp" id="o-sar">${opts([["", "Tanlanmagan"]].concat(c.students.map((s) => [s.id, s.name])), F.sar)}</select>`) + fld("Rahbar F.I.Sh.", `<input class="g-inp" id="o-tch" value="${H.e(F.tch)}" placeholder="To'liq ism" maxlength="160">`) +
      fld("Maktab direktori", `<input class="g-inp" id="o-dir" value="${H.e(F.dir)}" placeholder="Masalan: Karimov B." maxlength="160">`) + `<div class="o-f">Jadval tasdiqlangan sana<button type="button" class="g-inp g-jn g-num" data-l="date">${F.dird ? `${H.dm(F.dird)} ${F.dird.slice(0, 4)}` : "Tanlang"}</button></div>
      <button class="o-b p" type="button" data-l="ok">Saqlash</button>`, (w) => {
      const read = () => { F.sar = H.q("#o-sar", w).value; F.tch = H.q("#o-tch", w).value; F.dir = H.q("#o-dir", w).value; };
      H.q("[data-l=date]", w).onclick = () => { read(); H.dayPicker({title: "Jadval tasdiqlangan sana", cur: F.dird || H.today(), future: true, pick: (d) => { F.dird = d; jadD(c, F); }, back: () => jadD(c, F)}); };
      H.q("[data-l=ok]", w).onclick = () => { read(); if (F.sar) c.gsar = F.sar; else delete c.gsar;
        c.grh = Object.assign({}, c.grh, {tch: F.tch.trim().slice(0, 160), dir: F.dir.trim().slice(0, 160)}); if (F.dird) c.grh.dird = F.dird;
        H.save(); H.closeLayer(); H.draw(); say("Saqlandi"); };
    });
  }

  /* sozlamalar va «Yangi to'garak» (3 qadam: nomi va jadvali → a'zolar → mavzular) */
  const steps = (n) => `<div class="o-st" role="img" aria-label="${n}-qadam, jami 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>`;
  const taken = (c, n) => D.classes.some((x) => x !== c && (x.kind === "club" || x.kind === "paid") && x.name === n);
  function setD(c, F) {
    const K = TGR.KIND, k = K[F.gk], h = Math.round(F.days.length * F.dur / 45 * 10) / 10, ok = !k[2] || h === k[2];
    layer(c ? "Sozlamalar" : "Yangi to'garak", `${c ? "" : steps(1)}${fld("Nomi", `<input class="g-inp" id="o-n" value="${H.e(F.name)}" placeholder="Masalan: Yosh matematik" ${c ? "" : "autofocus"}>`)}
      ${fld("Turi", `<select class="g-inp" id="o-k">${opts(["mak", "kel", "mus"].map((x) => [x, K[x][0] + (KSUB[x] ? ` (${KSUB[x]})` : "")]), F.gk)}</select>`)}
      <div class="o-f">Kunlari<div class="o-wd">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" data-wd="${d}" aria-pressed="${F.days.includes(d)}" class="${F.days.includes(d) ? "on" : ""}">${H.WDS[d]}</button>`).join("")}</div></div>
      <div class="o-2">${fld("Boshlanishi", `<select class="g-inp g-num" id="o-t">${opts(H.TIMES.concat(H.TIMES.includes(F.time) ? [] : [F.time]).map((x) => [x, x]), F.time)}</select>`)}${fld("Davomiyligi", `<select class="g-inp" id="o-d">${opts([45, 90, 135].concat([45, 90, 135].includes(F.dur) ? [] : [F.dur]).map((x) => [x, `${x} daqiqa`]), F.dur)}</select>`)}</div>
      <p class="o-tag ${ok ? "ok" : "wa"}">Haftasiga ${String(h).replace(".", ",")} akademik soat${ok ? "" : `, ${k[2]} soat kerak`}</p><p class="o-er" role="alert"></p>
      <div class="o-ft">${c ? `<button class="o-b" type="button" data-l="full">Batafsil</button><button class="o-b d" type="button" data-l="arch">${c.garch ? "Arxivdan chiqarish" : "Arxivlash"}</button>` : ""}<button class="o-b p" type="button" data-l="ok">${c ? "Saqlash" : "Davom etish"}</button></div>`, (w) => {
      const read = () => { F.name = H.q("#o-n", w).value; F.time = H.q("#o-t", w).value; F.dur = +H.q("#o-d", w).value; };
      H.q("#o-k", w).onchange = (ev) => { read(); F.gk = ev.target.value; const x = K[F.gk]; if (x[4]) { F.days = x[4].slice(); F.dur = x[5]; } setD(c, F); };
      H.q("#o-d", w).onchange = () => { read(); setD(c, F); };
      H.qa("[data-wd]", w).forEach((b) => b.onclick = () => { read(); const d = +b.dataset.wd; F.days = F.days.includes(d) ? F.days.filter((x) => x !== d) : F.days.concat(d); setD(c, F); });
      const fb = H.q("[data-l=full]", w); if (fb) fb.onclick = () => H.setDialog(false);
      const ab = H.q("[data-l=arch]", w); if (ab) ab.onclick = () => { const on = !c.garch; if (on) c.garch = true; else delete c.garch; H.save(); H.closeLayer(); if (on) H.T.scr = "home"; H.draw(); H.toast(on ? `«${c.name}» arxivga olindi` : `«${c.name}» arxivdan chiqarildi`); };
      H.q("[data-l=ok]", w).onclick = () => { read(); F.name = F.name.trim();
        const er = !F.name ? "Nomini yozing." : taken(c, F.name) ? "Bunday nomli guruh bor." : !F.days.length ? "Kamida bitta kun tanlang." : "";
        if (er) { H.q(".o-er", w).textContent = er; return; }
        if (!c) return addD(null, F.add || (F.add = {m: "", sel: new Map(), t: "", F}));
        apply(c, F); H.save(); H.closeLayer(); H.draw(); say("Saqlandi"); };
    });
  }
  function apply(c, F) {
    const line = () => `${H.sched(c)}, ${c.gdur || 90} daqiqa`, was = c.gdays ? line() : "";
    Object.assign(c, {name: F.name, kind: "club", gdays: [...new Set(F.days)].sort(), gtime: F.time, gdur: F.dur, gkind: F.gk});
    if (was && was !== line()) (c.gchg = c.gchg || []).push({d: H.today(), t: `Jadval o'zgardi: ${was} → ${line()}`});
  }
  // a'zo qo'shish: maktab sinfidan ism kataklari yoki qo'lda yozish (yangi to'garakda — 2-qadam)
  function addD(c, A) {
    const L = H.schoolCls(); if (!A.m) A.m = L.length ? String(D.classes.indexOf(L[0])) : "txt";
    const x = A.m === "txt" ? null : D.classes[+A.m], have = new Set(c ? H.allOf(c).map((s) => normName(s.name)) : []), lab = () => `${A.F ? "Davom etish" : "Qo'shish"}${A.sel.size ? ` (${A.sel.size})` : ""}`;
    layer(A.F ? "Yangi to'garak" : "A'zo qo'shish", `${A.F ? steps(2) : ""}<div class="o-ch">${L.map((k) => `<button type="button" data-cl="${D.classes.indexOf(k)}" class="${k === x ? "on" : ""}">${H.e(k.name)}</button>`).join("")}<button type="button" data-cl="txt" class="${x ? "" : "on"}">Ism yozish</button></div>
      ${x ? `<div class="o-g">${x.students.map((s) => { const k = normName(s.name), h = have.has(k), on = A.sel.has(k); return `<button type="button" data-n="${H.e(s.name)}" class="${on ? "on" : ""}" aria-pressed="${on}" aria-label="${H.e(s.name)}${h ? ": a'zo" : ""}" ${h ? "disabled" : ""}><span>${nm2(s.name)}</span><i>${h || on ? "✓" : ""}</i></button>`; }).join("")}</div>` : fld("Har qatorda bitta ism", `<textarea class="g-inp o-ta" id="o-tx" rows="7" placeholder="Aliyev Jasur&#10;Karimova Madina">${H.e(A.t)}</textarea>`)}
      <div class="o-ft">${A.F ? `<button class="o-b ic" type="button" data-l="prev" aria-label="Oldingi qadam">‹</button>` : ""}${x ? `<button class="o-b" type="button" data-l="all">Hammasi</button>` : ""}<button class="o-b p" type="button" data-l="ok">${lab()}</button></div>`, (w) => {
      const read = () => { const i = H.q("#o-tx", w); if (i) A.t = i.value; }, ok = H.q("[data-l=ok]", w);
      const put = (b, on) => { const k = normName(b.dataset.n); if (on) A.sel.set(k, [b.dataset.n, x.name]); else A.sel.delete(k); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); H.q("i", b).textContent = on ? "✓" : ""; ok.textContent = lab(); };
      H.qa("[data-cl]", w).forEach((b) => b.onclick = () => { read(); A.m = b.dataset.cl; addD(c, A); });
      H.qa("[data-n]", w).forEach((b) => b.onclick = () => put(b, !A.sel.has(normName(b.dataset.n))));
      const al = H.q("[data-l=all]", w); if (al) al.onclick = () => { const B = [...H.qa("[data-n]:not(:disabled)", w)], on = B.some((b) => !A.sel.has(normName(b.dataset.n))); B.forEach((b) => put(b, on)); };
      const pv = H.q("[data-l=prev]", w); if (pv) pv.onclick = () => { read(); setD(null, A.F); };
      ok.onclick = () => { read(); if (A.F) return planD(A); const n = addAll(c, A); if (!n) { H.toast("Yangi a'zo tanlanmadi"); return; } H.save(); H.closeLayer(); H.draw(); say(`${n} a'zo qo'shildi`); };
    });
  }
  function addAll(c, A) {
    const all = [...A.sel.values()].concat(A.t.split("\n").map((x) => [x.trim().replace(/\s+/g, " ").slice(0, 120), ""]).filter((x) => x[0])), have = new Set(H.allOf(c).map((s) => normName(s.name))); let n = 0;
    for (const [name, cls] of all) { const k = normName(name); if (have.has(k)) continue; have.add(k); c.students.push(Object.assign({id: newSid(), name, marks: {}, joined: H.today()}, cls ? {cls} : {})); n++; }
    return n;
  }
  function planD(A) {
    const F = A.F;
    layer("Yangi to'garak", steps(3) + fld("Yillik mavzular, har qatorda bittasi (keyin ham yozsa bo'ladi)", `<textarea class="g-inp o-ta" id="o-pl" rows="9" placeholder="Kirish&#10;Birinchi mavzu | 2">${H.e(F.plan || "")}</textarea>`) + `<div class="o-ft"><button class="o-b ic" type="button" data-l="prev" aria-label="Oldingi qadam">‹</button><button class="o-b p" type="button" data-l="ok">Yaratish</button></div>`, (w) => {
      const read = () => { F.plan = H.q("#o-pl", w).value; };
      H.q("[data-l=prev]", w).onclick = () => { read(); addD(null, A); };
      H.q("[data-l=ok]", w).onclick = () => { read();
        const c = normalize({classes: [{name: F.name, subject: "", dates: [], students: []}]}).classes[0], P = TGR.period({}), t = H.today(), topics = TPTM.parse(F.plan);
        D.classes.push(c); apply(c, F); c.gfrom = P.from; c.gto = P.to; addAll(c, A);
        if (topics.length) c.gplan = {topics, start: t > P.from ? t : P.from};
        H.save(); H.closeLayer(); H.openGroup(D.classes.indexOf(c), "bosh"); H.toast(`«${c.name}» to'garagi ochildi`); };
    });
  }
  const wizard = (name) => setD(null, {name: name || "", gk: "mak", days: [2, 4], time: "15:00", dur: 90});

  /* ── chizish ── */
  let root = null, sayT = 0;
  function say(t) { const f = root && H.q("[data-osay]", root); if (!f) return; clearTimeout(sayT); const o = f.dataset.was || (f.dataset.was = f.textContent); f.textContent = "✓ " + t; f.classList.add("ok"); f.setAttribute("role", "status"); sayT = setTimeout(() => { if (f.isConnected) { f.textContent = o; f.classList.remove("ok"); } }, 3000); }
  const tabOf = () => { const t = OLD[H.T.tab] || H.T.tab, c = D.classes[H.T.gi]; return TABS[t] && (!ONLY[t] || c && ONLY[t] === c.kind) ? t : "bosh"; };
  function html(c) {
    if (S.gi !== H.T.gi) { if (S.gi >= 0) TMV.leave(); S.mret = "bosh"; Object.assign(S, {gi: H.T.gi, mo: "", ar: false, half: 0, mh: -1, pg: 0, doc: -1}); }
    H.T.tab = tabOf(); if (!S.mo) S.mo = H.today().slice(0, 7);
    if (H.T.tab === "yoq" && isOff(c, H.T.day) && !S.wasOff) { S.dr = null; H.T.tab = S.ret; }
    return `<div class="tgo p-${H.T.tab} ${LONG.includes(H.T.tab) ? "long" : ""}">${TABS[H.T.tab](c)}</div>`;
  }
  // sahifa balandligi = pastki panelning tepasi (kompyuterda oyna pasti) − sahifa boshi. «Yozuv o'lchami» (main zoom) tufayli px lar kattalashadi: shunga bo'lamiz
  function fit() {
    const el = root && root.isConnected && H.q(".tgo", root), on = !!el && !el.classList.contains("long"), tel = phone();
    document.body.classList.toggle("tgo-fit", on); if (!el) return;
    const mn = el.closest("main"), z = (mn && parseFloat(getComputedStyle(mn).zoom)) || 1;
    const size = (k) => { el.style.zoom = k === 1 ? "" : k; const w = innerWidth / z / k; el.classList.toggle("w375", w <= 375); el.classList.toggle("w340", w <= 340); };
    if (!on) { size(1); el.style.height = ""; return; }
    // kompyuterda qatorlar haddan tashqari cho'zilmasin: qismning eng katta balandligi qatorlar soniga bog'liq
    H.qa(".o-g,.o-rs,.o-mt", el).forEach((x) => { const n = x.matches(".o-mt") ? H.qa("tr", x).length : x.children.length, cols = x.matches(".o-g") ? getComputedStyle(x).gridTemplateColumns.split(" ").length : x.matches(".two") ? 2 : 1; x.style.setProperty("--r", Math.ceil(n / cols)); });
    // panel tepada turishi ham mumkin (Dizayn → tugmalar joyi): unda oyna pastigacha
    const bar = document.querySelector(".tabbar"), bt = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().top : innerHeight, end = bt > innerHeight / 2 ? bt : innerHeight;
    el.style.zoom = ""; const h = end - (el.getBoundingClientRect().top + scrollY) - (tel ? 8 : 16);
    // kichik ekranda yirik yozuv sig'masa, yozuv faqat kerakli darajada (100% dan kichik emas) qaytariladi
    const k = z > 1 ? Math.max(1 / z, Math.min(1, h / z / (tel ? 560 : 520), innerWidth / z / 320)) : 1; size(k);
    el.style.height = Math.max(430, Math.floor(h / z / k)) + "px";
    TMV.size(el);
  }
  const refit = () => { if (root && root.isConnected && H.q(".tgo", root)) fit(); };
  addEventListener("resize", refit);
  // Telegram oynasi ochilayotganda balandlik «resize»siz ham o'zgarishi mumkin: pastki panel o'rnini kuzatamiz
  if (window.ResizeObserver) new ResizeObserver(refit).observe(document.documentElement);
  const go = (t) => { H.T.tab = t; H.draw(); scrollTo(0, 0); };
  function back() {
    const t = tabOf(); if (t === "bosh") return false;
    const sv = t === "yoq" && flush(); S.ar = false; TMV.leave();
    go(t === "yoq" ? S.ret : t === "roy" ? (TPTM.has(D.classes[H.T.gi]) ? "mav" : S.mret) : t === "mav" ? S.mret : t === "tar" ? "tol" : t === "his" ? "dars" : t === "rep" && isP(D.classes[H.T.gi]) ? "his" : t === "jur" || t === "rep" ? "huj" : "bosh"); if (sv) say("Yo'qlama saqlandi"); return true;
  }
  function docOf(c) { if (S.doc && !TPTM.has(c)) { H.toast("Avval yillik mavzularni kiriting"); return null; } const o = S.doc ? TPTM.quick(c, S.doc === 1 ? "plan" : "q") : null; if (S.doc && !o) H.toast("Sozlamalarda choraklar sanasini kiriting"); return o; }
  const ACT = {
    ...TMV.act, back, go: (c, v) => { TMV.leave(); if (v === "mav") S.mret = "bosh"; S.mo = ""; S.ar = false; S.half = 0; S.mh = -1; S.pg = 0; S.doc = -1; go(v); }, set: (c) => isP(c) ? H.setDialog(false) : setD(c, {name: c.name, gk: TGR.kindOf(c), days: H.daysOf(c).slice(), time: H.timeOf(c) || "15:00", dur: +c.gdur || 90}),
    card: (c, v) => H.studentCard(+v), pcard: (c, v) => H.studentCard(+v, "", "pay"), pg: (c, v) => { S.pg += +v; H.draw(); }, mh: (c, v) => { S.mh = +v; H.draw(); }, pay: (c, v) => H.payDialog(+v), add: (c) => isP(c) ? H.studentDialog(null) : addD(c, {m: "", sel: new Map(), t: ""}), jad: (c) => jadD(c), arz: () => { S.ar = true; go("azo"); },
    day: (c, v) => { TMV.leave(); S.ret = tabOf() === "yoq" ? S.ret : tabOf(); S.dr = null; S.wasOff = isOff(c, v); H.T.day = v; go("yoq"); },
    all: (c) => { commit(c, H.today(), () => "c"); H.draw(); }, undo: () => { undo(); H.draw(); },
    plan: () => { TMV.leave(); S.mret = tabOf() === "rep" ? "bosh" : tabOf(); go("mav"); },
    unoff: (c) => { const t = H.today(); delete c.gtop[t]; if (!Object.keys(c.gtop).length) delete c.gtop; H.save(); H.draw(); },
    p: (c, v, b) => { const r = draft(c, H.T.day), x = r.v[v] = (isP(c) ? {c: "sz", sz: "c"} : {c: "sz", sz: "sb", sb: "c"})[r.v[v]]; r.ch = true; b.className = "v-" + x; H.q("i", b).textContent = SGN[x]; b.setAttribute("aria-label", b.getAttribute("aria-label").replace(/[^:]*$/, " " + lab(c, x))); H.q("[data-osum]", root).innerHTML = sumTxt(c, sums(c, H.T.day, r.v)); },
    done: (c) => { const r = draft(c, H.T.day); commit(c, r.d, (s) => r.v[s.id] || "c"); go(S.ret); say("Yo'qlama saqlandi"); },
    mo: (c, v) => { S.mo = H.shiftM(S.mo, +v); S.mh = -1; H.draw(); }, half: (c, v) => { S.half = +v; H.draw(); }, doc: (c, v) => { S.doc = +v; H.draw(); },
    cal: (c) => H.dayPicker({title: "Dars kunini tanlang", cur: "", mo: S.mo > H.today().slice(0, 7) ? H.today().slice(0, 7) : S.mo, c, pick: (d) => ACT.day(c, d)}),
    st: (c, v) => { const s = c.students.find((x) => x.id === v); if (s) memberD(c, s); }, arm: () => { S.ar = !S.ar; H.draw(); },
    ar: (c, v) => { const s = c.students.find((x) => x.id === v); if (!s) return; if (s.ar) delete s.ar; else s.ar = H.today(); H.save(); H.draw(); },
    arall: (c) => { c.students.forEach((s) => { if (!s.ar) s.ar = H.today(); }); S.ar = false; H.save(); H.draw(); say("Hamma a'zoda ariza bor"); },
    see: (c) => { if (S.doc === 0) return go("jur"); if (!TPTM.has(c)) return ACT.plan(); if (TPTM.has(c)) TPTM.openDoc(c, S.doc === 1 ? "doc" : "q"); go("rep"); },
    print: (c) => { if (S.doc === 0) return TGR.print(c); const o = docOf(c); if (o) TPTM.printIt(o); }, pdf: (c, v, b) => { if (S.doc === 0) return TGR.pdf(c, b); const o = docOf(c); if (o) TPTM.sendIt(o, b); }, xls: (c) => TGR.excel(c)};
  function bind(m, c) {
    root = m; const el = H.q(".tgo", m); if (!el) return;
    H.qa("[data-o]", el).forEach((b) => b.onclick = () => ACT[b.dataset.o](c, b.dataset.v, b));
    H.qa("[data-tpl]", el).forEach((b) => b.onclick = () => ACT.plan());
    H.qa("[data-tpe]", el).forEach((b) => b.onclick = () => TMV.dayD(c, b.dataset.tpe));
    const s = H.q("[data-osel]", el); if (s) s.onchange = () => { if (s.value === "+") { s.value = String(H.T.gi); if (isP(c)) H.setDialog(true); else wizard(); } else H.openGroup(+s.value, "bosh"); };
    if (H.T.tab === "jur") TGR.jurBind(m, c);
    fit(); requestAnimationFrame(fit);
  }
  function leave() { TMV.leave(); document.body.classList.remove("tgo-fit"); if (flush()) H.toast("Yo'qlama saqlandi"); }
  return {init: (h) => { H = h; TMV.init(Object.assign(Object.create(h), {head, layer, fld, say, phone})); }, html, bind, leave, back, wizard, fit, _S: S};
})();
