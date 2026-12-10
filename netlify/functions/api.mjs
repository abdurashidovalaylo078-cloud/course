/*
 * TarmoqAkademiya — Netlify uchun server (Netlify Functions + Netlify Blobs).
 * server.js dagi API ning o'zi, faqat ma'lumotlar SQLite o'rniga Netlify Blobs da saqlanadi.
 * Kompyuterda ishlatish uchun avvalgidek: node server.js
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
// Netlify'da qo'shimcha fayllar (kurs ma'lumotlari, materials-src) qayerga joylashganini topamiz
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = [process.env.LAMBDA_TASK_ROOT, process.cwd(), path.resolve(HERE, '../..'), path.resolve(HERE, '../../..'), HERE]
  .filter(Boolean).find(d => fs.existsSync(path.join(d, 'course-data.js'))) || process.cwd();
const { MODULES } = require(path.join(ROOT, 'course-data.js'));
const { COURSE_I18N } = require(path.join(ROOT, 'course-i18n.js'));
const { VIDEOS: DEFAULT_YT } = require(path.join(ROOT, 'videos-data.js'));
const { THEORY } = require(path.join(ROOT, 'theory-data.js'));
const { createAssistant } = require(path.join(ROOT, 'assistant.js'));

const PASS = 60, SESSION_DAYS = 365;
const DOC_NAMES = new Set(['konseptual-asos', 'oquv-metodik-reja', 'maruza-matni', 'taqdimot', 'platforma']);
const LESSONS = [];
MODULES.forEach((m, mi) => m.lessons.forEach((l, li) => LESSONS.push({ mi, li, key: l.k || `${mi}-${li}`, title: l.t, q: l.q })));
const IDX = new Map(LESSONS.map((l, i) => [l.key, i]));


/* ---------- yordamchilar ---------- */
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (s, m) => { throw new HttpError(s, m); };
const now = () => new Date().toISOString();
const rid = (n = 16) => crypto.randomBytes(n).toString('hex');
const getLang = req => { const l = String(req.headers.get('x-lang') || '').toLowerCase(); return COURSE_I18N[l] ? l : 'uz'; };
const tMod = (lang, mi) => (lang !== 'uz' && COURSE_I18N[lang] && COURSE_I18N[lang][mi]) || null;
const cookies = req => Object.fromEntries((req.headers.get('cookie') || '').split(';').map(p => p.trim()).filter(p => p.includes('=')).map(p => [p.slice(0, p.indexOf('=')), decodeURIComponent(p.slice(p.indexOf('=') + 1))]));
const sessionCookie = (t, maxAge, secure) => `ta_session=${t}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
function hashPassword(pw) { const salt = crypto.randomBytes(16); return salt.toString('hex') + ':' + crypto.scryptSync(pw, salt, 64).toString('hex'); }
function checkPassword(pw, stored) { const [s, h] = String(stored).split(':'); const want = Buffer.from(h || '', 'hex'); const got = crypto.scryptSync(pw, Buffer.from(s || '', 'hex'), 64); return want.length === got.length && crypto.timingSafeEqual(want, got); }
const safeEqual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const isStaff = u => !!u && (u.role === 'teacher' || u.role === 'admin');
const isFree = u => !!u && u.role === 'teacher';
// Netlify sozlamasidagi ADMIN_EMAILS ro'yxatidagi emaillar har doim administrator,
// TEACHER_EMAILS ro'yxatidagilar esa (admin bo'lmasa) o'qituvchi bo'ladi
const emailSet = v => new Set(String(v || '').toLowerCase().split(/[\s,;]+/).filter(Boolean));
const withRole = u => {
  if (!u) return u;
  const e = String(u.email).toLowerCase();
  if (emailSet(process.env.ADMIN_EMAILS).has(e)) return { ...u, role: 'admin' };
  if (emailSet(process.env.TEACHER_EMAILS).has(e) && u.role !== 'admin') return { ...u, role: 'teacher' };
  return u;
};
const publicUser = u => u && ({ id: u.id, name: u.name, email: u.email, role: u.role, created: u.created });
const certJson = c => c && { id: c.id, name: c.name, avg: c.avg, issued: c.issued };
const fileSecret = siteId => crypto.createHash('sha256').update('ta-files:' + (siteId || 'local')).digest('hex').slice(0, 24);

// Cheklovlar (bitta funksiya nusxasi ichida)
const failedLogins = new Map(), aiHits = new Map();

/* ---------- ma'lumotlar ombori ---------- */
// store: { get(key) → obj|null, set(key, obj), del(key), keys(prefix) → [key] }
function makeDb(store) {
  return {
    get: k => store.get(k), set: (k, v) => store.set(k, v), del: k => store.del(k), keys: p => store.keys(p),
    async user(id) { return id ? withRole(await store.get('u/' + id)) : null; },
    async allUsers() { return (await Promise.all((await store.keys('u/')).map(k => store.get(k)))).filter(Boolean).map(withRole); },
    async prog(uid) { return (await store.get('p/' + uid)) || {}; },
    async cfg() {
      let c = await store.get('cfg');
      if (!c) { c = { teacherCode: rid(4).toUpperCase() }; await store.set('cfg', c); }
      return c;
    },
    async yt() { return (await store.get('yt')) || {}; }
  };
}

/* ---------- API ---------- */
const routes = [];
const route = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

let ASSISTANT = null;
const assistant = () => ASSISTANT ||= createAssistant(ROOT, LESSONS.map(l => ({ key: l.key, title: lang => (lang !== 'uz' && COURSE_I18N[lang]?.[l.mi]?.lessons?.[l.li]?.[0]) || l.title })), () => ASSISTANT_KEY);
let ASSISTANT_KEY = null;

async function lessonVideo(x, key) {
  const o = (await x.ytMap())[key];
  if (o) return { kind: 'yt', id: o.id, duration: o.duration || 0, name: o.title, custom: true };
  const d = DEFAULT_YT[key];
  return d ? { kind: 'yt', id: d.id, duration: d.dur || 0, name: d.title, channel: d.channel } : null;
}
function progressView(p) { const m = {}; for (const [k, r] of Object.entries(p)) m[k] = { watched: !!r.watched, best: r.best || 0, tries: r.tries || 0, passed: !!r.passed }; return m; }
const isUnlocked = (user, prog, i) => isFree(user) || i === 0 || !!prog[LESSONS[i - 1].key]?.passed;
async function lessonFor(x, user, key) {
  const i = IDX.get(key); if (i === undefined) fail(404, 'Dars topilmadi');
  const prog = await x.db.prog(user.id);
  if (!isUnlocked(user, prog, i)) fail(403, `Bu dars yopiq: oldingi dars testidan kamida ${PASS}% oling`);
  return { i, lesson: LESSONS[i], prog };
}
const avgOf = prog => Math.round(LESSONS.reduce((s, l) => s + (prog[l.key]?.best || 0), 0) / LESSONS.length);
async function issueCertificate(x, user, nameIn) {
  const ex = await x.db.get('cu/' + user.id);
  if (ex) return certJson(await x.db.get('c/' + ex.id));
  const name = String(nameIn || user.name).trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 60) fail(400, "Ism-familiyani to'liq kiriting");
  let id; do { id = `TA-${new Date().getFullYear()}-${rid(4).toUpperCase()}`; } while (await x.db.get('c/' + id));
  const c = { id, uid: user.id, name, avg: avgOf(await x.db.prog(user.id)), issued: now() };
  await x.db.set('c/' + id, c); await x.db.set('cu/' + user.id, { id });
  return certJson(c);
}
async function newSession(x, uid) {
  const token = rid(32);
  await x.db.set('s/' + token, { uid, expires: Date.now() + SESSION_DAYS * 864e5 });
  x.setCookie(sessionCookie(token, SESSION_DAYS * 86400, x.secure));
}
async function fetchFile(x, rel) {
  const r = await fetch(new URL(`/_files/${x.secret}/${rel}`, x.origin));
  return r.ok ? r : null;
}

route('GET', '/api/me', async x => {
  if (x.user) { await x.db.set('s/' + x.token, { uid: x.user.id, expires: Date.now() + SESSION_DAYS * 864e5 }); x.setCookie(sessionCookie(x.token, SESSION_DAYS * 86400, x.secure)); }
  return { user: publicUser(x.user) };
});
route('POST', '/api/register', async x => {
  const b = await x.json();
  const name = String(b.name || '').trim().replace(/\s+/g, ' ');
  const email = String(b.email || '').trim().toLowerCase();
  const pw = String(b.password || '');
  if (name.length < 3 || name.length > 60) fail(400, "Ism-familiya 3–60 belgidan iborat bo'lsin");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) fail(400, "Email manzil noto'g'ri");
  if (pw.length < 6 || pw.length > 200) fail(400, "Parol kamida 6 belgidan iborat bo'lsin");
  let role = 'student';
  if (b.teacherCode) { const c = await x.db.cfg(); if (!safeEqual(String(b.teacherCode).trim().toUpperCase(), c.teacherCode.toUpperCase())) fail(400, "O'qituvchi kodi noto'g'ri"); role = 'teacher'; }
  if (await x.db.get('e/' + email)) fail(409, "Siz bu email bilan avval ro'yxatdan o'tgansiz — parolingiz bilan kiring");
  const id = rid(8);
  const u = { id, name, email, pass: hashPassword(pw), role, created: now() };
  await x.db.set('u/' + id, u); await x.db.set('e/' + email, { id });
  await newSession(x, id);
  return { user: publicUser(withRole(u)) };
});
route('POST', '/api/login', async x => {
  const r = failedLogins.get(x.ip);
  if (r && Date.now() - r.first < 15 * 60e3 && r.count >= 10) fail(429, "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring");
  const b = await x.json();
  const e = await x.db.get('e/' + String(b.email || '').trim().toLowerCase());
  const u = e && await x.db.user(e.id);
  if (!u || !checkPassword(String(b.password || ''), u.pass)) {
    if (!r || Date.now() - r.first > 15 * 60e3) failedLogins.set(x.ip, { first: Date.now(), count: 1 }); else r.count++;
    fail(401, "Email yoki parol noto'g'ri");
  }
  failedLogins.delete(x.ip);
  await newSession(x, u.id);
  return { user: publicUser(u) };
});
route('POST', '/api/logout', async x => { if (x.token) await x.db.del('s/' + x.token); x.setCookie(sessionCookie('', 0, x.secure)); return { ok: true }; });

route('GET', '/api/course', async x => {
  const lang = getLang(x.req);
  const prog = x.user ? await x.db.prog(x.user.id) : {};
  const cu = x.user ? await x.db.get('cu/' + x.user.id) : null;
  const modules = [];
  for (const [mi, m] of MODULES.entries()) {
    const tm = tMod(lang, mi), lessons = [];
    for (const [li, l] of m.lessons.entries()) {
      const key = l.k || `${mi}-${li}`, th = THEORY[key];
      lessons.push({ key, title: (tm && tm.lessons[li] && tm.lessons[li][0]) || l.t, questions: l.q.length, video: await lessonVideo(x, key), theory: th ? (th[lang] || th.uz) : null, material: true });
    }
    modules.push({ title: tm ? tm.title : m.title, desc: tm ? tm.desc : m.desc, icon: m.icon, lessons });
  }
  return { pass: PASS, lang, modules, progress: progressView(prog), certificate: cu ? certJson(await x.db.get('c/' + cu.id)) : null };
});

async function saveProg(x, uid, key, fn) { const p = await x.db.prog(uid); p[key] = fn(p[key] || { watched: 0, best: 0, tries: 0, passed: 0 }); await x.db.set('p/' + uid, p); return p; }
route('POST', '/api/lessons/:key/start', async (x, p) => {
  const user = x.need(); const { lesson, prog } = await lessonFor(x, user, p.key);
  if (!await lessonVideo(x, lesson.key)) fail(404, 'Bu dars uchun video yuklanmagan');
  if (!prog[lesson.key]?.watched) await saveProg(x, user.id, lesson.key, r => ({ ...r, started: Date.now(), updated: now() }));
  return { ok: true };
});
route('POST', '/api/lessons/:key/watched', async (x, p) => {
  const user = x.need(); const { lesson, prog } = await lessonFor(x, user, p.key);
  const v = await lessonVideo(x, lesson.key); if (!v) fail(404, 'Bu dars uchun video yuklanmagan');
  const row = prog[lesson.key] || {};
  if (!row.watched && !isFree(user)) {
    if (!row.started) fail(400, "Videoni boshidan ko'ring");
    const minMs = v.duration > 0 ? v.duration * 500 - 3000 : 0;
    if (Date.now() - row.started < minMs) fail(400, "Video to'liq ko'rilmagan. Videoni boshidan oxirigacha ko'ring");
  }
  const np = await saveProg(x, user.id, lesson.key, r => ({ ...r, watched: 1, updated: now() }));
  return { progress: progressView(np)[lesson.key] };
});
route('GET', '/api/lessons/:key/test', async (x, p) => {
  const user = x.need(); const { lesson, prog } = await lessonFor(x, user, p.key);
  if (!prog[lesson.key]?.watched && !isFree(user)) fail(403, "Test videoni oxirigacha ko'rgandan keyin ochiladi");
  const perm = lesson.q.map(() => shuffle([0, 1, 2, 3]));
  const id = rid(16);
  await x.db.set('a/' + id, { id, uid: user.id, lesson: lesson.key, perm, created: Date.now(), done: 0 });
  const tm = tMod(getLang(x.req), lesson.mi), tq = tm && tm.lessons[lesson.li] && tm.lessons[lesson.li][1];
  const src = tq && tq.length === lesson.q.length ? tq : lesson.q;
  return { attemptId: id, pass: PASS, questions: src.map((qq, qi) => ({ q: qq[0], options: perm[qi].map(o => qq[o + 1]) })) };
});
route('POST', '/api/attempts/:id', async (x, p) => {
  const user = x.need();
  const a = await x.db.get('a/' + p.id);
  if (!a || a.uid !== user.id) fail(404, 'Test urinishi topilmadi');
  if (a.done) fail(409, 'Bu urinish allaqachon topshirilgan');
  const lesson = LESSONS[IDX.get(a.lesson)], perm = a.perm;
  const b = await x.json(); const ans = Array.isArray(b.answers) ? b.answers : [];
  if (ans.length !== perm.length || ans.some(v => !Number.isInteger(v) || v < 0 || v > 3)) fail(400, 'Barcha savollarga javob bering');
  const results = ans.map((pos, qi) => ({ chosen: pos, correct: perm[qi][pos] === 0, correctPos: perm[qi].indexOf(0) }));
  const score = results.filter(r => r.correct).length, pct = Math.round(score / perm.length * 100), passed = pct >= PASS;
  await x.db.set('a/' + p.id, { ...a, done: 1 });
  const np = await saveProg(x, user.id, lesson.key, r => ({ ...r, tries: (r.tries || 0) + 1, best: Math.max(r.best || 0, pct), passed: (r.passed || passed) ? 1 : 0, updated: now() }));
  let newCertificate = null;
  if (passed && !isFree(user) && !await x.db.get('cu/' + user.id) && LESSONS.every(l => np[l.key]?.passed)) newCertificate = await issueCertificate(x, user, user.name);
  return { score, total: perm.length, pct, passed, results: results.map(r => ({ chosen: r.chosen, correct: r.correct, correctPos: passed ? r.correctPos : null })), progress: progressView(np)[lesson.key], newCertificate };
});

route('PUT', '/api/lessons/:key/video', async x => { x.needTeacher(); fail(501, "Bu serverda video fayl yuklab bo'lmaydi — darsga YouTube havolasini qo'ying"); });
route('DELETE', '/api/lessons/:key/video', async x => { x.needTeacher(); fail(404, 'Video topilmadi'); });
function parseYoutubeId(s) {
  s = String(s || '').trim(); if (/^[\w-]{11}$/.test(s)) return s;
  let u; try { u = new URL(s); } catch { return null; }
  const h = u.hostname.replace(/^www\.|^m\./, ''); let id = null;
  if (h === 'youtu.be') id = u.pathname.slice(1, 12);
  else if (h.endsWith('youtube.com') || h.endsWith('youtube-nocookie.com')) id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/) || [])[1];
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
route('PUT', '/api/lessons/:key/youtube', async (x, p) => {
  x.needTeacher(); if (!IDX.has(p.key)) fail(404, 'Dars topilmadi');
  const id = parseYoutubeId((await x.json()).url); if (!id) fail(400, "YouTube havolasi noto'g'ri");
  const o = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`).catch(() => null);
  if (!o || !o.ok) fail(400, "Bu video topilmadi yoki uni saytga joylashtirishga ruxsat berilmagan");
  const info = { id, title: (await o.json().catch(() => ({}))).title || null, duration: 0 };
  try { const m = (await (await fetch(`https://www.youtube.com/watch?v=${id}`, { headers: { 'Accept-Language': 'en' } })).text()).match(/"lengthSeconds":"(\d+)"/); if (m) info.duration = Number(m[1]); } catch {}
  const yt = await x.db.yt(); yt[p.key] = { ...info, updated: now() }; await x.db.set('yt', yt); x._yt = yt;
  return { ok: true, video: await lessonVideo(x, p.key) };
});
route('DELETE', '/api/lessons/:key/youtube', async (x, p) => {
  x.needTeacher(); const yt = await x.db.yt(); delete yt[p.key]; await x.db.set('yt', yt); x._yt = yt;
  return { ok: true, video: await lessonVideo(x, p.key) };
});

route('GET', '/api/materials/:key', async (x, p) => {
  const user = x.need(); const { lesson } = await lessonFor(x, user, p.key);
  if (x.req.headers.get('x-requested-with') !== 'TarmoqAkademiya') fail(403, "Material faqat sayt ichida ochiladi");
  const lang = getLang(x.req);
  const r = (await fetchFile(x, `materials/${lang}/${lesson.key}.pdf`)) || (await fetchFile(x, `materials/uz/${lesson.key}.pdf`));
  if (!r) fail(404, "Bu dars uchun material hali tayyor emas");
  return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' } });
});
route('GET', '/api/videos/:key', async () => fail(404, 'Video topilmadi'));

route('POST', '/api/certificate', async x => {
  const user = x.need(); const prog = await x.db.prog(user.id);
  const left = LESSONS.filter(l => !prog[l.key]?.passed).length;
  if (left) fail(403, `Sertifikat uchun yana ${left} ta darsni tugatish kerak`);
  return { certificate: await issueCertificate(x, user, (await x.json()).name) };
});
route('GET', '/api/certificates/:id', async (x, p) => {
  const c = await x.db.get('c/' + String(p.id).toUpperCase()); if (!c) fail(404, 'Bunday sertifikat topilmadi');
  return { certificate: { ...certJson(c), course: 'Kompyuter tarmoqlari', lessons: LESSONS.length, modules: MODULES.length } };
});

async function studentsList(x) {
  const users = await x.db.allUsers();
  return Promise.all(users.map(async u => {
    const p = await x.db.prog(u.id), rows = Object.values(p);
    const cu = await x.db.get('cu/' + u.id), pr = await x.db.get('pr/' + u.id);
    return { id: u.id, name: u.name, email: u.email, role: u.role, created: u.created,
      lastActive: rows.map(r => r.updated).filter(Boolean).sort().pop() || null,
      passed: rows.filter(r => r.passed).length, avg: Math.round(rows.reduce((s, r) => s + (r.best || 0), 0) / LESSONS.length),
      certId: cu ? cu.id : null, practiceBest: pr && pr.tries ? pr.best : null, _prog: p };
  })).then(a => a.sort((a, b) => String(b.created).localeCompare(String(a.created))));
}
route('GET', '/api/admin/students', async x => { x.needTeacher(); return { totalLessons: LESSONS.length, users: (await studentsList(x)).map(({ _prog, ...s }) => s) }; });

route('GET', '/api/docs/:name', async (x, p) => {
  if (!DOC_NAMES.has(p.name)) fail(404, 'Hujjat topilmadi');
  if (x.req.headers.get('x-requested-with') !== 'TarmoqAkademiya') fail(403, "Material faqat sayt ichida ochiladi");
  const r = await fetchFile(x, `docs/${p.name}.pdf`); if (!r) fail(404, 'Hujjat hali tayyor emas');
  return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
});
route('GET', '/api/docs', async () => ({ docs: [...DOC_NAMES].map(n => ({ name: n, ready: true })) }));

route('POST', '/api/practice/result', async x => {
  const user = x.need(); const b = await x.json();
  const score = Math.round(Number(b.score)), total = Math.round(Number(b.total));
  if (!(total >= 10 && total <= 100 && score >= 0 && score <= total)) fail(400, "Noto'g'ri so'rov formati");
  const pct = Math.round(score / total * 100);
  const pr = (await x.db.get('pr/' + user.id)) || { best: 0, last: 0, tries: 0, tasks: 0 };
  const np = { ...pr, best: Math.max(pr.best, pct), last: pct, tries: pr.tries + 1, updated: now() };
  await x.db.set('pr/' + user.id, np);
  return { pct, practice: { best: np.best, last: np.last, tries: np.tries, tasks: np.tasks } };
});
route('POST', '/api/practice/task', async x => {
  const user = x.need(); const pr = (await x.db.get('pr/' + user.id)) || { best: 0, last: 0, tries: 0, tasks: 0 };
  await x.db.set('pr/' + user.id, { ...pr, tasks: pr.tasks + 1, updated: now() }); return { ok: true };
});
route('GET', '/api/practice/me', async x => { const user = x.need(); const pr = await x.db.get('pr/' + user.id); return { practice: pr ? { best: pr.best, last: pr.last, tries: pr.tries, tasks: pr.tasks } : null }; });

route('POST', '/api/assistant', async x => {
  const t = Date.now(), r = aiHits.get(x.ip);
  if (!r || t - r.first > 10 * 60e3) aiHits.set(x.ip, { first: t, count: 1 }); else if (++r.count > 40) fail(429, "Savollar juda ko'p. Bir necha daqiqadan keyin qayta urinib ko'ring");
  const b = await x.json(); const qq = String(b.q || '').trim().slice(0, 600); if (!qq) fail(400, 'Savolni yozing');
  const c = await x.db.cfg(); const key = process.env.GROQ_API_KEY || c.groqKey;
  ASSISTANT_KEY = key ? { key, model: process.env.GROQ_MODEL || c.groqModel } : null;
  return assistant().answer(getLang(x.req), qq, b.history);
});
route('GET', '/api/admin/ai', async x => {
  x.needAdmin(); const c = await x.db.cfg(); const k = process.env.GROQ_API_KEY || c.groqKey;
  return { enabled: !!k, fromEnv: !!process.env.GROQ_API_KEY, masked: k ? k.slice(0, 4) + '…' + k.slice(-4) : null, model: process.env.GROQ_MODEL || c.groqModel || 'llama-3.3-70b-versatile' };
});
route('POST', '/api/admin/ai', async x => {
  x.needAdmin(); if (process.env.GROQ_API_KEY) fail(400, "Kalit server sozlamasida belgilangan");
  const key = String((await x.json()).key || '').trim();
  if (key && !/^[A-Za-z0-9_\-]{20,200}$/.test(key)) fail(400, "Kalit noto'g'ri ko'rinishda");
  const c = await x.db.cfg(); if (key) c.groqKey = key; else delete c.groqKey; await x.db.set('cfg', c);
  return { enabled: !!key };
});

route('GET', '/api/admin/overview', async x => {
  x.needAdmin();
  const st = await studentsList(x), byRole = {};
  st.forEach(s => byRole[s.role] = (byRole[s.role] || 0) + 1);
  const studs = st.filter(s => s.role === 'student');
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const ls = {}; let lessonsPassed = 0, attempts = 0;
  for (const s of st) for (const [k, r] of Object.entries(s._prog)) {
    const o = ls[k] ||= { tries: 0, passed: 0, watched: 0, sum: 0, n: 0 };
    o.tries += r.tries || 0; o.passed += r.passed ? 1 : 0; o.watched += r.watched ? 1 : 0; if (r.tries) { o.sum += r.best || 0; o.n++; }
    lessonsPassed += r.passed ? 1 : 0; attempts += r.tries || 0;
  }
  const certKeys = await x.db.keys('c/');
  const prs = (await Promise.all(st.map(s => x.db.get('pr/' + s.id)))).filter(p => p && p.tries);
  return {
    totals: {
      users: st.length, students: byRole.student || 0, teachers: byRole.teacher || 0, admins: byRole.admin || 0,
      certificates: certKeys.length, lessonsPassed, attempts,
      activeWeek: st.filter(s => s.lastActive && s.lastActive >= weekAgo).length,
      avgProgress: studs.length ? Math.round(studs.reduce((a, s) => a + s.passed, 0) / studs.length / LESSONS.length * 100) : 0,
      practiceUsers: prs.length, practiceAvg: prs.length ? Math.round(prs.reduce((a, p) => a + p.best, 0) / prs.length) : 0,
      videos: LESSONS.length, materials: LESSONS.length, lessons: LESSONS.length
    },
    lessons: LESSONS.map(l => { const r = ls[l.key] || {}; return { key: l.key, title: l.title, watched: r.watched || 0, tries: r.tries || 0, passed: r.passed || 0, avg: r.n ? Math.round(r.sum / r.n) : 0 }; }),
    recent: st.slice(0, 6).map(s => ({ name: s.name, email: s.email, role: s.role, created: s.created }))
  };
});
route('PUT', '/api/admin/users/:id/role', async (x, p) => {
  const admin = x.needAdmin(); const b = await x.json();
  if (!['student', 'teacher', 'admin'].includes(b.role)) fail(400, "Noto'g'ri rol");
  if (p.id === admin.id) fail(400, "O'z rolingizni o'zgartira olmaysiz");
  const u = await x.db.user(p.id); if (!u) fail(404, 'Foydalanuvchi topilmadi');
  await x.db.set('u/' + u.id, { ...u, role: b.role }); return { ok: true };
});
async function wipeUser(x, uid, full) {
  await x.db.del('p/' + uid); await x.db.del('pr/' + uid);
  const cu = await x.db.get('cu/' + uid); if (cu) { await x.db.del('c/' + cu.id); await x.db.del('cu/' + uid); }
  if (full) { const u = await x.db.user(uid); if (u) { await x.db.del('e/' + u.email); await x.db.del('u/' + uid); } }
}
route('POST', '/api/admin/users/:id/reset', async (x, p) => { x.needAdmin(); if (!await x.db.user(p.id)) fail(404, 'Foydalanuvchi topilmadi'); await wipeUser(x, p.id, false); return { ok: true }; });
route('DELETE', '/api/admin/users/:id', async (x, p) => {
  const admin = x.needAdmin(); if (p.id === admin.id) fail(400, "O'zingizni o'chira olmaysiz");
  if (!await x.db.user(p.id)) fail(404, 'Foydalanuvchi topilmadi'); await wipeUser(x, p.id, true); return { ok: true };
});
route('GET', '/api/admin/certificates', async x => {
  x.needAdmin();
  const cs = (await Promise.all((await x.db.keys('c/')).map(k => x.db.get(k)))).filter(Boolean);
  const out = await Promise.all(cs.map(async c => ({ id: c.id, name: c.name, avg: c.avg, issued: c.issued, email: (await x.db.user(c.uid))?.email || null })));
  return { certificates: out.sort((a, b) => String(b.issued).localeCompare(String(a.issued))) };
});
route('DELETE', '/api/admin/certificates/:id', async (x, p) => {
  x.needAdmin(); const id = String(p.id).toUpperCase(); const c = await x.db.get('c/' + id); if (!c) fail(404, 'Bunday sertifikat topilmadi');
  await x.db.del('c/' + id); await x.db.del('cu/' + c.uid); return { ok: true };
});
route('GET', '/api/admin/settings', async x => { x.needAdmin(); const c = await x.db.cfg(); return { teacherCode: c.teacherCode, fromEnv: false, pass: PASS, lessons: LESSONS.length, questions: LESSONS[0].q.length, dataDir: 'Netlify Blobs' }; });
route('POST', '/api/admin/settings/teacher-code', async x => { x.needAdmin(); const c = await x.db.cfg(); c.teacherCode = rid(4).toUpperCase(); await x.db.set('cfg', c); return { teacherCode: c.teacherCode }; });

/* ---------- so'rovni qayta ishlash ---------- */
export async function handle(req, { store, siteId, ip }) {
  const url = new URL(req.url);
  const cookiesOut = [];
  const json = (status, obj) => { const h = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); cookiesOut.forEach(c => h.append('Set-Cookie', c)); return new Response(JSON.stringify(obj), { status, headers: h }); };
  try {
    if (req.method !== 'GET' && req.headers.get('origin')) {
      let host = ''; try { host = new URL(req.headers.get('origin')).host; } catch {}
      if (host !== url.host) fail(403, "Ruxsat etilmagan so'rov manbasi");
    }
    const db = makeDb(store);
    const token = cookies(req).ta_session || null;
    let user = null;
    if (token) { const s = await db.get('s/' + token); if (s && s.expires > Date.now()) { const u = await db.user(s.uid); if (u) user = publicUser(u); } }
    const x = {
      req, db, ip: ip || 'x', token, user, secure: url.protocol === 'https:', origin: url.origin, secret: fileSecret(siteId),
      setCookie: c => cookiesOut.push(c),
      json: async () => { const t = await req.text(); if (t.length > 64 * 1024) fail(413, "So'rov juda katta"); try { return JSON.parse(t || '{}'); } catch { fail(400, "Noto'g'ri so'rov formati"); } },
      need: () => user || fail(401, 'Avval tizimga kiring'),
      needTeacher: () => { const u = x.need(); if (!isStaff(u)) fail(403, "Bu amal faqat o'qituvchi uchun"); return u; },
      needAdmin: () => { const u = x.need(); if (u.role !== 'admin') fail(403, 'Bu amal faqat administrator uchun'); return u; },
      ytMap: async () => x._yt ||= await db.yt()
    };
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = r.re.exec(url.pathname); if (!m) continue;
      const params = Object.fromEntries(Object.entries(m.groups || {}).map(([k, v]) => [k, decodeURIComponent(v)]));
      const out = await r.fn(x, params);
      if (out instanceof Response) return out;
      return json(200, out);
    }
    fail(404, 'API manzili topilmadi');
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error(e);
    return json(status, { error: status === 500 ? 'Serverda xatolik yuz berdi' : e.message });
  }
}

/* ---------- Netlify kirish nuqtasi ---------- */
let blobsLib = null;
export default async (req, context) => {
  // Ombor har bir so'rovda qaytadan olinadi: Netlify bergan kirish kaliti vaqtinchalik (taxminan 1 soat),
  // uni saqlab qo'ysak "Token expired" xatosi chiqadi.
  blobsLib ||= await import('@netlify/blobs');
  const s = blobsLib.getStore({ name: 'tarmoqakademiya', consistency: 'strong' });
  const enc = k => encodeURIComponent(k);
  const store = {
    get: k => s.get(enc(k), { type: 'json' }).then(v => v ?? null),
    set: (k, v) => s.setJSON(enc(k), v),
    del: k => s.delete(enc(k)),
    // Netlify Blobs kalitdagi %2F ni "/" qilib saqlaydi, shuning uchun ikkala ko'rinishdagi prefiks bilan qidiramiz
    keys: async p => {
      const out = new Set();
      for (const prefix of new Set([p, enc(p)])) for await (const page of s.list({ prefix, paginate: true })) for (const b of page.blobs) out.add(decodeURIComponent(b.key));
      return [...out].filter(k => k.startsWith(p));
    }
  };
  return handle(req, { store, siteId: context?.site?.id, ip: context?.ip });
};
export const config = { path: '/api/*' };
