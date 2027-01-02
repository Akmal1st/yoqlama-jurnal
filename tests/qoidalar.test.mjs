// Hisob qoidalari — kutilgan qiymatlar QO'LDA hisoblangan (eMaktab qoidasi bo'yicha), dasturdan olinmagan.
// golden.json web ilovaning o'zidan yasaladi (tests/make_golden.mjs) va faqat «natija o'zgardimi» ni ushlaydi;
// bu fayl esa «natija to'g'rimi» ni tekshiradi. Qoida ataylab o'zgarsa, shu yerdagi qiymatlar ham qo'lda yangilanadi.
import {test} from "node:test";
import assert from "node:assert/strict";
import {loadApp} from "./webapp.mjs";

// 1-chorak: 2026-09-02 … 2026-10-31; darslar ish kunlarida
const Q = [["2026-09-02", "2026-10-31"], ["2026-11-09", "2026-12-27"], ["2027-01-12", "2027-03-20"], ["2027-03-30", "2027-05-25"]];
const DATES = ["2026-09-07", "2026-09-08", "2026-09-09", "2026-09-10", "2026-09-11", "2026-09-14", "2026-09-15", "2026-09-16", "2026-09-17", "2026-09-18"];

function app({marks = {}, scores = {}, works = [], hasExam = false} = {}) {
  const A = loadApp("2026-10-20");
  A.setData({version: 2, settings: {quarters: Q}, classes: [{name: "7-A", subject: "Matematika", dates: DATES, works, has_exam: hasExam,
    students: [{id: "s1", name: "Ali", marks, scores}]}]});
  const c = A.D.classes[0];
  return {A, c, s: c.students[0]};
}
// rasmiy chorak tuzilmasi: BSB 25 + Loyiha 25 = 50, CHSB 40, FB 10 → jami 100
const W = [{id: "b1", type: "bsb", date: "2026-09-21", max: 25, title: ""}, {id: "l1", type: "loyiha", date: "2026-10-05", max: 25, title: ""},
  {id: "c1", type: "chsb", date: "2026-10-26", max: 40, title: ""}];
const qr = (o) => { const {A, c, s} = app(o); return A.quarterResult(c, s, 1, A.worksInQuarter(c, 1)); };

test("5 ballik baho chegaralari: 86+ → 5, 66+ → 4, 30+ → 3, qolgani → 2", () => {
  const A = loadApp("2026-10-20");
  const cases = [[100, 5], [86, 5], [85.9, 4], [66, 4], [65.9, 3], [30, 3], [29.9, 2], [0, 2]];
  for (const [t, g] of cases) assert.equal(A.grade5(t), g, `${t} ball`);
});

test("FB: kamida 4 ta baho bo'lsa o'rtachasi yaxlitlanadi (8, 9, 10, 9 → 9)", () => {
  const r = qr({works: W, marks: {"2026-09-07": "8", "2026-09-08": "9", "2026-09-09": "10", "2026-09-10": "9"}, scores: {b1: 20, l1: 15, c1: 30}});
  assert.equal(r.fb, 9);
  assert.equal(r.n_fb, 4);
});

test("FB: 4 tadan kam baho bo'lsa 0 (8, 9, 10 → 0)", () => {
  const r = qr({works: W, marks: {"2026-09-07": "8", "2026-09-08": "9", "2026-09-09": "10"}, scores: {b1: 20, l1: 15, c1: 30}});
  assert.equal(r.fb, 0);
});

test("FB: bir katakdagi ikki baho ikkalasi ham sanaladi (7, 8/9, 8 → o'rtacha 8)", () => {
  const r = qr({works: W, marks: {"2026-09-07": "7", "2026-09-08": "8/9", "2026-09-09": "8"}, scores: {b1: 20, l1: 15, c1: 30}});
  assert.equal(r.n_fb, 4);
  assert.equal(r.fb, 8);
});

test("FB: o'rtacha 8,5 → 9 (yarim yuqoriga)", () => {
  const r = qr({works: W, marks: {"2026-09-07": "8", "2026-09-08": "9", "2026-09-09": "8", "2026-09-10": "9"}, scores: {}});
  assert.equal(r.fb, 9);
});

test("Chorak: BSB 20 + Loyiha 15 + CHSB 30 + FB 9 = 74 → 4", () => {
  const r = qr({works: W, marks: {"2026-09-07": "8", "2026-09-08": "9", "2026-09-09": "10", "2026-09-10": "9"}, scores: {b1: 20, l1: 15, c1: 30}});
  assert.deepEqual([r.bsb, r.chsb, r.max_bsb, r.max_chsb, r.total, r.complete, r.grade], [35, 30, 50, 40, 74, true, 4]);
});

test("Chorak: hamma ish to'liq ball + FB 10 = 100 → 5", () => {
  const m = Object.fromEntries(DATES.slice(0, 5).map((d) => [d, "10"]));
  const r = qr({works: W, marks: m, scores: {b1: 25, l1: 25, c1: 40}});
  assert.deepEqual([r.total, r.grade], [100, 5]);
});

test("Chorak: bitta ish bahosiz bo'lsa baho chiqmaydi", () => {
  const r = qr({works: W, scores: {b1: 20, c1: 30}});
  assert.deepEqual([r.missing, r.complete, r.grade], [1, false, null]);
});

test("Chorak: ishlar yig'indisi 50/40 bo'lmasa (BSB 25 + CHSB 40) baho chiqmaydi", () => {
  const r = qr({works: [W[0], W[2]], scores: {b1: 25, c1: 40}});
  assert.deepEqual([r.max_bsb, r.complete, r.grade], [25, false, null]);
});

test("Davomat: 10 dars, 2 sababsiz + 1 kasal → 70 %; kech qolish (kq) davomatni kamaytirmaydi", () => {
  const {A, c} = app({marks: {"2026-09-07": "s", "2026-09-08": "s", "2026-09-09": "k", "2026-09-10": "kq", "2026-09-11": "8"}});
  c.emk_to = {1: c.dates.filter((d) => d <= Q[0][1]).slice(-1)[0]};   // eMaktab importi hamma darsni qamragan
  const r = A.reportRows(c, Q[0][0], Q[0][1], 1).rows[0];
  assert.equal(A.reportRows(c, Q[0][0], Q[0][1], 1).lessons, 10);
  assert.deepEqual([r.s, r.k, r.kq, r.att, r.avg], [2, 1, 1, 70, 8]);
});

// Davomat faqat eMaktab'dan olingan darslar bo'yicha (Akmal, 2027-01-02): olinmagan dars «keldi» deb sanalmaydi
test("Davomat: eMaktab'dan olinmagan darslar hisobga kirmaydi", () => {
  const no = app({marks: {}}), r0 = no.A.reportRows(no.c, Q[0][0], Q[0][1], 1);
  assert.deepEqual([r0.lessons, r0.known, r0.rows[0].att], [10, 0, null], "hech narsa olinmagan — foiz yo'q");
  const one = app({marks: {"2026-09-07": "s"}}), r1 = one.A.reportRows(one.c, Q[0][0], Q[0][1], 1);
  assert.deepEqual([r1.known, r1.rows[0].att], [one.c.dates.filter((d) => d <= "2026-09-07").length, +(100 * (1 - 1 / r1.known)).toFixed(1)], "faqat olingan darslar ichida");
  const q2 = app({marks: {}}); q2.c.emk_to = {2: "2026-11-20"};
  assert.equal(q2.A.reportRows(q2.c, Q[0][0], Q[0][1], 1).known, 0, "2-chorak importi 1-chorak darslarini «olingan» qilmaydi");
});

// Chorak chegaralari: 1-chorak 02.09–31.10, ta'til, 2-chorak 09.11 dan. Asosiy qoida 3 funksiyada (index.html):
// quarterOf — sana qaysi chorakda; viewQuarter — ko'rsatiladigan chorak; workQuarter — yangi summativ ish qaysi chorakka tushadi.
function qapp(arx) {
  const A = loadApp("2026-11-03");
  A.setData({version: 2, settings: {quarters: Q}, classes: [], web: arx ? {arx: {q: {1: {r: Q[0], at: "2026-11-03", by: "auto", snap: []}}}} : {}});
  return A;
}
test("Chorak: sana chegarada (31.10 — 1-chorak, 01.11 — ta'til, 09.11 — 2-chorak)", () => {
  const A = qapp(false);
  assert.deepEqual(["2026-09-02", "2026-10-31", "2026-11-01", "2026-11-08", "2026-11-09", "2026-08-31"].map(A.quarterOf), [1, 1, null, null, 2, null]);
});
test("Chorak: ta'tilda oxirgi tugagan chorak ko'rsatiladi, o'quv yili boshlanmagan bo'lsa — 1-chorak", () => {
  const A = qapp(false);
  assert.equal(A.viewQuarter("2026-11-03"), 1);
  assert.equal(A.viewQuarter("2026-12-30"), 2);
  assert.equal(A.viewQuarter("2026-08-20"), 1);
});
test("Chorak: ta'tilda yangi ish — 1-chorak arxivlanmagan bo'lsa unga, arxivlangan bo'lsa 2-chorakka", () => {
  assert.equal(qapp(false).workQuarter("2026-11-03"), 1);
  assert.equal(qapp(true).workQuarter("2026-11-03"), 2);
  assert.equal(qapp(true).workQuarter("2026-10-20"), 1, "chorak ichida — doim o'sha chorak");
});

// BSB xulosa qoidalari (v7): har savol aynan bir toifada, har o'quvchi ko'pi bilan bitta guruhda,
// umumiy xulosa baho shkalasiga mos, keyingi qadam bitta, ball kiritilmaganlar statistikaga kirmaydi. 36 va 18 o'quvchi.
test("BSB xulosa qoidalari mantiqiy: 6 holat × 36/18 o'quvchi", () => {
  const A = loadApp("2026-10-20"), mx = [4, 6, 5, 5];
  const rnd = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const rows = (sc, n, seed) => { const rr = rnd(seed), cl = (v, m) => Math.max(0, Math.min(m, Math.round(v)));
    return Array.from({length: sc === "f" ? 5 : n}, (_, i) => {
      const ab = sc === "s" ? .6 + rr() * .4 : sc === "w" ? .05 + rr() * .5 : .15 + rr() * .8;
      const pts = mx.map((m) => cl(m * (ab + (rr() - .5) * .7), m));
      if (sc === "w" && rr() < .55) pts[3] = 0;
      if (sc === "x") pts[2] = cl(mx[2] * (1.05 - ab + (rr() - .5) * .3), mx[2]);
      const r = {name: `O'quvchi ${i + 1}`, in: true, pts};
      if (sc === "a") { if (i === 4 || i === 11) r.in = false; if (i === 7) r.pts = [null, null, null, null]; if (i === 2) r.pts = [pts[0], null, pts[2], null]; }
      return r; }); };
  for (const n of [36, 18]) for (const sc of ["r", "s", "w", "x", "a", "f"]) {
    const an = A.bsbStats(mx, rows(sc, n, n * 7 + sc.charCodeAt(0))), rc = A.bsbRecs(an), why = `${sc}/${n}`;
    const qi = rc.qs.flatMap((x) => x.qi), who = rc.st.flatMap((x) => x.who);
    assert.ok(an.questions.every((q) => qi.filter((i) => i === q.i).length === 1), `${why}: har savol bir marta`);
    assert.equal(new Set(who).size, who.length, `${why}: o'quvchi bitta guruhda`);
    const s3 = (rc.st.find((x) => x.id === "S3") || {who: []}).who;
    assert.ok(an.students.filter((s) => s.grade === 2).every((s) => s3.includes(s.name)), `${why}: «2» guruhi to'liq`);
    const m = an.mean_pct;
    assert.equal(rc.verdict.lvl, m >= 86 ? "a'lo" : m >= 66 ? "yaxshi" : m >= 30 ? "qoniqarli" : "past", `${why}: umumiy xulosa`);
    for (const x of rc.qs) for (const i of x.qi) {
      if (x.id === "Q6") assert.ok(an.questions[i - 1].pct >= 70, `${why}: oson ≥70%`);
      if (x.id === "Q3") assert.ok(an.questions[i - 1].pct < 40, `${why}: qiyin <40%`);
    }
    assert.equal(rc.next.length, 1 + (rc.qs.some((x) => x.id === "Q1") ? 1 : 0), `${why}: keyingi qadam bitta`);
    assert.ok(an.noData.every((nm) => !an.students.some((s) => s.name === nm)), `${why}: noData statistikada yo'q`);
    if (sc === "a") { assert.deepEqual([...an.noData], ["O'quvchi 8"]); assert.ok(rc.st.some((x) => x.id === "S2")); assert.ok(rc.data.some((x) => x.id === "D1")); }
    if (sc === "f") assert.ok(rc.data.some((x) => x.id === "D2") && !rc.qs.some((x) => x.id === "Q1" || x.id === "Q4"), `${why}: kam o'quvchida ajratish ishlatilmaydi`);
  }
  // bo'sh tahlil
  const e = A.bsbRecs(A.bsbStats(mx, []));
  assert.equal(e.verdict.id, "V0"); assert.equal(e.qs.length + e.st.length, 0);
});

// «Maqsad bahosi» (2026-11-15): keyingi baho uchun yana nima kerak — qo'lda hisoblangan
const gl = (o, t) => { const {A, c, s} = app(o); const ws = A.worksInQuarter(c, 1); return t ? A.goalInfo(c, s, 1, ws, t) : A.goalBest(c, s, 1, ws); };
const M4 = (a, b, c2, d) => ({"2026-09-07": a, "2026-09-08": b, "2026-09-09": c2, "2026-09-10": d});

test("Maqsad: hamma ish baholangan, 65 + FB 9 = 74 → «5» imkonsiz (FB 21 kerak), «4» ta'minlangan", () => {
  const o = {works: W, marks: M4("8", "9", "10", "9"), scores: {b1: 20, l1: 15, c1: 30}};
  assert.equal(gl(o, 5).st, "no");
  const g = gl(o); assert.equal(g.t, 4); assert.equal(g.st, "ok");
});

test("Maqsad: 76 ball, FB 9 (8,9,10,9) → «5» uchun FB 10: yana 4 ta «10» ((36+40)/8 = 9,5 → 10)", () => {
  const {A, c, s} = app({works: W, marks: M4("8", "9", "10", "9"), scores: {b1: 25, l1: 25, c1: 26}});
  const g = A.goalBest(c, s, 1, A.worksInQuarter(c, 1));
  assert.equal(g.t, 5); assert.equal(g.st, "fb"); assert.equal(g.need, 10); assert.equal(g.k, 4);
  assert.equal(A.goalText(g, true), "5: +4 ta «10»");
});

test("Maqsad: CHSB hali yo'q, 35 + FB 9 → «5» imkonsiz, «4» uchun CHSB'dan 22/40", () => {
  const {A, c, s} = app({works: W, marks: M4("8", "9", "10", "9"), scores: {b1: 20, l1: 15}});
  const ws = A.worksInQuarter(c, 1), g = A.goalBest(c, s, 1, ws);
  assert.equal(A.goalInfo(c, s, 1, ws, 5).st, "no");
  assert.equal(g.t, 4); assert.equal(g.st, "works"); assert.equal(g.need, 22); assert.equal(g.rem, 40);
  assert.equal(A.goalText(g, true), "4: 22/40");
  assert.equal(A.goalText(g, false), "«4» uchun qolgan ishlardan kamida 22 ball (40 dan)");
});

test("Maqsad: 40 ball, FB 5, CHSB yo'q → «5» uchun CHSB 40/40 va FB 6 (yana 1 ta «10»: 30/5 = 6)", () => {
  const g = gl({works: W, marks: M4("5", "5", "5", "5"), scores: {b1: 20, l1: 20}}, 5);
  assert.equal(g.st, "both"); assert.equal(g.need, 6); assert.equal(g.k, 1); assert.equal(g.rem, 40);
});

test("Maqsad: baho kam (9, 9) va 76 ball → «5» uchun yana 2 ta «10» ((18+20)/4 = 9,5 → 10)", () => {
  const g = gl({works: W, marks: {"2026-09-07": "9", "2026-09-08": "9"}, scores: {b1: 25, l1: 25, c1: 26}}, 5);
  assert.equal(g.st, "fb"); assert.equal(g.k, 2);
});

test("Maqsad: qolgan darslar kam bo'lsa (2 ta dars, 4 ta «10» kerak) — «5» imkonsiz, «4» ta'minlangan", () => {
  const A = loadApp("2026-10-20");
  A.setData({version: 2, settings: {quarters: Q}, classes: [{name: "7-A", subject: "Matematika", dates: [...DATES, "2026-10-21", "2026-10-22"], works: W,
    students: [{id: "s1", name: "Ali", marks: M4("8", "9", "10", "9"), scores: {b1: 25, l1: 25, c1: 26}}]}]});
  const c = A.D.classes[0], s = c.students[0], ws = A.worksInQuarter(c, 1);
  const g5 = A.goalInfo(c, s, 1, ws, 5);
  assert.equal(g5.left, 2); assert.equal(g5.st, "no");
  const g = A.goalBest(c, s, 1, ws); assert.equal(g.t, 4); assert.equal(g.st, "ok");
});

test("Chorak xulosasi (ota-onaga): ishlar ballari, FB va «5» uchun nima kerakligi", () => {
  const {A, c, s} = app({works: W, marks: M4("8", "9", "10", "9"), scores: {b1: 20, l1: 15}});
  const t = A.quarterDigest(c, s, 1, "uz");
  assert.ok(t.includes("BSB-1 21.09 — 20/25") && t.includes("Loyiha-1 05.10 — 15/25") && t.includes("CHSB-1 26.10 — —/40"), t);
  assert.ok(t.includes("Formativ baho (FB): 9/10"), t);
  assert.ok(t.includes("«4» olishi uchun: qolgan ishlardan kamida 22 ball (40 dan)."), t);
  const done = app({works: W, marks: M4("8", "9", "10", "9"), scores: {b1: 25, l1: 25, c1: 30}});
  assert.ok(done.A.quarterDigest(done.c, done.s, 1, "uz").includes("Jami: 89/100 — kutilayotgan chorak bahosi: 5."));
  assert.ok(done.A.quarterDigest(done.c, done.s, 1, "ru").includes("Итого: 89/100"));
});

// «Baholar kam» ogohlantirishi (Akmal, 2026-11-21): chorakdagi 5-darsdan boshlab chiqadi (few_from, sukut 5).
// 4-darsgacha hech kimda chiqmaydi; 5-darsda 4 tadan kam bahosi borlarda chiqadi. 18 va 36 o'quvchi bilan.
function fewApp(n, risk = {}) {
  const A = loadApp("2026-10-20");
  // juft o'quvchilarda 1 ta baho, toqlarida har darsda baho (5-darsda 5 ta → kam emas)
  const students = Array.from({length: n}, (_, i) => ({id: "s" + i, name: "O'quvchi " + (i + 1), scores: {},
    marks: i % 2 ? Object.fromEntries(DATES.map((d) => [d, "8"])) : {[DATES[0]]: "7"}}));
  A.setData({version: 2, settings: {quarters: Q, risk}, classes: [{name: "7-A", subject: "Matematika", dates: DATES, students,
    works: [{id: "b1", type: "bsb", date: DATES[0], max: 25, title: ""}]}]});
  const c = A.D.classes[0];
  return {A, c, warn: (hi) => A.reportRows(c, Q[0][0], hi, 1).rows.filter((r) => r.kinds.includes("few") || r.kinds.includes("min_n")).length};
}
for (const n of [18, 36]) test(`Baholar kam: ${n} o'quvchi — 4-darsda yo'q, 5-darsdan boshlab bor`, () => {
  const {A, c, warn} = fewApp(n);
  assert.equal(A.D.settings.risk.few_from, 5);
  for (let k = 1; k <= 4; k++) assert.equal(warn(DATES[k - 1]), 0, `${k}-dars: ogohlantirish chiqmasligi kerak`);
  assert.equal(warn(DATES[4]), n / 2, "5-dars: 1 ta bahosi borlarda chiqadi");
  assert.equal(A.reportRows(c, Q[0][0], DATES[4], 1).rows[0].kinds.includes("few"), true);
  const b = fewApp(n, {few_from: 3});
  assert.equal(b.warn(DATES[1]), 0);
  assert.equal(b.warn(DATES[2]), n, "sozlamada 3-dars tanlansa, 3-darsdan chiqadi (3 ta baho ham < 4)");
});
