/* «Yangilik» belgisi (Akmal tasdiqlagan maket, A · Banner, 2026-11-08).
   1) Dastur ochiq turganda yangi versiya o'rnatilsa (sw.js almashsa) — pastda «Yangi versiya tayyor · Yangilash» xabari.
      «Keyinroq» — keyingi ochilishda o'zi yangilanadi. Yangi versiya har 30 daqiqada va ilovaga qaytilganda tekshiriladi.
   2) Yangi versiyada birinchi ochilganda — sahifa tepasida «Dastur yangilandi» banneri (darsda chiqmaydi),
      «Ko'rish» — «Nimalar yangi» ro'yxati (telefonda pastdan, kompyuterda o'rtada), har yangilik yonida «Ochish».
   3) Ro'yxat ko'rilmaguncha «Yordam» yonida nuqta turadi; keyin ham Yordam oynasidagi «Nimalar yangi» tugmasidan ochiladi.
   Ko'rilgan versiya — localStorage "yoqlama_yangilik" (har qurilma o'zi eslaydi). Yangi versiya chiqarganda: VER ni oshiring
   va NEWS boshiga yozuv qo'shing.
   Bu fayl asosiy skriptdan OLDIN ulanadi; S, go, render, renderNav, esc, $ … faqat chaqirilganda ishlatiladi. */
const YNG = (() => {
  const VER = 299, KEY = "yoqlama_yangilik";
  const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    spark: P('<path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.5l-1.8-5L5 9.7l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
    refresh: P('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
    x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
    bell: P('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>'),
    star: P('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    print: P('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'),
    timer: P('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
    btn: P('<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="2.5"/>'),
    bug: P('<rect x="7" y="7" width="10" height="13" rx="5"/><path d="M12 7v13M4 12h3M17 12h3"/>')};
  // go: [sahifa, Sozlamalar bo'limi] — «Ochish» shu joyga olib boradi
  const NEWS = [
    {v: 299, d: "3-yanvar", items: [
      {ic: "spark", t: "Tugagan chorak endi qulflanmaydi", s: "Chorak bahosi, BSB/CHSB ballari va mavzularni istagan payt tuzatasiz, «Vaqtincha ochish» kerak emas. Chorak avvalgidek o'zi arxivlanadi: natijasi saqlanadi, tuzatsangiz u ham yangilanadi.", go: ["archive"]}]},
    {v: 298, d: "3-yanvar", items: [
      {ic: "spark", t: "Guruh mavzulari bilan ishlash osonlashdi", s: "«Mavzular» sahifasida har mavzuning sanasi ko'rinadi. Mavzuni bossangiz matni, darslar soni va o'rni o'zgaradi, oldidan yoki keyin yangisi qo'shiladi.", go: ["groups"]},
      {ic: "refresh", t: "Bugungi mavzu guruh sahifasida", s: "Uni bosib «Dars bo'lmadi», «Boshqa mavzu o'tildi» yoki «Yana bir dars davom etadi»ni tanlaysiz, qolganlari o'zi suriladi. Xato bo'lsa, «Qaytarish» bor.", go: ["groups"]}]},
    {v: 297, d: "3-yanvar", items: [
      {ic: "refresh", t: "Chorak arxivlanishidan oldin eslatma", s: "eMaktab'dan olinmagan darslar qolgan bo'lsa, «Bugun» va «Choraklar arxivi» nechta ekanini aytadi. Yangilaganda tugagan chorakning oxirgi darslari ham olinadi.", go: ["today"]},
      {ic: "bug", t: "Chorak arxivi aniqroq ishlaydi", s: "Vaqtincha ochib tuzatilgan baholar arxiv natijasida ham ko'rinadi. Arxivdagi mavzular va BSB/CHSB ishlari reja o'zgarganda joyida qoladi.", go: ["archive"]}]},
    {v: 296, d: "3-yanvar", items: [
      {ic: "spark", t: "Parol va qulf olib tashlandi", s: "Kundalik baho eMaktab'da o'zgargani uchun ular keraksiz edi. Endi hech bir joyda qulf ochish yoki Himoya paroli so'ralmaydi. Tugagan chorak arxivi avvalgidek qoladi.", go: ["journal"]},
      {ic: "refresh", t: "O'chirilganini darrov qaytarasiz", s: "Chorak bahosi o'zgarsa, to'lov yoki sinf o'chirilsa, pastda «Qaytarish» chiqadi. «Hammasini o'chirish»dan oldin jurnaldan nusxa olinadi.", go: ["settings", 5]}]},
    {v: 295, d: "3-yanvar", items: [
      {ic: "spark", t: "Guruhlar kompyuterda ham surilmaydi", s: "Darslar, davomat, to'lovlar va oynalar ekranga sig'adi. To'lovlar tarixi ‹ › bilan varaqlanadi, o'quvchi oynasi uch bo'limga ajratildi: hisob, kelgan kunlari, to'lovlari.", go: ["groups"]}]},
    {v: 294, d: "3-yanvar", items: [
      {ic: "spark", t: "Pullik guruhlar ham yangi ko'rinishda", s: "Hamma kelgan bo'lsa bitta bosish yetadi, kelmaganlar bo'lsa faqat ularni bosasiz. «To'lovlar»da kim to'lashi kerakligi birinchi turadi, ismini bosib to'lovni yozasiz.", go: ["groups"]}]},
    {v: 293, d: "3-yanvar", items: [
      {ic: "bug", t: "To'garak tugmalari pastki panel ostida qolmaydi", s: "Yozuv o'lchami kattalashtirilgan telefonda va Telegram ichida ham har bir sahifa bitta ekranga sig'adi.", go: ["groups"]}]},
    {v: 292, d: "3-yanvar", items: [
      {ic: "spark", t: "To'garak bo'limi yangilandi", s: "Hamma kelgan bo'lsa bitta bosish yetadi, kelmaganlar bo'lsa faqat ularni bosasiz. Telefonda har bir sahifa bitta ekranga sig'adi. Eski to'garaklar va davomat saqlangan.", go: ["groups"]}]},
    {v: 291, d: "2-yanvar", items: [
      {ic: "spark", t: "Telefonda hamma bo'lim tekis ko'rinadi", s: "Surilgan, kesilgan va bir-biriga tegib turgan joylar tuzatildi: jurnal, dars, guruhlar, hisobotlar, sozlamalar va oynalar.", go: ["today"]}]},
    {v: 290, d: "2-yanvar", items: [
      {ic: "refresh", t: "Kundalik baho va davomat faqat eMaktab'dan", s: "Bu yerda ular ko'rinadi va tahlil qilinadi, o'zgartirish esa emaktab.uz'da. BSB, CHSB, Loyiha ballari va chorak bahosi avvalgidek shu yerda qo'yiladi.", go: ["journal"]},
      {ic: "bug", t: "Davomat foizi to'g'ri hisoblanadi", s: "eMaktab'dan hali olinmagan darslar endi «keldi» deb sanalmaydi. Nechta dars olinmagani hisobotda yoziladi.", go: ["reports"]},
      {ic: "bell", t: "«Bugun»da ortiqcha ogohlantirish kam", s: "Har dars uchun alohida eslatma o'rniga bitta qator: nechta dars eMaktab'dan olinmagani va «Yangilash» tugmasi."}]},
    {v: 289, d: "2-yanvar", items: [
      {ic: "star", t: "Jurnal bo'limlari bir xil ko'rinishda", s: "«Chorak», «Summativ tahlili» va «Yillik»da chorak tanlash, qidiruv, xulosa va jadval bitta joyda turadi.", go: ["journal"]},
      {ic: "btn", t: "Kam ishlatiladigan amallar «⋯» menyusida", s: "Chop etish, ball o'zgarishini qaytarish, ishni o'chirish, imtihonni yoqish va «Baho qanday chiqadi» yuqoridagi «⋯» tugmasida. Ish sanasi va maksimal ballari uchun tanlangan ishni yana bir marta bosing."}]},
    {v: 288, d: "2-yanvar", items: [
      {ic: "star", t: "«Yillik» yangilandi", s: "Chorak yoki yil tanlanadi, har o'quvchi yonida jami ball ko'rinadi. Bahoni bitta bosish bilan qo'yasiz, telefonda panel keyingi o'quvchiga o'zi o'tadi.", go: ["journal"]},
      {ic: "btn", t: "Baholarni saralash", s: "Baho qo'yilmagan, bali yetmaydigan va tavsiyadan farqli o'quvchilarni bir bosishda ajratasiz."}]},
    {v: 287, d: "2-yanvar", items: [
      {ic: "btn", t: "KTR oynalarida «Bekor qilish» tugmasi ishlaydi", s: "Mavzu tahriri, reja sozlamalari va Excel yuklash oynalarida pastdagi tugma bosilsa, oyna yopiladi."},
      {ic: "star", t: "Dastur yengillashdi", s: "Menyudan olib tashlangan eski «Umumiy», «BSB tahlili» va «CHSB testi» sahifalarining kodi o'chirildi."}]},
    {v: 286, d: "2-yanvar", items: [
      {ic: "btn", t: "«Qatnashmadi» belgisi «Chorak»da ham ko'rinadi", s: "Summativda «Qatnashmadi» deb belgilangan o'quvchi «Chorak»da va «Qarzdorlar» ro'yxatida ham chiqadi.", go: ["journal"]},
      {ic: "star", t: "Ish nomi hamma joyda bir xil", s: "Hisobot, kartochka va ota-ona xabarida ham «BSB-2 09.09» deb yoziladi. «⋯» menyusidagi takroriy bandlar olib tashlandi, Yordam yangilandi."}]},
    {v: 285, d: "2-yanvar", items: [
      {ic: "star", t: "Hisobotlarda siz qo'ygan chorak bahosi", s: "«Yillik»da qo'yilgan baho hisobotlarda, o'quvchi kartochkasida, majlis varag'ida va ota-ona havolasida ham chiqadi. Hali qo'yilmagan bo'lsa, tavsiya punktir bilan ko'rinadi.", go: ["reports"]},
      {ic: "btn", t: "CHSBga faqat jami ball", s: "Yangi CHSB ochishda «Faqat jami ball»ni tanlang: to'g'ri javoblarsiz, har o'quvchiga bitta ball qo'yiladi. Eski ishda ham ish sozlamasidan almashtirish mumkin.", go: ["journal"]},
      {ic: "bell", t: "50 va 40 ball eslatmasi", s: "Yangi ish ochishda chorakdagi BSB yoki CHSB ballari yig'indisi ko'rinadi. Oshib ketsa, oldindan ogohlantiradi."}]},
    {v: 284, d: "2-yanvar", items: [
      {ic: "btn", t: "CHSB savollariga kasr ball", s: "Yangi CHSB ochishda har savolning balini yozib kiritish mumkin, masalan 1,5 yoki 2,25. «−» va «+» yarim balldan o'zgartiradi. Jami ballni yozsangiz, savollarga teng bo'linadi.", go: ["journal"]}]},
    {v: 283, d: "2-yanvar", items: [
      {ic: "star", t: "«Kundalik» va «Umumiy» o'rniga bitta «Chorak»", s: "Har o'quvchining kundalik baholari, davomati, BSB/CHSB ballari, jami va chorak bahosi bir qatorda. Bu bo'lim faqat ko'rsatadi, kunlik jadval «Kunlar» tugmasida.", go: ["journal"]},
      {ic: "btn", t: "Chorak bahosi endi «Yillik»da qo'yiladi", s: "Shu chorak ustunidan tanlang yoki «tavsiyasini qo'yish» tugmasi bilan hammasini birdan qo'ying. Xato bo'lsa, ↶ qaytaradi."}]},
    {v: 282, d: "2-yanvar", items: [
      {ic: "star", t: "Summativ oynasi yangilandi", s: "Chorakdagi BSB, CHSB va Loyiha ishlari bitta qatorda. «Ball qo'yish» bosilsa, o'quvchining hamma topshirig'i birdan chiqadi: har ball bitta bosish, keyingi o'quvchiga o'zi o'tadi.", go: ["journal"]},
      {ic: "spark", t: "Har topshiriqning o'z bali", s: "Yangi ish ochishda maksimal ballar − va + bilan qo'yiladi, jami o'zi hisoblanadi. Keyin ustun raqamini bosib o'zgartirish mumkin."},
      {ic: "btn", t: "Tahlil va Xatolar bitta joyda", s: "Avval xulosa, keyin qiyin topshiriqlar. Topshiriqni bossangiz, qiynalgan o'quvchilar chiqadi."}]},
    {v: 281, d: "2-yanvar", items: [
      {ic: "bug", t: "Tungi rejimda oq ro'yxat tuzatildi", s: "Telegram ichida tungi rejimda Summativ tahlilidagi ish tanlash ro'yxati oq bo'lib, yozuvi ko'rinmay qolardi. Endi bu va boshqa hamma tanlash ro'yxatlari mavzu rangida."}]},
    {v: 280, d: "26-dekabr", items: [
      {ic: "star", t: "Oddiy va Pro farqlari to'liq jadvalda", s: "Rejim tanlanadigan joyda hamma imkoniyat bittalab solishtirilgan. «Faqat Pro'da» tugmasi faqat farqlarni ko'rsatadi.", go: ["settings", 7], gl: "Sozlamalar → Ish rejimi"},
      {ic: "btn", t: "Oddiy rejimda menyu yo'q", s: "O'rniga tepada uchta sahifa bor: Ballar, Sozlamalar, Rejim. Hamma sozlama bitta sahifada, ish sanasi esa «Ish» yonidagi qalamchada."}]},
    {v: 279, d: "26-dekabr", items: [
      {ic: "btn", t: "Ortiqcha funksiyalar olib tashlandi", s: "«Navbatchi» va «BSB/CHSB yaqinlashmoqda» endi yo'q. Yaqin BSB va CHSB'lar «Bugun»dagi «Yaqin kunlarda» kartochkasida 7 kun oldin ko'rinadi. Kiritilgan ma'lumotlar o'chmagan."}]},
    {v: 278, d: "26-dekabr", items: [
      {ic: "print", t: "Oddiy rejimda chop etish va yuklab olish", s: "Natija varag'ini endi Telegram'siz ham chop etish yoki PDF, Excel qilib yuklab olish mumkin: pastdagi printer tugmasi."},
      {ic: "star", t: "Oddiy rejimda chorak sanalari", s: "«⋯» menyusida «Chorak sanalari» bandi bor. Yangi ishning sanasi chorakka tushmasa, sanalarni shu yerning o'zida tuzatasiz."}]},
    {v: 277, d: "26-dekabr", items: [
      {ic: "refresh", t: "Telegram ichida o'zi ulanadi", s: "Jurnal botdan ochilganda Telegram o'zi ulanadi. Internet sekin bo'lsa yoki ulanish bekor qilingan bo'lsa ham o'zi qayta ulanadi, ulana olmasa sababini aytadi."}]},
    {v: 276, d: "26-dekabr", items: [
      {ic: "bug", t: "Telegram'da tungi rejim tuzatildi", s: "«Sinf» va «Ish» maydonlaridagi yozuv endi ko'rinadi. Oddiy rejimda faqat jami bali bor ish ham kiritilgan hisoblanadi va uni Telegram'ga yuborish mumkin."}]},
    {v: 275, d: "26-dekabr", items: [
      {ic: "star", t: "Jurnal Telegram ichida ham ochiladi", s: "@YoqlamaJurnalbot chatidagi «Jurnal» tugmasini bosing: dastur Telegram ichida ochiladi, hisobingiz o'zi ulanadi va botdagi jurnalingiz yuklanadi. Excel, PDF va zaxira fayllari bot chatiga keladi. Brauzerdagi dastur avvalgidek ishlaydi."}]},
    {v: 274, d: "26-dekabr", items: [
      {ic: "star", t: "Oddiy va Pro rejimi", s: "Oddiy rejimda bitta sahifa: ismlar, BSB, CHSB va Loyiha ishi ballari topshiriqlar bo'yicha hamda natijani Telegram'ga yuborish. Pro — dasturning to'liq holati, hamma funksiya yoqilgan (keraksizini Sozlamalar → Funksiyalar'da o'chirasiz). Pro avval ishlatganlarga 14 kun ochiq, keyin admin ruxsati bilan. Ma'lumotlar ikkala rejimda bitta.", go: ["settings", 7], gl: "Ish rejimi"}]},
    {v: 273, d: "26-dekabr", items: [
      {ic: "spark", t: "eMaktab'ga kirish: rasmdagi kod endi birinchi urinishda", s: "Ilova kod qabul qilingan usulni eslab qoladi va keyingi safar birinchi bo'lib o'shani sinaydi — kodni qayta-qayta kiritish kerak bo'lmaydi. eMaktab oynasida «Oxirgi kirish jurnalini saqlash» (login va parolsiz) ham bor."},
    ]},
    {v: 272, d: "13-dekabr", items: [
      {ic: "spark", t: "To'garak SI prompti: OpenCode va Claude Code uchun", s: "«SI uchun prompt» oynasida yangi natija shakli — «OpenCode / Claude Code». Tanlangan bitta yoki bir nechta mavzu uchun bitta prompt tuziladi: agent kompyuteringizdagi papkada tayyor andoza bilan har mavzuni o'z papkasiga yozadi, o'zi tekshiradi va rangli hamda oq-qora PDF chiqaradi. Uzilsa, qolgan joyidan davom etadi."}]},
    {v: 271, d: "12-dekabr", items: [
      {ic: "spark", t: "To'garak SI prompti: ishlanma, tarqatma va javoblar alohida sahifada", s: "SI endi dars ishlanma, har bir tarqatma (har varianti) va javoblar kalitini alohida sahifalardan boshlaydi. Typst → PDF tanlanganda shrift o'zgartirilmaydi — Typst'ning o'z shrifti qoladi."}]},
    {v: 270, d: "12-dekabr", items: [
      {ic: "spark", t: "To'garak SI prompti: natija Typst hujjati va PDF", s: "To'garak → Mavzular → «SI uchun prompt» oynasida «Natija shakli: Typst → PDF» tanlovi. SI dars ishlanma va tarqatmalarni A4 ga tayyor Typst kodi qilib yozadi (kod ishga tushira olsa, tayyor PDF ham beradi). Kodni typst.app ga qo'yib, bepul PDF qilasiz."}]},
    {v: 269, d: "12-dekabr", items: [
      {ic: "spark", t: "To'garak mavzulari uchun SI prompt: dars ishlanma va tarqatma", s: "To'garak → Mavzular bo'limida har mavzu yonida «Prompt» tugmasi, tepada esa «SI uchun prompt» — hamma, qolgan, chorak yoki tanlangan mavzular uchun. To'garak nomi, a'zolar soni, sinfi va yoshi, davomiylik, oldingi va keyingi mavzu o'zi yoziladi. Promptni nusxalang yoki Word/matn fayl qilib yuklab oling va ChatGPT, Claude yoki Gemini'ga qo'ying. Dastur SI'ga hech narsa yubormaydi."}]},
    {v: 268, d: "12-dekabr", items: [
      {ic: "bug", t: "Telegram'ga PDF: fayl nomida yangi alifbo harflari saqlanadi", s: "Yangi alifboda Telegram'ga yuborilgan PDF fayl nomidan ö, ğ, ş, ç harflari tushib qolayotgan edi (masalan, «Çorak» → «orak»). Endi fayl nomi ekrandagidek to'liq boradi."}]},
    {v: 267, d: "11-dekabr", items: [
      {ic: "star", t: "To'garak: maktab talablari bo'yicha yo'qlama va jurnal", s: "To'garak yo'qlamasida har a'zoga ✓ keldi, + sababli, − sababsiz — bitta bosish. A'zolar ro'yxatida sinfi, ota-ona arizasi va ★ sardor; «Sinfdan tanlash» bilan maktab sinflaridan qo'shish. Sozlamalarda to'garak turi (Kelajak, maktab, musiqa-san'at), haftalik akademik soat va o'quv davri. Yangi «Jurnal» bo'limi — To'garak jurnalini A4 da chop etish yoki PDF."}]},
    {v: 262, d: "8-dekabr", items: [
      {ic: "bug", t: "eMaktab'ga kirish: brauzer kabi qurilma izi yuboriladi", s: "eMaktab kirish sahifasi brauzerning qurilma izini (FingerprintId) ham yuboradi — ilova uni bo'sh yuborardi va rasmdagi kod o'tmay qolardi. Endi ilova shu qurilmaning izini eMaktab bilan bir xil usulda hisoblab yuboradi."}]},
    {v: 261, d: "7-dekabr", items: [
      {ic: "bug", t: "eMaktab'ga kirish: rasmdagi kod oynasida «Sahifani saqlash»", s: "Rasmdagi kod oynasining pastida «Kod qabul qilinmayapti? Sahifani saqlab, ishlab chiquvchiga yuboring» havolasi chiqadi. Faylda login, parol va kiritilgan kod bo'lmaydi — faqat eMaktab sahifasi va kirish qadamlari."}]},
    {v: 258, d: "7-dekabr", items: [
      {ic: "bug", t: "eMaktab'ga kirish: rasmdagi kod qabul qilinmay qaytayotgan edi", s: "Rasmdagi kodni to'g'ri kiritsangiz ham eMaktab yangi rasm chiqarayotgan edi. Endi kod eMaktab seansiga bog'lab yuboriladi; birinchi usul o'tmasa, keyingi rasmda boshqa usul sinaladi. Baribir kirib bo'lmasa, xato oynasida «Sahifani saqlash» tugmasi chiqadi — faylni (login va parolsiz) yuboring, aniq tuzatamiz."}]},
    {v: 257, d: "21-noyabr", items: [
      {ic: "bell", t: "«Baholar kam» ogohlantirishi 5-darsdan boshlab", s: "O'quvchida baho kamligi haqidagi ogohlantirish (jurnalda qizil, «Bugun»da «E'tibor talab qiladi») endi chorakdagi 5-darsdan boshlab chiqadi — dastlabki darslarda keraksiz ogohlantirish bo'lmaydi. Qaysi darsdan boshlashni Sozlamalar → Baholash → Xavf turlari → «Baholar kam»da o'zgartirish mumkin.", go: ["settings", 2], gl: "Sozlamalar → Baholash"}]},
    {v: 256, d: "16-noyabr", items: [
      {ic: "print", t: "O'rindiq xaritasi: rangli chop etish", s: "O'rindiq xaritasi endi rangli chop etiladi: har qator o'z rangida, doska va o'qituvchi stoli ajralib turadi, o'rtacha baho baho rangida. «Rangli / Oq-qora» tanlovi va kitobiy «Shrift» tanlovi qo'shildi — chop etish, PDF va Telegram bir xil chiqadi. Xabar (pastdagi qora yozuv) chiqib turganda uning ostidagi tugmalar ham endi bosiladi.", go: ["reports"], gl: "Hisobotlar"}]},
    {v: 248, d: "15-noyabr", items: [
      {ic: "print", t: "Chop etishda kitobiy shriftlar", s: "«Chop etish va eksport» oynasida (Hisobotlar, Davomat, BSB/CHSB tahlili) va Kriterial jadvalni chop etishda yangi «Shrift» tanlovi: Libertinus, Tinos, STIX Two Text, PT Serif, Noto Serif, Source Serif 4, Literata, Merriweather, Lora, EB Garamond. Shrift har bir uslubga qo'llanadi, chop etishda, PDF'da va Telegram'da bir xil chiqadi.", go: ["reports"], gl: "Hisobotlar"}]},
    {v: 247, d: "15-noyabr", items: [
      {ic: "star", t: "9 ta yangi kitobiy shrift", s: "Times o'rniga tanlash uchun bepul shriftlar: Tinos (Times bilan bir xil o'lcham), STIX Two Text, PT Serif, Noto Serif, Source Serif 4, Literata, Merriweather, Lora va EB Garamond. Sozlamalar → Dizayn → «Yozuv turi»da va Bo'sh varaqdagi «Shrift to'plami»da (har biriga mos uslub). Shriftlar dastur ichida: ekranda, chop etishda va PDF'da bir xil.", go: ["settings", 3], gl: "Sozlamalar → Dizayn"}]},
    {v: 246, d: "15-noyabr", items: [
      {ic: "star", t: "Yangi shrift: Libertinus Serif", s: "Sozlamalar → Dizayn → «Yozuv turi»da va Bo'sh varaqdagi «Shrift to'plami»da yangi nafis kitobiy shrift — Libertinus Serif. Shrift dastur ichida: internetsiz ham ishlaydi, oʻ gʻ va kirill harflari to'g'ri chiqadi, ekranda, chop etishda va PDF'da bir xil.", go: ["settings", 3], gl: "Sozlamalar → Dizayn"}]},
    {v: 245, d: "15-noyabr", items: [
      {ic: "star", t: "BSB/CHSB tahlili: yangi eksport oynasi", s: "BSB tahlili → «⬇ Eksport» endi boshqa hisobotlar kabi umumiy oynada ochiladi: «Tahlil hisoboti» yoki «Rasmiy shakl» (har doim 1 varaq), 4 uslub, rangli yoki oq-qora, PDF, Excel va Telegram bir joyda. Eski «Hozirgi / Yangi» tanlovi olib tashlandi.", go: ["journal"], gl: "Jurnal"}]},
    {v: 244, d: "15-noyabr", items: [
      {ic: "star", t: "Maqsad bahosi", s: "Jurnal → «Chorak» jadvalida yangi «Maqsad» ustuni: har o'quvchi uchun keyingi baho (5, 4 yoki 3) uchun yana nima kerakligi — qolgan ishlardan qancha ball yoki yana nechta «10». Ustun ustiga olib borsangiz, to'liq izoh chiqadi. Sozlamalar → Funksiyalar → «Maqsad bahosi» bilan o'chiriladi.", go: ["journal"], gl: "Jurnal"},
      {ic: "star", t: "Ota-onaga «Chorak xulosasi»", s: "Sinf menyusi → «Xabarlar (butun sinf)» yoki o'quvchi kartochkasi → «Ota-onaga xabar»da yangi tur: BSB/CHSB ballari, formativ baho, jami ball va kutilayotgan chorak bahosi yoki «5» (4) olish uchun nima kerakligi. O'zbekcha va ruscha.", go: ["journal"], gl: "Jurnal"}]},
    {v: 242, d: "14-noyabr", items: [
      {ic: "bug", t: "Dars ishlanma olib tashlandi", s: "«Dars ishlanma» bo'limi dasturdan olib tashlandi. Boshqa bo'limlar o'zgarmadi."}]},
    {v: 234, d: "13-noyabr", items: [
      {ic: "star", t: "O'rindiq xaritasi: o'g'il-qiz yonma-yon", s: "O'rindiq xaritasi → «Joylashtirish» → «O'g'il-qiz yonma-yon»: har partaga bir o'g'il va bir qiz. Jinsi familiyadan o'zi aniqlanadi; aniqlanmaganlarini bir marta so'raydi, «Jinsini tekshirish»da tuzatasiz. Soni teng bo'lmasa, ortganlar orqa partalarda birga o'tiradi."}]},
    {v: 233, d: "13-noyabr", items: [
      {ic: "bug", t: "Xatolar tuzatildi", s: "O'rindiq xaritasida o'rtacha baho endi ko'rinadi, «Kuchli + kuchsiz» va «Past baholilar oldinga» baho bo'yicha joylashtiradi. Arxivlangan chorak darslari KTR o'zgarganda o'zgarmaydi. «Ota-onalar eMaktab'i»da «bugun kirildi» tunda ham to'g'ri, Excel'dan ulashda «Ali» endi «Alisher»ga bog'lanmaydi. KTR va kriterial tahlilda CH (chet elda) kelmagan deb sanalmaydi."}]},
    {v: 232, d: "13-noyabr", items: [
      {ic: "print", t: "Kriterial: chop etish va PDF — 4 xil hujjat", s: "Kriterial (+/−) → «Chop etish / PDF»: dars varaqasi, bo'sh varaq (1–5 dars birdaniga), chorak jamlanmasi (har dars bahosi va deskriptorlar %) va ota-onaga o'quvchi kartalari (A4 da 2 ta, kesib beriladi). Albom yoki tik varaq, rangli yoki oq-qora; varaq sinf kattaligiga qarab o'zi sig'adi.", go: ["journal"], gl: "Jurnal"},
      {ic: "print", t: "Bo'sh varaq: kriteriya va fan nomi", s: "Bo'sh varaqda kriteriyalarni tanlaysiz: sinfdagi, fan shabloni yoki qo'lda yoziladigan chiziq — va shu yerning o'zida o'zgartirasiz. Fan nomini bo'sh qoldirsangiz, varaq istalgan fanga ishlatiladi.", go: ["journal"], gl: "Jurnal"},
      {ic: "star", t: "Telegram'ga PDF va xulosa matni", s: "PDF bilan birga sinf xulosasi (keldi, o'rtacha, baholar taqsimoti) Telegram botingizga boradi; matnni yuborishdan oldin o'zgartirsa bo'ladi.", go: ["journal"], gl: "Jurnal"}]},
    {v: 230, d: "12-noyabr", items: [
      {ic: "star", t: "Kalendar-tematik reja — alohida sahifa", s: "Sinf menyusi → «KTR»: bugungi dars kartasi (bajarilish halqasi bilan), chorak kartalari, har mavzu o'z sanasi va holati bilan (o'tildi, bugun, rejada, kun yetmaydi). Soatni −/+ bilan o'zgartirasiz, ⋯ menyusidan tahrirlash, ko'chirish, nusxa, o'chirish. Sanani bossangiz — «Bu kunda dars bo'lmadi», keyingi mavzular o'zi suriladi."},
      {ic: "star", t: "KTR: har darsga uy vazifasi", s: "Har mavzuga uy vazifasi yoziladi (ko'p soatli mavzuda har dars uchun alohida). U shu dars kunining «Uy vazifasi» maydoniga o'zi tushadi; darsda o'zingiz o'zgartirsangiz — sizniki qoladi."},
      {ic: "print", t: "KTR: chop etish, PDF, Excel, Telegram", s: "«Eksport»: A4 hujjat (TASDIQLAYMAN, chorak qatorlari, sana, o'tilgan sana, uy vazifasi), PDF, Excel «ish reja» shaklida (Darslar tartibi · Mavzu nomi · Uyga vazifa, har chorak alohida fayl) va Telegram'ga — PDF, Excel yoki bu haftaning mavzulari matni. Shu shakldagi Excel faylni «Yuklash» orqali rejaga kiritish ham mumkin."}]},
    {v: 228, d: "12-noyabr", items: [
      {ic: "star", t: "Kriterial (+/−): chorak tahlili", s: "Kun sahifasi → «Kriterial (+/−)» → «Chorak tahlili»: chorakdagi darslar bo'yicha sinf o'rtachasi, qaysi deskriptor eng ko'p «−» olgani (o'sdimi, pasaydimi), e'tibor kerak bo'lgan o'quvchilar va o'quvchi × deskriptor jadvali. O'quvchini bossangiz — uning chorakdagi profili.", go: ["journal"], gl: "Jurnal"},
      {ic: "star", t: "Kriterial (+/−): telefonda «Ro'yxat» va chala baho", s: "Telefonda har o'quvchi alohida kartochkada, 9 ta katak bir qatorda — jadvalni yon tomonga surish shart emas. Bahosi chala qolganlar haqida ogohlantirish chiqadi: «Ko'rsatish» yoki «Chalalarning bo'shiga −».", go: ["journal"], gl: "Jurnal"},
      {ic: "star", t: "Ota-onaga xabar va fan shablonlari", s: "O'quvchi menyusidan (⋯) «Ota-onaga xabar»: bugungi baho va nimaga e'tibor berish kerakligi matn bo'lib tayyorlanadi; chorak tahlilida — chorak xabari. Nusxalaysiz yoki Telegram botingizga yuborasiz. «✎ Deskriptorlar»da 7 ta fan uchun tayyor shablon bor.", go: ["journal"], gl: "Jurnal"},
      {ic: "print", t: "Kriterial varaq: yangi chop etish va Telegram", s: "Formativ baholash varag'i qayta ishlandi: deskriptorlar ramkada, D0 va yig'indi ustunlar (D, U), sinf xulosasi, imzo joyi. «Chop etish / Telegram» tugmasi varaqni oldindan ko'rsatadi va haqiqiy PDF qilib Telegram botingizga yuboradi.", go: ["journal"], gl: "Jurnal"}]},
    {v: 227, d: "11-noyabr", items: [
      {ic: "print", t: "Bo'sh varaq: dizaynga mos shriftlar", s: "Har jadval dizayni o'z shrift to'plami bilan keladi: masalan «Daftar» va «Iliq» — Times uslubida, «Oq-qora» va «Ko'k» — Times sarlavha va Arial jadval, «Minimal» va «Katak» — Arial. Sozlamalar → «Shrift to'plami»dan qo'lda ham tanlash mumkin. Shriftlar dastur ichida: ekranda, chop etishda va PDF'da bir xil.", go: ["reports"], gl: "Hisobotlar"}]},
    {v: 226, d: "11-noyabr", items: [
      {ic: "print", t: "PDF va Telegram: jadval chiziqlari to'g'ri", s: "Bo'sh varaq va boshqa hisobotlar PDF'ida jadval chiziqlari endi ikki qavat bo'lib, oq tirqish bilan chiqmaydi; «Katak» dizaynidagi tik nuqtali chiziqlar va «Qalin» dizaynining tashqi ramkasi joyida. PDF ekrandagi va chop etilgan varaq bilan bir xil.", go: ["reports"], gl: "Hisobotlar"},
      {ic: "print", t: "Bo'sh varaq: tartibli shriftlar", s: "Varaqdagi hamma yozuv bitta shriftda (ekranda, chop etishda va PDF'da bir xil). Sarlavha va pastki yozuvlar «Shrift» sozlamasiga, jadval yozuvi qator balandligiga qarab bir tekis kattalashadi; eng mayda yozuv ham 6,5 pt dan kichik bo'lmaydi.", go: ["reports"], gl: "Hisobotlar"}]},
    {v: 224, d: "11-noyabr", items: [
      {ic: "star", t: "Ota-onalar eMaktab'i — «Kelajak soati» sinflarida", s: "«eMaktab'ga kirish» endi faqat «Kelajak soati» (ruscha «Час будущего») fani bor sinflar menyusida (⋯) chiqadi, shu sinfning boshqa fanlari jurnalida ham. Funksiyani yoqish joyi o'zgarmadi: Sozlamalar → Qo'shimcha funksiyalar → «eMaktab» guruhi."}]},
    {v: 223, d: "11-noyabr", items: [
      {ic: "star", t: "Ota-onalar eMaktab'i — o'zingiz yoqasiz", s: "Bu funksiya endi sukut bo'yicha o'chiq. Kerak bo'lsa: Sozlamalar → Qo'shimcha funksiyalar → «eMaktab» guruhi → «Ota-onalar eMaktab'i». Yoqilgach, sinf menyusida (⋯) «Ota-onalar» → «eMaktab'ga kirish» chiqadi.", go: ["settings", 6], gl: "Funksiyalar"}]},
    {v: 222, d: "11-noyabr", items: [
      {ic: "star", t: "Ota-onalar eMaktab'i", s: "Sinf menyusi (⋯) → «Ota-onalar» → «eMaktab'ga kirish»: ota-onaning eMaktab login va parolini jadvalga yozasiz, ilova uning nomidan kirib, sahifalarni ochib chiqadi. «Aylanib chiqish» hammasiga navbat bilan kiradi. Baho va boshqa ma'lumot olinmaydi; parol saqlanmaydi yoki PIN bilan shifrlanadi."}]},
    {v: 221, d: "11-noyabr", items: [
      {ic: "star", t: "Yo'qlamada «CH» — chet elda", s: "Kun sahifasida va «Darsni boshlash»da yangi «CH» (chet elda) tugmasi bor (klaviaturada C). Chet eldagi o'quvchi «kelmadi» deb sanalmaydi va davomat foizini tushirmaydi: o'sha kunlar uning hisobidan chiqariladi. Kunlik hisobot rasmida «Chet elda» deb ko'rinadi.", go: ["journal"], gl: "Jurnal"}]},
    {v: 220, d: "9-noyabr", items: [
      {ic: "star", t: "Kriterial (+/−) formativ baho", s: "Jurnal → Kun sahifasida yangi «Kriterial (+/−)» usuli: darsdagi ishning 5 ta va uy vazifasining 4 ta deskriptoriga «+» yoki «−» qo'yasiz. Baho = 1 + «+» lar soni (1–10) va jurnalga o'zi tushadi. Deskriptorlarni o'zgartirish va A4 varaq chop etish ham bor.", go: ["journal"], gl: "Jurnal"}]},
    {v: 219, d: "9-noyabr", items: [
      {ic: "star", t: "O'quvchi kartochkasida chorak tanlovi", s: "O'quvchi ismini bossangiz, «Umumiy» va «Ota-onaga xabar»da 1–4-chorak tugmalari chiqadi: o'rtacha baho, davomat, belgilar, summativ ballar va xabar tanlangan chorak bo'yicha.", go: ["journal"], gl: "Jurnal"}]},
    {v: 218, d: "8-noyabr", items: [
      {ic: "star", t: "Har chorak — alohida", s: "Summativ tahlilida chorak tanlanadi va faqat shu chorak ishlari ko'rinadi: yangi chorakda ish bo'lmasa, o'tgan chorak ishi ochilib qolmaydi. «Mavzu yozilmagan» eslatmasi va jurnaldagi «Bugungi dars» kartasi ham boshqa chorakka qaramaydi.", go: ["journal"], gl: "Jurnal"}]},
    {v: 217, d: "8-noyabr", items: [
      {ic: "print", t: "Hisobotlar: yangi chop etish varag'i", s: "Sinf hisoboti, Chorakka tayyorlik va Sinflarni solishtirish endi bitta A4 varaqda: taqsimot, davomat polosasi, imzo joylari va oq-qora printer rejimi bor.", go: ["reports"], gl: "Hisobotlar"},
      {ic: "bell", t: "Hisobotlarda belgilar tartibga keltirildi", s: "Ro'yxatdagi chalg'ituvchi raqamlar olib tashlandi, sinf tanlashda har sinf yonida xavf ostidagilar soni ko'rinadi. «Chorakka tayyorlik»da ish kiritilmagan sinf endi «tayyor» deb ko'rsatilmaydi, ismdoshlar alohida sanaladi.", go: ["reports"], gl: "Hisobotlar"}]},
    {v: 216, d: "8-noyabr", items: [
      {ic: "refresh", t: "Ikki oynada ishlash", s: "Jurnal ikki oynada ochiq bo'lsa, eskirgan oynadagi o'zgarish endi yo'qolmaydi — ikkala oynadagi baholar birlashtiriladi."},
      {ic: "star", t: "Zaxira paroli saqlanmaydi", s: "Telegram zaxirasini shifrlash paroli endi qurilmada ochiq holda turmaydi: undan yasalgan, o'qib bo'lmaydigan kalit saqlanadi.", go: ["settings", 5], gl: "Ma'lumotlar"}]},
    {v: 215, d: "8-noyabr", items: [
      {ic: "refresh", t: "Telefon va kompyuter birlashtiriladi", s: "Telegram zaxirasi orqali almashganda ikkala qurilmadagi baholar saqlanadi; bir katakka turli baho qo'yilgan bo'lsa, qaysi birini olishni o'zingiz tanlaysiz.", go: ["settings", 5], gl: "Ma'lumotlar"},
      {ic: "star", t: "Ilovani o'rnatish taklifi", s: "Brauzer ruxsat bersa, «Bugun» sahifasida jurnalni ilova sifatida o'rnatish taklif qilinadi — internetsiz ham ochiladi.", go: ["today"], gl: "Bugun"},
      {ic: "bug", t: "Ishonchliroq saqlash", s: "Ikki oynada ochilgan jurnal bir-birining ustidan yozmaydi, brauzer xotirasi to'lsa ham o'zgarish zaxira xotiraga darhol yoziladi, xatolar «Sozlamalar → Ma'lumotlar»da ko'rinadi.", go: ["settings", 5], gl: "Ma'lumotlar"}]},
    {v: 207, d: "8-noyabr", items: [
      {ic: "bug", t: "Chorak hisoboti belgisi", s: "Ta'tildagi «Yangi chorakka tayyorgarlik» ro'yxatida chorak hisoboti Telegram'ga yuborilgach ✓ qo'yiladi.", go: ["today"], gl: "Bugun"}]},
    {v: 206, d: "8-noyabr", items: [
      {ic: "bell", t: "Yangiliklar belgisi", s: "Dastur yangilanganda shu ro'yxat chiqadi, yangi versiya tayyor bo'lsa «Yangilash» taklif qilinadi."}]},
    {v: 205, d: "8-noyabr", items: [
      {ic: "star", t: "Loyiha ishi rasmiy mezonlar bilan", s: "Tayyor andozalar, 5 xil baholash usuli va taxminiy ball.", go: ["reports"], gl: "Hisobotlar"},
      {ic: "print", t: "Bo'sh varaq oynalari yopilib qolmaydi", s: "Hisobotlardagi oynalar endi o'z-o'zidan yopilmaydi.", go: ["reports"], gl: "Hisobotlar"}]},
    {v: 204, d: "8-noyabr", items: [
      {ic: "bug", t: "5 ta xato tuzatildi", s: "Kod tahlilida topilgan kamchiliklar tuzatildi."}]},
    {v: 203, d: "7-noyabr", items: [
      {ic: "timer", t: "Qo'shimcha funksiyalar", s: "Dars taymeri, navbatchi, BSB eslatmasi, kelmaganlarga xabar.", go: ["settings", 6], gl: "Sozlamalar → Funksiyalar"}]},
    {v: 202, d: "7-noyabr", items: [
      {ic: "btn", t: "Dizayn → Tugmalar", s: "Tugmalarni bitta kalit bilan yoqish va o'chirish.", go: ["settings", 3], gl: "Sozlamalar → Dizayn"}]},
    {v: 200, d: "6-noyabr", items: [
      {ic: "print", t: "Bo'sh varaq: aniq chop etish", s: "9 xil jadval, PDF va rangli Excel.", go: ["reports"], gl: "Hisobotlar"}]}];
  const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
  let hidBan = false, upd = null;

  function seen() {
    let v = null;
    try { v = localStorage.getItem(KEY); } catch (er) { return VER; }
    if (v === null) {
      // birinchi marta: yangi foydalanuvchiga ko'rsatilmaydi, eski foydalanuvchi oxirgi ikki versiyani ko'radi
      let old = false; try { old = !!localStorage.getItem("yoqlama_jurnal"); } catch (er) { /* */ }
      v = old ? VER - 2 : VER; try { localStorage.setItem(KEY, String(v)); } catch (er) { /* */ }
    }
    return +v || 0;
  }
  const unseen = () => seen() < VER;
  const fresh = () => NEWS.filter((g) => g.v > seen());
  function markSeen() { try { localStorage.setItem(KEY, String(VER)); } catch (er) { /* */ } }

  // 2) sahifa tepasidagi banner — render() / softRender() dan keyin
  function mount(m) {
    m.querySelector(".yng-ban")?.remove();
    if (hidBan || !unseen() || typeof S === "undefined" || S.page === "lesson") return;
    const f = fresh(), n = f.reduce((a, g) => a + g.items.length, 0);
    const b = document.createElement("div");
    b.className = "yng-ban"; b.setAttribute("role", "status");
    b.innerHTML = `<span class="yng-bi">${IC.spark}</span><div class="yng-tx"><b>Dastur yangilandi</b><small>${n} ta yangilik: ${e(f.flatMap((g) => g.items.map((x) => x.t)).slice(0, 2).join(", "))}${n > 2 ? " va boshqalar" : ""}</small></div>
      <button class="yng-b yng-pri" data-yng-open>Ko'rish</button><button class="yng-x" data-yng-hide aria-label="Yopish">${IC.x}</button>`;
    b.querySelector("[data-yng-open]").onclick = open;
    b.querySelector("[data-yng-hide]").onclick = () => { hidBan = true; b.remove(); };
    m.prepend(b);
  }

  // «Nimalar yangi» ro'yxati
  function group(g, old) {
    return `<div class="yng-vg${old ? " old" : ""}"><h5><span class="yng-ver">v${g.v}</span>${g.d}${!old && g === NEWS[0] ? " · yangi" : ""}</h5><div class="yng-lst">${g.items.map((x, i) =>
      `<div class="yng-it"><span class="yng-ic">${IC[x.ic] || IC.star}</span><div class="yng-tx"><b>${e(x.t)}</b><small>${e(x.s)}</small>${x.go && !old ? `<button class="yng-go" data-yng-go="${g.v}|${i}">Ochish: ${e(x.gl)} →</button>` : ""}</div></div>`).join("")}</div></div>`;
  }
  function open() {
    const from = seen(), nw = NEWS.filter((g) => g.v > from), list = nw.length ? nw : NEWS.slice(0, 1), rest = NEWS.filter((g) => !list.includes(g));
    markSeen(); hidBan = true;
    document.querySelector("#main .yng-ban")?.remove();
    if (typeof renderNav === "function") renderNav();
    document.querySelector(".yng-scrim")?.remove();
    const m = document.createElement("div");
    m.className = "yng-scrim";
    m.innerHTML = `<div class="yng-sheet" role="dialog" aria-modal="true" aria-label="Nimalar yangi"><div class="yng-grab"></div>
      <div class="yng-sh-h"><div class="yng-tx"><h4>Nimalar yangi</h4><small>${nw.length && from ? `v${from} dan keyin qo'shilganlar` : `Dastur versiyasi: v${VER}`}</small></div><button class="yng-x" data-yng-x aria-label="Yopish">${IC.x}</button></div>
      <div class="yng-sh-b">${list.map((g) => group(g)).join("")}${rest.length ? `<button class="yng-more" data-yng-more>Avvalgi yangiliklar</button>` : ""}</div>
      <div class="yng-sh-f"><button class="yng-b yng-pri" data-yng-x>Tushunarli</button></div></div>`;
    const close = () => { m.remove(); document.removeEventListener("keydown", esc, true); };
    const esc = (ev) => { if (ev.key === "Escape") { ev.stopPropagation(); close(); } };
    document.addEventListener("keydown", esc, true);
    m.addEventListener("click", (ev) => {
      if (ev.target === m || ev.target.closest("[data-yng-x]")) return close();
      const mo = ev.target.closest("[data-yng-more]");
      if (mo) { mo.outerHTML = rest.map((g) => group(g, true)).join(""); return; }
      const gb = ev.target.closest("[data-yng-go]");
      if (gb) {
        const [v, i] = gb.dataset.yngGo.split("|").map(Number), it = NEWS.find((g) => g.v === v).items[i];
        close();
        if (it.go[0] === "settings") S.sec = it.go[1];
        go(it.go[0]);
      }
    });
    document.body.append(m);
    m.querySelector(".yng-pri")?.focus({preventScroll: true});
  }

  // 1) yangi versiya tayyor
  function showUpdate() {
    if (document.querySelector(".yng-upd")) return;
    const b = document.createElement("div");
    b.className = "yng-upd"; b.setAttribute("role", "alert");
    b.innerHTML = `<span class="yng-spin">${IC.refresh}</span><div class="yng-tx"><b>Yangi versiya tayyor</b><small>Baholar va yo'qlama saqlanib qoladi</small></div>
      <button class="yng-b yng-gh" data-later>Keyinroq</button><button class="yng-b yng-pri" data-upd>Yangilash</button>`;
    b.querySelector("[data-later]").onclick = () => { b.remove(); upd = "later"; if (typeof toast === "function") toast("Keyingi ochilishda yangilanadi"); };
    b.querySelector("[data-upd]").onclick = () => location.reload();
    document.body.append(b);
  }
  function watch() {
    const sw = navigator.serviceWorker;
    if (!sw || !/^https?:$/.test(location.protocol)) return;
    // birinchi o'rnatishda (oldin boshqaruvchi yo'q) xabar chiqmaydi
    let had = !!sw.controller;
    sw.addEventListener("controllerchange", () => { if (had && upd !== "later") showUpdate(); had = true; });
    const check = () => sw.getRegistration().then((r) => r && r.update()).catch(() => {});
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  }
  watch();

  const dot = () => unseen() ? `<i class="yng-dot" title="Yangilik bor"></i>` : "";
  // Yordam: ko'rilmagan yangilik bo'lsa — avval «Nimalar yangi»
  const help = (fallback) => unseen() ? open() : fallback();
  const helpBtn = () => `<button class="btn btn-outline-secondary btn-sm" data-yng-help>✨ Nimalar yangi</button>`;
  return {VER, NEWS, mount, open, dot, help, helpBtn, unseen, showUpdate};
})();
