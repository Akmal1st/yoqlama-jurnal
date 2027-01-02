/* Kundalik (formativ) bahoni eMaktab baholash mezoni bo'yicha qo'yish — tasdiqlangan maket v3 (Akmal, 2026-11-03).
   Formativ baho = darsdagi ish (1–6) + uy vazifasi (0–4) = 10 ballgacha. Yig'indi jurnalga oddiy baho bo'lib tushadi
   (s.marks[sana] = "8"), shuning uchun FB, chorak bahosi va hisobotlar o'zgarishsiz ishlaydi.
   Qismlar: s.fp[sana] = [darsdagi ish | null, uy vazifasi | null]; izoh: s.fc[sana] = "matn" (cleanStudent tozalaydi).
   Rejim: D.web.fmode = "plain" — eski «Oddiy (1–10)» tugmalari; "krit" — kriterial jadval (+/−, kriterial.js); boshqa holda — mezon bo'yicha.
   Asosiy skriptdan oldin ulanadi; ichidagi funksiyalar faqat chaqirilganda index.html dagi umumiy funksiyalardan foydalanadi. */
const MZN = (() => {
  const P = [
    {k: "d", n: "Darsdagi ish", sn: "Darsda", min: 1, m: 6, lv: {
      6: "O'quvchi darsning barcha bosqichlarida faol, savollarga aniq va to'g'ri javob beradi, guruhli va juftlikdagi ishlarda faol qatnashadi.",
      5: "O'quvchi darsning ayrim bosqichlarida yuqori faollik ko'rsatadi, savollarga to'g'ri javob beradi, ammo kichik xatolarga yo'l qo'yadi.",
      4: "O'quvchi darsda qatnashadi, lekin savollarga ishonchsiz javob beradi hamda guruhli yoki juftlikdagi ishlarda faolligi past bo'ladi.",
      3: "O'quvchi darsda faol qatnashadi, ammo noto'g'ri fikrlar bildiradi yoki tez-tez xatolarga yo'l qo'yadi.",
      2: "O'quvchi savollarga noto'g'ri javob beradi va darsda juda kam faollik ko'rsatadi.",
      1: "O'quvchi dars jarayonida deyarli qatnashmaydi."},
     sh: {6: "barcha bosqichda faol, to'g'ri javob", 5: "faol, kichik xatolar", 4: "ishonchsiz, faolligi past", 3: "faol, lekin tez-tez xato", 2: "noto'g'ri javob, kam faol", 1: "deyarli qatnashmadi"}},
    {k: "u", n: "Uy vazifasi", sn: "Uy vazifasi", min: 0, m: 4, lv: {
      4: "Uy vazifasi to'liq va xatosiz bajarilgan.", 3: "Uy vazifasi bajarilgan, ammo ayrim xato yoki kamchiliklar mavjud.",
      2: "Uy vazifasi qisman bajarilgan yoki ko'p xatolarga yo'l qo'yilgan.", 1: "Uy vazifasi deyarli bajarilmagan.", 0: "Uy vazifasi bajarilmagan."},
     sh: {4: "to'liq, xatosiz", 3: "ayrim xatolar", 2: "qisman / ko'p xato", 1: "deyarli bajarilmagan", 0: "bajarilmagan"}},
  ];
  const vals = (p) => Array.from({length: p.m - p.min + 1}, (_, i) => p.min + i);

  // saqlangan qismlar faqat jurnaldagi baho bilan mos kelsa ishlatiladi (baho boshqa joyda o'zgartirilgan bo'lsa — e'tiborsiz)
  function parts(s, d) {
    const fp = s.fp && s.fp[d]; if (!fp) return [null, null];
    const gs = gradesOf(s.marks[d] || "");
    if (fp[0] != null && fp[1] != null) return gs.length >= 1 && gs[0] === fp[0] + fp[1] ? fp.slice() : [null, null];   // 1-baho (8/9 da 8) — baholash.js
    return gs.length ? [null, null] : fp.slice();
  }

  function rubric() {
    const body = P.map((p) => `<div class="mz-lbl">${p.n} · ${p.min}–${p.m} ball</div><div class="mz-rub">${vals(p).reverse().map((v) => `<div><b>${v}</b><span>${esc(p.lv[v])}</span></div>`).join("")}</div>`).join("")
      + `<div class="mz-lbl">Rangli ko'rsatkich</div><div class="mz-colors"><div style="background:${gradeColor(9) || "#81c784"}">8–10</div><div style="background:${gradeColor(6) || "#fff59d"}">5–7</div><div style="background:${gradeColor(2) || "#ef9a9a"}">1–4</div></div>
      <p class="muted mz-small" style="margin:0">Darsda bo'lmagan o'quvchiga baho qo'yilmaydi — davomat belgisi qo'yiladi. Darsda bo'lib, topshiriqni bajarmagan o'quvchi mezon bo'yicha baholanadi.</p>`;
    modal(`<div class="mz-dlg"><h2>Formativ baholash mezonlari</h2><p class="muted mz-small">eMaktab qoidasi: darsdagi ish 60% (6 ballgacha) + uy vazifasi 40% (4 ballgacha) = 10 ball. Masalan, 5 + 3 = 8.</p>
      <div class="mz-body">${body}</div><div class="mz-foot one"><button class="btn btn-primary" type="button" data-x>Yopish</button></div></div>`,
    (m, close) => { $("[data-x]", m).onclick = () => close(); });
  }

  // tozalash: tashqi fayldan kelgan qismlar va izohlar (cleanStudent chaqiradi)
  function clean(s) {
    if (s.fp && typeof s.fp === "object" && !Array.isArray(s.fp)) {
      const o = {};
      for (const [d, v] of Object.entries(s.fp)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Array.isArray(v) || v.length !== 2) continue;
        const r = P.map((p, i) => { const x = v[i]; return x == null ? null : Number.isInteger(x) && x >= p.min && x <= p.m ? x : undefined; });
        if (r.includes(undefined) || (r[0] == null && r[1] == null)) continue;
        o[d] = r;
      }
      if (Object.keys(o).length) s.fp = o; else delete s.fp;
    } else delete s.fp;
    if (s.fc && typeof s.fc === "object" && !Array.isArray(s.fc)) {
      const o = {};
      for (const [d, v] of Object.entries(s.fc)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && typeof v === "string" && v.trim()) o[d] = v.trim().slice(0, 500);
      if (Object.keys(o).length) s.fc = o; else delete s.fc;
    } else delete s.fc;
  }

  return {P, parts, rubric, clean};
})();
