# Subnetting asoslari

Kompyuter tarmoqlari — 3-modul. IP manzillash

TarmoqAkademiya

---

# Ma'ruza rejasi

1. IPv4 manzil va ikkilik sanoq tizimi
2. Tarmoq va xost qismlari, subnet maska
3. Subnetlar va xostlar sonini hisoblash
4. Blok o'lchami usuli va yechilgan misollar
5. /30 ulanishlar, tipik xatolar, VLSM ga o'tish

---

# IPv4 manzil: 32 bit, 4 oktet

| Vazn | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
|---|---|---|---|---|---|---|---|---|
| 168 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 0 |
| 100 | 0 | 1 | 1 | 0 | 0 | 1 | 0 | 0 |

- `192.168.1.100` = `11000000.10101000.00000001.01100100`

---

# Tarmoq va xost qismlari

- **Tarmoq qismi** — qurilma qaysi tarmoqda joylashgan
- **Xost qismi** — tarmoq ichidagi aniq qurilma
- Router tarmoq qismiga qarab marshrut tanlaydi
- Chegarani manzilning o'zi emas, **subnet maska** ko'rsatadi

---

# Subnet maska va prefiks

```
255     .255     .255     .0
11111111.11111111.11111111.00000000
|<------ 24 ta bir ------>|<8 nol>|
Prefiks: /24   xost bitlari = 32 - 24 = 8
```

- 1 bitlar — tarmoq, 0 bitlar — xost; birlar doim ketma-ket
- `255.0.0.0` = /8, `255.255.0.0` = /16, `255.255.255.0` = /24

---

# Maskalar jadvali: /24 – /30

| Prefiks | Maska | Blok | Xostlar |
|---|---|---|---|
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /29 | 255.255.255.248 | 8 | 6 |
| /30 | 255.255.255.252 | 4 | 2 |

---

# Subnetting nima uchun kerak

- Broadcast trafigini kamaytiradi
- Bo'limlarni ajratib, xavfsizlikni oshiradi
- Boshqaruv va nosozliklarni aniqlashni osonlashtiradi
- Manzillardan oqilona foydalanish imkonini beradi
- Usul: xost qismidan bit "qarz olinadi"

---

# Subnetlar va xostlar soni

```
Subnetlar soni = 2^s     s = yangi prefiks - asl prefiks
Xostlar soni   = 2^h - 2 h = 32 - prefiks

/24: h = 8  -> 2^8 - 2 = 254 xost
/26: h = 6  -> 2^6 - 2 = 62 xost
/24 -> /26: s = 2 -> 2^2 = 4 subnet
```

- Ayiriladigan 2 manzil: tarmoq manzili va broadcast

---

# Muhim manzillar

- **Tarmoq manzili** — xost bitlari barchasi 0
- **Birinchi xost** — tarmoq manzili + 1
- **Broadcast** — xost bitlari barchasi 1
- **Oxirgi xost** — broadcast − 1
- Tarmoq manzili va broadcast qurilmaga **berilmaydi**

---

# Blok o'lchami usuli

1. Qiziqarli oktetni toping (maska 0 ham, 255 ham emas)
2. Blok o'lchami = 256 − maska qiymati
3. Subnetlar blokka karrali qiymatlarda boshlanadi
4. Manzildan oshmaydigan eng katta karrali — tarmoq
5. Keyingi karrali − 1 — broadcast

---

# Misol: 192.168.1.0/24 -> /26

```
s = 2 -> 4 subnet; h = 6 -> 62 xost; blok = 64
Tarmoq          Xostlar                Broadcast
192.168.1.0     .1   - .62             192.168.1.63
192.168.1.64    .65  - .126            192.168.1.127
192.168.1.128   .129 - .190            192.168.1.191
192.168.1.192   .193 - .254            192.168.1.255
```

---

# Misol: 172.16.37.200/20

```
Maska 255.255.240.0, qiziqarli oktet - 3-oktet
Blok = 256 - 240 = 16 -> 0, 16, 32, 48 ...
37 soni 32 va 48 orasida
Tarmoq:    172.16.32.0
Xostlar:   172.16.32.1 - 172.16.47.254 (4094 ta)
Broadcast: 172.16.47.255
```

---

# /30: nuqta-nuqta ulanishlar

```
R1 <---> R2   10.0.0.0/30  (255.255.255.252)
Tarmoq:    10.0.0.0
R1:        10.0.0.1
R2:        10.0.0.2
Broadcast: 10.0.0.3
```

- 2^2 − 2 = 2 xost — aynan ikki router uchun

---

# Ko'p uchraydigan xatolar

- Xostlarni 2^h deb sanash: /24 da 256 emas, **254**
- Formulada tarmoq bitlarini ishlatish
- Tarmoq yoki broadcast manzilini qurilmaga berish
- "Broadcast doim .255 bilan tugaydi" deb o'ylash
- Blok o'lchamini noto'g'ri oktetda qo'llash

---

# Xulosa va savollar

- Maska: 1 — tarmoq, 0 — xost; `255.255.255.0` = /24
- Subnetlar: 2^s, xostlar: 2^h − 2 (/24 da 254)
- Tarmoq manzili blok o'lchami (256 − maska) bilan topiladi
- Keyingi mavzu: **VLSM bilan rejalashtirish**
- Savol: /28 tarmoqda nechta xost bor?
