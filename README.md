# TarmoqAkademiya — “Kompyuter tarmoqlari” ta'lim platformasi

Video darslar, har darsdan keyin 10 savollik test (o'tish bali 60%), ketma-ket ochiladigan darslar va kurs oxirida tekshiriladigan sertifikat.

## Talablar

- **Node.js 22.13 yoki undan yangi** (tavsiya: 24). Boshqa hech narsa o'rnatish shart emas — `npm install` kerak emas.
  Ma'lumotlar bazasi Node.js'ning ichki SQLite modulidan foydalanadi.

## Ishga tushirish

```bash
npm start
```

Brauzerda oching: http://localhost:3000

Birinchi ishga tushganda konsolda **o'qituvchi kodi** chiqadi. O'qituvchi ro'yxatdan o'tayotganda “Men o'qituvchiman” bo'limiga shu kodni yozadi. Kod `data/config.json` faylida saqlanadi.

## Rollar

| Rol | Imkoniyatlar |
|---|---|
| Talaba | Videolarni ketma-ket ko'radi, testlarni ishlaydi, kurs oxirida sertifikat oladi |
| O'qituvchi | Har bir darsga video yuklaydi/almashtiradi/o'chiradi, barcha darslarni qulfsiz ko'radi, “Talabalar” jadvalida natijalarni kuzatadi |

## Qoidalar (serverda tekshiriladi)

1. Dars faqat oldingi dars testidan **kamida 60%** olingandan keyin ochiladi.
2. Test video oxirigacha ko'rilgandan keyin ochiladi. Server video boshlangan vaqtni yozib oladi va kamida video davomiyligining yarmi o'tmaguncha (pleyer tezligi 2x bilan cheklangan) “ko'rildi” deb belgilamaydi.
3. Test savollari va to'g'ri javoblar faqat serverda saqlanadi (`course-data.js`). Brauzerga variantlar aralashtirilgan holda, javobsiz yuboriladi. Test topshirilmasa to'g'ri javoblar ko'rsatilmaydi.
4. 36 ta darsning hammasi topshirilgach sertifikat beriladi. Har bir sertifikatni `/verify/<raqam>` sahifasida istalgan kishi tekshira oladi.

## Fayllar

```
server.js        — HTTP server va API
course-data.js   — modullar, darslar va 180 ta test savoli (tahrirlash mumkin)
public/          — sayt sahifalari (index.html, verify.html)
data/            — avtomatik yaratiladi: tarmoqakademiya.db, videos/, config.json
```

**Zaxira nusxa:** `data/` papkasini nusxalash kifoya — unda barcha foydalanuvchilar, natijalar, sertifikatlar va videolar bor.

## Sozlamalar (muhit o'zgaruvchilari)

| O'zgaruvchi | Ma'nosi | Standart |
|---|---|---|
| `PORT` | Server porti | `3000` |
| `HOST` | Tinglanadigan manzil | `0.0.0.0` |
| `DATA_DIR` | Ma'lumotlar papkasi | `./data` |
| `TEACHER_CODE` | O'qituvchi kodi (config.json o'rniga) | avtomatik |
| `SECURE_COOKIES` | HTTPS ortida ishlaganda `1` qiling | o'chiq |

## Internetga chiqarish

Server HTTP da ishlaydi. Internetga chiqarishda uni HTTPS beradigan teskari proksi (masalan, Nginx yoki Caddy) ortiga qo'ying va `SECURE_COOKIES=1` bilan ishga tushiring. Katta videolar uchun proksida yuklash hajmi chegarasini oshiring (Nginx: `client_max_body_size 4g;`).
