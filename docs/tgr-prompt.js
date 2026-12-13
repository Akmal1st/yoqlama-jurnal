/* ───────── To'garak → Mavzular: «SI uchun prompt» (alohida fayl) ─────────
   guruhlar.js dan oldin yuklanadi; guruhlar.js o'z yordamchilarini TGRP.init(...) bilan beradi. Faqat c.kind === "club" va yillik reja bor bo'lsa.
   Dastur SI'ga hech narsa yubormaydi: o'qituvchi promptni nusxalaydi yoki yuklab oladi (Word .doc / matn .txt) va o'zi ChatGPT, Claude yoki Gemini'ga qo'yadi.

   Ma'lumot: c.gai = {dir: "yo'nalishi", lvl: "beg"|"mix"|"adv", eq: "jihozlar", note: "qo'shimcha istak"} — to'garak uchun eslab qolinadi.
   Tanlovlar (tur, hajm, til, shakl) — localStorage «yoqlama_tgrp». */
const TGRP = (() => {
  let H = null;
  const O = {sc: "one", one: "", sel: {}, mode: "each", pi: 0, typ: "both", len: "full", lang: "lat", fmt: "txt", det: false, dl: false, msg: ""};
  try { const p = JSON.parse(localStorage.getItem("yoqlama_tgrp")) || {}; for (const k of ["typ", "len", "lang", "mode", "fmt"]) if (typeof p[k] === "string") O[k] = p[k]; } catch (err) { /* sozlama yo'q */ }
  const keep = () => { try { localStorage.setItem("yoqlama_tgrp", JSON.stringify({typ: O.typ, len: O.len, lang: O.lang, mode: O.mode, fmt: O.fmt})); } catch (err) { /* saqlanmadi */ } };
  const on = (c) => !!c && c.kind === "club" && typeof TPTM !== "undefined" && TPTM.has(c);
  const ICO = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 2l1.9 5.6L17.5 9.5l-5.6 1.9L10 17l-1.9-5.6L2.5 9.5l5.6-1.9zM18.5 13l.95 2.55L22 16.5l-2.55.95L18.5 20l-.95-2.55L15 16.5l2.55-.95z"/></svg>`;
  const MG = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  const WL = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];
  const dm = (d) => `${+d.slice(8, 10)}-${MG[+d.slice(5, 7) - 1]}`;
  const sTxt = (s) => s.h > 1 ? `${s.t} (${s.k + 1}/${s.h})` : s.t;
  const qOf = (d) => { try { return typeof quarterOf === "function" ? quarterOf(d) || 0 : 0; } catch (err) { return 0; } };
  const rowsAll = (c) => TPTM.layout(c).rows.filter((r) => r.n);
  const ai = (c) => Object.assign({dir: "", lvl: "mix", eq: "", note: ""}, c.gai || {});
  const mem = (c) => (c.students || []).filter((s) => !s.off);

  /* ── kirish ma'lumotlari ── */
  function ages(c) {
    const g = [...new Set(mem(c).map((s) => parseInt(String(s.cls || ""), 10)).filter((x) => x >= 1 && x <= 11))].sort((a, b) => a - b);
    if (!g.length) return "";
    const lo = g[0], hi = g[g.length - 1];
    return lo === hi ? `${lo}-sinf o'quvchilari (${lo + 6}–${lo + 7} yosh)` : `${lo}–${hi}-sinf o'quvchilari (${lo + 6}–${hi + 6} yosh)`;
  }
  const grp = (n) => { if (n < 8) return "juftliklarda ishlash"; const g = Math.max(2, Math.round(n / 6)), a = Math.floor(n / g), b = Math.ceil(n / g); return `${g} ta guruh, har birida ${a}${a !== b ? `–${b}` : ""} nafar`; };
  const kindName = (c) => { try { return TGR.KIND[TGR.kindOf(c)][0].toLowerCase(); } catch (err) { return "maktab to'garagi"; } };
  const dur = (c) => +c.gdur || 90;
  const durTxt = (c) => { const m = dur(c), h = Math.round(m / 45 * 10) / 10; return `${m} daqiqa (${String(h).replace(".", ",")} akademik soat${m >= 80 ? ", o'rtada 5 daqiqalik tanaffus bilan" : ""})`; };
  const LANG = {lat: "o'zbek tilida, lotin yozuvida", kir: "o'zbek tilida, kirill yozuvida (ўзбек тилида, кирилл ёзувида)", ru: "rus tilida (на русском языке)"};
  const LVL = {beg: "boshlang'ich — mavzu bilan birinchi marta tanishadi", mix: "aralash — boshlang'ich va o'rta darajadagi a'zolar birga", adv: "yuqori — olimpiada va tanlovlarga tayyorlanayotgan, qiziquvchan a'zolar"};
  const TYPN = {ish: "dars ishlanma", tar: "tarqatma materiallar", both: "dars ishlanma va tarqatma materiallar"};
  const clubLine = (c) => { const a = ai(c); return `- To'garak: «${c.name}» (${a.dir.trim() ? `yo'nalishi: ${a.dir.trim()}; ` : ""}${kindName(c)})`; };
  function common(c) {
    const a = ai(c), n = mem(c).length, ag = ages(c);
    return [`- A'zolar: ${n} nafar${ag ? `, ${ag}` : ""}; guruh ishi uchun: ${grp(n)}`, `- Davomiyligi: ${durTxt(c)}`, `- Daraja: ${LVL[a.lvl] || LVL.mix}`,
      `- Mavjud jihozlar: ${a.eq.trim() || "oddiy sinf xonasi: doska, marker, qog'oz"}`, ...(a.note.trim() ? [`- Rahbarning qo'shimcha istagi: ${a.note.trim()}`] : [])];
  }
  function info(c, R, r) {
    const i = R.findIndex((x) => x.d === r.d), pv = R[i - 1], nx = R[i + 1], q = qOf(r.d);
    return [clubLine(c), `- Mashg'ulot mavzusi: «${sTxt(r.s)}»`,
      `- Rejadagi o'rni: ${r.n}-mashg'ulot (jami ${R.length} ta)${q ? `, ${q}-chorak` : ""}, sana: ${dm(r.d)} ${r.d.slice(0, 4)}, ${WL[H.pd(r.d).getDay()]}`,
      pv ? `- Oldingi mashg'ulot mavzusi: «${sTxt(pv.s)}»` : "- Bu birinchi mashg'ulot", nx ? `- Keyingi mashg'ulot mavzusi: «${sTxt(nx.s)}»` : "- Bu oxirgi mashg'ulot", ...common(c)];
  }
  function rules(c) {
    const m = dur(c);
    return ["UMUMIY TALABLAR",
      "- Bu baho qo'yiladigan dars emas, to'garak mashg'uloti: qiziqish uyg'otadigan, amaliy, o'yin va ijodga asoslangan bo'lsin; a'zolarning ko'pchilik vaqti o'zi ishlashga ketsin.",
      `- Barcha bosqichlar vaqti jami ${m} daqiqaga teng bo'lsin${m >= 80 ? " (tanaffus ham hisobga olinsin)" : ""}.`,
      "- Oldingi mavzu bilan bog'lang va keyingi mavzuga zamin yarating; boshqa mashg'ulotlardagi narsalarni takrorlamang.",
      "- Hayotiy misollar O'zbekiston hayotidan bo'lsin (ism, joy nomlari, narsalar).",
      "- Hamma misol, masala va test javoblarini o'zingiz yechib tekshiring; formulalar va faktlar aniq bo'lsin.",
      `- Matn ${LANG[O.lang] || LANG.lat} bo'lsin, ${O.lang === "ru" ? "atamalar rus tilidagi darsliklarga mos" : "atamalar O'zbekiston maktab darsliklariga mos"}.`,
      O.fmt === "ag" ? "- Shakl: Typst hujjati, pastdagi andoza bo'yicha; har mavzu uchun rangli va oq-qora PDF." : O.fmt === "typ" ? "- Shakl: Typst hujjati — pastdagi «NATIJA SHAKLI» bo'limiga qarang; A4 ga chop etishga tayyor PDF chiqsin." : "- Shakl: sarlavhalar, raqamlangan ro'yxatlar va Markdown jadvallar — Word'ga ko'chirib, A4 ga chop etishga qulay.",
      `- Sahifalar: dars ishlanma, har bir tarqatma material (har varianti alohida) va javoblar kaliti — har biri yangi sahifadan boshlansin; javoblar tarqatma bilan bir sahifada bo'lmasin${O.fmt !== "txt" ? "" : " (sahifa uzilishi kerak joyga alohida qatorda «——— Yangi sahifa ———» deb yozing)"}.`,
      "- Ma'lumot yetmasa, savol berib to'xtamang: o'zingiz oqilona taxmin qiling va oxirida «Taxminlar» ro'yxatida ko'rsating.",
      O.len === "full" ? "- Batafsil yozing: o'qituvchining a'zolarga aytadigan asosiy gaplari va topshiriqlarning to'liq matni bilan." : "- Ixcham yozing: har bo'lim qisqa, faqat eng kerakli narsalar."];
  }
  function partIsh(c) {
    const L = O.len === "full", n = mem(c).length; let k = 0; const b = (t) => `${++k}) ${t}`;
    return ["1-QISM. DARS ISHLANMA",
      b("Sarlavha jadvali: to'garak nomi, mavzu, sana, a'zolar soni, davomiyligi, rahbar F.I.Sh. (bo'sh joy: ________)."),
      b("Maqsadlar: ta'limiy, tarbiyaviy, rivojlantiruvchi — har biri 1–2 gap."),
      b(`Kutilgan natijalar: «A'zo … qila oladi» shaklida ${L ? "4–5" : "3"} ta, tekshirsa bo'ladigan fe'llar bilan.`),
      b(`Jihozlar va tayyorgarlik: nimani oldindan tayyorlash va chop etish kerak, necha nusxa (${n} a'zo uchun).`),
      ...(L ? [b("Asosiy tushunchalar: 5–8 atama va ularning sodda izohi.")] : []),
      b("Texnologik xarita — jadval ustunlari: № | Bosqich | Vaqt (daq) | O'qituvchi faoliyati | A'zolar faoliyati | Usul va shakl | Natija."),
      `   Bosqichlar: tashkiliy qism → qiziqtirish (muammoli savol yoki hayotiy vaziyat) → yangi bilim → amaliy ish (guruhlarda)${dur(c) >= 80 ? " → tanaffus" : ""} → o'yin → mustahkamlash → refleksiya → yakun va ixtiyoriy uy topshirig'i.`,
      b(`Savollar: ${L ? "8" : "5"} ta, osondan qiyinga, har birining qisqa javobi bilan.`),
      b(`O'yin yoki interaktiv mashq: nomi, qoidasi, vaqti, guruhlarga bo'lish (${grp(n)}), kerakli jihozlar, g'olibni aniqlash.`),
      b("Differensial yondashuv: tez bajaradiganlar uchun qo'shimcha topshiriq; qiynalayotganlar uchun yordamchi savol yoki namuna."),
      b("Baholash: baho emas — kuzatuv mezonlari jadvali (Mezon | Boshlang'ich | Yaxshi | A'lo) va rag'batlantirish usuli (yulduzcha, ball, sertifikat)."),
      b("Xavfsizlik va tartib: ishlatiladigan jihozlar (o'tkir, elektr, kimyoviy va h.k.) va harakatli o'yinlar bo'yicha qoidalar."),
      ...(L ? [b("Rahbar uchun eslatma: bo'lishi mumkin bo'lgan qiyinchiliklar va ularning yechimi; vaqt yetmasa nimani qisqartirish mumkin.")] : [])];
  }
  function partTar(c) {
    const L = O.len === "full", n = mem(c).length, v = L ? 3 : 2; let k = 0; const b = (t) => `${++k}) ${t}`;
    return [`${O.typ === "both" ? "2-QISM" : "VAZIFA"}. TARQATMA MATERIALLAR`,
      `Har bir material A4 varaqqa chop etishga tayyor bo'lsin; tepasida: «To'garak: ${c.name} · Ism: ________ · Sana: ______».`,
      b(`Ishchi varaq: ${L ? "6–8" : "5"} ta topshiriq, osondan qiyinga. ${v} ta variant (${["A", "B", "C"].slice(0, v).join(", ")}) — qiyinligi bir xil, son va ma'lumotlari boshqa (yonma-yon o'tirganlar ko'chirmasligi uchun)${n ? `. Har variant ~${Math.ceil(n / v)} nusxa` : ""}.`),
      b("Yodnoma: mavzuning asosiy qoida va tushunchalari yarim betda, sxema yoki jadval bilan — a'zolar o'zi bilan olib ketadi."),
      b(L ? "Test: 10 ta savol, har birida 4 ta javob varianti (A–D). Krossvord: 8–10 so'z — raqamlangan katakli jadval (Markdown) va «Gorizontal / Vertikal» savollari." : "Test: 6 ta savol, har birida 4 ta javob varianti (A–D)."),
      b(`Refleksiya kartochkasi: 3–4 savol (Bugun nimani bildim? Nima qiyin bo'ldi? Nimani o'rganmoqchiman?) — A4 ga 4 tadan sig'adigan qilib${n ? `; ${Math.ceil(n / 4)} varaq kerak bo'ladi` : ""}.`),
      ...(L ? [b("Rag'batlantirish kartochkasi yoki kichik sertifikat matni: «Mashg'ulot faoli».")] : []),
      b("Javoblar kaliti: hamma variantlar, test va krossvord javoblari — alohida, oxirida (a'zolarga tarqatilmaydi).")];
  }
  // Typst → PDF: SI to'liq .typ fayl yozadi (Typst 0.15, paketsiz); boshlanma typst 0.15.2 da tekshirilgan
  const tyEsc = (t) => String(t).replace(/[\\#$*_@<>[\]`~"]/g, (x) => "\\" + x);
  function typst(c, multi) {
    const nm = tyEsc(c.name), lg = O.lang === "ru" ? "ru" : "uz";
    return ["NATIJA SHAKLI: TYPST HUJJATI (PDF uchun)",
      `- ${multi ? "Har bir mashg'ulotni alohida, o'zi yetarli to'liq Typst fayli (.typ) qilib" : "Butun javobni bitta to'liq Typst fayli (.typ) qilib"}, bitta \`\`\`typst kod blokida bering. Kod blokidan tashqarida faqat 1–2 gaplik izoh yozing.`,
      "- Fayl Typst 0.15 da tashqi paketlarsiz (#import yo'q) va rasmlarsiz xatosiz kompilyatsiya bo'lsin. Shrift va uning o'lchamini o'zgartirmang: #set text(font: …) yoki size yozmang — Typst'ning o'z shrifti qolsin.",
      "- Faylni aynan shu boshlanma bilan boshlang (o'zgartirmang, faqat sarlavhani mavzuga moslang):", "",
      `#set document(title: "${nm} — mashg'ulot")`,
      `#set page(paper: "a4", margin: (x: 2cm, y: 1.8cm), numbering: "1 / 1")`,
      `#set text(lang: "${lg}")`,
      "#set par(justify: true, leading: 0.6em)",
      "#show heading.where(level: 1): set text(size: 16pt)",
      "#show heading.where(level: 2): set text(size: 13pt)",
      "#set table(stroke: 0.5pt, inset: 5pt)",
      "#show table.cell.where(y: 0): strong",
      `#let ism = [*To'garak:* ${nm} #h(1fr) *Ism:* #box(width: 4cm, repeat[.]) #h(1fr) *Sana:* #box(width: 2.5cm, repeat[.])]`,
      "#let joy(w) = box(width: w, repeat[.])", "",
      "- Tuzilish: har bo'lim «=» sarlavha bilan; texnologik xarita, kuzatuv mezonlari va javoblar kaliti — #table(...) va table.header(...) bilan.",
      "- Sahifalar: dars ishlanma, har bir tarqatma material, uning har varianti va javoblar kaliti — har biri yangi sahifadan (oldidan #pagebreak()); javoblar kaliti oxirida, alohida sahifa(lar)da; har tarqatma varag'i tepasida #ism.",
      "- Javob yoziladigan bo'sh joylar — #joy(3cm); refleksiya kartochkalari bitta sahifada 2×2 #grid(...) ichida, kesish uchun uzuq chiziqli chegara bilan.",
      "- Krossvord — #table: raqamli va bo'sh kataklar, javoblarsiz; javoblari kalitda.",
      "- Formulalar $...$ ichida. Oddiy matndagi # $ * _ @ < > belgilarini teskari chiziq bilan yozing (\\#, \\$, \\*, \\_, \\@).",
      "- Kod ishga tushira olsangiz (Python yoki typst), faylni PDF ga kompilyatsiya qiling, xato bo'lsa tuzating va PDF faylni ham bering.",
      "- Kod ishga tushira olmasangiz, oxirida shu yo'riqnomani yozing: typst.app → «New project» → kodni main.typ ga qo'ying → «Export» → PDF.", ""];
  }
  // OpenCode / Claude Code: bitta agent prompti — 1 yoki ko'p mavzu; andoza bir marta, har mavzu o'z papkasida
  const TR = {"а":"a","б":"b","в":"v","г":"g","ғ":"g","д":"d","е":"e","ё":"yo","ж":"j","з":"z","и":"i","й":"y","к":"k","қ":"q","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ў":"o","ф":"f","х":"x","ҳ":"h","ц":"s","ч":"ch","ш":"sh","щ":"sh","ъ":"","ы":"i","ь":"","э":"e","ю":"yu","я":"ya"};
  const slug = (r) => { const w = String(r.s.t).toLowerCase().replace(/[\u0400-\u04ff]/g, (x) => TR[x] ?? "").replace(/['ʻʼ‘’`]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).slice(0, 4).join("-") || "mavzu";
    return `${String(r.n).padStart(2, "0")}-${w}${r.s.h > 1 ? `-${r.s.k + 1}` : ""}`; };
  function agent(c, R, rows) {
    const n = rows.length, multi = n > 1, I = O.typ !== "tar", Tq = O.typ !== "ish", nm = tyEsc(c.name), L = O.len === "full";
    const ti = O.lang === "lat" ? "" : ` --input til=${O.lang}`, sec = [...(I ? ["A"] : []), ...(Tq ? ["B", "C", "D", "E", "F"] : [])];
    const nb = (r) => { const i = R.findIndex((x) => x.d === r.d); return [R[i - 1], R[i + 1]]; };
    return [role(), `Siz Typst mutaxassisi ham bo'lib, kompyuterimdagi joriy papkada ishlaysiz: fayllar yaratasiz va buyruqlarni o'zingiz ishga tushirasiz. ${multi ? `Quyidagi ${n} ta mashg'ulotning har biri uchun ${TYPN[O.typ]}ni SHU BITTA TOPSHIRIQ ichida, mavzuma-mavzu tayyorlang. Mavzular orasida ruxsat so'ramang va «davom etaymi?» deb to'xtamang.` : `Quyidagi mashg'ulot uchun ${TYPN[O.typ]} tayyorlang.`} Dizayn va kod tayyor (pastdagi ANDOZA), siz faqat mazmun yozasiz.`, "",
      "### 0. UMUMIY MA'LUMOTLAR", clubLine(c), ...common(c), "",
      `### 1. ${multi ? "MAVZULAR (jadval tartibida)" : "MAVZU"}`, "| № | Papka | Sana | Mavzu | Oldingi | Keyingi |", "|---|---|---|---|---|---|",
      ...rows.map((r) => { const [pv, nx] = nb(r), f = (x) => x ? sTxt(x.s).replace(/\|/g, "/") : "—"; return `| ${r.n} | \`${slug(r)}/\` | ${dm(r.d)} ${r.d.slice(0, 4)} | ${f(r)} | ${f(pv)} | ${f(nx)} |`; }),
      ...(multi ? ["- Mavzular bir-biriga tayansin: har mashg'ulot boshida oldingi mavzu qisqa takrorlansin; o'yin, misol va chizmalar mavzular orasida takrorlanmasin."] : []), "",
      "### 2. TAYYORGARLIK (bir marta)",
      "1. `typst --version` — Typst 0.15 yoki yangiroq bo'lsin. Yo'q bo'lsa, o'rnatishdan oldin mendan so'rang (Windows: `winget install --id Typst.Typst`, macOS: `brew install typst`).",
      "2. Ildiz papkada `andoza.typ` yarating va pastdagi «ANDOZA» blokini HECH NARSA O'ZGARTIRMASDAN ko'chiring (Typst 0.15 da sinalgan; cetz va fletcher paketlari birinchi kompilyatsiyada o'zi yuklanadi).",
      ...(multi ? ["3. Ildizda `holat.md` yarating: mavzular ro'yxati va holati (kutilmoqda / tayyor / xato) hamda «Ishlatilganlar» (o'yin nomlari, asosiy misollar). `holat.md` oldindan bor bo'lsa — ish uzilgan: «tayyor» mavzularni o'tkazib, birinchi tayyor bo'lmaganidan davom eting."] : []), "",
      `### 3. ${multi ? "HAR BIR MAVZU UCHUN TSIKL" : "BAJARISH"}`,
      ...(multi ? ["1. `holat.md` dagi «Ishlatilganlar»ni o'qing — ulardagi o'yin va misollarni takrorlamang."] : []),
      `${multi ? 2 : 1}. \`<papka>/main.typ\` ni 5-banddagi tuzilishda yozing. Birinchi 2 qator:`,
      "   #import \"../andoza.typ\": *", `   #show: hujjat.with(togarak: [${nm}], sarlavha: [<№>-mashg'ulot · <mavzu>])`,
      `${multi ? 3 : 2}. Kompilyatsiya (ildizdan, --root . majburiy): \`typst compile --root .${ti} <papka>/main.typ <papka>/main.pdf\`. Xato bo'lsa — faqat ko'rsatilgan qatorni tuzating.`,
      `${multi ? 4 : 3}. Rasm qilib tekshiring: \`typst compile --root .${ti} --ppi 100 <papka>/main.typ "<papka>/tekshiruv/s-{p}.png"\`. Faqat 4 narsa: a) har bo'lim yangi sahifadan, ishlanma ≤ 2 sahifa, har variant 1 sahifa; b) chizmada harf chiziq yoki boshqa harf ustiga tushmagan; c) jadvalda so'z katakdan chiqmagan; d) bo'sh sahifa yo'q. Kamchilik bo'lsa, tuzatib qayta tekshiring — ko'pi bilan 2 tsikl.`,
      `${multi ? 5 : 4}. Oq-qora nusxa: \`typst compile --root .${ti} --input mono=1 <papka>/main.typ <papka>/main-mono.pdf\` (main.typ o'zgarmaydi).`,
      ...(multi ? ["6. `holat.md` da «tayyor» deb belgilang, «Ishlatilganlar»ni to'ldiring va keyingi mavzuga o'ting. 2 tsikldan keyin ham xato bo'lsa — «xato» deb belgilab, keyingisiga o'ting; butun ishni to'xtatmang."] : []), "",
      "### 4. QOIDALAR",
      ...rules(c).slice(1),
      "- Faqat andoza funksiyalari: meta, kartalar, eslatma, vaqt, tarif, geom, zanjir, vazifa, katak, satr, joy, ism, izoh, doira, variant, tanlov, javob-katak, refleksiya; jadvallar — #table(...) va table.header(...).",
      "- main.typ da #set, #show (2-qatordan tashqari), yangi #import, rang, shrift va o'lcham yo'q; cetz'ni to'g'ridan-to'g'ri chaqirmang.",
      "- Matnda # $ * _ @ < > belgilarini yozmang; formula va belgilar $...$ ichida (masalan, $A B$).",
      "- geom(...) — faqat geometrik chizma kerak bo'lsa: 1 birlik = 1 cm, x 0–15, y 0–5, nuqtalar orasi ≥ 1 cm, harf joyi \"tepa\" | \"past\" | \"chap\" | \"ong\"; o'lchanadigan uzunliklar butun yoki 0,5 cm. Boshqa yo'nalishlarda sxemani zanjir(...) yoki jadval bilan bering.",
      ...(Tq ? ["- Har #vazifa ga ball: 1, 2 yoki 3; oxirgi topshiriqqa qiyin: true. Jami ball #ism dagi katakda o'zi chiqadi. Variantlarda sonlar har xil; javoblarni o'zingiz hisoblab, kalit bilan solishtiring."] : []), "",
      "### 5. MAIN.TYP TUZILISHI",
      `- Bo'limlar: ${sec.join(", ")} — har biri #pagebreak() dan keyin (birinchisidan tashqari).`,
      ...(I ? ["A) = <Mavzu> — #meta (8 juft: to'garak, sana, a'zolar, davomiylik, oldingi mavzu, keyingi mavzu, jihozlar, rahbar — joy(100%)); == Maqsadlar — #kartalar (3 ta) va kutilgan natijalar (3 band); == Asosiy tushunchalar — 2–4 ta #tarif; == Tushunchalar xaritasi — #zanjir(...);",
        `   == Texnologik xarita — #vaqt(...) va jadval (auto, 1.3fr, auto, 2fr, 2fr, 1.2fr): №, Bosqich, Daq, O'qituvchi, A'zolar, Usul — ${L ? "8–9" : "6–7"} bosqich${dur(c) >= 80 ? " (5 daqiqa tanaffus bilan)" : ""}, oxirida «Jami ${dur(c)}» qatori; #eslatma([Differensial yondashuv.], [...]); == Kuzatuv mezonlari — jadval (Mezon, Boshlang'ich, Yaxshi, A'lo), 3 mezon.`] : []),
      ...(Tq ? [`B) #ism, = Ishchi varaq #h(1fr) #variant[A] — #izoh[...], ${L ? 6 : 5} ta #vazifa, kerak bo'lsa chizma va #katak(4cm).`,
        "C) #ism, = Ishchi varaq #h(1fr) #variant[B] — A bilan bir xil tuzilish, sonlar va ma'lumotlar boshqa.",
        `D) = Test — ${L ? 8 : 6} ta #tanlov (4 javobli) va #javob-katak(${L ? 8 : 6}).`,
        "E) = Refleksiya kartochkalari — #izoh[...] va #refleksiya(([...], [...], [...])) (A4 ga 4 ta).",
        "F) = Javoblar kaliti — jadval (№, A variant, B variant) va test javoblari."] : []), "",
      "### 6. YAKUNIY JAVOB", `${multi ? "Hamma mavzu tugagach, bir marta: " : ""}qisqa jadval — mavzu, sahifalar, holat, tuzatilgan joylar; har mavzu uchun main.pdf (rangli) va main-mono.pdf (oq-qora) yo'li. Kodni javobga ko'chirmang.`, "",
      "### ANDOZA (andoza.typ — ildiz papkada, aynan ko'chiring)", "```typst", (typeof TGR_ANDOZA === "string" ? TGR_ANDOZA : "").trim(), "```"].join("\n");
  }
  const role = () => `Siz tajribali o'qituvchi-metodist va maktab to'garagi rahbarisiz. O'zbekiston umumta'lim maktabidagi to'garak mashg'ulotlari uchun ${TYPN[O.typ]} tayyorlaysiz.`;
  const parts = (c) => [...(O.typ !== "tar" ? [...partIsh(c), ""] : []), ...(O.typ !== "ish" ? [...partTar(c), ""] : [])];
  function one(c, R, r) {
    return [role(), "", `Quyidagi mashg'ulot uchun ${TYPN[O.typ]} tayyorlang.`, "", "KIRISH MA'LUMOTLARI", ...info(c, R, r), "", ...rules(c), "", ...parts(c), ...(O.fmt === "typ" ? typst(c, false) : []),
      "JAVOB SHAKLI", `- Avval ${O.typ === "tar" ? "tarqatma materiallarni" : "dars ishlanmani"} yozing${O.typ === "both" ? ", keyin tarqatma materiallarni" : ""}; dars ishlanma, har tarqatma va javoblar kaliti alohida sahifadan boshlansin.`,
      "- Oxirida: «Taxminlar» (agar bo'lsa) va chop etish ro'yxati (nima, necha nusxa)."].join("\n");
  }
  const perAns = () => O.typ === "both" && O.len === "full" ? 1 : O.typ === "both" || O.len === "full" ? 2 : 3;
  function many(c, rows) {
    const p = perAns();
    return [role(), "", `Quyidagi ${rows.length} ta mashg'ulotning har biri uchun ${TYPN[O.typ]} tayyorlang.`, "", "KIRISH MA'LUMOTLARI (hamma mashg'ulotlar uchun bir xil)", clubLine(c), ...common(c), "",
      "MAVZULAR (jadvaldagi tartibda)", "| № | Sana | Chorak | Mavzu |", "|---|---|---|---|", ...rows.map((r) => `| ${r.n} | ${dm(r.d)} | ${qOf(r.d) || "—"} | ${sTxt(r.s).replace(/\|/g, "/")} |`), "",
      "ISHLASH TARTIBI", `- Javob uzun bo'lgani uchun bitta javobda ${p === 1 ? "faqat 1 ta" : `${p} tadan`} mashg'ulot yozing, keyin to'xtab: «Keyingisi uchun “davom et” deb yozing» deng.`,
      "- Har mashg'ulot «№. Mavzu — sana» sarlavhasi bilan boshlansin va quyidagi tuzilishda to'liq bo'lsin (qisqartirmang, «yuqoridagi kabi» demang).",
      "- Mavzular ketma-ket: har biri oldingisiga tayansin, misol, o'yin va topshiriqlar takrorlanmasin.", "",
      ...rules(c), "", ...parts(c), ...(O.fmt === "typ" ? typst(c, true) : []), "JAVOB SHAKLI", "- Oxirida: «Taxminlar» (agar bo'lsa) va chop etish ro'yxati (nima, necha nusxa)."].join("\n");
  }
  function rowsOf(c) {
    const R = rowsAll(c), t = H.today();
    if (O.sc === "one") return R.filter((r) => r.d === O.one);
    if (O.sc === "all") return R;
    if (O.sc === "next") return R.filter((r) => r.d >= t);
    if (/^q[1-4]$/.test(O.sc)) return R.filter((r) => qOf(r.d) === +O.sc[1]);
    return R.filter((r) => O.sel[r.d]);
  }
  function prompts(c) {
    const R = rowsAll(c), rows = rowsOf(c);
    if (!rows.length) return [];
    if (O.fmt === "ag") return [{h: rows.length === 1 ? `${rows[0].n}. ${sTxt(rows[0].s)}` : `${rows.length} ta mavzu — bitta agent prompti`, t: agent(c, R, rows)}];
    if (rows.length === 1) return [{h: `${rows[0].n}. ${sTxt(rows[0].s)}`, t: one(c, R, rows[0])}];
    if (O.mode === "big") return [{h: `${rows.length} ta mavzu — bitta prompt`, t: many(c, rows)}];
    return rows.map((r) => ({h: `${r.n}. ${sTxt(r.s)}`, t: one(c, R, r)}));
  }

  /* ── Mavzular bo'limidagi tugmalar ── */
  const rowBtn = (c, r) => on(c) && r.n ? `<button class="g-btn sm tgrp-b" type="button" data-tgrp1="${r.d}" aria-label="Shu mavzu uchun SI prompt" title="Shu mavzu uchun SI prompt">${ICO}<span>Prompt</span></button>` : "";
  const box = (c) => on(c) ? `<div class="tgrp-box"><span class="tgrp-ic">${ICO}</span><div><b>Dars ishlanma va tarqatma uchun prompt</b><small>Hamma, qolgan, chorak yoki tanlangan mavzular uchun · ChatGPT, Claude, Gemini'ga qo'yiladi</small></div><button class="g-btn tgrp-go" type="button" data-tgrpa>SI uchun prompt</button></div>` : "";

  /* ── oyna ── */
  const chip = (attr, v, cur, lab, sm, dis) => `<button type="button" class="g-chip ${cur === v ? "on" : ""}" data-${attr}="${v}" aria-pressed="${cur === v}" ${dis ? "disabled" : ""}><b>${lab}</b>${sm != null ? `<small>${sm}</small>` : ""}</button>`;
  function dlgHtml(c) {
    const R = rowsAll(c), rows = rowsOf(c), P = prompts(c), multi = rows.length > 1, t = H.today(), a = ai(c);
    if (O.pi >= P.length) O.pi = 0;
    const cur = P[O.pi], qc = (q) => R.filter((r) => qOf(r.d) === q).length, ns = R.filter((r) => O.sel[r.d]).length;
    const r1 = O.sc === "one" ? R.find((r) => r.d === O.one) : null;
    const scope = r1 ? `<div class="tgrp-hint"><b>${r1.n}-mashg'ulot</b> · ${dm(r1.d)} · ${H.e(sTxt(r1.s))}<br><button class="g-btn sm ghost tgrp-lnk" type="button" data-tgsc="next">Boshqa mavzularni tanlash ›</button></div>`
      : `<div class="g-fld"><span class="g-lbl">Qaysi mavzular</span><div class="g-chips tgrp-c4">
        ${[["all", "Hammasi", R.length], ["next", "Qolganlari", R.filter((r) => r.d >= t).length], ["pick", "Tanlash", ns || "…"], ["q1", "1-chorak", qc(1)], ["q2", "2-chorak", qc(2)], ["q3", "3-chorak", qc(3)], ["q4", "4-chorak", qc(4)]]
          .map(([k, l, n]) => chip("tgsc", k, O.sc, l, n === 0 ? "mavzu yo'q" : `${n} ta`, n === 0)).join("")}</div>
        ${O.sc === "pick" ? `<div class="tgrp-sel">${R.map((r) => `<label><input type="checkbox" data-tgsel="${r.d}" ${O.sel[r.d] ? "checked" : ""}><small>${+r.d.slice(8, 10)} ${MG[+r.d.slice(5, 7) - 1].slice(0, 3)}</small><span>${r.n}. ${H.e(sTxt(r.s))}</span></label>`).join("")}</div>` : ""}</div>`;
    const mode = multi && O.fmt !== "ag" ? `<div class="g-fld"><span class="g-lbl">Prompt shakli</span><div class="g-chips eq2">${chip("tgmd", "each", O.mode === "big" ? "big" : "each", "Mavzu-mavzu", `${rows.length} ta alohida prompt`)}${chip("tgmd", "big", O.mode === "big" ? "big" : "each", "Bitta prompt", "SI ketma-ket yozadi")}</div>
      ${O.mode === "big" && rows.length > 12 ? `<div class="tgrp-hint w"><b>${rows.length} ta mavzu ko'p.</b> SI bitta suhbatda oxirigacha yozmasligi mumkin — chorak bo'yicha tanlang yoki «Mavzu-mavzu» qiling.</div>`
        : O.mode === "big" ? `<div class="tgrp-hint">SI har javobda ${perAns() === 1 ? "1 ta" : `${perAns()} ta`} mavzu yozib to'xtaydi — «davom et» deb yozsangiz keyingisini beradi.</div>`
          : `<div class="tgrp-hint">Har mavzu — o'z prompti (eng sifatli natija). ‹ › bilan o'tib, birma-bir nusxalaysiz; yuklab olsangiz hammasi bitta faylda.</div>`}</div>` : "";
    const ag = ages(c);
    const opts = `${scope}${mode}
      <div class="g-fld"><span class="g-lbl">Nima tayyorlansin</span><div class="g-chips eq3">${chip("tgtp", "ish", O.typ, "Dars ishlanma")}${chip("tgtp", "tar", O.typ, "Tarqatma")}${chip("tgtp", "both", O.typ, "Ikkalasi")}</div></div>
      <div class="g-fld"><span class="g-lbl">Hajmi</span><div class="g-chips eq2">${chip("tgln", "short", O.len, "Qisqa")}${chip("tgln", "full", O.len, "Batafsil")}</div></div>
      <div class="g-fld"><span class="g-lbl">Javob tili</span><div class="g-chips eq3">${chip("tglg", "lat", O.lang, "Lotin")}${chip("tglg", "kir", O.lang, "Кирилл")}${chip("tglg", "ru", O.lang, "Rus")}</div></div>
      <div class="g-fld"><span class="g-lbl">Natija shakli</span><div class="g-chips eq3 tgrp-fm">${chip("tgfm", "txt", O.fmt, "Matn", "Word'ga")}${chip("tgfm", "typ", O.fmt, "Typst → PDF", "chat SI")}${chip("tgfm", "ag", O.fmt, "OpenCode", "Claude Code")}</div>
        ${O.fmt === "ag" ? `<div class="tgrp-hint"><b>OpenCode yoki Claude Code</b> kompyuteringizdagi papkada ishlaydi: tayyor andoza bilan ${multi ? `${rows.length} ta mavzuni bitta promptda, har birini o'z papkasiga` : "mavzuni"} yozadi, o'zi tekshiradi va rangli hamda oq-qora PDF chiqaradi. Kompyuterda Typst bo'lishi kerak.</div>` : O.fmt === "typ" ? `<div class="tgrp-hint">SI to'liq <b>Typst</b> kodi yozadi (kod ishga tushira olsa — tayyor PDF ham beradi). Kodni <a href="https://typst.app" target="_blank" rel="noopener">typst.app</a> ga qo'yib, bepul PDF qilasiz.</div>` : ""}</div>
      <details class="tgrp-det" ${O.det ? "open" : ""}><summary>To'garak ma'lumotlari <span class="tgrp-auto">o'zi to'ldirildi</span></summary><div>
        <div class="tgrp-kv"><span><i>To'garak:</i> <b>${H.e(c.name)}</b></span><span><i>A'zolar:</i> <b>${mem(c).length} nafar</b></span><span><i>Sinflar:</i> <b>${ag ? H.e(ag.replace(" o'quvchilari", "")) : "a'zolarga sinf yozilmagan"}</b></span><span><i>Davomiylik:</i> <b>${dur(c)} daqiqa</b></span></div>
        <span class="g-muted tgrp-tip">Bular A'zolar va Sozlamalar bo'limidan olinadi.</span>
        <div class="g-fld"><label for="tg-dir">Yo'nalishi / fan <span class="g-muted">(ixtiyoriy)</span></label><input id="tg-dir" class="g-inp" data-tgai="dir" maxlength="80" value="${H.e(a.dir)}" placeholder="Masalan: matematika, robototexnika, ingliz tili"></div>
        <div class="g-fld"><span class="g-lbl">A'zolar darajasi</span><div class="g-chips eq3 tgrp-lv">${chip("tglv", "beg", a.lvl, "Boshlang'ich")}${chip("tglv", "mix", a.lvl, "Aralash")}${chip("tglv", "adv", a.lvl, "Yuqori")}</div></div>
        <div class="g-fld"><label for="tg-eq">Mavjud jihozlar</label><textarea id="tg-eq" class="g-inp tgrp-ta" rows="2" data-tgai="eq" maxlength="300" placeholder="Doska, proyektor, kompyuter, rangli qog'oz…">${H.e(a.eq)}</textarea></div>
        <div class="g-fld"><label for="tg-nt">Qo'shimcha istak <span class="g-muted">(ixtiyoriy)</span></label><textarea id="tg-nt" class="g-inp tgrp-ta" rows="2" data-tgai="note" maxlength="500" placeholder="Masalan: ko'proq o'yin bo'lsin">${H.e(a.note)}</textarea></div>
        <span class="g-muted tgrp-tip">Yo'nalish, daraja, jihozlar va istak shu to'garak uchun eslab qolinadi.</span></div></details>`;
    const prev = cur ? `<div class="g-row" style="flex-wrap:nowrap"><b style="flex:1">Prompt</b><span class="g-muted g-num" style="font-size:12.5px">≈ ${cur.t.length.toLocaleString("ru")} belgi</span></div>
        ${P.length > 1 ? `<div class="tgrp-nav"><button class="g-btn sm" type="button" data-tgpi="-1" ${O.pi ? "" : "disabled"} aria-label="Oldingi">‹</button><b class="g-num">${O.pi + 1} / ${P.length} · ${H.e(cur.h)}</b><button class="g-btn sm" type="button" data-tgpi="1" ${O.pi < P.length - 1 ? "" : "disabled"} aria-label="Keyingi">›</button></div>` : ""}
        <pre class="tgrp-txt">${H.e(cur.t).replace(/^([0-9]-QISM\.[^\n]*|VAZIFA\.[^\n]*|KIRISH MA'LUMOTLARI[^\n]*|UMUMIY TALABLAR|JAVOB SHAKLI|MAVZULAR[^\n]*|ISHLASH TARTIBI|NATIJA SHAKLI[^\n]*|### [^\n]*)$/gm, "<b>$1</b>")}</pre>
        <div class="tgrp-steps"><div><b>1. Nusxalang</b>yoki yuklab oling</div>${O.fmt === "ag" ? `<div><b>2. Agentga bering</b>OpenCode yoki Claude Code'ni bo'sh papkada oching</div><div><b>3. PDF'lar tayyor</b>har mavzu papkasida: main.pdf va main-mono.pdf</div>` : `<div><b>2. SI'ga qo'ying</b>ChatGPT, Claude yoki Gemini chatiga</div>${O.fmt === "typ" ? `<div><b>3. PDF qiling</b>Typst kodini typst.app → Export → PDF</div>` : `<div><b>3. Natijani Word'ga</b>ko'chirib, A4 ga chop eting</div>`}`}</div>`
      : `<div class="tgrp-hint w"><b>Mavzu tanlanmagan.</b> Ro'yxatdan kamida bittasini belgilang.</div>`;
    const foot = O.dl ? `<span class="g-muted tgrp-q">Qaysi shaklda yuklab olinsin?${P.length > 1 ? ` (${P.length} ta prompt bitta faylda)` : ""}</span><button class="g-btn" type="button" data-tgsave="doc">Word (.doc)</button><button class="g-btn" type="button" data-tgsave="txt">Matn (.txt)</button><button class="g-btn ghost" type="button" data-tgdl aria-label="Bekor qilish">✕</button>`
      : `${O.msg ? `<span class="tgrp-msg" role="status">✓ ${H.e(O.msg)}</span>` : `<span class="g-muted tgrp-q tgrp-nosend">Dastur SI'ga hech narsa yubormaydi.</span>`}<button class="g-btn" type="button" data-tgdl ${cur ? "" : "disabled"}>Yuklab olish</button><button class="g-btn tgrp-go" type="button" data-tgcopy ${cur ? "" : "disabled"}>${P.length > 1 ? `<span class="tgrp-long">Shu promptni nusxalash</span><span class="tgrp-short">Nusxalash</span>` : "Nusxalash"}</button>`;
    return `<div class="g-dlg tgrp" role="dialog" aria-modal="true" aria-label="SI uchun prompt">
      <div class="tgrp-hd"><span class="tgrp-hic">${ICO}</span><h2>SI uchun prompt</h2><button class="g-btn sm ghost" type="button" data-x aria-label="Yopish">✕</button></div>
      <div class="tgrp-grid"><div class="tgrp-opt">${opts}</div><div class="tgrp-prev">${prev}</div></div>
      <div class="tgrp-ft">${foot}</div></div>`;
  }
  let C = null, mt = 0;
  function open(c, sc, d) {
    C = c; O.sc = sc; O.pi = 0; O.dl = false; O.msg = "";
    if (sc === "one") O.one = d;
    redraw(true);
  }
  function redraw(fresh) {
    const od = document.querySelector(".tgrp .tgrp-det"); if (od && !fresh) O.det = od.open;   // toggle hodisasi kechikishi mumkin — joriy holatni olamiz
    const old = document.querySelector(".tgrp"), st = old && !fresh ? old.scrollTop : 0, so = old && !fresh ? (old.querySelector(".tgrp-sel") || {}).scrollTop || 0 : 0;
    H.openLayer(dlgHtml(C), true, (w) => {
      const dl = H.q(".tgrp", w); dl.scrollTop = st; const sl = H.q(".tgrp-sel", w); if (sl) sl.scrollTop = so;
      const act = (sel, fn) => H.qa(sel, w).forEach((b) => b.onclick = () => { fn(b); redraw(); });
      act("[data-tgsc]", (b) => { if (b.dataset.tgsc === "pick" && O.sc === "one" && O.one) O.sel = {[O.one]: true}; O.sc = b.dataset.tgsc; O.pi = 0; });
      act("[data-tgmd]", (b) => { O.mode = b.dataset.tgmd; O.pi = 0; keep(); });
      act("[data-tgtp]", (b) => { O.typ = b.dataset.tgtp; keep(); });
      act("[data-tgln]", (b) => { O.len = b.dataset.tgln; keep(); });
      act("[data-tglg]", (b) => { O.lang = b.dataset.tglg; keep(); });
      act("[data-tgfm]", (b) => { O.fmt = b.dataset.tgfm; keep(); });
      act("[data-tglv]", (b) => { setAi("lvl", b.dataset.tglv); });
      act("[data-tgpi]", (b) => { O.pi += +b.dataset.tgpi; });
      act("[data-tgdl]", () => { O.dl = !O.dl; O.msg = ""; });
      H.qa("[data-tgsel]", w).forEach((i) => i.onchange = () => { if (i.checked) O.sel[i.dataset.tgsel] = true; else delete O.sel[i.dataset.tgsel]; O.pi = 0; redraw(); });
      H.qa("[data-tgai]", w).forEach((i) => i.onchange = () => { setAi(i.dataset.tgai, i.value); redraw(); });
      const det = H.q(".tgrp-det", w); if (det) det.ontoggle = () => { O.det = det.open; };
      const cp = H.q("[data-tgcopy]", w); if (cp) cp.onclick = () => { const p = prompts(C)[O.pi]; if (p) copy(p.t); };
      H.qa("[data-tgsave]", w).forEach((b) => b.onclick = () => save(b.dataset.tgsave));
    });
  }
  function setAi(k, v) {
    const g = Object.assign({}, C.gai || {}), lim = {dir: 80, eq: 300, note: 500}[k];
    v = lim ? String(v).trim().slice(0, lim) : v;
    if (v && !(k === "lvl" && v === "mix")) g[k] = v; else delete g[k];
    if (Object.keys(g).length) C.gai = g; else delete C.gai;
    H.save();
  }
  const say = (m) => { O.msg = m; redraw(); clearTimeout(mt); mt = setTimeout(() => { if (O.msg === m && document.querySelector(".tgrp")) { O.msg = ""; redraw(); } }, 3500); };
  function copy(t) {
    const ok = () => say("Nusxalandi — endi ChatGPT, Claude yoki Gemini'ga qo'ying");
    const fb = () => { const a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.opacity = "0"; document.body.append(a); a.select(); let r = false; try { r = document.execCommand("copy"); } catch (err) { /* bo'lmadi */ } a.remove(); if (r) ok(); else say("Nusxalab bo'lmadi — «Yuklab olish» dan foydalaning"); };
    try { navigator.clipboard.writeText(t).then(ok, fb); } catch (err) { fb(); }
  }
  // Word: HTML hujjat (.doc) — Word, LibreOffice, WPS ochadi; Markdown jadval — haqiqiy jadval
  function docHtml(P) {
    const e = H.e, head = /^([0-9]-QISM\.|VAZIFA\.|KIRISH MA'LUMOTLARI|UMUMIY TALABLAR|JAVOB SHAKLI|MAVZULAR|ISHLASH TARTIBI|NATIJA SHAKLI|### )/;
    const body = P.map((p, i) => {
      let h = "", tb = [];
      const flush = () => { if (!tb.length) return; const rows = tb.filter((r) => !/^\|[-| ]+\|$/.test(r)).map((r) => r.replace(/^\||\|$/g, "").split("|").map((x) => x.trim()));
        h += `<table>${rows.map((r, k) => `<tr>${r.map((x) => k ? `<td>${e(x)}</td>` : `<th>${e(x)}</th>`).join("")}</tr>`).join("")}</table>`; tb = []; };
      for (const l of p.t.split("\n")) { if (/^\|/.test(l)) { tb.push(l); continue; } flush(); h += head.test(l) ? `<h3>${e(l)}</h3>` : l.trim() ? `<p>${e(l)}</p>` : ""; }
      flush();
      return `${i ? `<br clear="all" style="page-break-before:always">` : ""}${P.length > 1 ? `<h2>${i + 1}/${P.length} · ${e(p.h)}</h2>` : ""}${h}`;
    }).join("");
    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>SI uchun prompt</title>
<style>body{font:12pt "Times New Roman",serif}h2{font-size:14pt}h3{font-size:12pt;margin:12pt 0 4pt}p{margin:0 0 3pt}table{border-collapse:collapse;margin:4pt 0}td,th{border:1px solid #000;padding:2pt 5pt;font-size:11pt}</style></head><body>${body}</body></html>`;
  }
  const fname = (s) => String(s).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  function save(kind) {
    const P = prompts(C), rows = rowsOf(C); if (!P.length) return;
    const nm = `${fname(C.name)} — ${rows.length === 1 ? `${rows[0].n}-mavzu` : `${rows.length} mavzu`} prompt.${kind}`;
    const txt = P.length > 1 ? P.map((p, i) => `===== ${i + 1}/${P.length} · ${p.h} =====\n\n${p.t}`).join("\n\n\n") : P[0].t;
    try {
      if (kind === "doc") download(nm, "﻿" + docHtml(P), "application/msword"); else download(nm, "﻿" + txt, "text/plain;charset=utf-8");
      O.dl = false; say(`«${nm}» yuklab olindi`);
    } catch (err) { O.dl = false; say("Yuklab bo'lmadi"); }
  }
  function bind(m, c) {
    if (!on(c)) return;
    H.qa("[data-tgrp1]", m).forEach((b) => b.onclick = () => open(c, "one", b.dataset.tgrp1));
    H.qa("[data-tgrpa]", m).forEach((b) => b.onclick = () => open(c, O.sc === "one" ? "next" : O.sc));
  }
  return {init: (h) => { H = h; }, on, rowBtn, box, bind, prompts, rowsOf, docHtml, ages, _O: O};
})();
