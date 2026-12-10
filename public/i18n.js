/* TarmoqAkademiya — kun/tun rejimi va 3 tilli interfeys (o'zbek, ingliz, rus).
 * Sahifa o'zbek tilida yoziladi; bu fayl ekrandagi matnlarni tanlangan tilga avtomatik o'giradi.
 * Kurs mazmuni (modul/dars nomlari, test savollari) serverdan to'g'ridan-to'g'ri kerakli tilda keladi. */
(function(){
'use strict';
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

/* ---------- Kun / tun ---------- */
const sysDark=()=>window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;
let THEME=store.get('ta-theme')||(sysDark()?'dark':'light');
document.documentElement.dataset.theme=THEME;
window.getTheme=()=>THEME;
window.toggleTheme=()=>{THEME=THEME==='dark'?'light':'dark';document.documentElement.dataset.theme=THEME;store.set('ta-theme',THEME);document.dispatchEvent(new CustomEvent('themechange'))};

/* ---------- Til ---------- */
const LANGS=['uz','en','ru'];
let saved=store.get('ta-lang');
if(!LANGS.includes(saved))saved='uz';   // standart til — o'zbekcha
window.LANG=saved;
document.documentElement.lang=saved;

/* [o'zbekcha, inglizcha, ruscha] */
const D=[
["Parolni ko'rsatish","Show password","Показать пароль"],["Parolni yashirish","Hide password","Скрыть пароль"],
["Interaktiv mashg'ulot: IPv4 subnetting","Interactive session: IPv4 subnetting","Интерактивное занятие: IPv4 subnetting"],["Topshiriqlar generatori va 15 savollik test banki →","Task generator and a 15-question test bank →","Генератор задач и банк из 15 тестов →"],
["Hujjatlar","Documents","Документы"],["O'quv-metodik majmua","Teaching materials package","Учебно-методический комплекс"],
["Elektron o'quv kursining konsepsiyasi, o'quv-metodik rejasi, ma'ruza matni, taqdimot, interaktiv mashg'ulot va platforma tavsifi. Hujjatlar faqat sayt ichida ochiladi.","The e-course concept, syllabus, lecture text, slides, interactive session and platform description. Documents open only inside the site.","Концепция электронного курса, учебно-методический план, текст лекции, презентация, интерактивное занятие и описание платформы. Документы открываются только на сайте."],
["Konseptual asos","Conceptual framework","Концептуальная основа"],["Kurs g'oyasi, maqsadi, maqsadli guruh va kutilayotgan natijalar","Course idea, goals, target group and learning outcomes","Идея курса, цели, целевая группа и ожидаемые результаты"],
["O'quv-metodik reja (O'UR)","Syllabus (teaching plan)","Учебно-методический план"],["Modul va mavzular jadvali, soatlar taqsimoti, nazorat turlari","Modules and topics table, hours, assessment types","Таблица модулей и тем, распределение часов, виды контроля"],
["Ma'ruza matni","Lecture text","Текст лекции"],["«Subnetting asoslari» mavzusi bo'yicha muallif ma'ruzasi","Author's lecture on “Subnetting basics”","Авторская лекция по теме «Основы разбиения на подсети»"],
["Taqdimot (15 slayd)","Presentation (15 slides)","Презентация (15 слайдов)"],["«Subnetting asoslari» ma'ruzasi uchun slaydlar","Slides for the “Subnetting basics” lecture","Слайды к лекции «Основы разбиения на подсети»"],
["Interaktiv mashg'ulot","Interactive session","Интерактивное занятие"],["Subnetting topshiriqlari generatori va 15 savollik test banki","Subnetting task generator and a 15-question test bank","Генератор задач по подсетям и банк из 15 тестов"],
["Multimedia va platforma","Multimedia and platform","Мультимедиа и платформа"],["Video kontent namunasi va platforma tanlovi asoslanishi","Video content sample and platform choice rationale","Образец видеоконтента и обоснование выбора платформы"],
["PDF · o'qish →","PDF · read →","PDF · читать →"],["Slaydlar · ko'rish →","Slides · view →","Слайды · смотреть →"],["Mashg'ulotni ochish →","Open the session →","Открыть занятие →"],
["Ma'ruza matni: Subnetting asoslari","Lecture text: Subnetting basics","Текст лекции: основы разбиения на подсети"],["Taqdimot: Subnetting asoslari","Presentation: Subnetting basics","Презентация: основы разбиения на подсети"],
["Hujjat yuklanmoqda…","Loading the document…","Документ загружается…"],["Hujjat ochilmadi","The document could not be opened","Не удалось открыть документ"],
["Oldingi slayd","Previous slide","Предыдущий слайд"],["Keyingi slayd","Next slide","Следующий слайд"],
["Administrator","Administrator","Администратор"],["Admin paneli","Admin panel","Панель администратора"],["Statistika va boshqaruv","Statistics and management","Статистика и управление"],
["YANGI","NEW","НОВОЕ"],
["Bahorgi semestr: “Tarmoq xavfsizligi” moduli ochildi — bepul ro'yxatdan o'ting","Spring semester: the “Network security” module is open — sign up for free","Весенний семестр: открыт модуль «Сетевая безопасность» — регистрация бесплатная"],
["MODULLARNI KO'RISH →","VIEW MODULES →","СМОТРЕТЬ МОДУЛИ →"],
["Kompyuter tarmoqlari","Computer networks","Компьютерные сети"],
["Bosh sahifa","Home","Главная"],["Modullar","Modules","Модули"],["Testlar","Tests","Тесты"],["Sertifikat","Certificate","Сертификат"],
["Amaliy ta'lim platformasi","Practical learning platform","Практическая образовательная платформа"],
["OSI modelidan marshrutlashgacha — video darslar va har darsdan keyingi testlar orqali “Kompyuter tarmoqlari” fanini bosqichma-bosqich o'zlashtiring.","From the OSI model to routing — master the “Computer networks” course step by step with video lessons and a test after every lesson.","От модели OSI до маршрутизации — осваивайте курс «Компьютерные сети» шаг за шагом: видеоуроки и тест после каждого урока."],
["Kursni boshlash","Start the course","Начать курс"],["Sertifikat haqida","About the certificate","О сертификате"],
["Interaktiv darslar","Interactive lessons","Интерактивные уроки"],["Vizual va tushunarli","Visual and clear","Наглядно и понятно"],
["Video darslar","Video lessons","Видеоуроки"],["50 ta mavzu bo'yicha","On 50 topics","По 50 темам"],
["Bilimingizni sinang","Test your knowledge","Проверьте знания"],["Kursni yakunlang","Finish the course","Завершите курс"],
["Yakunlangan darslar","Completed lessons","Пройдено уроков"],["Kurs progressi","Course progress","Прогресс курса"],
["Kursda o'rganiladigan texnologiyalar","Technologies in the course","Технологии в курсе"],
["O'quv dasturi","Curriculum","Учебная программа"],["Bilimni sinash →","Test your knowledge →","Проверить знания →"],
["Platforma raqamlarda","The platform in numbers","Платформа в цифрах"],
["Har bir mavzu video dars va 10 savollik test bilan mustahkamlanadi.","Every topic is reinforced by a video lesson and a 10-question test.","Каждая тема закрепляется видеоуроком и тестом из 10 вопросов."],
["SERTIFIKAT HAQIDA →","ABOUT THE CERTIFICATE →","О СЕРТИФИКАТЕ →"],
["O'quv modullari","Course modules","Учебные модули"],["Test savollari (har darsga 10 ta)","Test questions (10 per lesson)","Вопросов в тестах (по 10 на урок)"],
["Keyingi darsga o'tish bali","Pass mark for the next lesson","Проходной балл для следующего урока"],
["Tezkor test","Quick test","Быстрый тест"],
["Har bir javobdan so'ng izoh ko'rsatiladi. Natijangiz qaysi modulni takrorlash kerakligini ko'rsatadi.","An explanation follows every answer. Your result shows which module to review.","После каждого ответа показывается пояснение. Результат подскажет, какой модуль повторить."],
["Taxminan 2 daqiqa","About 2 minutes","Примерно 2 минуты"],
["Kurs ketma-ket o'tiladi: har bir dars oldingi dars testidan muvaffaqiyatli o'tgandan keyin ochiladi.","The course is taken in order: each lesson opens after you pass the previous lesson's test.","Курс проходится по порядку: каждый урок открывается после сдачи теста предыдущего урока."],
["Videoni oxirigacha ko'ring","Watch the video to the end","Досмотрите видео до конца"],
["Birinchi ko'rishda videoni oldinga o'tkazib bo'lmaydi.","You can't skip ahead on the first viewing.","При первом просмотре видео нельзя перематывать вперёд."],
["10 savollik testni ishlang","Take the 10-question test","Пройдите тест из 10 вопросов"],
["Test faqat video tugagandan keyin ochiladi.","The test opens only after the video ends.","Тест открывается только после окончания видео."],
["Kamida 60% to'plang","Score at least 60%","Наберите не менее 60%"],
["60% dan kam bo'lsa keyingi dars ochilmaydi — videoni qayta ko'rib, testni qayta ishlang.","Below 60% the next lesson stays locked — rewatch the video and retake the test.","Если меньше 60%, следующий урок не откроется — пересмотрите видео и пройдите тест снова."],
["Sertifikatni yuklab oling","Download your certificate","Скачайте сертификат"],
["Oxirgi dars testi topshirilishi bilan ismingiz yozilgan sertifikat avtomatik beriladi.","As soon as you pass the last lesson's test, a certificate with your name is issued automatically.","Как только вы сдадите тест последнего урока, сертификат с вашим именем выдаётся автоматически."],
["Talabalar fikri","Student reviews","Отзывы студентов"],
["Yangi darslardan xabardor bo'ling","Stay updated on new lessons","Узнавайте о новых уроках"],
["Yangi video darslar va test to'plamlari qo'shilganda xabar beramiz.","We'll let you know when new video lessons and tests are added.","Сообщим, когда появятся новые видеоуроки и тесты."],
["Obuna bo'lish","Subscribe","Подписаться"],
["“Kompyuter tarmoqlari” fanini interaktiv usulda o'rganish uchun ta'lim platformasi.","A learning platform for studying “Computer networks” interactively.","Образовательная платформа для интерактивного изучения курса «Компьютерные сети»."],
["Tarmoq asoslari","Network basics","Основы сетей"],["OSI va TCP/IP","OSI and TCP/IP","OSI и TCP/IP"],["IP manzillash","IP addressing","IP-адресация"],
["Marshrutlash","Routing","Маршрутизация"],["Xavfsizlik","Security","Безопасность"],["Amaliyot","Practice","Практика"],["Resurslar","Resources","Ресурсы"],
["Glossariy","Glossary","Глоссарий"],["Darslar ro'yxati","Lesson list","Список уроков"],["FAQ","FAQ","Вопросы и ответы"],
["Ko'p beriladigan savollar","Frequently asked questions","Частые вопросы"],
["Aloqa","Contact","Контакты"],["Toshkent sh.","Tashkent","г. Ташкент"],
["© 2026 TarmoqAkademiya. “Kompyuter tarmoqlari” fani uchun ta'lim platformasi.","© 2026 TarmoqAkademiya. A learning platform for the “Computer networks” course.","© 2026 TarmoqAkademiya. Образовательная платформа курса «Компьютерные сети»."],
["Darslar","Lessons","Уроки"],["Menyu","Menu","Меню"],["Oldingi","Previous","Назад"],["Keyingi","Next","Далее"],
["Email manzilingiz","Your email","Ваш email"],["Yopish","Close","Закрыть"],["Dars pleyeri","Lesson player","Плеер урока"],
["Kun/tun rejimi","Light/dark mode","Светлая/тёмная тема"],["Tilni tanlash","Choose language","Выбор языка"],
["Yuqoriga","Back to top","Наверх"],["Telegram orqali ulashish","Share on Telegram","Поделиться в Telegram"],
["YouTube'da tarmoq darslari","Networking lessons on YouTube","Уроки по сетям на YouTube"],
["Rahmat! Obuna muvaffaqiyatli rasmiylashtirildi (demo).","Thank you! Subscription completed (demo).","Спасибо! Подписка оформлена (демо)."],
/* auth */
["Server bilan aloqa yo'q. Server ishga tushirilganini tekshiring.","No connection to the server. Check that the server is running.","Нет связи с сервером. Проверьте, что сервер запущен."],
["O'qituvchi","Teacher","Преподаватель"],["Talaba","Student","Студент"],["Chiqish","Log out","Выйти"],["Kirish","Log in","Войти"],
["Ro'yxatdan o'tish","Sign up","Регистрация"],["Tizimdan chiqdingiz","You have logged out","Вы вышли из системы"],
["Ism va familiya","Full name","Имя и фамилия"],["Parol","Password","Пароль"],["Kamida 6 belgi","At least 6 characters","Не менее 6 символов"],
["Men o'qituvchiman","I am a teacher","Я преподаватель"],["O'qituvchi kodi","Teacher code","Код преподавателя"],
["Administrator bergan kod","Code from the administrator","Код от администратора"],
["Kod server ishga tushganda konsolda ko'rsatiladi.","The code is shown in the server console at startup.","Код показывается в консоли сервера при запуске."],
["Siz bu email bilan avval ro'yxatdan o'tgansiz. Qayta ro'yxatdan o'tish shart emas — parolingizni kiriting.","You have already signed up with this email. No need to sign up again — enter your password.","Вы уже зарегистрированы с этим email. Повторная регистрация не нужна — введите пароль."],
["Darslarni ko'rish uchun tizimga kiring.","Log in to watch the lessons.","Войдите, чтобы смотреть уроки."],
["Darslarni ko'rish va testlarni ishlash uchun tizimga kiring.","Log in to watch lessons and take tests.","Войдите, чтобы смотреть уроки и проходить тесты."],
/* modules / player */
["Kurs yuklanmoqda…","Loading the course…","Загрузка курса…"],["Yopiq — oldingi modulni tugating","Locked — finish the previous module","Закрыт — завершите предыдущий модуль"],
["Tugallandi","Completed","Завершён"],
["Bu modul hali yopiq — avval oldingi modulni tugating","This module is still locked — finish the previous module first","Модуль пока закрыт — сначала завершите предыдущий"],
["Kurs yuklanmadi","The course did not load","Курс не загрузился"],["Talabalar","Students","Студенты"],["video yo'q","no video","нет видео"],
["3. Keyingi dars","3. Next lesson","3. Следующий урок"],
["Bu dars uchun video hali qo'yilmagan","No video has been added to this lesson yet","Для этого урока видео пока не добавлено"],
["Pastdagi o'qituvchi paneli orqali YouTube havola qo'ying yoki video fayl yuklang.","Add a YouTube link or upload a video file in the teacher panel below.","Добавьте ссылку YouTube или загрузите видеофайл в панели преподавателя ниже."],
["O'qituvchi videoni qo'ygach dars ochiladi.","The lesson opens once the teacher adds a video.","Урок откроется, когда преподаватель добавит видео."],
["Video ko'rildi — endi 10 savollik testni ishlang","Video watched — now take the 10-question test","Видео просмотрено — теперь пройдите тест из 10 вопросов"],
["Video to'liq ko'rildi ✓","Video fully watched ✓","Видео просмотрено ✓"],["Ko'rilgan qism","Watched","Просмотрено"],
["Videoni ochib bo'lmadi. Brauzer bu formatni qo'llamasligi mumkin (mp4/webm tavsiya etiladi).","Could not open the video. Your browser may not support this format (mp4/webm recommended).","Не удалось открыть видео. Браузер может не поддерживать формат (рекомендуется mp4/webm)."],
["Birinchi ko'rishda videoni oldinga o'tkazib bo'lmaydi","You can't skip ahead on the first viewing","При первом просмотре нельзя перематывать вперёд"],
["YouTube ochilmadi. Internetga ulanganingizni tekshiring.","YouTube did not load. Check your internet connection.","YouTube не загрузился. Проверьте подключение к интернету."],
["Qayta urinish","Try again","Повторить"],["YouTube video yuklanmoqda…","Loading YouTube video…","Загрузка видео YouTube…"],
["O'qituvchi paneli — dars videosi","Teacher panel — lesson video","Панель преподавателя — видео урока"],
["· video yo'q","· no video","· нет видео"],
["YouTube havola: https://www.youtube.com/watch?v=...","YouTube link: https://www.youtube.com/watch?v=...","Ссылка YouTube: https://www.youtube.com/watch?v=..."],
["YouTube videoni qo'yish","Set YouTube video","Поставить видео YouTube"],["Standart videoga qaytarish","Restore default video","Вернуть стандартное видео"],
["O'z video faylingizni yuklash","Upload your own video file","Загрузить свой видеофайл"],["Faylni o'chirish","Delete file","Удалить файл"],
["YouTube havolasini qo'ysangiz yoki fayl yuklasangiz, u darhol barcha talabalarga ko'rinadi. Yuklangan fayl YouTube videodan ustun turadi.","A YouTube link or uploaded file is shown to all students right away. An uploaded file takes priority over the YouTube video.","Ссылка YouTube или загруженный файл сразу видны всем студентам. Загруженный файл важнее видео YouTube."],
["YouTube havolasini kiriting","Enter a YouTube link","Введите ссылку YouTube"],["Tekshirilmoqda…","Checking…","Проверка…"],
["YouTube video qo'yildi ✓","YouTube video set ✓","Видео YouTube установлено ✓"],["Standart video qaytarildi","Default video restored","Стандартное видео восстановлено"],
["Faqat video fayl yuklash mumkin","Only video files can be uploaded","Можно загружать только видеофайлы"],
["Video serverga yuklandi ✓","Video uploaded to the server ✓","Видео загружено на сервер ✓"],["Yuklashda xato","Upload error","Ошибка загрузки"],
["Tarmoq xatosi — yuklash uzildi","Network error — upload interrupted","Ошибка сети — загрузка прервана"],
["Yuklangan video faylni o'chirasizmi?","Delete the uploaded video file?","Удалить загруженный видеофайл?"],["Fayl o'chirildi","File deleted","Файл удалён"],
/* tests */
["Keyingi dars →","Next lesson →","Следующий урок →"],["Sertifikatni olish →","Get the certificate →","Получить сертификат →"],
["Test yuklanmoqda…","Loading the test…","Загрузка теста…"],["Dars testi yopiq","Lesson test locked","Тест урока закрыт"],
["Test topshirilgan.","Test passed.","Тест сдан."],["Qayta ishlash","Retake","Пройти снова"],["Dars testi tayyor","Lesson test is ready","Тест урока готов"],
["Testni boshlash","Start the test","Начать тест"],["Dars testi","Lesson test","Тест урока"],
["Keyingi dars ochildi.","The next lesson is unlocked.","Следующий урок открыт."],
["Siz kursning barcha darslarini tugatdingiz!","You have completed every lesson of the course!","Вы прошли все уроки курса!"],
["Videoni qayta ko'rish","Rewatch the video","Пересмотреть видео"],["Javoblarni tekshirish","Check answers","Проверить ответы"],
/* teacher table */
["O'qituvchi paneli","Teacher panel","Панель преподавателя"],["Foydalanuvchilar va natijalar","Users and results","Пользователи и результаты"],
["Ism","Name","Имя"],["Rol","Role","Роль"],["Progress","Progress","Прогресс"],["O'rtacha","Average","Средний"],
["Oxirgi faollik","Last active","Последняя активность"],["Ro'yxatdan o'tgan","Signed up","Регистрация"],
["Hali foydalanuvchi yo'q","No users yet","Пока нет пользователей"],["Yuklanmoqda…","Loading…","Загрузка…"],
/* certificate */
["Sertifikat olish uchun tizimga kiring","Log in to get a certificate","Войдите, чтобы получить сертификат"],
["Sertifikat berilgan ·","Certificate issued ·","Сертификат выдан ·"],["Sertifikatni ko'rish","View certificate","Посмотреть сертификат"],
["Sertifikatdagi ism va familiya","Full name for the certificate","Имя и фамилия для сертификата"],["Sertifikatni olish","Get the certificate","Получить сертификат"],
["Diqqat: sertifikat bir marta beriladi, ismni to'g'ri yozing.","Note: the certificate is issued once, so type your name correctly.","Внимание: сертификат выдаётся один раз, введите имя правильно."],
["O'qishni davom ettirish →","Continue learning →","Продолжить обучение →"],["O'qishni boshlash →","Start learning →","Начать обучение →"],
["Ism va familiyangizni to'liq kiriting","Enter your full name","Введите имя и фамилию полностью"],
["Tabriklaymiz!","Congratulations!","Поздравляем!"],
["Nazariy material","Theory","Теория"],
["PDF · faqat sayt ichida o'qiladi","PDF · read on the site only","PDF · читается только на сайте"],
["Kichiklashtirish","Zoom out","Уменьшить"],["To'liq ekran","Full screen","Во весь экран"],
["Material yuklanmoqda…","Loading the material…","Загрузка материала…"],["Material ochilmadi","The material could not be opened","Не удалось открыть материал"],
["PDF ko'ruvchi yuklanmadi. Internetga ulanganingizni tekshiring.","The PDF viewer did not load. Check your internet connection.","Просмотрщик PDF не загрузился. Проверьте подключение к интернету."],
["Material faqat sayt ichida ochiladi","The material opens only inside the site","Материал открывается только на сайте"],
["Bu dars uchun material hali tayyor emas","The material for this lesson is not ready yet","Материал для этого урока ещё не готов"],["Dars bo'yicha asosiy tushunchalar","Key concepts of the lesson","Ключевые понятия урока"],
["Sertifikat namunasi","Certificate sample","Образец сертификата"],["Kattalashtirish","Enlarge","Увеличить"],["Ochish yoki yopish uchun bosing","Click to open or close","Нажмите, чтобы открыть или закрыть"],
["SERTIFIKAT","CERTIFICATE","СЕРТИФИКАТ"],["test savoli","test questions","тестовых вопросов"],
["Platforma ma'muriyati","Platform administration","Администрация платформы"],["Ism Familiya","Name Surname","Имя Фамилия"],
["Kursni tugatganingizda shunday sertifikat olasiz. Unda ismingiz, o'rtacha natijangiz, sana va tekshirish raqami bo'ladi.","This is the certificate you will receive when you finish the course. It shows your name, average score, date and verification number.","Такой сертификат вы получите после окончания курса. В нём будут ваше имя, средний балл, дата и номер для проверки."],
["Tabriklaymiz! Kurs tugallandi — sertifikatingiz tayyor","Congratulations! Course completed — your certificate is ready","Поздравляем! Курс пройден — ваш сертификат готов"],
["Kursni to'liq tugatganingiz uchun sertifikat avtomatik berildi.","Your certificate was issued automatically for completing the course.","Сертификат выдан автоматически за прохождение курса."],["Sertifikatingiz tayyor","Your certificate is ready","Ваш сертификат готов"],
["Siz “Kompyuter tarmoqlari” kursining barcha 6 modulini tugatdingiz. Sertifikat haqiqiyligini istalgan kishi","You have completed all 6 modules of the “Computer networks” course. Anyone can verify the certificate at","Вы прошли все 6 модулей курса «Компьютерные сети». Подлинность сертификата можно проверить по адресу"],
["manzilida tekshira oladi.",".","."],
["PNG yuklab olish","Download PNG","Скачать PNG"],["Chop etish","Print","Печать"],
["Tekshirish havolasini nusxalash","Copy verification link","Скопировать ссылку для проверки"],["Havola nusxalandi","Link copied","Ссылка скопирована"],
["Brauzer yangi oynani blokladi","The browser blocked the new window","Браузер заблокировал новое окно"],
/* certificate canvas */
["KOMPYUTER TARMOQLARI","COMPUTER NETWORKS","КОМПЬЮТЕРНЫЕ СЕТИ"],["S E R T I F I K A T","C E R T I F I C A T E","С Е Р Т И Ф И К А Т"],
["Kursni tamomlaganlik haqida","of Course Completion","об окончании курса"],["Ushbu sertifikat","This is to certify that","Настоящим подтверждается, что"],
["“Kompyuter tarmoqlari” fani bo'yicha 6 ta modul, 50 ta video dars va","has successfully completed 6 modules, 50 video lessons and","успешно освоил(а) 6 модулей, 50 видеоуроков и"],
["500 ta test savolini muvaffaqiyatli o'zlashtirganini tasdiqlaydi.","500 test questions of the “Computer networks” course.","500 тестовых вопросов курса «Компьютерные сети»."],
["modul","modules","модулей"],["video dars","video lessons","видеоуроков"],["o'rtacha natija","average score","средний балл"],
["BERILGAN SANA","DATE ISSUED","ДАТА ВЫДАЧИ"],["SERTIFIKAT RAQAMI","CERTIFICATE NO.","НОМЕР СЕРТИФИКАТА"],["Tekshirish:","Verify:","Проверка:"],
/* main-page quiz */
["OSI modeli nechta qatlamdan iborat?","How many layers does the OSI model have?","Сколько уровней в модели OSI?"],
["OSI modeli 7 qatlamdan iborat: fizik, kanal, tarmoq, transport, seans, taqdimot va ilova.","The OSI model has 7 layers: physical, data link, network, transport, session, presentation and application.","Модель OSI состоит из 7 уровней: физический, канальный, сетевой, транспортный, сеансовый, представления и прикладной."],
["Qaysi qurilma asosan OSI ning 3-qatlamida (tarmoq) ishlaydi?","Which device mainly works on OSI layer 3 (network)?","Какое устройство в основном работает на 3-м (сетевом) уровне OSI?"],
["Router IP manzillar asosida paketlarni marshrutlaydi — bu tarmoq (3) qatlamining vazifasi.","A router routes packets by IP address — that is the job of the network (3) layer.","Маршрутизатор направляет пакеты по IP-адресам — это задача сетевого (3) уровня."],
["/26 prefiksli tarmoqda nechta foydalaniladigan xost manzili bor?","How many usable host addresses are in a /26 network?","Сколько рабочих адресов хостов в сети с префиксом /26?"],
["2^(32−26) = 64 manzil; tarmoq va broadcast manzillari ayirilsa 62 ta xost qoladi.","2^(32−26) = 64 addresses; minus the network and broadcast addresses leaves 62 hosts.","2^(32−26) = 64 адреса; без адреса сети и широковещательного остаётся 62 хоста."],
["DNS xizmati odatda qaysi portdan foydalanadi?","Which port does DNS usually use?","Какой порт обычно использует DNS?"],
["DNS 53-portdan foydalanadi (asosan UDP, katta javoblar uchun TCP).","DNS uses port 53 (mostly UDP, TCP for large replies).","DNS использует порт 53 (в основном UDP, для больших ответов — TCP)."],
["TCP ning UDP dan asosiy farqi nimada?","What is the main difference between TCP and UDP?","В чём главное отличие TCP от UDP?"],
["TCP tezroq ishlaydi","TCP is faster","TCP работает быстрее"],
["TCP ulanishga yo'naltirilgan va yetkazishni kafolatlaydi","TCP is connection-oriented and guarantees delivery","TCP ориентирован на соединение и гарантирует доставку"],
["TCP faqat lokal tarmoqda ishlaydi","TCP works only in local networks","TCP работает только в локальной сети"],["TCP portlardan foydalanmaydi","TCP does not use ports","TCP не использует порты"],
["TCP “uch tomonlama qo'l siqish” orqali ulanish o'rnatadi va paketlar yetkazilishini tasdiqlaydi; UDP esa buni qilmaydi.","TCP sets up a connection with a “three-way handshake” and confirms delivery; UDP does not.","TCP устанавливает соединение «тройным рукопожатием» и подтверждает доставку пакетов; UDP этого не делает."],
["NATIJA","RESULT","РЕЗУЛЬТАТ"],["Ajoyib! Siz asosiy tushunchalarni yaxshi bilasiz.","Excellent! You know the basic concepts well.","Отлично! Вы хорошо знаете основные понятия."],
["Yaxshi natija. “IP manzillash” modulini takrorlashni tavsiya qilamiz.","Good result. We recommend reviewing the “IP addressing” module.","Хороший результат. Рекомендуем повторить модуль «IP-адресация»."],
["“Tarmoq asoslari” va “OSI va TCP/IP” modullaridan boshlang.","Start with the “Network basics” and “OSI and TCP/IP” modules.","Начните с модулей «Основы сетей» и «OSI и TCP/IP»."],
["Qaytadan boshlash","Start over","Начать заново"],["Natijani ko'rish →","See the result →","Посмотреть результат →"],["Keyingi savol →","Next question →","Следующий вопрос →"],
["To'g'ri!","Correct!","Верно!"],["Noto'g'ri.","Wrong.","Неверно."],
/* testimonials */
["Subnetting mavzusini darslikdan tushuna olmagandim. Video darsdan keyin hammasi joyiga tushdi.","I couldn't understand subnetting from the textbook. After the video lesson everything fell into place.","Я не мог разобраться в разбиении на подсети по учебнику. После видеоурока всё встало на свои места."],
["Har videodan keyingi test o'zimni tekshirib borishga yordam berdi — imtihonga tayyorlanishda vaqtimni ancha tejadi.","The test after every video helped me check myself — it saved me a lot of time preparing for the exam.","Тест после каждого видео помогал проверять себя — это сильно сэкономило время при подготовке к экзамену."],
["Har bir moduldan keyingi testlar qayerda kamchiligim borligini aniq ko'rsatib beradi.","The tests after each module show exactly where my gaps are.","Тесты после каждого модуля точно показывают, где у меня пробелы."],
["3-kurs, Axborot texnologiyalari","3rd year, Information technology","3 курс, Информационные технологии"],
["2-kurs, Kompyuter injiniringi","2nd year, Computer engineering","2 курс, Компьютерная инженерия"],
["4-kurs, Telekommunikatsiya","4th year, Telecommunications","4 курс, Телекоммуникации"],
/* server messages */
["So'rov juda katta","Request is too large","Слишком большой запрос"],["Noto'g'ri so'rov formati","Invalid request format","Неверный формат запроса"],
["Avval tizimga kiring","Please log in first","Сначала войдите в систему"],["Bu amal faqat o'qituvchi uchun","This action is for teachers only","Это действие доступно только преподавателю"],
["Dars topilmadi","Lesson not found","Урок не найден"],["Ism-familiya 3–60 belgidan iborat bo'lsin","Full name must be 3–60 characters","Имя и фамилия должны содержать 3–60 символов"],
["Email manzil noto'g'ri","Invalid email address","Неверный email"],["Parol kamida 6 belgidan iborat bo'lsin","Password must be at least 6 characters","Пароль должен содержать не менее 6 символов"],
["O'qituvchi kodi noto'g'ri","Wrong teacher code","Неверный код преподавателя"],
["Siz bu email bilan avval ro'yxatdan o'tgansiz — parolingiz bilan kiring","You have already signed up with this email — log in with your password","Вы уже зарегистрированы с этим email — войдите с паролем"],
["Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring","Too many attempts. Try again in 15 minutes","Слишком много попыток. Повторите через 15 минут"],
["Email yoki parol noto'g'ri","Wrong email or password","Неверный email или пароль"],["Bu dars uchun video yuklanmagan","No video for this lesson","Для этого урока нет видео"],
["Videoni boshidan ko'ring","Watch the video from the beginning","Смотрите видео с начала"],
["Video to'liq ko'rilmagan. Videoni boshidan oxirigacha ko'ring","The video was not fully watched. Watch it from start to finish","Видео просмотрено не полностью. Посмотрите его от начала до конца"],
["Test videoni oxirigacha ko'rgandan keyin ochiladi","The test opens after you watch the video to the end","Тест откроется после просмотра видео до конца"],
["Test urinishi topilmadi","Test attempt not found","Попытка теста не найдена"],["Bu urinish allaqachon topshirilgan","This attempt has already been submitted","Эта попытка уже отправлена"],
["Barcha savollarga javob bering","Answer all questions","Ответьте на все вопросы"],["Video hajmi 4 GB dan oshmasin","Video must not exceed 4 GB","Видео не должно превышать 4 ГБ"],
["Fayl bo'sh","The file is empty","Файл пустой"],["Video topilmadi","Video not found","Видео не найдено"],
["Bu video topilmadi yoki uni saytga joylashtirishga ruxsat berilmagan","This video was not found or embedding is not allowed","Видео не найдено или его встраивание запрещено"],
["YouTube havolasi noto'g'ri","Invalid YouTube link","Неверная ссылка YouTube"],["Video fayli topilmadi","Video file not found","Видеофайл не найден"],
["Ism-familiyani to'liq kiriting","Enter your full name","Введите имя и фамилию полностью"],["Bunday sertifikat topilmadi","Certificate not found","Сертификат не найден"],
["Ruxsat etilmagan so'rov manbasi","Request origin not allowed","Недопустимый источник запроса"],["API manzili topilmadi","API address not found","Адрес API не найден"],
["Serverda xatolik yuz berdi","A server error occurred","На сервере произошла ошибка"],
/* info modals */
["Darsni ochish →","Open the lesson →","Открыть урок →"],["YouTube'da ochish","Open on YouTube","Открыть на YouTube"],
["Mavzu bo'yicha dars","Related lesson","Урок по теме"]
];
/* Raqamli/o'zgaruvchan matnlar uchun qoliplar: [regex, inglizcha, ruscha] */
const P=[
[/^Server xatosi \((\d+)\)$/,"Server error ($1)","Ошибка сервера ($1)"],
[/^Xush kelibsiz, (.+)!$/,"Welcome, $1!","Добро пожаловать, $1!"],
[/^(\d+) ta video dars$/,"$1 video lessons","Видеоуроков: $1"],
[/^(\d+)\/(\d+) dars bajarildi$/,"$1/$2 lessons done","Пройдено уроков: $1/$2"],
[/^MODUL (\d+)$/,"MODULE $1","МОДУЛЬ $1"],
[/^MODUL (\d+) · (.+) · DARS (\d+)\/(\d+)$/,"MODULE $1 · $2 · LESSON $3/$4","МОДУЛЬ $1 · $2 · УРОК $3/$4"],
[/^Kurs progressi: (\d+)\/(\d+) dars · (\d+)%$/,"Course progress: $1/$2 lessons · $3%","Прогресс курса: $1/$2 уроков · $3%"],
[/^Bu dars yopiq: oldingi dars testidan kamida (\d+)% oling$/,"This lesson is locked: score at least $1% on the previous lesson's test","Урок закрыт: наберите не менее $1% в тесте предыдущего урока"],
[/^1\. Videoni oxirigacha ko'rish$/,"1. Watch the video to the end","1. Досмотреть видео до конца"],
[/^2\. Test: 10 savol, kamida (\d+)%$/,"2. Test: 10 questions, at least $1%","2. Тест: 10 вопросов, не менее $1%"],
[/^Video manbasi: (.*)$/,"Video source: $1","Источник видео: $1"],
[/^Bu YouTube videoni ochib bo'lmadi \(xato (\d+)\)\. O'qituvchiga xabar bering\.$/,"This YouTube video could not be played (error $1). Let your teacher know.","Не удалось воспроизвести видео YouTube (ошибка $1). Сообщите преподавателю."],
[/^· YouTube \(siz qo'ygan\): (.+)$/,"· YouTube (set by you): $1","· YouTube (ваше): $1"],
[/^· yuklangan fayl(.*)$/,"· uploaded file$1","· загруженный файл$1"],
[/^10 savollik test videoni oxirigacha ko'rganingizdan keyin ochiladi\. Keyingi darsga o'tish uchun testdan kamida (\d+)% olish kerak\.$/,"The 10-question test opens after you watch the video to the end. To move on you need at least $1% on the test.","Тест из 10 вопросов откроется после просмотра видео до конца. Чтобы перейти дальше, нужно набрать не менее $1%."],
[/^Eng yaxshi natija: (\d+)% · urinishlar: (\d+)$/,"Best score: $1% · attempts: $2","Лучший результат: $1% · попыток: $2"],
[/^10 ta savol · o'tish bali (\d+)% \(kamida 6 ta to'g'ri javob\)\. Oldingi urinishlar: (\d+), eng yaxshi natija: (\d+)%\.$/,"10 questions · pass mark $1% (at least 6 correct). Previous attempts: $2, best score: $3%.","10 вопросов · проходной балл $1% (минимум 6 верных). Попыток: $2, лучший результат: $3%."],
[/^10 ta savol · o'tish bali (\d+)% \(kamida 6 ta to'g'ri javob\)\.?$/,"10 questions · pass mark $1% (at least 6 correct)","10 вопросов · проходной балл $1% (минимум 6 верных)"],
[/^Tabriklaymiz! Test topshirildi \((\d+)\/(\d+)\)\.$/,"Congratulations! Test passed ($1/$2).","Поздравляем! Тест сдан ($1/$2)."],
[/^“(.+)” moduli to'liq tugallandi!$/,"Module “$1” fully completed!","Модуль «$1» полностью пройден!"],
[/^Test topshirilmadi \((\d+)\/(\d+)\)\.$/,"Test not passed ($1/$2).","Тест не сдан ($1/$2)."],
[/^Keyingi darsga o'tish uchun kamida (\d+)% kerak\. Videoni yana ko'rib chiqing va qayta urinib ko'ring\.$/,"You need at least $1% to move on. Rewatch the video and try again.","Нужно не менее $1%, чтобы перейти дальше. Пересмотрите видео и попробуйте снова."],
[/^Javob berildi: (\d+)\/(\d+)$/,"Answered: $1/$2","Отвечено: $1/$2"],
[/^Jami (\d+) ta foydalanuvchi, (\d+) tasi sertifikat olgan\.$/,"$1 users in total, $2 have a certificate.","Всего пользователей: $1, с сертификатом: $2."],
[/^(\d+) \/ (\d+) dars yakunlangan · o'rtacha natija (\d+)%$/,"$1 / $2 lessons completed · average score $3%","Пройдено уроков: $1 / $2 · средний балл $3%"],
[/^(\d+) \/ (\d+) dars yakunlangan$/,"$1 / $2 lessons completed","Пройдено уроков: $1 / $2"],
[/^Sertifikat yopiq — yana (\d+) ta dars qoldi$/,"Certificate locked — $1 lessons left","Сертификат закрыт — осталось уроков: $1"],
[/^Sertifikat uchun yana (\d+) ta darsni tugatish kerak$/,"$1 more lessons are needed for the certificate","Для сертификата осталось пройти уроков: $1"],
[/^SAVOL (\d+) \/ (\d+)$/,"QUESTION $1 / $2","ВОПРОС $1 / $2"],
[/^Ball: (\d+)$/,"Score: $1","Баллы: $1"],
[/^(\d+) sahifa$/,"$1 pages","Страниц: $1"],[/^(\d+) slayd$/,"$1 slides","Слайдов: $1"],
[/^Talaba ([A-Z])\.$/,"Student $1.","Студент $1."]
];
const MAP={en:new Map(),ru:new Map()};D.forEach(([u,e,r])=>{MAP.en.set(u,e);MAP.ru.set(u,r)});

function core(s){
  const m=MAP[LANG].get(s);if(m!=null)return m;
  for(const p of P){if(p[0].test(s))return s.replace(p[0],LANG==='en'?p[1]:p[2])}
  return null;
}
/* Matnni tanlangan tilga o'giradi (oldidagi/ortidagi bo'sh joylar, “ →” va “✓ ” saqlanadi) */
function tr(s){
  if(LANG==='uz'||s==null)return s;
  const str=String(s),lead=str.match(/^\s*/)[0],trail=str.match(/\s*$/)[0];let c=str.trim();if(!c)return str;
  let pre='',suf='';
  let o=core(c);
  if(o==null){
    if(/ →$/.test(c)){suf=' →';c=c.slice(0,-2)}
    if(/ ✓$/.test(c)){suf=' ✓'+suf;c=c.slice(0,-2)}
    if(/^✓ /.test(c)){pre='✓ ';c=c.slice(2)}
    o=core(c);
  }
  return o==null?str:lead+pre+o+suf+trail;
}
window.tr=tr;

/* "data-ih" bloklari (ichida rangli so'zlar bor sarlavhalar) — butun HTML almashtiriladi */
const IH={
 h1:{en:'Learn networks, <span class="accent">connect</span> the future',ru:'Изучайте сети — <span class="accent">соединяйте</span> будущее'},
 mod:{en:'Course modules — from <span class="accent">basics</span> to expertise',ru:'Модули курса — от <span class="accent">основ</span> до мастерства'},
 band:{en:'Real knowledge —<br>for real results',ru:'Настоящие знания —<br>для настоящих результатов'},
 quiz:{en:'Check your knowledge in <span class="accent">5 questions</span>',ru:'Проверьте знания за <span class="accent">5 вопросов</span>'},
 docs:{en:'Course <span class="accent">documents</span> and materials',ru:'<span class="accent">Документы</span> и материалы курса'},
 cert:{en:'Finish all modules — get a <span class="accent">certificate</span>',ru:'Пройдите все модули — получите <span class="accent">сертификат</span>'}
};

/* ---------- DOM tarjimoni ---------- */
const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','SELECT','OPTION','CODE','IFRAME','CANVAS']);
const ATTRS=['placeholder','aria-label','title'];
function trText(n){
  if(n.__tr!==n.data)n.__uz=n.data;          // yangi (o'zbekcha) matn
  const t=tr(n.__uz);n.__tr=t;if(n.data!==t)n.data=t;
}
function trAttrs(el){
  for(const a of ATTRS){const v=el.getAttribute(a);if(v==null)continue;
    el.__uzA=el.__uzA||{};el.__trA=el.__trA||{};
    if(el.__trA[a]!==v)el.__uzA[a]=v;
    const t=tr(el.__uzA[a]);el.__trA[a]=t;if(v!==t)el.setAttribute(a,t)}
}
function trIH(el){
  if(el.__uzH==null)el.__uzH=el.innerHTML;
  const h=LANG==='uz'?el.__uzH:((IH[el.dataset.ih]||{})[LANG]||el.__uzH);
  if(el.innerHTML!==h)el.innerHTML=h;
}
function walk(root){
  if(!root)return;
  if(root.nodeType===3){const p=root.parentElement;if(p&&!SKIP.has(p.tagName)&&!p.closest('[data-ih],[translate=no]'))trText(root);return}
  if(root.nodeType!==1||SKIP.has(root.tagName))return;
  if(root.matches('[translate=no]'))return;
  if(root.dataset&&root.dataset.ih){trIH(root);return}
  trAttrs(root);
  for(const c of [...root.childNodes])walk(c);
}
let busy=false;
let uzTitle=null;
function translateAll(){busy=true;try{walk(document.body);if(uzTitle==null)uzTitle=document.title;document.title=tr(uzTitle)}finally{busy=false}}
[["TarmoqAkademiya — Kompyuter tarmoqlari","TarmoqAkademiya — Computer networks","TarmoqAkademiya — Компьютерные сети"],
 ["Sertifikatni tekshirish — TarmoqAkademiya","Certificate verification — TarmoqAkademiya","Проверка сертификата — TarmoqAkademiya"],
 ["Tekshirilmoqda…","Checking…","Проверка…"],["Sertifikatni tekshirish","Verify a certificate","Проверка сертификата"],
 ["Sertifikatdagi raqamni kiriting.","Enter the number printed on the certificate.","Введите номер, указанный на сертификате."],
 ["Sertifikat haqiqiy","The certificate is genuine","Сертификат подлинный"],["Sertifikat raqami","Certificate number","Номер сертификата"],
 ["Berilgan sana","Date issued","Дата выдачи"],["Kurs hajmi","Course size","Объём курса"],["Sertifikat topilmadi","Certificate not found","Сертификат не найден"],
 ["Tekshirish","Verify","Проверить"],["← Bosh sahifaga","← Home","← На главную"]
].forEach(r=>{D.push(r);MAP.en.set(r[0],r[1]);MAP.ru.set(r[0],r[2])});
P.push(
 [/^“(.+)” kursini muvaffaqiyatli tamomlagan\.$/,(m,a)=>`has successfully completed the “${tr(a)}” course.`,(m,a)=>`успешно окончил(а) курс «${tr(a)}».`],
 [/^(\d+) modul · (\d+) video dars$/,"$1 modules · $2 video lessons","модулей: $1 · видеоуроков: $2"],
 [/^“(.+)” raqamli sertifikat TarmoqAkademiya bazasida mavjud emas\. Raqamni tekshirib qayta kiriting\.$/,"There is no certificate “$1” in the TarmoqAkademiya database. Check the number and try again.","Сертификата «$1» нет в базе TarmoqAkademiya. Проверьте номер и попробуйте снова."]
);
const mo=new MutationObserver(list=>{
  if(busy)return;busy=true;
  try{for(const m of list){
    if(m.type==='childList')m.addedNodes.forEach(walk);
    else if(m.type==='characterData')walk(m.target);
    else if(m.type==='attributes'&&!SKIP.has(m.target.tagName))trAttrs(m.target);
  }}finally{busy=false}
});
function start(){translateAll();mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();

window.setLang=l=>{
  if(!LANGS.includes(l)||l===window.LANG)return;
  window.LANG=l;document.documentElement.lang=l;store.set('ta-lang',l);
  translateAll();
  document.dispatchEvent(new CustomEvent('langchange',{detail:l}));
};
window.LANG_NAMES={uz:"O'zbekcha",en:'English',ru:'Русский'};
})();
