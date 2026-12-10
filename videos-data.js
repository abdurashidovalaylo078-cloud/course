'use strict';
/*
 * Har bir dars uchun standart YouTube video (dars kaliti: "modul-dars", 0 dan boshlanadi).
 * Videolar YouTube orqali o'z sahifasida ijro etiladi (rasmiy "embed" pleyeri), saytga ko'chirilmaydi.
 * dur — taxminiy davomiylik, soniyada (server "video oxirigacha ko'rildi" tekshiruvi uchun).
 * O'qituvchi saytdagi o'qituvchi paneli orqali istalgan darsga boshqa YouTube havolani qo'yishi mumkin.
 */
const VIDEOS = {
  // 1-modul: Tarmoq asoslari
  "0-0": { id: "VOje_yCZnc0", dur: 270, lang: "uz", channel: "Bitta Mavzu", title: "Kompyuter tarmoqlari nima? | Sodda va vizual tushuntirish" },
  "0-1": { id: "wUhjWQlIZME", dur: 301, lang: "uz", channel: "Bitta Mavzu", title: "MAN va WAN: shahar va global tarmoqlar qanday quriladi" },
  "0-2": { id: "xnsX1SubyvQ", dur: 301, lang: "uz", channel: "Alimirzo Polvonov", title: "Tarmoq topologiyalari: shina, yulduz, halqa, mesh va aralash" },
  "0-3": { id: "AjKfzKXRC3E", dur: 202, lang: "uz", channel: "Urobot", title: "Kabel yoki Wi-Fi: nega farq 20 baravar?" },
  "0-4": { id: "QHC-7SkUYTU", dur: 1016, lang: "uz", channel: "Maktabgacha va maktab ta'limi vazirligi", title: "Tarmoq komponentlari va ularning vazifalari" },
  "0-6": { id: "WOWIu3ml0bQ", dur: 310, lang: "uz", channel: "Alimirzo Polvonov", title: "Wi-Fi qanday ishlaydi? 2,4 / 5 / 6 GHz farqi, SSID, WPA3 | Tarmoqni 0 dan o‘rganamiz #21" },
  "0-7": { id: "C79lpYDDBbo", dur: 634, lang: "uz", channel: "TechStack Uz", title: "Cisco Packet Tracer darslari: 1-Dars — Dastur interfeysi va tarmoq modellarini yaratish" },
  "0-5": { id: "-fFfbB2J6uo", dur: 266, lang: "uz", channel: "Alimirzo Polvonov", title: "UTP, FTP, STP, S/FTP farqi, T568A/T568B va Cat5e–Cat8" },
  // 2-modul: OSI va TCP/IP
  "1-0": { id: "HlODK4unC_U", dur: 125, lang: "uz", channel: "Alimirzo Polvonov", title: "Nega tarmoqda qatlamlar bor? OSI va TCP/IP oddiy tilda" },
  "1-1": { id: "2pHrqOutlfw", dur: 966, lang: "uz", channel: "Kiber Alifbo", title: "OSI modeli — 7 qavat to'liq tushuntirish" },
  "1-2": { id: "FS40UqDZk4I", dur: 165, lang: "uz", channel: "Alimirzo Polvonov", title: "TCP/IP modeli: 4 qatlam va OSI dan farqi" },
  "1-3": { id: "jXTA6rSossE", dur: 155, lang: "uz", channel: "Alimirzo Polvonov", title: "Enkapsulyatsiya: ma'lumot qatlamlarda qanday o'raladi?" },
  "1-4": { id: "6WwtImy2kDo", dur: 161, lang: "uz", channel: "Bitta Mavzu", title: "TCP vs UDP: ishonchlilik yoki tezlik?" },
  "1-6": { id: "3VqD9aDg_vM", dur: 679, lang: "uz", channel: "Abdurahim Shoyimov", title: "#10 #CCNA   DNS server nima u qanday ishlaydi" },
  "1-7": { id: "n9VaPd3iinM", dur: 1004, lang: "uz", channel: "Linux va Tarmoq", title: "5-dars IP Manzillarni Avtomatik Tarqatish: DHCP Protokoli Haqida Sodda Tilda" },
  "1-8": { id: "d_BUk3vEa8o", dur: 437, lang: "uz", channel: "Khan Academy Uzbek", title: "HTTP va HTML | Internet | Informatika" },
  "1-5": { id: "sQkopfNJNY4", dur: 981, lang: "uz", channel: "Abror Nusratullaev", title: "Wireshark orqali real paketlarni ushlab tahlil qilish" },
  // 3-modul: IP manzillash
  "2-0": { id: "JALgvy8Eenc", dur: 1154, lang: "uz", channel: "Abdurahim Shoyimov", title: "IP address: 2likdan 10likka o'tish, IP toifalari, unicast, multicast, broadcast" },
  "2-1": { id: "XFakX9deqP4", dur: 697, lang: "uz", channel: "TechStack Uz", title: "Cisco Packet Tracer: IP manzillash sinflari" },
  "2-2": { id: "denQZSORSAI", dur: 695, lang: "uz", channel: "Abdurahim Shoyimov", title: "Subnet mask, hostlar sonini bilish, qurilmalarga IP berish" },
  "2-3": { id: "RLCd5u0sjoU", dur: 872, lang: "en", channel: "Sunny Classroom", title: "VLSM Subnetting - subnetting a subnet" },
  "2-4": { id: "bi2zpl4WazI", dur: 1115, lang: "uz", channel: "Turan Security", title: "12-dars | IPv6 | Tarmoq asoslari" },
  "2-6": { id: "Fjg4tN2DYi0", dur: 634, lang: "uz", channel: "Abdurahim Shoyimov", title: "ARP protokoli nima va u qanday ishlaydi ?" },
  "2-7": { id: "zJ1CAALoYb0", dur: 257, lang: "uz", channel: "Kompyuter Pro", title: "Tarmoq diagnostikasi: ipconfig, ping, nslookup, tracert va DNS muammosini tuzatish | Kompyuter Pro" },
  "2-5": { id: "HsBJG2tIWmk", dur: 585, lang: "en", channel: "Unboxing Big Data", title: "Subnetting Practice Example: Class C Address" },
  // 4-modul: Marshrutlash
  "3-0": { id: "bhjV7zoW6pk", dur: 998, lang: "uz", channel: "Abdurahim Shoyimov", title: "Router nima va u qanday ishlaydi" },
  "3-1": { id: "F8ACoW_9w-c", dur: 124, lang: "uz", channel: "Urobot", title: "Routing asoslari: marshrut jadvali, next hop, statik marshrut" },
  "3-2": { id: "cTvGhGcrnAg", dur: 1861, lang: "uz", channel: "TechStack Uz", title: "Statik marshrutlash (Static Routing) va Serial ulanish" },
  "3-3": { id: "RHkJ2niOpq0", dur: 182, lang: "uz", channel: "Bitta Mavzu", title: "RIP, OSPF va BGP: internetning yo'l xaritasi" },
  "3-4": { id: "4yEpgque1o8", dur: 1272, lang: "uz", channel: "Murodali Narzullaev", title: "14-dars, Dinamik marshrutlash, BGP" },
  "3-6": { id: "Rr9NbWiFKgk", dur: 570, lang: "uz", channel: "Sherzod Abdumavlonov", title: "O'zbek tilida Cisco kursi / 3-dars -- Router va switchlarga parol qo'yish" },
  "3-7": { id: "XYPAxEblyUM", dur: 941, lang: "uz", channel: "Abdurahim Shoyimov", title: "#14 #CCNA Router on a Stick topologiyasi. Turli Vlanlarni bir biri bilan aloqasini ta`minlash" },
  "3-5": { id: "cErLvhzKi_M", dur: 1074, lang: "uz", channel: "Sherzod Abdumavlonov", title: "O'zbek tilida Cisco kursi: OSPF" },
  // 5-modul: Kommutatsiya va VLAN
  "4-0": { id: "xe9ZZBVhBmA", dur: 293, lang: "uz", channel: "Alimirzo Polvonov", title: "Ethernet qanday ishlaydi? Kadr, 1000BASE-T, hub va switch" },
  "4-1": { id: "TbN5gUX1ki8", dur: 184, lang: "uz", channel: "Bitta Mavzu", title: "Switch nima va qanday ishlaydi? MAC jadvali" },
  "4-2": { id: "PQDo4g4DTuE", dur: 375, lang: "uz", channel: "Sherzod Abdumavlonov", title: "VLAN haqida qisqacha tushuncha" },
  "4-3": { id: "Uvp_4BDyjCg", dur: 1115, lang: "uz", channel: "Abdurahim Shoyimov", title: "VLAN qanday ishlaydi: Access va Trunk portlar" },
  "4-4": { id: "BJ7VwpQ_34k", dur: 424, lang: "uz", channel: "Murodali Narzullaev", title: "6-dars, Spanning-Tree Protocol, STP, RSTP" },
  "4-6": { id: "L3bWwv_aj9Q", dur: 890, lang: "uz", channel: "TechStack Uz", title: "Cisco Packet Tracer darslari: 8-Dars — Port Xavfsizligi (Port Security) va MAC-manzilni Biriktirish" },
  "4-7": { id: "8-9wMDUddGU", dur: 501, lang: "uz", channel: "Sherzod Abdumavlonov", title: "O'zbek tilida Cisco kursi / 17-dars -- EtherChannel" },
  "4-5": { id: "7U_CZT1xmxc", dur: 861, lang: "uz", channel: "TechStack Uz", title: "VLAN yaratish va switch sozlamalari" },
  // 6-modul: Tarmoq xavfsizligi
  "5-0": { id: "IoNsIGJ3KD0", dur: 582, lang: "uz", channel: "BitMakon", title: "Tarmoq xavfsizligi: zaifliklar, tahdidlar va hujumlar" },
  "5-1": { id: "aiJCpXMo_h0", dur: 279, lang: "uz", channel: "Aminboyev Shohrux", title: "Firewall nima? 5 daqiqada tushunib oling" },
  "5-2": { id: "mn0dv5b2Zic", dur: 521, lang: "uz", channel: "Farkhod Dadajanov", title: "Cisco yo'naltirgichlari: NAT ni sozlash" },
  "5-3": { id: "LHNy-jatrS8", dur: 122, lang: "uz", channel: "Urobot", title: "VPN qanday ishlaydi: tunnel, site-to-site va WireGuard" },
  "5-4": { id: "EIoMdjLL2yc", dur: 579, lang: "uz", channel: "Farkhod Dadajanov", title: "HTTPS, TLS va SSL-sertifikatlar" },
  "5-6": { id: "Ny03lWMpy10", dur: 364, lang: "uz", channel: "IT HOUSE Akademiyasi", title: "Kiberxavfsizlik Marafon 6-dars | Phishing, DDoS Hujum Turlari | Kiberxavfsizlik Bepul Darslari" },
  "5-7": { id: "mF_MY7j98KE", dur: 1831, lang: "uz", channel: "Axborot xavfsizligi DR", title: "Ijtimoiy Muhandislik Hujumlari va ularni Oldini Olish" },
  "5-8": { id: "iDZJLhtFaRM", dur: 1156, lang: "uz", channel: "Kompyuter Pro", title: "Kiberxavfsizlik: kuchli parol, 2 bosqichli himoya, fishing | Kompyuter Pro" },
  "5-5": { id: "eVCXKF6mVuM", dur: 1166, lang: "uz", channel: "TechStack Uz", title: "Standart ACL (Access List) va serverga kirishni cheklash" },
};

module.exports = { VIDEOS };
