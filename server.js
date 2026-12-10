'use strict';
/*
 * TarmoqAkademiya — "Kompyuter tarmoqlari" ta'lim platformasi serveri.
 * Tashqi paketlarsiz: Node.js >= 22.13 (ichki node:sqlite) yetarli.
 * Ishga tushirish:  node server.js   (yoki  npm start)
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pipeline } = require('node:stream/promises');
const { DatabaseSync } = require('node:sqlite');
const { MODULES } = require('./course-data');
const { createAssistant } = require('./assistant');
let DEFAULT_YT = {};
try { DEFAULT_YT = require('./videos-data').VIDEOS || {}; } catch {}
let THEORY = {};
try { THEORY = require('./theory-data').THEORY || {}; } catch {}
let COURSE_I18N = {};
try { COURSE_I18N = require('./course-i18n').COURSE_I18N || {}; } catch {}
/* Interfeys tili: brauzer "X-Lang: uz|en|ru" sarlavhasini yuboradi */
const getLang = req => { const l = String(req.headers['x-lang'] || '').toLowerCase(); return COURSE_I18N[l] ? l : 'uz'; };
const tMod = (lang, mi) => (lang !== 'uz' && COURSE_I18N[lang] && COURSE_I18N[lang][mi]) || null;

/* ---------- Sozlamalar ---------- */
const ROOT = __dirname;
const PUB = path.join(ROOT, 'public');
const DATA = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const VIDEOS = path.join(DATA, 'videos');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const SECURE_COOKIES = process.env.SECURE_COOKIES === '1'; // HTTPS ortida ishlaganda 1 qiling
const PASS = 60;                                  // testdan o'tish bali, %
const MAX_UPLOAD = 4 * 1024 ** 3;                 // bitta video uchun 4 GB
const SESSION_DAYS = 365;                         // kirish 1 yil eslab qolinadi, har tashrifda uzaytiriladi
fs.mkdirSync(VIDEOS, { recursive: true });

const cfgPath = path.join(DATA, 'config.json');
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch {}
if (!cfg.teacherCode) {
  cfg.teacherCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
}
let TEACHER_CODE = process.env.TEACHER_CODE || cfg.teacherCode;

/* ---------- Kurs ---------- */
const LESSONS = [];
MODULES.forEach((m, mi) => m.lessons.forEach((l, li) => LESSONS.push({ mi, li, key: l.k || `${mi}-${li}`, title: l.t, q: l.q })));
const IDX = new Map(LESSONS.map((l, i) => [l.key, i]));

/* ---------- Ma'lumotlar bazasi ---------- */
const db = new DatabaseSync(path.join(DATA, 'tarmoqakademiya.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  pass TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student', created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS videos(
  lesson TEXT PRIMARY KEY, file TEXT NOT NULL, name TEXT, mime TEXT, size INTEGER, duration REAL, uploaded TEXT);
CREATE TABLE IF NOT EXISTS youtube(
  lesson TEXT PRIMARY KEY, yt_id TEXT NOT NULL, title TEXT, duration REAL, updated TEXT);
CREATE TABLE IF NOT EXISTS progress(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson TEXT NOT NULL,
  started INTEGER, watched INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0,
  tries INTEGER NOT NULL DEFAULT 0, passed INTEGER NOT NULL DEFAULT 0, updated TEXT,
  PRIMARY KEY(user_id, lesson));
CREATE TABLE IF NOT EXISTS attempts(
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson TEXT NOT NULL, perm TEXT NOT NULL, created INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS practice(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, best INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0, tasks INTEGER NOT NULL DEFAULT 0, updated TEXT);
CREATE TABLE IF NOT EXISTS certificates(
  id TEXT PRIMARY KEY, user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, avg INTEGER NOT NULL, issued TEXT NOT NULL);
`);
db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
db.prepare('DELETE FROM attempts WHERE done = 0 AND created < ?').run(Date.now() - 864e5);

const q = {
  userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  addUser: db.prepare('INSERT INTO users(name,email,pass,role,created) VALUES(?,?,?,?,?)'),
  addSession: db.prepare('INSERT INTO sessions VALUES(?,?,?)'),
  delSession: db.prepare('DELETE FROM sessions WHERE token = ?'),
  sessionUser: db.prepare('SELECT u.id,u.name,u.email,u.role,u.created,s.expires FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token = ?'),
  videos: db.prepare('SELECT * FROM videos'),
  video: db.prepare('SELECT * FROM videos WHERE lesson = ?'),
  upsertVideo: db.prepare(`INSERT INTO videos(lesson,file,name,mime,size,duration,uploaded) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(lesson) DO UPDATE SET file=excluded.file,name=excluded.name,mime=excluded.mime,size=excluded.size,duration=excluded.duration,uploaded=excluded.uploaded`),
  delVideo: db.prepare('DELETE FROM videos WHERE lesson = ?'),
  progress: db.prepare('SELECT * FROM progress WHERE user_id = ?'),
  ensureProg: db.prepare('INSERT OR IGNORE INTO progress(user_id,lesson) VALUES(?,?)'),
  setStarted: db.prepare('UPDATE progress SET started=?, updated=? WHERE user_id=? AND lesson=?'),
  setWatched: db.prepare('UPDATE progress SET watched=1, updated=? WHERE user_id=? AND lesson=?'),
  setResult: db.prepare('UPDATE progress SET tries=tries+1, best=MAX(best,?), passed=MAX(passed,?), updated=? WHERE user_id=? AND lesson=?'),
  addAttempt: db.prepare('INSERT INTO attempts(id,user_id,lesson,perm,created) VALUES(?,?,?,?,?)'),
  attempt: db.prepare('SELECT * FROM attempts WHERE id = ?'),
  finishAttempt: db.prepare('UPDATE attempts SET done=1 WHERE id = ?'),
  certByUser: db.prepare('SELECT * FROM certificates WHERE user_id = ?'),
  certById: db.prepare('SELECT * FROM certificates WHERE id = ?'),
  addCert: db.prepare('INSERT INTO certificates(id,user_id,name,avg,issued) VALUES(?,?,?,?,?)'),
  students: db.prepare(`SELECT u.id,u.name,u.email,u.role,u.created,
      (SELECT COUNT(*) FROM progress p WHERE p.user_id=u.id AND p.passed=1) AS passed,
      (SELECT COALESCE(SUM(best),0) FROM progress p WHERE p.user_id=u.id) AS bestSum,
      (SELECT MAX(updated) FROM progress p WHERE p.user_id=u.id) AS lastActive,
      c.id AS certId,
      (SELECT best FROM practice pr WHERE pr.user_id=u.id AND pr.tries>0) AS practiceBest
    FROM users u LEFT JOIN certificates c ON c.user_id=u.id ORDER BY u.created DESC`)
};

/* ---------- Yordamchilar ---------- */
const now = () => new Date().toISOString();
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HttpError(status, msg); };

function send(res, status, obj, headers = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}
async function readJson(req, limit = 64 * 1024) {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > limit) fail(413, "So'rov juda katta"); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { fail(400, "Noto'g'ri so'rov formati"); }
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function sessionCookie(token, maxAge) {
  return `ta_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${SECURE_COOKIES ? '; Secure' : ''}`;
}
function currentUser(req) {
  const t = cookies(req).ta_session; if (!t) return null;
  const u = q.sessionUser.get(t);
  if (!u || u.expires < Date.now()) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role, created: u.created };
}
const needUser = req => currentUser(req) || fail(401, 'Avval tizimga kiring');
const isStaff = u => !!u && (u.role === 'teacher' || u.role === 'admin');   // o'qituvchi yoki admin
const isFree = u => !!u && u.role === 'teacher';   // faqat o'qituvchi darslarni ketma-ketliksiz ko'radi; admin talabadek o'qiydi
const needAdmin = req => { const u = needUser(req); if (u.role !== 'admin') fail(403, "Bu amal faqat administrator uchun"); return u; };
const needTeacher = req => { const u = needUser(req); if (!isStaff(u)) fail(403, "Bu amal faqat o'qituvchi uchun"); return u; };
const publicUser = u => u && ({ id: u.id, name: u.name, email: u.email, role: u.role, created: u.created });

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
function checkPassword(pw, stored) {
  const [s, h] = String(stored).split(':');
  const want = Buffer.from(h || '', 'hex');
  const got = crypto.scryptSync(pw, Buffer.from(s || '', 'hex'), 64);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
const safeEqual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// Kirish urinishlarini cheklash: 15 daqiqada IP bo'yicha 10 ta xato
const failedLogins = new Map();
function loginLimited(ip) {
  const r = failedLogins.get(ip); if (!r) return false;
  if (Date.now() - r.first > 15 * 60e3) { failedLogins.delete(ip); return false; }
  return r.count >= 10;
}
function noteFailedLogin(ip) {
  const r = failedLogins.get(ip);
  if (!r || Date.now() - r.first > 15 * 60e3) failedLogins.set(ip, { first: Date.now(), count: 1 }); else r.count++;
}

function progressMap(uid) {
  const m = {};
  for (const r of q.progress.all(uid)) m[r.lesson] = { watched: !!r.watched, best: r.best, tries: r.tries, passed: !!r.passed };
  return m;
}
const isUnlocked = (user, prog, i) => isFree(user) || i === 0 || !!prog[LESSONS[i - 1].key]?.passed;
function lessonFor(user, key) {
  const i = IDX.get(key); if (i === undefined) fail(404, 'Dars topilmadi');
  const prog = progressMap(user.id);
  if (!isUnlocked(user, prog, i)) fail(403, `Bu dars yopiq: oldingi dars testidan kamida ${PASS}% oling`);
  return { i, lesson: LESSONS[i], prog };
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const avgOf = prog => Math.round(LESSONS.reduce((s, l) => s + (prog[l.key]?.best || 0), 0) / LESSONS.length);
const certJson = c => c && { id: c.id, name: c.name, avg: c.avg, issued: c.issued };

/* ---------- API ---------- */
const routes = [];
const route = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

const renewSession = db.prepare('UPDATE sessions SET expires = ? WHERE token = ?');
route('GET', '/api/me', async (req, res) => {
  const user = currentUser(req);
  if (user) {
    // Sessiyani har tashrifda uzaytiramiz: foydalanuvchi qayta parol kiritmasligi uchun
    const t = cookies(req).ta_session;
    renewSession.run(Date.now() + SESSION_DAYS * 864e5, t);
    res.setHeader('Set-Cookie', sessionCookie(t, SESSION_DAYS * 86400));
  }
  return { user: publicUser(user) };
});

route('POST', '/api/register', async (req, res) => {
  const b = await readJson(req);
  const name = String(b.name || '').trim().replace(/\s+/g, ' ');
  const email = String(b.email || '').trim().toLowerCase();
  const pw = String(b.password || '');
  if (name.length < 3 || name.length > 60) fail(400, "Ism-familiya 3–60 belgidan iborat bo'lsin");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) fail(400, "Email manzil noto'g'ri");
  if (pw.length < 6 || pw.length > 200) fail(400, "Parol kamida 6 belgidan iborat bo'lsin");
  let role = 'student';
  if (b.teacherCode) { if (!safeEqual(String(b.teacherCode).trim().toUpperCase(), TEACHER_CODE.toUpperCase())) fail(400, "O'qituvchi kodi noto'g'ri"); role = 'teacher'; }
  if (q.userByEmail.get(email)) fail(409, "Siz bu email bilan avval ro'yxatdan o'tgansiz — parolingiz bilan kiring");
  const { lastInsertRowid } = q.addUser.run(name, email, hashPassword(pw), role, now());
  const token = crypto.randomBytes(32).toString('hex');
  q.addSession.run(token, Number(lastInsertRowid), Date.now() + SESSION_DAYS * 864e5);
  res.setHeader('Set-Cookie', sessionCookie(token, SESSION_DAYS * 86400));
  return { user: { id: Number(lastInsertRowid), name, email, role } };
});

route('POST', '/api/login', async (req, res) => {
  const ip = req.socket.remoteAddress;
  if (loginLimited(ip)) fail(429, "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring");
  const b = await readJson(req);
  const u = q.userByEmail.get(String(b.email || '').trim().toLowerCase());
  if (!u || !checkPassword(String(b.password || ''), u.pass)) { noteFailedLogin(ip); fail(401, "Email yoki parol noto'g'ri"); }
  failedLogins.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  q.addSession.run(token, u.id, Date.now() + SESSION_DAYS * 864e5);
  res.setHeader('Set-Cookie', sessionCookie(token, SESSION_DAYS * 86400));
  return { user: publicUser(u) };
});

route('POST', '/api/logout', async (req, res) => {
  const t = cookies(req).ta_session; if (t) q.delSession.run(t);
  res.setHeader('Set-Cookie', sessionCookie('', 0));
  return { ok: true };
});

/* Dars videosi: 1) o'qituvchi yuklagan fayl, 2) o'qituvchi kiritgan YouTube havola, 3) standart YouTube video */
const ytGet = db.prepare('SELECT * FROM youtube WHERE lesson = ?');
const ytSet = db.prepare(`INSERT INTO youtube(lesson,yt_id,title,duration,updated) VALUES(?,?,?,?,?)
  ON CONFLICT(lesson) DO UPDATE SET yt_id=excluded.yt_id,title=excluded.title,duration=excluded.duration,updated=excluded.updated`);
const ytDel = db.prepare('DELETE FROM youtube WHERE lesson = ?');
function lessonVideo(key) {
  const f = q.video.get(key);
  if (f) return { kind: 'file', v: f.uploaded, duration: f.duration || 0, name: f.name };
  const o = ytGet.get(key);
  if (o) return { kind: 'yt', id: o.yt_id, duration: o.duration || 0, name: o.title, custom: true };
  const d = DEFAULT_YT[key];
  if (d) return { kind: 'yt', id: d.id, duration: d.dur || 0, name: d.title, channel: d.channel };
  return null;
}

route('GET', '/api/course', async req => {
  const user = currentUser(req), lang = getLang(req);
  return {
    pass: PASS, lang,
    modules: MODULES.map((m, mi) => {
      const tm = tMod(lang, mi);
      return {
        title: tm ? tm.title : m.title, desc: tm ? tm.desc : m.desc, icon: m.icon,
        lessons: m.lessons.map((l, li) => {
          const key = l.k || `${mi}-${li}`;   // yangi darslarning kaliti alohida (eski progress saqlanadi)
          const v = lessonVideo(key);
          if (v && v.kind === 'file' && !isStaff(user)) delete v.name;
          const th = THEORY[key];
          return { key, title: (tm && tm.lessons[li] && tm.lessons[li][0]) || l.t, questions: l.q.length, video: v, theory: th ? (th[lang] || th.uz) : null, material: !!materialFile(key, lang) };
        })
      };
    }),
    progress: user ? progressMap(user.id) : {},
    certificate: user ? certJson(q.certByUser.get(user.id)) : null
  };
});

route('POST', '/api/lessons/:key/start', async (req, res, p) => {
  const user = needUser(req);
  const { lesson, prog } = lessonFor(user, p.key);
  if (!lessonVideo(lesson.key)) fail(404, 'Bu dars uchun video yuklanmagan');
  q.ensureProg.run(user.id, lesson.key);
  if (!prog[lesson.key]?.watched) q.setStarted.run(Date.now(), now(), user.id, lesson.key);
  return { ok: true };
});

route('POST', '/api/lessons/:key/watched', async (req, res, p) => {
  const user = needUser(req);
  const { lesson } = lessonFor(user, p.key);
  const v = lessonVideo(lesson.key); if (!v) fail(404, 'Bu dars uchun video yuklanmagan');
  q.ensureProg.run(user.id, lesson.key);
  const row = q.progress.all(user.id).find(r => r.lesson === lesson.key);
  if (!row.watched && !isFree(user)) {
    if (!row.started) fail(400, "Videoni boshidan ko'ring");
    // Pleyer tezligi 2x bilan cheklangan, shuning uchun kamida davomiylikning yarmi o'tgan bo'lishi kerak
    const minMs = v.duration > 0 ? v.duration * 500 - 3000 : 0;
    if (Date.now() - row.started < minMs) fail(400, "Video to'liq ko'rilmagan. Videoni boshidan oxirigacha ko'ring");
  }
  q.setWatched.run(now(), user.id, lesson.key);
  return { progress: progressMap(user.id)[lesson.key] };
});

route('GET', '/api/lessons/:key/test', async (req, res, p) => {
  const user = needUser(req);
  const { lesson, prog } = lessonFor(user, p.key);
  if (!prog[lesson.key]?.watched && !isFree(user)) fail(403, "Test videoni oxirigacha ko'rgandan keyin ochiladi");
  const perm = lesson.q.map(() => shuffle([0, 1, 2, 3]));
  const id = crypto.randomBytes(16).toString('hex');
  q.addAttempt.run(id, user.id, lesson.key, JSON.stringify(perm), Date.now());
  const tm = tMod(getLang(req), lesson.mi), tq = tm && tm.lessons[lesson.li] && tm.lessons[lesson.li][1];
  const src = tq && tq.length === lesson.q.length ? tq : lesson.q; // tarjima bo'lmasa o'zbekcha
  return { attemptId: id, pass: PASS, questions: src.map((qq, qi) => ({ q: qq[0], options: perm[qi].map(o => qq[o + 1]) })) };
});

route('POST', '/api/attempts/:id', async (req, res, p) => {
  const user = needUser(req);
  const a = q.attempt.get(p.id);
  if (!a || a.user_id !== user.id) fail(404, 'Test urinishi topilmadi');
  if (a.done) fail(409, 'Bu urinish allaqachon topshirilgan');
  const lesson = LESSONS[IDX.get(a.lesson)];
  const perm = JSON.parse(a.perm);
  const b = await readJson(req);
  const ans = Array.isArray(b.answers) ? b.answers : [];
  if (ans.length !== perm.length || ans.some(x => !Number.isInteger(x) || x < 0 || x > 3)) fail(400, 'Barcha savollarga javob bering');
  const results = ans.map((pos, qi) => ({ chosen: pos, correct: perm[qi][pos] === 0, correctPos: perm[qi].indexOf(0) }));
  const score = results.filter(r => r.correct).length;
  const pct = Math.round(score / perm.length * 100);
  const passed = pct >= PASS;
  q.finishAttempt.run(a.id);
  q.ensureProg.run(user.id, lesson.key);
  q.setResult.run(pct, passed ? 1 : 0, now(), user.id, lesson.key);
  // Kursning barcha darslari topshirilgan bo'lsa — sertifikat avtomatik beriladi
  let newCertificate = null;
  if (passed && !isFree(user) && !q.certByUser.get(user.id)) {
    const all = progressMap(user.id);
    if (LESSONS.every(l => all[l.key]?.passed)) newCertificate = issueCertificate(user, user.name);
  }
  // Topshirilmagan bo'lsa to'g'ri javoblar oshkor qilinmaydi
  return { score, total: perm.length, pct, passed, results: results.map(r => ({ chosen: r.chosen, correct: r.correct, correctPos: passed ? r.correctPos : null })), progress: progressMap(user.id)[lesson.key], newCertificate };
});

/* Video yuklash (faqat o'qituvchi): so'rov tanasi — video faylning o'zi */
route('PUT', '/api/lessons/:key/video', async (req, res, p) => {
  needTeacher(req);
  const i = IDX.get(p.key); if (i === undefined) fail(404, 'Dars topilmadi');
  const mime = String(req.headers['content-type'] || '').split(';')[0].trim();
  if (!/^video\/[\w.+-]+$/.test(mime)) fail(415, 'Faqat video fayl yuklash mumkin');
  const len = Number(req.headers['content-length'] || 0);
  if (len > MAX_UPLOAD) fail(413, 'Video hajmi 4 GB dan oshmasin');
  let name = 'video'; try { name = decodeURIComponent(String(req.headers['x-filename'] || 'video')).slice(0, 200); } catch {}
  const duration = Math.max(0, Number(req.headers['x-duration']) || 0);
  const ext = ({ 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/ogg': '.ogv', 'video/quicktime': '.mov' })[mime] || '.bin';
  const tmp = path.join(VIDEOS, `upload-${crypto.randomBytes(8).toString('hex')}.tmp`);
  let size = 0;
  req.on('data', c => { size += c.length; if (size > MAX_UPLOAD) req.destroy(new HttpError(413, 'Video hajmi 4 GB dan oshmasin')); });
  try { await pipeline(req, fs.createWriteStream(tmp)); }
  catch (e) { fs.rm(tmp, { force: true }, () => {}); throw e instanceof HttpError ? e : new HttpError(400, 'Yuklash uzildi'); }
  if (!size) { fs.rm(tmp, { force: true }, () => {}); fail(400, "Fayl bo'sh"); }
  const file = `${p.key}-${Date.now()}${ext}`;
  fs.renameSync(tmp, path.join(VIDEOS, file));
  const old = q.video.get(p.key);
  q.upsertVideo.run(p.key, file, name, mime, size, duration, now());
  if (old && old.file !== file) fs.rm(path.join(VIDEOS, old.file), { force: true }, () => {});
  return { ok: true, video: { v: now(), duration, name } };
});

route('DELETE', '/api/lessons/:key/video', async (req, res, p) => {
  needTeacher(req);
  const v = q.video.get(p.key); if (!v) fail(404, 'Video topilmadi');
  q.delVideo.run(p.key);
  fs.rm(path.join(VIDEOS, v.file), { force: true }, () => {});
  return { ok: true };
});

/* O'qituvchi: darsga YouTube video havolasini biriktirish */
function parseYoutubeId(s) {
  s = String(s || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u; try { u = new URL(s); } catch { return null; }
  const h = u.hostname.replace(/^www\.|^m\./, '');
  let id = null;
  if (h === 'youtu.be') id = u.pathname.slice(1, 12);
  else if (h.endsWith('youtube.com') || h.endsWith('youtube-nocookie.com')) {
    id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/) || [])[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
async function youtubeInfo(id) {
  const info = { title: null, duration: 0 };
  const o = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`).catch(() => null);
  if (!o || !o.ok) fail(400, "Bu video topilmadi yoki uni saytga joylashtirishga ruxsat berilmagan");
  info.title = (await o.json().catch(() => ({}))).title || null;
  try {
    const page = await (await fetch(`https://www.youtube.com/watch?v=${id}`, { headers: { 'Accept-Language': 'en' } })).text();
    const m = page.match(/"lengthSeconds":"(\d+)"/); if (m) info.duration = Number(m[1]);
  } catch {}
  return info;
}
route('PUT', '/api/lessons/:key/youtube', async (req, res, p) => {
  needTeacher(req);
  if (!IDX.has(p.key)) fail(404, 'Dars topilmadi');
  const b = await readJson(req);
  const id = parseYoutubeId(b.url); if (!id) fail(400, "YouTube havolasi noto'g'ri");
  const info = await youtubeInfo(id);
  ytSet.run(p.key, id, info.title, info.duration, now());
  return { ok: true, video: lessonVideo(p.key) };
});
route('DELETE', '/api/lessons/:key/youtube', async (req, res, p) => {
  needTeacher(req);
  ytDel.run(p.key);
  return { ok: true, video: lessonVideo(p.key) };
});

/* Nazariy material (PDF): faqat tizimga kirgan va darsi ochiq foydalanuvchiga, faqat sayt ichida ko'rish uchun */
const MATERIALS = path.join(ROOT, 'materials');
function materialFile(key, lang) {
  for (const l of [lang, 'uz']) { const f = path.join(MATERIALS, l, `${key}.pdf`); if (fs.existsSync(f)) return f; }
  return null;
}
route('GET', '/api/materials/:key', async (req, res, p) => {
  const user = needUser(req);
  const { lesson } = lessonFor(user, p.key);
  // Faqat sayt ichidagi ko'ruvchi so'rashi mumkin (to'g'ridan-to'g'ri havola orqali ochilmaydi)
  if (req.headers['x-requested-with'] !== 'TarmoqAkademiya') fail(403, "Material faqat sayt ichida ochiladi");
  const fp = materialFile(lesson.key, getLang(req)); if (!fp) fail(404, "Bu dars uchun material hali tayyor emas");
  const buf = fs.readFileSync(fp);
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': buf.length, 'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' });
  res.end(buf);
  return undefined;
});

/* Video striming (Range so'rovlari bilan) */
route('GET', '/api/videos/:key', async (req, res, p) => {
  const user = needUser(req);
  const { lesson } = lessonFor(user, p.key);
  const v = q.video.get(lesson.key); if (!v) fail(404, 'Video topilmadi');
  const fp = path.join(VIDEOS, v.file);
  let stat; try { stat = fs.statSync(fp); } catch { fail(404, 'Video fayli topilmadi'); }
  const total = stat.size, range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  const head = { 'Content-Type': v.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (range) {
    let start = range[1] ? Number(range[1]) : total - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : total - 1;
    if (!range[1] && !range[2]) { start = 0; end = total - 1; }
    end = Math.min(end, total - 1);
    if (start > end || start < 0) { res.writeHead(416, { 'Content-Range': `bytes */${total}` }); return res.end(); }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${total}`, 'Content-Length': end - start + 1 });
    fs.createReadStream(fp, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...head, 'Content-Length': total });
    fs.createReadStream(fp).pipe(res);
  }
  return undefined;
});

/* Sertifikat */
route('POST', '/api/certificate', async req => {
  const user = needUser(req);
  const prog = progressMap(user.id);
  const left = LESSONS.filter(l => !prog[l.key]?.passed).length;
  if (left) fail(403, `Sertifikat uchun yana ${left} ta darsni tugatish kerak`);
  const existing = q.certByUser.get(user.id);
  if (existing) return { certificate: certJson(existing) };
  const b = await readJson(req);
  return { certificate: issueCertificate(user, b.name) };
});
function issueCertificate(user, nameIn) {
  const existing = q.certByUser.get(user.id);
  if (existing) return certJson(existing);
  const name = String(nameIn || user.name).trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 60) fail(400, "Ism-familiyani to'liq kiriting");
  let id; do { id = `TA-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`; } while (q.certById.get(id));
  q.addCert.run(id, user.id, name, avgOf(progressMap(user.id)), now());
  return certJson(q.certById.get(id));
}

route('GET', '/api/certificates/:id', async (req, res, p) => {
  const c = q.certById.get(String(p.id).toUpperCase());
  if (!c) fail(404, 'Bunday sertifikat topilmadi');
  return { certificate: { ...certJson(c), course: 'Kompyuter tarmoqlari', lessons: LESSONS.length, modules: MODULES.length } };
});

/* O'qituvchi: talabalar ro'yxati */
route('GET', '/api/admin/students', async req => {
  needTeacher(req);
  return {
    totalLessons: LESSONS.length,
    users: q.students.all().map(s => ({
      id: s.id, name: s.name, email: s.email, role: s.role, created: s.created, lastActive: s.lastActive,
      passed: s.passed, avg: Math.round(s.bestSum / LESSONS.length), certId: s.certId, practiceBest: s.practiceBest
    }))
  };
});

/* ---------- O'quv hujjatlari (PDF): sayt ichidagi ko'ruvchi uchun, kirish shart emas ---------- */
const DOCS_DIR = path.join(ROOT, 'docs');
const DOC_NAMES = new Set(['konseptual-asos', 'oquv-metodik-reja', 'maruza-matni', 'taqdimot', 'platforma']);
route('GET', '/api/docs/:name', async (req, res, p) => {
  if (!DOC_NAMES.has(p.name)) fail(404, 'Hujjat topilmadi');
  if (req.headers['x-requested-with'] !== 'TarmoqAkademiya') fail(403, "Material faqat sayt ichida ochiladi");
  const fp = path.join(DOCS_DIR, `${p.name}.pdf`); if (!fs.existsSync(fp)) fail(404, 'Hujjat hali tayyor emas');
  const buf = fs.readFileSync(fp);
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': buf.length, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(buf); return undefined;
});
route('GET', '/api/docs', async () => ({ docs: [...DOC_NAMES].map(n => ({ name: n, ready: fs.existsSync(path.join(DOCS_DIR, `${n}.pdf`)) })) }));

/* ---------- Interaktiv mashg'ulot natijalari ---------- */
db.exec(`CREATE TABLE IF NOT EXISTS practice(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, best INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0, tasks INTEGER NOT NULL DEFAULT 0, updated TEXT)`);
route('POST', '/api/practice/result', async req => {
  const user = needUser(req); const b = await readJson(req);
  const score = Math.round(Number(b.score)), total = Math.round(Number(b.total));
  if (!(total >= 10 && total <= 100 && score >= 0 && score <= total)) fail(400, "Noto'g'ri so'rov formati");
  const pct = Math.round(score / total * 100);
  db.prepare(`INSERT INTO practice(user_id,best,last,tries,updated) VALUES(?,?,?,1,?)
    ON CONFLICT(user_id) DO UPDATE SET best=MAX(best,excluded.best),last=excluded.last,tries=tries+1,updated=excluded.updated`).run(user.id, pct, pct, now());
  return { pct, practice: db.prepare('SELECT best,last,tries,tasks FROM practice WHERE user_id=?').get(user.id) };
});
route('POST', '/api/practice/task', async req => {
  const user = needUser(req);
  db.prepare(`INSERT INTO practice(user_id,tasks,updated) VALUES(?,1,?) ON CONFLICT(user_id) DO UPDATE SET tasks=tasks+1,updated=excluded.updated`).run(user.id, now());
  return { ok: true };
});
route('GET', '/api/practice/me', async req => {
  const user = needUser(req);
  return { practice: db.prepare('SELECT best,last,tries,tasks FROM practice WHERE user_id=?').get(user.id) || null };
});

/* ---------- AI yordamchi ---------- */
const ASSISTANT = createAssistant(ROOT, LESSONS.map(l => ({
  key: l.key, title: lang => (lang !== 'uz' && COURSE_I18N[lang]?.[l.mi]?.lessons?.[l.li]?.[0]) || l.title
})), () => {
  const key = process.env.GROQ_API_KEY || cfg.groqKey;
  return key ? { key, model: process.env.GROQ_MODEL || cfg.groqModel } : null;
});
const aiHits = new Map();   // IP bo'yicha: 10 daqiqada 40 ta savol
route('POST', '/api/assistant', async req => {
  const ip = req.socket.remoteAddress, now = Date.now();
  const r = aiHits.get(ip);
  if (!r || now - r.first > 10 * 60e3) aiHits.set(ip, { first: now, count: 1 });
  else if (++r.count > 40) fail(429, "Savollar juda ko'p. Bir necha daqiqadan keyin qayta urinib ko'ring");
  const b = await readJson(req);
  const qq = String(b.q || '').trim().slice(0, 600);
  if (!qq) fail(400, 'Savolni yozing');
  return ASSISTANT.answer(getLang(req), qq, b.history);
});
route('GET', '/api/admin/ai', async req => {
  needAdmin(req);
  const k = process.env.GROQ_API_KEY || cfg.groqKey;
  return { enabled: !!k, fromEnv: !!process.env.GROQ_API_KEY, masked: k ? k.slice(0, 4) + '…' + k.slice(-4) : null, model: process.env.GROQ_MODEL || cfg.groqModel || 'llama-3.3-70b-versatile' };
});
route('POST', '/api/admin/ai', async req => {
  needAdmin(req);
  if (process.env.GROQ_API_KEY) fail(400, "Kalit server sozlamasida belgilangan");
  const b = await readJson(req);
  const key = String(b.key || '').trim();
  if (key && !/^[A-Za-z0-9_\-]{20,200}$/.test(key)) fail(400, "Kalit noto'g'ri ko'rinishda");
  if (key) cfg.groqKey = key; else delete cfg.groqKey;
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  return { enabled: !!key };
});

/* ---------- Admin paneli ---------- */
route('GET', '/api/admin/overview', async req => {
  needAdmin(req);
  const byRole = Object.fromEntries(db.prepare('SELECT role, COUNT(*) c FROM users GROUP BY role').all().map(r => [r.role, r.c]));
  const students = db.prepare("SELECT id FROM users WHERE role='student'").all().map(r => r.id);
  const passedBy = new Map(db.prepare('SELECT user_id, COUNT(*) c FROM progress WHERE passed=1 GROUP BY user_id').all().map(r => [r.user_id, r.c]));
  const avgProgress = students.length ? Math.round(students.reduce((s, id) => s + (passedBy.get(id) || 0), 0) / students.length / LESSONS.length * 100) : 0;
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const ls = new Map(db.prepare(`SELECT lesson, SUM(tries) tries, SUM(passed) passed, SUM(watched) watched,
    ROUND(AVG(CASE WHEN tries>0 THEN best END)) avg FROM progress GROUP BY lesson`).all().map(r => [r.lesson, r]));
  const pr = db.prepare('SELECT COUNT(*) c, ROUND(AVG(best)) avg FROM practice WHERE tries>0').get();
  return {
    totals: {
      users: Object.values(byRole).reduce((a, b) => a + b, 0), students: byRole.student || 0, teachers: byRole.teacher || 0, admins: byRole.admin || 0,
      certificates: db.prepare('SELECT COUNT(*) c FROM certificates').get().c,
      lessonsPassed: db.prepare('SELECT COUNT(*) c FROM progress WHERE passed=1').get().c,
      attempts: db.prepare('SELECT COALESCE(SUM(tries),0) c FROM progress').get().c,
      activeWeek: db.prepare('SELECT COUNT(DISTINCT user_id) c FROM progress WHERE updated >= ?').get(weekAgo).c,
      avgProgress, practiceUsers: pr.c, practiceAvg: pr.avg || 0,
      videos: LESSONS.filter(l => lessonVideo(l.key)).length, materials: LESSONS.filter(l => materialFile(l.key, 'uz')).length, lessons: LESSONS.length
    },
    lessons: LESSONS.map(l => { const r = ls.get(l.key) || {}; return { key: l.key, title: l.title, watched: r.watched || 0, tries: r.tries || 0, passed: r.passed || 0, avg: r.avg || 0 }; }),
    recent: db.prepare('SELECT name, email, role, created FROM users ORDER BY created DESC LIMIT 6').all()
  };
});
route('PUT', '/api/admin/users/:id/role', async (req, res, p) => {
  const admin = needAdmin(req); const id = Number(p.id); const b = await readJson(req);
  if (!['student', 'teacher', 'admin'].includes(b.role)) fail(400, "Noto'g'ri rol");
  if (id === admin.id) fail(400, "O'z rolingizni o'zgartira olmaysiz");
  if (!db.prepare('SELECT id FROM users WHERE id=?').get(id)) fail(404, 'Foydalanuvchi topilmadi');
  db.prepare('UPDATE users SET role=? WHERE id=?').run(b.role, id);
  return { ok: true };
});
route('POST', '/api/admin/users/:id/reset', async (req, res, p) => {
  needAdmin(req); const id = Number(p.id);
  if (!db.prepare('SELECT id FROM users WHERE id=?').get(id)) fail(404, 'Foydalanuvchi topilmadi');
  for (const t of ['progress', 'attempts', 'certificates', 'practice']) db.prepare(`DELETE FROM ${t} WHERE user_id=?`).run(id);
  return { ok: true };
});
route('DELETE', '/api/admin/users/:id', async (req, res, p) => {
  const admin = needAdmin(req); const id = Number(p.id);
  if (id === admin.id) fail(400, "O'zingizni o'chira olmaysiz");
  if (!db.prepare('DELETE FROM users WHERE id=?').run(id).changes) fail(404, 'Foydalanuvchi topilmadi');
  return { ok: true };
});
route('GET', '/api/admin/certificates', async req => {
  needAdmin(req);
  return { certificates: db.prepare('SELECT c.id, c.name, c.avg, c.issued, u.email FROM certificates c LEFT JOIN users u ON u.id=c.user_id ORDER BY c.issued DESC').all() };
});
route('DELETE', '/api/admin/certificates/:id', async (req, res, p) => {
  needAdmin(req);
  if (!db.prepare('DELETE FROM certificates WHERE id=?').run(String(p.id).toUpperCase()).changes) fail(404, 'Bunday sertifikat topilmadi');
  return { ok: true };
});
route('GET', '/api/admin/settings', async req => {
  needAdmin(req);
  return { teacherCode: TEACHER_CODE, fromEnv: !!process.env.TEACHER_CODE, pass: PASS, lessons: LESSONS.length, questions: LESSONS[0].q.length, dataDir: DATA };
});
route('POST', '/api/admin/settings/teacher-code', async req => {
  needAdmin(req);
  if (process.env.TEACHER_CODE) fail(400, "Kod server sozlamasida belgilangan, bu yerdan o'zgartirib bo'lmaydi");
  TEACHER_CODE = crypto.randomBytes(4).toString('hex').toUpperCase();
  cfg.teacherCode = TEACHER_CODE; fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  return { teacherCode: TEACHER_CODE };
});

/* ---------- Statik fayllar ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json' };
function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? 'index.html' : pathname.startsWith('/verify') ? 'verify.html' : pathname === '/admin' ? 'admin.html' : pathname === '/practice' ? 'practice.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const fp = path.resolve(PUB, rel);
  if (!fp.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(fp, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Sahifa topilmadi'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' });
    fs.createReadStream(fp).pipe(res);
  });
}

/* ---------- Server ---------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (!url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      return serveStatic(req, res, url.pathname);
    }
    // CSRF himoyasi: o'zgartiruvchi so'rovlar faqat shu saytning o'zidan
    if (req.method !== 'GET' && req.headers.origin) {
      let host = ''; try { host = new URL(req.headers.origin).host; } catch {}
      if (host !== req.headers.host) fail(403, "Ruxsat etilmagan so'rov manbasi");
    }
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = r.re.exec(url.pathname); if (!m) continue;
      const params = Object.fromEntries(Object.entries(m.groups || {}).map(([k, v]) => [k, decodeURIComponent(v)]));
      const out = await r.fn(req, res, params);
      if (out !== undefined && !res.headersSent) send(res, 200, out);
      return;
    }
    fail(404, "API manzili topilmadi");
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Serverda xatolik yuz berdi' : e.message });
    else res.destroy();
  }
});
server.requestTimeout = 0; // katta video yuklashlar uzilib qolmasligi uchun
server.on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log(`${new Date().toISOString()} Server allaqachon ishlab turibdi (port ${PORT}).`); process.exit(0); }
  throw e;
});
server.listen(PORT, HOST, () => {
  console.log(`\nTarmoqAkademiya ishga tushdi:  http://localhost:${PORT}`);
  console.log(`O'qituvchi sifatida ro'yxatdan o'tish kodi:  ${TEACHER_CODE}`);
  console.log(`Ma'lumotlar papkasi:  ${DATA}\n`);
});
