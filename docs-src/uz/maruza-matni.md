# Subnetting asoslari

- **Fan:** Kompyuter tarmoqlari
- **Modul:** 3-modul. IP manzillash
- **Mavzu:** 3-mavzu. Subnetting asoslari
- **Soat:** 2 soat
- **Ma'ruza turi:** axborot-tahliliy ma'ruza, amaliy hisob-kitob misollari bilan

## Reja

1. IPv4 manzil tuzilishi va ikkilik sanoq tizimi (takrorlash).
2. IP manzilning tarmoq va xost qismlari.
3. Subnet maska va prefiks (CIDR) yozuvi.
4. Subnetting zarurati.
5. Subnetlar va xostlar sonini hisoblash.
6. Tarmoq, broadcast, birinchi va oxirgi xost manzillarini topish. Blok o'lchami usuli.
7. To'liq yechilgan misollar.
8. Nuqta-nuqta ulanishlar uchun /30 tarmoqlar.
9. Ko'p uchraydigan xatolar.
10. VLSM ga o'tish.

## O'quv maqsadlari

Ma'ruza yakunida talaba:

- IPv4 manzilni va subnet maskani o'nlik va ikkilik ko'rinishlar o'rtasida o'tkaza oladi;
- subnet maska IP manzilning qaysi qismi tarmoq, qaysi qismi xost ekanini qanday ko'rsatishini tushuntira oladi;
- maskani prefiks ko'rinishida yoza oladi va aksincha (masalan, `255.255.255.0` = `/24`);
- subnetlar sonini `2^s` va foydalaniladigan xostlar sonini `2^h − 2` formulalari bilan hisoblay oladi;
- berilgan manzil uchun tarmoq manzili, broadcast manzili, birinchi va oxirgi xostni AND amali hamda blok o'lchami usuli bilan topa oladi;
- talab qilingan xostlar yoki subnetlar soniga mos eng tejamkor prefiksni tanlay oladi;
- subnetting bo'yicha tipik xatolarni aniqlay oladi va ularning oldini oladi.

## Tayanch iboralar

- **IPv4 manzil** — tarmoqdagi interfeysni aniqlovchi 32 bitli mantiqiy manzil; to'rt oktetdan iborat bo'lib, nuqtali o'nlik ko'rinishda yoziladi.
- **Oktet** — 8 bitdan iborat guruh; qiymati 0 dan 255 gacha.
- **Tarmoq qismi** — IP manzilning qurilma qaysi tarmoqqa tegishli ekanini bildiruvchi chap qismi.
- **Xost qismi** — IP manzilning tarmoq ichidagi aniq qurilmani (interfeysni) bildiruvchi o'ng qismi.
- **Subnet maska** — 32 bitli son; undagi 1 bitlar tarmoq qismini, 0 bitlar xost qismini belgilaydi.
- **Prefiks (CIDR yozuvi)** — maskadagi birlar soni, `/n` ko'rinishida yoziladi.
- **Subnetting** — bitta tarmoqni xost qismidan bit "qarz olish" yo'li bilan bir nechta kichik tarmoqlarga bo'lish.
- **Subnet** — subnetting natijasida hosil bo'lgan kichik tarmoq.
- **Tarmoq manzili** — xost bitlari barchasi 0 bo'lgan manzil; tarmoqning o'zini bildiradi va qurilmaga berilmaydi.
- **Broadcast manzili** — xost bitlari barchasi 1 bo'lgan manzil; tarmoqdagi barcha qurilmalarga yuborish uchun ishlatiladi va qurilmaga berilmaydi.
- **Foydalaniladigan xostlar** — tarmoq manzili va broadcast manzili orasidagi, qurilmalarga beriladigan manzillar.
- **Blok o'lchami (sehrli son)** — bitta subnetdagi manzillar soni; qiziqarli oktet uchun `256 − maska qiymati`.
- **Qiziqarli oktet** — maska qiymati 0 ham, 255 ham bo'lmagan oktet; subnet chegarasi shu oktetdan o'tadi.
- **VLSM** — o'zgaruvchan uzunlikdagi maskalar; bitta manzil maydonida har xil o'lchamdagi subnetlardan foydalanish.

## 1. IPv4 manzil tuzilishi va ikkilik sanoq tizimi

IPv4 manzil 32 bitdan iborat bo'lib, inson o'qishi uchun qulay bo'lishi uchun to'rtta 8 bitli guruhga — oktetlarga ajratiladi va har bir oktet o'nlik son sifatida yoziladi. Masalan, `192.168.1.100` manzili kompyuter uchun aslida 32 ta noldan va birdan iborat ketma-ketlikdir.

Bitta oktet ichidagi bitlarning o'rin qiymatlari (vaznlari) chapdan o'ngga quyidagicha:

| Bit o'rni | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|---|---|---|
| Vazn | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |

O'nlik sonni ikkilikka o'tkazish uchun chapdan boshlab har bir vaznni sonning qolgan qismidan ayirib boramiz: vazn sig'sa — bit 1, sig'masa — bit 0. Masalan, 168 = 128 + 32 + 8, demak `10101000`. Teskari o'tkazishda esa 1 turgan o'rinlarning vaznlari qo'shiladi.

```
192.168.1.100 ning ikkilik ko'rinishi:
192 = 128 + 64           -> 11000000
168 = 128 + 32 + 8       -> 10101000
1   = 1                  -> 00000001
100 = 64 + 32 + 4        -> 01100100
Natija: 11000000.10101000.00000001.01100100
```

Subnettingni o'zlashtirish uchun ikkilik sanoq tizimini erkin qo'llash zarur, chunki tarmoq va xost qismlari orasidagi chegara oktet chegarasiga to'g'ri kelmasligi mumkin — u oktetning ichidan o'tishi mumkin.

## 2. Tarmoq va xost qismlari

Har bir IPv4 manzil mantiqan ikki qismga bo'linadi. **Tarmoq qismi** qurilma qaysi tarmoqda joylashganini ko'rsatadi: bir tarmoqdagi barcha qurilmalarda bu qism bir xil bo'ladi. **Xost qismi** esa shu tarmoq ichidagi aniq qurilmani ajratib turadi va har bir qurilmada noyob bo'lishi kerak.

Bu bo'linish marshrutlashning asosidir. Router har bir alohida qurilmaning manzilini emas, balki tarmoqlarning manzillarini biladi. Paket kelganda router uning qabul qiluvchi manzilidan tarmoq qismini ajratib oladi va marshrutlash jadvalidan mos yozuvni qidiradi. Xuddi shu tarzda kompyuter ham paketni to'g'ridan-to'g'ri qabul qiluvchiga yuborishi (u bir tarmoqda bo'lsa) yoki shlyuzga (default gateway) yuborishi kerakligini tarmoq qismlarini solishtirib aniqlaydi.

Klassli manzillashda chegara manzilning birinchi oktetiga qarab qat'iy belgilangan edi: A sinfida 8 bit, B sinfida 16 bit, C sinfida 24 bit tarmoq qismi edi. Biroq manzilning o'zidan chegara qayerdan o'tishini bilib bo'lmaydi — zamonaviy klassiz manzillashda (CIDR, RFC 4632) bu chegarani faqat **subnet maska** ko'rsatadi.

## 3. Subnet maska va prefiks yozuvi

### 3.1. Maska tushunchasi

Subnet maska ham 32 bitli son bo'lib, IP manzil bilan bitma-bit taqqoslanadi. Maskada 1 turgan o'rinlar manzilning tarmoq qismiga, 0 turgan o'rinlar xost qismiga tegishli. Maskaning muhim xususiyati — **birlar doim chapda, nollar o'ngda ketma-ket joylashadi**; birlar va nollar aralashib kelishi mumkin emas.

```
Maska:  255     .255     .255     .0
        11111111.11111111.11111111.00000000
        |<-------- 24 ta bir ------>|<8 nol>|
Prefiks: /24   tarmoq bitlari = 24, xost bitlari = 32 - 24 = 8
```

Shu sababli maskaning bitta oktetida faqat to'qqizta qiymat bo'lishi mumkin: 0, 128, 192, 224, 240, 248, 252, 254, 255. Masalan, `255.255.255.100` maska bo'la olmaydi, chunki 100 ning ikkilik ko'rinishi `01100100` — birlar ketma-ket emas.

### 3.2. Prefiks (CIDR) yozuvi

Maskani to'liq yozish o'rniga undagi birlar sonini `/` belgisidan keyin ko'rsatish qabul qilingan. Bu **prefiks** yoki CIDR yozuvi deyiladi: `255.0.0.0` = `/8`, `255.255.0.0` = `/16`, `255.255.255.0` = `/24`. Prefiks ma'lum bo'lsa, xost bitlari soni doim `32 − prefiks` ga teng. Shuni alohida ta'kidlash kerakki, `32 − prefiks` xostlar sonini emas, faqat **xost bitlari sonini** beradi.

### 3.3. /24 dan /30 gacha bo'lgan maskalar jadvali

Amaliyotda eng ko'p qo'llaniladigan maskalar to'rtinchi oktetda subnet hosil qiladi. Quyidagi jadvalni yod olish tavsiya etiladi:

| Prefiks | Maska | 4-oktet (ikkilik) | Xost bitlari | Blok o'lchami | Foydalaniladigan xostlar | /24 ichida subnetlar |
|---|---|---|---|---|---|---|
| /24 | 255.255.255.0 | 00000000 | 8 | 256 | 254 | 1 |
| /25 | 255.255.255.128 | 10000000 | 7 | 128 | 126 | 2 |
| /26 | 255.255.255.192 | 11000000 | 6 | 64 | 62 | 4 |
| /27 | 255.255.255.224 | 11100000 | 5 | 32 | 30 | 8 |
| /28 | 255.255.255.240 | 11110000 | 4 | 16 | 14 | 16 |
| /29 | 255.255.255.248 | 11111000 | 3 | 8 | 6 | 32 |
| /30 | 255.255.255.252 | 11111100 | 2 | 4 | 2 | 64 |

Jadvaldan muhim qonuniyat ko'rinadi: prefiks 1 ga ortganda bitta subnetdagi manzillar soni ikki baravar kamayadi, subnetlar soni esa ikki baravar ko'payadi. Xuddi shu mantiq uchinchi va ikkinchi oktetlarda ham ishlaydi: masalan, `/20` maskasi `255.255.240.0` ga, `/17` maskasi `255.255.128.0` ga teng.

## 4. Subnetting nima uchun kerak

Faraz qilaylik, tashkilotga bitta `/24` tarmoq ajratilgan va unga 200 ta qurilma ulangan. Barcha qurilmalar bitta broadcast domenida bo'ladi. Bunday yondashuvning bir nechta kamchiligi bor.

1. **Broadcast trafigi.** ARP so'rovlari, DHCP xabarlari va boshqa broadcast paketlar tarmoqdagi har bir qurilmaga yetib boradi. Qurilmalar ko'payishi bilan bu trafik kanal va qurilmalar resursini band qiladi.
2. **Xavfsizlik.** Buxgalteriya, o'quv xonalari va serverlar bir tarmoqda bo'lsa, ular orasidagi trafikni boshqarish qiyin. Alohida subnetlar orasidagi trafik router orqali o'tadi va unda kirish ro'yxatlari (ACL) bilan nazorat qilinadi.
3. **Boshqaruv va nosozliklarni aniqlash.** Har bir bo'lim yoki qavat o'z subnetiga ega bo'lsa, manzilning o'zidan qurilma qayerda joylashganini bilish oson bo'ladi.
4. **Manzillardan oqilona foydalanish.** Ikki router orasidagi ulanishga butun `/24` tarmoqni berish 252 ta manzilni behuda sarflash demakdir; bunday ulanish uchun `/30` yetarli.

Subnetting xost qismidan bir nechta bitni "qarz olib", ularni tarmoq qismiga qo'shish orqali amalga oshiriladi. Qarz olingan bitlar **subnet bitlari** deyiladi. Natijada prefiks uzayadi, har bir subnet kichrayadi, subnetlar soni esa ko'payadi.

## 5. Subnetlar va xostlar sonini hisoblash

### 5.1. Subnetlar soni

Agar asl tarmoqdan `s` ta bit qarz olinsa, hosil bo'ladigan subnetlar soni:

```
Subnetlar soni = 2^s
s = yangi prefiks - asl prefiks
```

Masalan, `/24` dan `/26` ga o'tilganda `s = 26 − 24 = 2` bo'ladi va `2^2 = 4` ta subnet hosil bo'ladi.

> **Eslatma:** RFC 950 da dastlab barcha bitlari 0 bo'lgan ("nolinchi") va barcha bitlari 1 bo'lgan subnetlardan foydalanish tavsiya etilmagan va subnetlar soni `2^s − 2` deb hisoblangan. Zamonaviy qurilmalar va CIDR (RFC 4632) bu cheklovni olib tashlagan; Cisco qurilmalarida `ip subnet-zero` sukut bo'yicha yoqilgan. Shuning uchun ushbu kursda subnetlar soni `2^s` deb olinadi.

### 5.2. Xostlar soni

Xost qismida `h` ta bit bo'lsa, subnetda jami `2^h` ta manzil bo'ladi. Ulardan ikkitasi qurilmalarga berilmaydi: tarmoq manzili (xost bitlari barchasi 0) va broadcast manzili (xost bitlari barchasi 1). Demak:

```
Foydalaniladigan xostlar soni = 2^h - 2
h = 32 - prefiks
```

| Prefiks | h | 2^h | 2^h − 2 |
|---|---|---|---|
| /24 | 8 | 256 | 254 |
| /26 | 6 | 64 | 62 |
| /20 | 12 | 4096 | 4094 |
| /17 | 15 | 32768 | 32766 |

Shunday qilib, `/24` tarmoqda **254 ta** qurilmaga manzil berish mumkin — 256 ham, 255 ham emas. Formulada **xost bitlari** ishlatilishini yodda tutish kerak; `2^(tarmoq bitlari)` xostlar sonini bermaydi.

### 5.3. Talabga ko'ra prefiks tanlash

Amaliyotda masala ko'pincha teskari qo'yiladi: "har bir subnetda kamida N ta xost bo'lishi kerak" yoki "kamida M ta subnet kerak". Bunda quyidagicha ish tutiladi:

- N ta xost uchun `2^h − 2 ≥ N` shartini qanoatlantiruvchi eng kichik `h` topiladi, prefiks `32 − h` bo'ladi. Masalan, 50 ta xost uchun `h = 6` (62 xost), prefiks `/26`; 20 ta xost uchun `h = 5` (30 xost), prefiks `/27`.
- M ta subnet uchun `2^s ≥ M` shartini qanoatlantiruvchi eng kichik `s` topiladi va asl prefiksga qo'shiladi. Masalan, `/24` dan kamida 6 ta subnet kerak bo'lsa, `s = 3` (8 subnet), prefiks `/27`.

## 6. Tarmoq, broadcast, birinchi va oxirgi xost manzillari

### 6.1. Mantiqiy AND amali

Qurilma yoki router manzil qaysi tarmoqqa tegishli ekanini IP manzil va maska ustida bitma-bit **AND** amalini bajarib aniqlaydi: `1 AND 1 = 1`, qolgan barcha holatlarda natija 0. Maskadagi 1 lar tarmoq bitlarini o'zgarishsiz o'tkazadi, 0 lar esa xost bitlarini nolga aylantiradi. Natijada tarmoq manzili hosil bo'ladi.

Tarmoq manzili topilgach, qolgan manzillar quyidagicha aniqlanadi:

- **Birinchi xost** = tarmoq manzili + 1;
- **Broadcast** = tarmoq manzilidagi barcha xost bitlarini 1 ga aylantirish natijasi;
- **Oxirgi xost** = broadcast − 1.

### 6.2. Blok o'lchami (sehrli son) usuli

AND amali ishonchli, ammo ikkilik o'tkazishlarni talab qiladi. Tezroq usul — **blok o'lchami** usuli. Uning bosqichlari:

1. Qiziqarli oktetni aniqlang — maska qiymati 0 ham, 255 ham bo'lmagan oktet.
2. Blok o'lchamini hisoblang: `256 − maska qiymati`.
3. Shu oktetda subnetlar 0 dan boshlab blok o'lchamiga karrali qiymatlarda boshlanadi.
4. Manzilning qiziqarli oktetidagi qiymatidan oshmaydigan eng katta karrali — tarmoq manzili.
5. Keyingi karrali qiymatdan 1 ayirilsa, broadcast manzili hosil bo'ladi; qiziqarli oktetdan o'ngdagi barcha oktetlar broadcastda 255 ga teng bo'ladi.

Masalan, `/26` uchun maska `255.255.255.192`, blok o'lchami `256 − 192 = 64`. Subnetlar to'rtinchi oktetda 0, 64, 128, 192 qiymatlaridan boshlanadi. `192.168.1.100` manzili 64 va 128 orasida joylashgani uchun uning tarmog'i `192.168.1.64`, broadcast manzili esa `192.168.1.127`.

## 7. To'liq yechilgan misollar

### 7.1. 1-misol: 192.168.1.0/24 tarmog'ini /26 subnetlarga bo'lish

**Shart.** Tashkilotga `192.168.1.0/24` tarmog'i ajratilgan. Uni to'rtta bo'lim uchun teng to'rt qismga bo'ling, har bir subnet uchun tarmoq manzili, xostlar oralig'i va broadcast manzilini toping.

```
Asl prefiks: /24, kerak: 4 subnet -> 2^s >= 4 -> s = 2
Yangi prefiks: /24 + 2 = /26, maska 255.255.255.192
Xost bitlari: h = 32 - 26 = 6 -> 2^6 - 2 = 62 xost
Blok o'lchami: 256 - 192 = 64

Subnet  Tarmoq          Birinchi xost   Oxirgi xost     Broadcast
1       192.168.1.0     192.168.1.1     192.168.1.62    192.168.1.63
2       192.168.1.64    192.168.1.65    192.168.1.126   192.168.1.127
3       192.168.1.128   192.168.1.129   192.168.1.190   192.168.1.191
4       192.168.1.192   192.168.1.193   192.168.1.254   192.168.1.255
```

Tekshiruv: 4 ta subnet × 64 manzil = 256 manzil, ya'ni asl `/24` tarmoq to'liq va ortiqcha bo'shliqsiz taqsimlangan. Har bir subnetda 62 ta qurilmaga manzil berish mumkin.

### 7.2. 2-misol: 172.16.0.0/16 tarmog'ini /20 subnetlarga bo'lish

**Shart.** `172.16.0.0/16` tarmog'i `/20` subnetlarga bo'linadi. Subnetlar va xostlar sonini toping, birinchi, ikkinchi va oxirgi subnetni yozing. So'ngra `172.16.37.200` manzili qaysi subnetga tegishli ekanini aniqlang.

```
s = 20 - 16 = 4  -> 2^4 = 16 subnet
h = 32 - 20 = 12 -> 2^12 - 2 = 4096 - 2 = 4094 xost
Maska: 255.255.240.0 (qiziqarli oktet - 3-oktet)
Blok o'lchami: 256 - 240 = 16 (3-oktetda)

1-subnet:  172.16.0.0    xostlar 172.16.0.1 - 172.16.15.254    broadcast 172.16.15.255
2-subnet:  172.16.16.0   xostlar 172.16.16.1 - 172.16.31.254   broadcast 172.16.31.255
...
16-subnet: 172.16.240.0  xostlar 172.16.240.1 - 172.16.255.254 broadcast 172.16.255.255
```

Endi `172.16.37.200/20` manzilini tahlil qilamiz. Qiziqarli oktet — uchinchi oktet, uning qiymati 37.

```
3-oktet: 37  = 00100101
Maska:   240 = 11110000
AND:           00100000 = 32

Blok usuli bilan: 16 ga karrali qiymatlar 0, 16, 32, 48 ... -> 37 soni 32 va 48 orasida
Tarmoq manzili: 172.16.32.0
Broadcast:      172.16.47.255   (48 - 1 = 47, 4-oktet 255)
Xostlar:        172.16.32.1 - 172.16.47.254
```

Bu misol muhim xulosani ko'rsatadi: qiziqarli oktet uchinchi oktet bo'lganda broadcast manzilining to'rtinchi okteti 255 ga teng bo'ladi, ammo bu manzil `.255` bilan tugagani uchun emas, balki xost bitlari barchasi 1 bo'lgani uchun broadcast hisoblanadi. Masalan, `172.16.40.255` shu subnetda oddiy xost manzili bo'lib, uni qurilmaga berish mumkin.

### 7.3. 3-misol: 10.0.0.0/8 tarmog'idan kamida 500 ta subnet hosil qilish

**Shart.** Yirik provayder `10.0.0.0/8` xususiy manzil maydonini kamida 500 ta filial uchun teng subnetlarga bo'lmoqchi. Prefiksni, xostlar sonini toping va `10.45.200.17` manzilining tarmog'ini aniqlang.

```
2^s >= 500 -> 2^8 = 256 (yetmaydi), 2^9 = 512 -> s = 9
Yangi prefiks: /8 + 9 = /17, maska 255.255.128.0
h = 32 - 17 = 15 -> 2^15 - 2 = 32768 - 2 = 32766 xost
Blok o'lchami: 256 - 128 = 128 (3-oktetda)
Subnetlar: 10.0.0.0, 10.0.128.0, 10.1.0.0, 10.1.128.0, ... , 10.255.128.0

10.45.200.17: 3-oktet 200, karralilar 0 va 128 -> 200 >= 128
Tarmoq: 10.45.128.0/17   Broadcast: 10.45.255.255
Xostlar: 10.45.128.1 - 10.45.255.254
```

Bu yerda subnet bitlari ikkinchi oktetning barcha 8 bitini va uchinchi oktetning bitta bitini egallaydi. Shuning uchun har bir ikkinchi oktet qiymatiga ikkitadan subnet to'g'ri keladi: biri uchinchi oktet 0 dan, ikkinchisi 128 dan boshlanadi. Jami `256 × 2 = 512` ta subnet — bu `2^9` ga mos keladi.

## 8. Nuqta-nuqta ulanishlar uchun /30 tarmoqlar

Ikki router o'rtasidagi ketma-ket (serial) yoki Ethernet ulanishda faqat ikkita interfeys bor. Bunday ulanishga katta tarmoq berish manzillarni isrof qilishdir. `/30` prefiksida `h = 2`, ya'ni `2^2 − 2 = 2` ta foydalaniladigan xost — aynan ikki router uchun.

```
Ulanish: R1 <---> R2,  tarmoq 10.0.0.0/30 (maska 255.255.255.252)
Tarmoq manzili: 10.0.0.0
R1:             10.0.0.1
R2:             10.0.0.2
Broadcast:      10.0.0.3
Keyingi ulanish: 10.0.0.4/30 (R2 <---> R3: .5 va .6, broadcast .7)
```

Bitta `/24` tarmoqdan 64 ta shunday `/30` ulanish hosil qilish mumkin.

> **Eslatma:** RFC 3021 nuqta-nuqta ulanishlarda tarmoq va broadcast manzili ajratilmaydigan `/31` prefiksini ham ruxsat etadi. Biroq bu maxsus holat bo'lib, ushbu mavzuda standart yondashuv sifatida `/30` o'rganiladi.

## 9. Ko'p uchraydigan xatolar

1. **Xostlar sonini 2^h deb hisoblash.** `/24` da 256 ta manzil bor, ammo foydalaniladigan xostlar 254 ta. Tarmoq va broadcast manzillarini ayirish unutilmasligi kerak.
2. **Formulada tarmoq bitlarini ishlatish.** Xostlar soni `2^(xost bitlari) − 2` formulasi bilan topiladi; `2^(tarmoq bitlari)` yoki `32 − prefiks` xostlar sonini bermaydi.
3. **Tarmoq yoki broadcast manzilini qurilmaga berish.** Masalan, 1-misoldagi `192.168.1.64` yoki `192.168.1.127` manzillarini kompyuterga berish xato — ular `/26` subnetning tarmoq va broadcast manzillari.
4. **"Broadcast doim .255 bilan tugaydi" degan noto'g'ri tasavvur.** `/26` da `192.168.1.63` broadcast, `/20` da esa `172.16.40.255` oddiy xost manzili bo'lishi mumkin.
5. **Blok o'lchamini noto'g'ri oktetda qo'llash.** `/20` uchun blok o'lchami 16 uchinchi oktetga tegishli; uni to'rtinchi oktetga qo'llash noto'g'ri natija beradi.
6. **Noto'g'ri maska qiymati.** `255.255.255.100` yoki `255.255.0.255` kabi maskalar mavjud emas, chunki birlar ketma-ket joylashmagan.
7. **Xost bitlarini oktet bo'yicha sanash.** Xost bitlari soni doim `32 − prefiks`; `/26` da u 6 ga teng, 8 ga emas.
8. **Subnetlar va xostlarni almashtirib yuborish.** Prefiks uzaygan sari subnetlar soni oshadi, har bir subnetdagi xostlar soni esa kamayadi. Talab qilingan xostlar soniga yetmaydigan prefiksni tanlash eng ko'p uchraydigan rejalashtirish xatosidir.

## 10. VLSM ga o'tish

Ushbu ma'ruzada ko'rib chiqilgan barcha misollarda bitta tarmoq **bir xil o'lchamdagi** subnetlarga bo'lindi. Bunday yondashuv FLSM (qat'iy uzunlikdagi maska) deyiladi. Ammo real tarmoqlarda bo'limlar o'lchami har xil: bir bo'limda 100 ta, boshqasida 20 ta qurilma bo'lishi, routerlar orasidagi ulanishlarda esa atigi 2 ta manzil kerak bo'lishi mumkin. Barcha subnetlarga bir xil maska berish manzillarni isrof qiladi.

Bu muammo keyingi mavzuda — **VLSM bilan rejalashtirish** mavzusida hal qilinadi. VLSM da subnet yana kichikroq subnetlarga bo'linadi va har bir segmentga uning ehtiyojiga mos prefiks beriladi. VLSM ning barcha hisob-kitoblari ushbu ma'ruzada o'rganilgan formulalar va blok o'lchami usuliga tayanadi.

## Xulosa

Subnet maska IP manzilning qaysi qismi tarmoq, qaysi qismi xost ekanini ko'rsatadi: maskadagi 1 bitlar tarmoq qismini, 0 bitlar xost qismini belgilaydi. Maska qisqacha prefiks bilan yoziladi: `255.255.255.0` = `/24`, xost bitlari soni esa `32 − prefiks` ga teng.

Subnetting xost qismidan bit qarz olish orqali bitta tarmoqni bir nechta kichik tarmoqlarga bo'ladi. `s` ta bit qarz olinganda `2^s` ta subnet hosil bo'ladi, `h` ta xost biti qolganda har bir subnetda `2^h − 2` ta foydalaniladigan xost bo'ladi. Shu sababli `/24` tarmoqda 254 ta qurilmaga manzil berish mumkin. Qurilmalarga tarmoq manzili (xost bitlari barchasi 0) va broadcast manzili (xost bitlari barchasi 1) berilmaydi.

Manzil tegishli bo'lgan subnetni AND amali yoki blok o'lchami (`256 − maska qiymati`) usuli yordamida topish mumkin. Nuqta-nuqta ulanishlar uchun `/30` prefiksi qo'llaniladi. Ushbu ma'ruzada olingan ko'nikmalar keyingi mavzu — VLSM bilan manzillarni rejalashtirish uchun asos bo'lib xizmat qiladi.

## Nazorat savollari

1. Subnet maska nimani ko'rsatadi va nima uchun undagi birlar ketma-ket joylashishi shart?
2. `255.255.255.224` maskasini ikkilik ko'rinishga o'tkazing va prefiks ko'rinishida yozing.
3. Nima uchun foydalaniladigan xostlar soni `2^h − 2` formulasi bilan hisoblanadi? Ayirilgan ikki manzil nima?
4. `/24` tarmoqda nechta qurilmaga manzil berish mumkin? Javobni hisob-kitob bilan asoslang.
5. `/28` tarmoqning blok o'lchami va foydalaniladigan xostlar soni qancha?
6. `192.168.10.0/24` tarmog'idan 8 ta teng subnet hosil qilish uchun qaysi prefiks kerak? Har bir subnetda nechta xost bo'ladi?
7. `172.16.5.130/25` manzili uchun tarmoq manzili, broadcast manzili va xostlar oralig'ini toping.
8. Nima uchun ikki router orasidagi ulanish uchun `/30` prefiksi tanlanadi?
9. `10.20.70.5/18` manzilining tarmoq manzilini blok o'lchami usulida toping.
10. FLSM va VLSM o'rtasidagi asosiy farq nimada?

## Mustaqil ish uchun topshiriqlar

1. `192.168.50.0/24` tarmog'ini `/27` subnetlarga bo'ling. Barcha subnetlar uchun tarmoq manzili, birinchi va oxirgi xost hamda broadcast manzillarini jadval ko'rinishida yozing.
2. Quyidagi manzillarning har biri uchun tarmoq manzili, broadcast manzili va foydalaniladigan xostlar sonini AND amali va blok o'lchami usulida alohida hisoblang hamda natijalarni solishtiring: `10.10.10.200/29`, `172.20.99.14/21`, `192.168.7.77/28`.
3. Tashkilotda olti bo'lim bor, eng katta bo'limda 28 ta qurilma. `192.168.100.0/24` tarmog'idan barcha bo'limlar uchun bir xil o'lchamli subnetlar rejasini tuzing. Qancha manzil zaxirada qolishini va qaysi bo'limlarda manzillar isrof bo'lishini tahlil qiling.
4. To'rtta router ketma-ket ulangan (R1–R2–R3–R4). `10.0.0.0/24` tarmog'idan routerlar orasidagi uchta ulanish uchun `/30` subnetlarni ajrating va har bir interfeysga manzil bering.

## Foydalanilgan adabiyotlar

1. Tanenbaum A.S., Wetherall D.J. Computer Networks. — Pearson.
2. Kurose J.F., Ross K.W. Computer Networking: A Top-Down Approach. — Pearson.
3. Odom W. CCNA 200-301 Official Cert Guide. — Cisco Press.
4. Олифер В.Г., Олифер Н.А. Компьютерные сети. Принципы, технологии, протоколы. — Питер.
5. RFC 950. Internet Standard Subnetting Procedure.
6. RFC 4632. Classless Inter-domain Routing (CIDR): The Internet Address Assignment and Aggregation Plan.
7. RFC 3021. Using 31-Bit Prefixes on IPv4 Point-to-Point Links.
8. Cisco Networking Academy. CCNA: Introduction to Networks — o'quv materiallari.
