/* To'garak SI prompti → «OpenCode / Claude Code» natija shakli uchun Typst andozasi («Yumshoq» uslub, Akmal tanlagan 2026-12-13).
   Typst 0.15 + cetz 0.5.3 + fletcher 0.6.0 da sinalgan: rangli / monoxrom (--input mono=1), til lat|kir|ru (--input til=…).
   Agent uni ildiz papkada andoza.typ qilib aynan ko'chiradi. tgr-prompt.js dan OLDIN ulanadi. */
const TGR_ANDOZA = String.raw`// andoza.typ — «Yumshoq» uslub. O'ZGARTIRMANG.
// main.typ: #import "andoza.typ": *   va   #show: hujjat.with(togarak: [...], sarlavha: [...])
#import "@preview/cetz:0.5.3"
#import "@preview/fletcher:0.6.0" as fletcher: diagram, node, edge

// Til: lat (sukut) | kir | ru — «--input til=ru»
#let til = sys.inputs.at("til", default: "lat")
#let T = (
  lat: (ism: [Ism, familiya], sana: [Sana], ball: [Ball], javob: [Javob], b: [ball], qiyin: [★ qiyinroq], kayf: [Kayfiyatim (birini bo'yang):], vaqt: [raqam — bosqich, eni — vaqti · jami], daq: [daqiqa], refl: [Refleksiya], chiz: [Chizma], no: [№], ism1: [Ism]),
  kir: (ism: [Исм, фамилия], sana: [Сана], ball: [Балл], javob: [Жавоб], b: [балл], qiyin: [★ қийинроқ], kayf: [Кайфиятим (бирини бўянг):], vaqt: [рақам — босқич, эни — вақти · жами], daq: [дақиқа], refl: [Рефлексия], chiz: [Чизма], no: [№], ism1: [Исм]),
  ru: (ism: [Фамилия, имя], sana: [Дата], ball: [Баллы], javob: [Ответ], b: [балл.], qiyin: [★ сложнее], kayf: [Моё настроение (закрась):], vaqt: [номер — этап, ширина — время · всего], daq: [мин], refl: [Рефлексия], chiz: [Рис.], no: [№], ism1: [Имя]),
).at(til, default: (:))
#let tlang = if til == "ru" { "ru" } else { "uz" }
#let thy = if til == "lat" { "tr" } else { "ru" }

// Ranglar: asosiy (ac) va eslatma (ik); fonlar juda och — rangli siyoh tejaladi
// Rejim: rangli (sukut) yoki monoxrom — «typst compile --input mono=1 main.typ main-mono.pdf»
#let mono = sys.inputs.at("mono", default: "0") == "1"
#let ac = if mono { luma(25) } else { rgb("#0f766e") }
#let acf = if mono { luma(244) } else { rgb("#f2faf8") }
#let ik = if mono { luma(70) } else { rgb("#be185d") }
#let ikf = if mono { luma(248) } else { rgb("#fef7fa") }
#let ach = if mono { luma(175) } else { rgb("#9fd2c9") }
#let qora = luma(20)
#let kul = luma(100)
#let chiz = luma(190)
#let r = 8pt
// Oraliqlar shkalasi
#let s1 = 4pt
#let s2 = 8pt
#let s3 = 12pt
#let s4 = 16pt
#let togarak-matn = state("tg", [])
#let ball-jami = state("bj", (:))
// Sarlavha bezagi: nuqtalar, kesma va nur motivi (och rangda)
#let motif = box(width: 2.6cm, height: 0.7cm, {
  place(line(start: (0pt, 0.55cm), end: (1.2cm, 0.15cm), stroke: 1pt + ach))
  place(line(start: (1.2cm, 0.15cm), end: (2.6cm, 0.45cm), stroke: 1pt + ach))
  place(line(start: (2.3cm, 0.385cm), end: (2.6cm, 0.45cm), stroke: 1pt + ac))
  for (x, y) in ((0, 0.55), (1.2, 0.15), (2.1, 0.343)) { place(dx: x * 1cm - 2.5pt, dy: y * 1cm - 2.5pt, circle(radius: 2.5pt, fill: white, stroke: 1pt + ac)) }
})
#let sarlavha-matn = state("sr", [])

#let hujjat(togarak: [], sarlavha: [], doc) = {
  togarak-matn.update(togarak)
  sarlavha-matn.update(sarlavha)
  set document(title: "To'garak mashg'uloti")
  set page(paper: "a4", margin: (x: 1.8cm, top: 2cm, bottom: 1.8cm),
    header: context { set text(8.5pt, fill: kul); grid(columns: (1fr, auto), togarak-matn.get(), sarlavha-matn.get()); v(-6pt); line(length: 100%, stroke: 0.4pt + chiz) },
    footer: context { set text(8.5pt, fill: kul); align(right, box(stroke: 0.6pt + ac, radius: 10pt, inset: (x: 6pt, y: 2pt), text(fill: ac, counter(page).display("1 / 1", both: true)))) })
  set text(lang: tlang, fill: qora)
  set par(justify: false, leading: 0.6em, spacing: s3)
  show par: set text(lang: thy, hyphenate: true)
  set figure(supplement: T.chiz, gap: s1)
  show figure.caption: set text(8.5pt, fill: kul)
  show heading.where(level: 1): it => block(above: 0pt, below: s4, width: 100%, stroke: (bottom: 1.6pt + ac), inset: (bottom: s1 + 2pt), grid(columns: (1fr, auto), column-gutter: s4, align: (left + bottom, right + bottom), text(size: 17pt, weight: "bold", fill: ac, it.body), motif))
  show heading.where(level: 2): it => block(above: s4, below: s2, box(stroke: 0.8pt + ac, radius: 20pt, inset: (x: s3, y: s1), text(size: 10pt, weight: "bold", fill: ac, it.body)))
  set table(stroke: (x, y) => (bottom: 0.4pt + chiz), inset: (x: 6pt, y: 3.5pt), fill: (_, y) => if y == 0 { acf })
  show table.cell: set par(leading: 0.45em)
  show table.cell: set text(size: 0.92em, lang: thy, hyphenate: true)
  show table.cell.where(y: 0): set text(size: 9pt, weight: "bold", fill: ac)
  show table.cell: it => { show regex("\p{L}['’ʻʼ]\p{L}"): m => { let c = m.text.clusters(); c.slice(0, -1).join().replace("'", "’") + "\u{200B}" + c.last() }; it }
  doc
}

// Kichik yordamchilar
#let joy(w) = box(width: w, stroke: (bottom: 0.5pt + qora), height: 0.9em)
#let satr(n) = for _ in range(n) { block(width: 100%, height: 8mm, above: 0pt, below: 0pt, align(bottom, line(length: 100%, stroke: 0.5pt + chiz))) }
#let izoh(body) = block(below: s3, text(9pt, fill: kul, body))
#let doira(n) = box(baseline: 15%, circle(radius: 7.5pt, stroke: 0.8pt + ac, align(center + horizon, text(8.5pt, weight: "bold", fill: ac)[#n])))

// Ma'lumotlar qutisi: meta(([Yorliq], [qiymat]), ...) — 4 tadan qator
#let meta(..k) = block(width: 100%, radius: r, stroke: 0.8pt + ac, inset: (x: s3, y: s2 + 2pt), below: s2,
  grid(columns: (1fr,) * calc.min(4, k.pos().len()), column-gutter: s3, row-gutter: s2, ..k.pos().map(((a, b)) => [#text(8.5pt, fill: kul, a) \ #text(weight: "bold", b)])))
// Teng balandlikdagi kartochkalar: kartalar(([Nom], [matn]), ...)
#let kartalar(..k) = grid(columns: (1fr,) * k.pos().len(), column-gutter: s2, stroke: 0.8pt + ac, inset: s3,
  ..k.pos().map(((n, b)) => [#text(weight: "bold", fill: ac, n) \ #b]))
// Eslatma: eslatma([Sarlavha.], [matn])
#let eslatma(nom, body) = block(width: 100%, radius: r, fill: ikf, stroke: (left: 2.5pt + ik), inset: s3, above: s3, [#text(weight: "bold", fill: ik, nom) #body])
// Ta'rif qutisi, chizma ixtiyoriy (o'ngda)
#let tarif(nom, body, chizma: none) = block(width: 100%, radius: r, stroke: 0.8pt + ac, inset: (x: s3, y: s2 + 2pt), below: s2, breakable: false,
  grid(columns: if chizma == none { (1fr,) } else { (1fr, auto) }, column-gutter: s4, align: (left + top, center + horizon),
    [#box(fill: ac, radius: 20pt, inset: (x: s2, y: 2pt), text(8.5pt, weight: "bold", fill: white, nom)) \ #body], ..if chizma != none { (chizma,) }))
// Vaqt tasmasi: vaqt(([Bosqich], 10), ...) — eni daqiqaga teng
#let vaqt(..k) = { let t = k.pos().map(x => x.at(1)).sum(); block(below: s1, radius: r, clip: true, stroke: 0.8pt + ac, grid(columns: k.pos().map(x => x.at(1) * 1fr), inset: (x: 1pt, y: 4pt), ..k.pos().enumerate().map(((i, x)) => grid.cell(fill: if calc.even(i) { acf } else { white }, stroke: (left: if i > 0 { 0.5pt + ac }), align(center, text(8pt, weight: "bold", fill: ac)[#(i + 1)]))))); align(right, text(8pt, fill: kul)[#T.vaqt #t #T.daq]) }
// O'quvchi ma'lumoti (har varaq tepasida)
#let ism = block(width: 100%, below: s4, radius: r, stroke: 0.8pt + ac, inset: (x: s3, y: s2), grid(columns: (auto, 1fr, auto, auto, auto, auto), column-gutter: s1, align: bottom, text(9pt, fill: kul, T.ism), joy(100%), h(s3) + text(9pt, fill: kul, T.sana), joy(2.2cm), h(s3) + text(9pt, fill: kul, T.ball), context { let j = ball-jami.final().at(str(here().page()), default: none); box(stroke: 0.8pt + ac, radius: 4pt, inset: (x: 6pt, y: 3pt), text(9pt)[#h(0.9cm) / *#if j == none [ ] else [#j]*]) }))
// Variant belgisi: sarlavha yonida katta harf
#let variant(v) = box(baseline: 20%, circle(radius: 11pt, stroke: 1.2pt + ac, align(center + horizon, text(13pt, weight: "bold", fill: ac, v))))
// Topshiriq: vazifa(1, javob: [cm])[matn] — javob chizig'i o'ng ustunda
#let vazifa(n, body, javob: none, ball: 1, qiyin: false) = {
  context { let k = str(here().page()); ball-jami.update(d => { d.insert(k, d.at(k, default: 0) + ball); d }) }
  block(width: 100%, below: s3, breakable: false, grid(columns: (18pt, 1fr, 3.4cm, 1.1cm), column-gutter: s2, align: (center + top, left + top, left + bottom, right + top), move(dy: -2pt, doira(n)), [#body #if qiyin [#h(2pt) #text(8pt, fill: ik, weight: "bold", T.qiyin)]], if javob != none { [#text(8pt, fill: kul, T.javob) #h(2pt) #joy(1fr) #javob] }, text(8pt, fill: kul)[#ball #T.b]))
}
// Chizish/yozish joyi: nuqtali to'r
#let katak(h) = block(width: 100%, height: h, radius: r, stroke: 0.8pt + ac, clip: true, fill: tiling(size: (5mm, 5mm), place(dx: 2.5mm, dy: 2.5mm, circle(radius: 0.55pt, fill: luma(150)))))

// Geometrik chizma, 1 birlik = 1 cm (chop etilganda haqiqiy o'lcham).
// nuqtalar: (("A", (x, y)), ...) yoki (("A", (x, y), "tepa"), ...) — harf joyi: "past" (sukut), "tepa", "chap", "ong"
// kesmalar: (("A", "B"), ...)  nurlar: (("O", "A"), ...) — O dan A orqali davom etadi
// chiziqlar: (("M", "N"), ...) — ikki tomonga cheksiz   olcham: true — kesma uzunligini yozadi
#let geom(nuqtalar: (), kesmalar: (), nurlar: (), chiziqlar: (), olcham: false, uzay: 1.2, qalin: 0.9pt) = cetz.canvas(length: 1cm, {
  import cetz.draw: *
  let P = (:)
  for n in nuqtalar { P.insert(n.at(0), n.at(1)) }
  let yon(a, b) = { let (x1, y1) = P.at(a); let (x2, y2) = P.at(b); let L = calc.sqrt(calc.pow(x2 - x1, 2) + calc.pow(y2 - y1, 2)); ((x2 - x1) / L, (y2 - y1) / L, L) }
  for (a, b) in kesmalar {
    line(P.at(a), P.at(b), stroke: qalin + qora)
    if olcham { let (ux, uy, L) = yon(a, b); let m = ((P.at(a).at(0) + P.at(b).at(0)) / 2, (P.at(a).at(1) + P.at(b).at(1)) / 2); content((m.at(0) - uy * 0.32, m.at(1) + ux * 0.32), text(8pt, fill: ac)[#calc.round(L, digits: 1) cm]) }
  }
  for (a, b) in nurlar { let (ux, uy, L) = yon(a, b); let o = P.at(a); line(o, (o.at(0) + ux * (L + uzay), o.at(1) + uy * (L + uzay)), stroke: qalin + qora, mark: (end: ">", fill: qora, scale: 0.8)) }
  for (a, b) in chiziqlar { let (ux, uy, L) = yon(a, b); let o = P.at(a); line((o.at(0) - ux * uzay, o.at(1) - uy * uzay), (o.at(0) + ux * (L + uzay), o.at(1) + uy * (L + uzay)), stroke: qalin + qora, mark: (start: ">", end: ">", fill: qora, scale: 0.8)) }
  for n in nuqtalar { circle(n.at(1), radius: 0.07, fill: ac, stroke: none); content(n.at(1), anchor: (past: "north", tepa: "south", chap: "east", ong: "west").at(if n.len() > 2 { n.at(2) } else { "past" }), padding: 0.12, text(10pt, style: "italic", n.at(0))) }
})

// Tushunchalar zanjiri: zanjir([Nuqta], [Kesma], ...)
#let zanjir(..k) = {
  let t = k.pos()
  let el = ()
  for i in range(t.len()) {
    el.push(node((i, 0), text(weight: "bold", fill: ac, t.at(i))))
    if i + 1 < t.len() { el.push(edge((i, 0), (i + 1, 0), "-|>", stroke: 0.8pt + ac)) }
  }
  align(center, diagram(spacing: 12mm, node-stroke: 0.8pt + ac, node-inset: 7pt, node-corner-radius: 10pt, ..el))
}

// Test savoli: tanlov(n, [savol], ([a], [b], [c], [d]))
#let tanlov(n, savol, javoblar) = block(width: 100%, below: s3, breakable: false, [
  #grid(columns: (18pt, 1fr), column-gutter: s2, align: (center + top, left + top), move(dy: -2pt, doira(n)), savol)
  #v(-s1)
  #pad(left: 18pt + s2, grid(columns: (1fr,) * javoblar.len(), column-gutter: s2, ..javoblar.enumerate().map(((i, j)) => [#box(width: 13pt, height: 13pt, radius: 7pt, stroke: 0.7pt + ac, baseline: 2pt, align(center + horizon, text(8pt, weight: "bold", fill: ac, "ABCDEF".at(i)))) #h(3pt) #j])))
])
// Test javoblar varaqasi: n ta katak
#let javob-katak(n) = block(radius: r, stroke: 0.8pt + ac, clip: true, table(columns: (auto,) + (9mm,) * n, inset: 5pt, align: center, stroke: (x, y) => (left: if x > 0 { 0.5pt + ac }, top: if y > 0 { 0.5pt + ac }), fill: (x, y) => if y == 0 or x == 0 { acf }, T.no, ..range(1, n + 1).map(i => [#i]), T.javob, ..range(n).map(_ => [])))

// Kayfiyat shkalasi: 3 ta yuz (chiziqli, bo'yash uchun)
#let yuz(t) = box(baseline: 25%, cetz.canvas(length: 1cm, {
  import cetz.draw: *
  circle((0, 0), radius: 0.28, stroke: 0.8pt + ac)
  circle((-0.1, 0.07), radius: 0.025, fill: ac, stroke: none)
  circle((0.1, 0.07), radius: 0.025, fill: ac, stroke: none)
  if t == 1 { arc((0.13, -0.06), start: 0deg, stop: -180deg, radius: 0.13, stroke: 0.8pt + ac) }
  else if t == 0 { line((-0.11, -0.1), (0.11, -0.1), stroke: 0.8pt + ac) }
  else { arc((0.12, -0.16), start: 0deg, stop: 180deg, radius: 0.12, stroke: 0.8pt + ac) }
}))
#let kayfiyat = [#yuz(1) #h(4pt) #yuz(0) #h(4pt) #yuz(-1)]

// Refleksiya: bitta sahifada 4 kartochka; savollar: ([..], [..], [..])
#let refleksiya(savollar) = grid(columns: (1fr, 1fr), stroke: (paint: chiz, dash: "dashed", thickness: 0.5pt), inset: s4,
  ..range(4).map(_ => [
    #grid(columns: (auto, auto, 1fr), column-gutter: s1, align: bottom, box(stroke: 0.8pt + ac, radius: 20pt, inset: (x: s2, y: 2pt), text(9pt, weight: "bold", fill: ac, T.refl)), h(s2) + text(8pt, fill: kul, T.ism1), joy(100%))
    #for (i, q) in savollar.enumerate() [#v(s2) #doira(i + 1) #q #satr(2)]
    #v(s3)
    #text(8.5pt, fill: kul, T.kayf) #h(1fr) #kayfiyat
  ]))
`;
