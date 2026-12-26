# Umumiy Telegram bot — Google Apps Script serveri

Cloudflare'ning `workers.dev` manzili O'zbekistonda VPN'siz ochilmadi, Google manzillari esa ochiladi.
Shuning uchun server Google Apps Script'da ishlaydi: bepul, domen kerak emas, Google akkaunti yetarli.
Mantiq Cloudflare varianti (`../worker.js`) bilan bir xil. Bot tokeni faqat shu yerda turadi.

## O'rnatish (bir marta, ~10 daqiqa)

Bot allaqachon bor bo'lsa (@YoqlamaJurnalbot), 1-qadamni o'tkazib yuboring.

1. **Bot.** [@BotFather](https://t.me/BotFather) → `/newbot` → tokenni saqlang.
2. **Loyiha.** [script.google.com](https://script.google.com) → **Yangi loyiha** (New project).
   Nomini `jurnal-bot` qiling. `Code.gs` ichidagi hamma narsani o'chirib, [`Code.gs`](Code.gs) faylining
   butun matnini qo'ying (GitHub'da **Raw** → hammasini belgilash → nusxa) → 💾 Saqlash.
3. **Sozlamalar.** Chapdagi ⚙️ **Project Settings** → pastda **Script Properties** → **Add script property**, uchta qator:
   - `BOT_TOKEN` — bot tokeni;
   - `ADMIN_IDS` — Telegram ID'ingiz (masalan `5466056709`), bir nechta bo'lsa vergul bilan;
   - `SETUP_SECRET` — o'zingiz o'ylagan uzun so'z.
   → **Save script properties**.
4. **Chiqarish.** Tepada **Deploy → New deployment** → ⚙️ yonidan **Web app** ni tanlang:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   → **Deploy** → Google ruxsat so'raydi: **Authorize access** → akkauntingiz → *Advanced* → *Go to jurnal-bot (unsafe)* → **Allow**.
   (Bu sizning o'z skriptingiz, «unsafe» degani faqat Google tekshirmagan degani.)
   Oxirida **Web app URL** chiqadi: `https://script.google.com/macros/s/…/exec` — nusxa oling.
5. **Ishga tushirish.** Brauzerda oching: `<Web app URL>?a=setup&s=<SETUP_SECRET>`
   Javobda `"ok":true` va bot nomi chiqsa — tayyor. Bu qadam har daqiqalik triggerni ham o'zi qo'shadi.
   Manzilning o'zi ochilganda `"v"` (kod versiyasi) va `"tick":true` (trigger bor) ko'rinadi.
6. **Ilovaga ulash.** Web app URL ni Claude'ga yuboring — u `docs/tg-umumiy.js` dagi `URL0` ga yoziladi.

> Cloudflare'da ham shu bot ulangan bo'lsa, u endi kerak emas: 5-qadam Telegram webhook'ini o'chiradi.
> Bitta botni bir vaqtda ikki joyda ishlatmang.

## Kodni yangilash

Code.gs o'zgarsa: matnni almashtiring → Saqlash → **Deploy → Manage deployments** → ✏️ → *Version*: **New version** → **Deploy**.
Shunda manzil o'zgarmaydi. («New deployment» yangi manzil beradi — uni ishlatmang.)

## Admin

Botda `/start` → pastda faqat sizga: **👥 O'qituvchilar** (🚫 bloklash / ↩ / ✅ tasdiqlash), **🟢 Tasdiqsiz ulanish ⇄ 🔒 Tasdiq bilan**, **💎 Pro**, **📈 Holat**.

**💎 Pro** (kod v9 dan): Oddiy rejim hammaga ochiq, Pro uchun ruxsatni admin beradi. O'qituvchi ilovada «To'ladim, ruxsat so'rash»ni bosganda
sizga so'rov keladi: ✅ so'ralgan muddatga, «Boshqa muddat» (1 oy, 3 oy, 1 yil, muddatsiz) yoki ❌. Bo'limning o'zida ro'yxat, ruxsatni
olib tashlash va **💳 Narx va karta** bor. Muddat tugamagan bo'lsa yangi muddat ustiga qo'shiladi.

Apps Script'da webhook ishlamaydi, shuning uchun bot xabarlarni o'zi har daqiqada tekshiradi: admin tugmalari **1 daqiqagacha**
kechikib javob beradi. O'qituvchi ulanayotganda esa ilova har 2 soniyada so'raydi — ulanish bir necha soniyada bo'ladi.

## Telegram ichida (Mini App)

Kod v10 dan bot chatida **Jurnal** menyu tugmasi paydo bo'ladi: ilova Telegram ichida ochiladi va o'zi ulanadi.
Tugmani `tick` kod yangilangandan keyin bir daqiqa ichida o'rnatadi, BotFather'da hech narsa qilish shart emas.

## Qanday ishlaydi

| So'rov | Kim | Nima |
|---|---|---|
| `POST {a:"new", t, d}` | ilova (tugma bosilganda) | ulanish havolasini va qurilma nomini yozadi; Telegram `t.me/<bot>?start=<t>` bilan ochiladi |
| `GET ?a=link&t=…` | ilova (har 2 soniyada) | yangi xabarlarni oladi (`/start <t>`), holatni qaytaradi; kalit bir marta beriladi |
| `POST {a:"api", k, m, p, f}` | ilova | kalitni va `chat_id` ni tekshirib Telegram'ga uzatadi; fayllar `f` da base64 |
| `POST {a:"api", k, m:"backupFile"}` | ilova (boshqa qurilmada tiklash) | o'z chatidagi qadalgan zaxira faylini o'qib beradi — shu sabab chatga «📦1/11 H4sI…» matn bo'laklari yuborilmaydi |
| `POST {a:"api", k, m:"whoAmI"}` | ilova (kuniga bir marta) | `{adm: true/false}` — o'qituvchi `ADMIN_IDS` da bormi. `?a=link` javobida ham `adm` bor. Admin uchun «Ota-onalar eMaktab'i» doim yoqiq va hamma sinflarda (kod v7 dan) |
| `POST {a:"api", k, m:"proAsk", p:{term}}` | ilova (Pro oynasi) | `term` 0 — 1 oy, 1 — 3 oy, 2 — 1 yil; adminga tugmali so'rov boradi. Ruxsat (`pro: {till}`, 0 — muddatsiz) `whoAmI` va `?a=link` javobida qaytadi |
| `POST {a:"mini", d, dev}` | ilova Telegram ichida (Mini App) | `d` — Telegram bergan `initData`; imzosi bot tokeni bilan tekshiriladi va kalit darhol beriladi (kod v10 dan) |
| `GET ?a=pro` | ilova (Pro oynasi) | narxlar, karta, egasi va adminning @nomi |
| `POST {a:"emk", r:[{u, m, d, c, ref, bin}]}` | ilova («eMaktab'dan yangilash») | faqat `*.emaktab.uz` ga so'rovni bajarib, javob, `Set-Cookie` va `Location` ni qaytaradi (qayta yo'naltirmaydi). Login/parol, cookie, javob **saqlanmaydi**; kirish va o'qish ilovada (`docs/emk-server.js`). Kod v5 dan; v6 dan so'rovlar `UrlFetchApp.fetchAll` bilan parallel bajariladi (import tezroq) |
| `GET ?a=setup&s=…` | admin, bir marta | webhook'ni o'chiradi, buyruqlar, har daqiqalik `tick` trigger |
| `tick()` | trigger, har daqiqada | admin tugmalari, guruhga qo'shilish, eski havolalarni tozalash |

Ma'lumot **Script Properties** da: `u:<id>` o'qituvchi, `k:<sha256>` kalit izi, `l:<t>` ulanish, `g:<uid>` guruhlar, `c:*` holat.
Zaxira, rasm va PDF saqlanmaydi — faqat uzatiladi.

Bepul Google limitlari (kuniga 20 000 tashqi so'rov, trigger uchun 90 daqiqa) o'nlab-yuzlab o'qituvchiga yetadi.

Testlar: `node --test tests/gas_server.test.mjs` va `tests/ui.test.mjs` dagi «Umumiy bot (Google serveri)».
