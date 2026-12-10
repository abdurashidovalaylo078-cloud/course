# TarmoqAkademiya — facts for the course documents

Use these facts when writing the course documents. Do not invent features that are not listed.

- **Name:** TarmoqAkademiya — an e-learning platform for the university course "Kompyuter tarmoqlari" (Computer Networks).
- **Structure:** 6 modules, 50 lessons (topics). The exact module and lesson titles are in `course-data.js` (MODULES). Modules have 8 or 9 lessons (module 1: 8, module 2: 9, module 3: 8, module 4: 8, module 5: 8, module 6: 9); the last lesson of every module is a laboratory (practical) lesson. Topics added in the 50-lesson version: Wi-Fi and Cisco Packet Tracer (module 1); DNS, DHCP and HTTP (module 2); MAC/IP and ARP, ping/traceroute and ICMP (module 3); Cisco IOS router basics and Inter-VLAN routing (module 4); switch port security and EtherChannel (module 5); DDoS attacks, phishing and social engineering, passwords and two-factor authentication (module 6).
- **Lesson flow:**
  1. The student watches an embedded YouTube video lesson. 48 of the 50 videos are in Uzbek and 2 in English. On the first viewing the video cannot be skipped forward; the server checks that it was really watched.
  2. The student reads the theory material: a PDF of about 1000–1300 words, 4–5 pages, in Uzbek, English and Russian. It opens only inside the site through the built-in viewer.
  3. The student takes a 10-question test. Answer options are shuffled and checking happens on the server. The pass mark is 60% (6 of 10). In total the course has 500 test questions (50 lessons x 10).
  4. The next lesson unlocks only after the test is passed (sequential, mastery-based learning).
- **Certificate:** issued automatically when all 50 lessons are passed. It shows the student's name, average score, date and a unique number, and anyone can verify it on the public page `/verify/<number>`. It can be downloaded as PNG and printed.
- **Other features:**
  - interface in 3 languages (Uzbek, English, Russian);
  - day and night mode;
  - mobile-friendly design;
  - glossary (14 terms) and FAQ;
  - student profile showing progress by module;
  - teacher role: can replace any lesson's video with a YouTube link or an uploaded file, and sees the students table with progress;
  - interactive practical session on IPv4 subnetting: auto-generated subnetting exercises with instant checking, plus a 15-question test bank with explanations.
- **Technology:**
  - own web platform (custom LMS) on Node.js with the built-in SQLite database, no external packages;
  - runs on a local server or any hosting (VPS);
  - passwords are hashed (scrypt), sessions use HttpOnly cookies, and there is login rate limiting and protection against cross-site requests.
- **Target audience:** bachelor students of IT, computer engineering and telecommunications (2nd–3rd year) studying "Kompyuter tarmoqlari". It also suits college students and self-learners preparing for CCNA-level knowledge.
