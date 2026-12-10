# Multimedia va platforma

## Video va kontent namunasi

Har bir dars uch qismdan iborat: YouTube rasmiy pleyeri orqali joylashtirilgan video dars, PDF nazariy material va 10 savollik test. 50 ta videodan 48 tasi o'zbek, 2 tasi ingliz tilida; birinchi ko'rishda video oldinga o'tkazilmaydi, to'liq ko'rilgani server tomonidan tekshiriladi. Nazariy material (4–5 bet) uch tilda tayyorlangan va faqat sayt ichidagi ko'ruvchida ochiladi.

**Namuna — 1-modul, 1-dars "Kompyuter tarmog'i nima?":**

1. Video: "Kompyuter tarmoqlari nima? | Sodda va vizual tushuntirish" (Bitta Mavzu, o'zbek tilida, taxminan 4,5 daqiqa).
2. Nazariy material: tarmoq tushunchasi, mijoz va server, switch va router vazifalari.
3. Test: 10 ta savol, variantlar aralashtiriladi; o'tish bali 60% (kamida 6 ta to'g'ri javob), shundan so'ng keyingi dars ochiladi.

Boshqa namunalar: "OSI modeli — 7 qavat to'liq tushuntirish" (Kiber Alifbo, 2-modul); "VLAN yaratish va switch sozlamalari" (TechStack Uz, 5-modul laboratoriyasi).

## Platforma tanlovi va asoslanishi

Kurs maxsus ishlab chiqilgan **TarmoqAkademiya** platformasida joylashtiriladi: Node.js asosidagi o'z LMS tizimi, o'rnatilgan SQLite bazasi, tashqi paketlarsiz; mahalliy serverda yoki istalgan VPS hostingda ishlaydi.

| Mezon | TarmoqAkademiya | Moodle | Google Classroom | MOOC (Stepik, Coursera) |
|---|---|---|---|---|
| Ketma-ket ochilish nazorati | To'liq, testga bog'langan | Sozlash orqali | Yo'q | Cheklangan |
| Video ko'rilganini tekshirish | Serverda, o'tkazib yuborishsiz | Plagin kerak | Yo'q | Qisman |
| 3 tilda kontent va interfeys | Ha | Sozlash talab etiladi | Faqat interfeys | Odatda bitta til |
| Xarajat | Faqat hosting | Server va ma'murlash | Bepul | Pullik bo'lishi mumkin |
| Ma'lumotlar egaligi | Muassasada | Muassasada | Tashqi kompaniyada | Tashqi kompaniyada |
| Moslashuvchanlik | Yuqori, kod nazoratda | O'rta | Past | Past |

Tanlov sabablari: mastery learning (video, material, test, keyingi darsning ochilishi) platformaning asosiy mexanizmi; video va test javoblari serverda tekshiriladi; sertifikat avtomatik beriladi va ochiq sahifada raqami bo'yicha tekshiriladi; o'qituvchi roli va admin paneli mavjud; parollar scrypt bilan xeshlanadi, sessiyalar HttpOnly cookie orqali yuritiladi, kirish urinishlari cheklanadi; mobil dizayn, kunduzgi va tungi rejim, glossariy va FAQ qulay muhit yaratadi.

## Texnik talablar

- **Foydalanuvchi:** zamonaviy brauzerli kompyuter yoki smartfon, barqaror Internet aloqasi.
- **Server:** Node.js 22 yoki yangiroq; mahalliy server yoki VPS; alohida ma'lumotlar bazasi serveri kerak emas (SQLite).
