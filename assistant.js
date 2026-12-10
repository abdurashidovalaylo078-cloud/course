'use strict';
/*
 * AI yordamchi. Kursning nazariy materiallari (materials-src/<til>/<dars>.md) bo'yicha qidiradi.
 *  - Groq kaliti bo'lsa (admin paneli → Sozlamalar): topilgan bo'limlar asosida til modeli javob yozadi.
 *  - Kalit bo'lmasa yoki xizmat ishlamasa: eng mos bo'limdan qisqa javob tuziladi (internet shart emas).
 */
const fs = require('node:fs');
const path = require('node:path');

const LANGS = ['uz', 'en', 'ru'];
const T = {
  uz: { from: 'darsidan', more: "Batafsil ma'lumot shu darsning videosi va nazariy materialida.", none: "Bu savol bo'yicha kurs materiallaridan aniq javob topa olmadim. Savolni boshqacha yozib ko'ring, masalan: «OSI modelining qatlamlari», «subnet maska nima?», «VLAN qanday ishlaydi?».",
        busy: "Hozir AI xizmati band — bepul rejimda taxminan har 45 soniyada bitta javob beriladi. Bir daqiqadan keyin savolingizni qayta yuboring. (Kursga oid savollarga darhol javob beraman.)",
        hi: "Salom! Men TarmoqAkademiya AI yordamchisiman. «Kompyuter tarmoqlari» kursi bo'yicha savol bering: tarmoq turlari, OSI, IP manzillash, marshrutlash, VLAN, xavfsizlik va boshqalar.", thanks: "Arzimaydi! Yana savol bo'lsa, yozing." },
  en: { from: 'lesson', more: 'More details are in this lesson\'s video and theory material.', none: 'I could not find a clear answer in the course materials. Try rephrasing, for example: "OSI model layers", "what is a subnet mask?", "how does a VLAN work?".',
        busy: 'The AI service is busy right now — in free mode it gives about one reply every 45 seconds. Please resend your question in a minute. (Course questions are answered instantly.)',
        hi: 'Hi! I am the TarmoqAkademiya AI assistant. Ask me anything about the "Computer networks" course: network types, OSI, IP addressing, routing, VLANs, security and more.', thanks: 'You are welcome! Ask me anything else.' },
  ru: { from: 'урока', more: 'Подробнее — в видео и теоретическом материале этого урока.', none: 'Не удалось найти точный ответ в материалах курса. Попробуйте сформулировать иначе, например: «уровни модели OSI», «что такое маска подсети?», «как работает VLAN?».',
        busy: 'Сейчас AI-сервис занят — в бесплатном режиме он отвечает примерно раз в 45 секунд. Отправьте вопрос ещё раз через минуту. (На вопросы по курсу отвечаю сразу.)',
        hi: 'Здравствуйте! Я AI-помощник TarmoqAkademiya. Задайте вопрос по курсу «Компьютерные сети»: типы сетей, OSI, IP-адресация, маршрутизация, VLAN, безопасность и другое.', thanks: 'Пожалуйста! Спрашивайте ещё.' }
};

const norm = s => String(s).toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").replace(/ё/g, 'е');
const STOP = new Set(('va bu bir uchun bilan nima qanday qaysi nega ham esa yoki deb bo\'ladi bo\'lib kabi har nechta qilib shu ular u men sen biz siz the a an of to in on is are and or what how why which does do for with by be it as at from that this ' +
  'что как это для или при где почему какой какая какие такое чем из на по от до не да он она они мы вы ' +
  'farq farqi farqlari nimada haqida tushuntir tushuntiring nimaga kerak ishlaydi difference between explain works work разница отличие отличается объясни работает нужен нужна').split(' '));
const stem = w => (w.length > 6 ? w.slice(0, 6) : w);
const tokens = s => (norm(s).match(/[\p{L}\p{N}]+(?:'[\p{L}]+)?/gu) || []).filter(w => w.length > 1 && !STOP.has(w)).map(stem);
const plain = s => s.replace(/```[\s\S]*?```/g, m => m.replace(/```\w*/g, '')).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/^>\s?/gm, '').replace(/^#+\s*/gm, '');

function buildIndex(root, lessons) {
  const idx = {};
  for (const lang of LANGS) {
    const chunks = [], defs = [];
    for (const l of lessons) {
      const f = path.join(root, 'materials-src', lang, l.key + '.md');
      if (!fs.existsSync(f)) continue;
      const md = fs.readFileSync(f, 'utf8').replace(/\r/g, '');
      const title = l.title(lang);
      // "## " bo'limlari bo'yicha bo'lamiz; "### " kichik bo'limlar ham alohida bo'lak
      const parts = md.split(/\n(?=##+ )/);
      for (const p of parts) {
        const head = (p.match(/^##+ (.+)/) || [])[1] || title;
        if (/^#\s/.test(p) && !/\n##/.test(p) && p.length < 200) continue;
        const body = p.replace(/^#+ .+\n?/, '').trim();
        if (body.length < 80) continue;
        if (/tekshir|savollar|self-check|review question|провер|вопросы для|xato|mistake|ошибк/i.test(head)) continue;   // o'z-o'zini tekshirish savollari
        const tk = tokens(body), tf = new Map();
        tk.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
        chunks.push({ key: l.key, title, head, body, tf, len: tk.length, titleTk: new Set(tokens(head)), lessonTk: new Set(tokens(title)) });
        // ta'riflar lug'ati: "- **Atama** (izoh) — ta'rif"
        for (const ln of body.split('\n')) {
          const m = ln.match(/^\s*(?:[-*]\s*)?\*\*([^*]{1,40})\*\*([^—–\n]{0,70})\s[—–]\s(.{20,})/);
          if (m) defs.push({ key: l.key, title, term: new Set(tokens(m[1].replace(/\([^)]*\)/g, ''))), text: plain(ln).replace(/^\s*[-*]\s*/, '').trim(), main: /asosiy|key concept|основн/i.test(head) });
        }
      }
    }
    const df = new Map();
    chunks.forEach(c => c.tf.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
    idx[lang] = { chunks, df, N: chunks.length, defs };
  }
  return idx;
}

function search(I, q, n = 6) {
  const qt = [...new Set(tokens(q))];
  if (!qt.length || !I.N) return [];
  const idf = t => Math.log(1 + I.N / (1 + (I.df.get(t) || 0)));
  const total = qt.reduce((a, t) => a + idf(t), 0);
  const scored = I.chunks.map(c => {
    let s = 0, cov = 0;
    for (const t of qt) {
      const w = idf(t), f = c.tf.get(t) || 0, inT = c.titleTk.has(t), inL = c.lessonTk.has(t);
      if (f) s += w * (1 + Math.log(f)) / Math.sqrt(1 + c.len / 250);
      if (inT) s += w * 1.2;
      if (inL) s += w * 2.4;
      if (f || inT || inL) cov += w;
    }
    return { c, s, cov: cov / total };
  }).filter(x => x.s > 0 && x.cov >= 0.55).sort((a, b) => b.s - a.s);   // savolning muhim so'zlari qamralishi kerak
  return scored.slice(0, n);
}

// Eng mos bo'laklardan savolga eng yaqin gap/bandlarni tanlaydi (jadval va kod qatorlari tashlanadi)
function bestSentences(hits, q, max = 4) {
  const qt = new Set(tokens(q));
  const items = [];
  hits.filter(h => h.s >= hits[0].s * 0.6).slice(0, 4).forEach((h, hi) => {
    let inCode = false;
    h.c.body.split('\n').forEach((ln, li) => {
      if (/^\s*```/.test(ln)) { inCode = !inCode; return; }
      if (inCode || !ln.trim() || /^\s*\|/.test(ln)) return;
      // gaplarga bo'lish ("192.168.1.0" kabi raqamlardagi nuqtada bo'linmaydi)
      const parts = /^\s*([-*]|\d+[.)])\s/.test(ln) ? [ln] : (ln.match(/(?:[^.!?]|\.(?=\S))+[.!?]*(?:\s+|$)/g) || [ln]);
      parts.forEach((p, pi) => {
        const t = plain(p).replace(/^\s*([-*]|\d+[.)])\s*/, '').trim();
        if (t.length < 25 || /:\s*$/.test(t)) return;                                         // kod/jadvalga kirish gaplari
        if (/^(ushbu|bu) dars|^this lesson|^in this lesson|^в этом уроке|^этот урок/i.test(t)) return;
        const tk = tokens(t);
        let sc = 0;
        for (const x of new Set(tk)) if (qt.has(x)) sc += 1;
        const term = (p.match(/^\s*(?:[-*]\s*)?\*\*([^*]+)\*\*[^—–.]{0,70}[—–]/) || [])[1] || (t.match(/^([^—–]{2,40})\s[—–]\s/) || [])[1];   // ta'rif: "atama — ..."
        if (term) { const tt = tokens(term); if (tt.some(x => qt.has(x))) sc += tt.length === 1 ? 4 : 2.5 - Math.min(1.5, (tt.length - 1) * 0.5); }
        sc = sc / Math.sqrt(1 + tk.length / 30) - hi * 0.5;
        items.push({ t, sc, order: hi * 1e6 + li * 100 + pi });
      });
    });
  });
  return items.filter(x => x.sc > 0.5).sort((a, b) => b.sc - a.sc).slice(0, max).map(x => x.t);   // eng mos gap birinchi
}

function excerpt(body, max = 650) {
  const paras = plain(body).split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
  let out = '';
  for (const p of paras) { if (out && out.length + p.length > max) break; out += (out ? '\n\n' : '') + p; }
  if (out.length > max + 200) { const cut = out.slice(0, max); out = cut.slice(0, Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'), max * 0.6)) + ' …'; }
  return out;
}

// Savoldagi atamaning ta'rifi (masalan "VLAN nima?" → "**VLAN** — ...")
function findDef(I, q, hits) {
  const qt = new Set(tokens(q)), hitKeys = new Set(hits.map(h => h.c.key));
  let best = null, bs = 0;
  for (const d of I.defs) {
    if (!d.term.size || ![...d.term].every(x => qt.has(x))) continue;
    const w = [...d.term].reduce((a, x) => a + Math.log(1 + I.N / (1 + (I.df.get(x) || 0))), 0);
    const s = w + (d.term.size === qt.size ? 2 : 0) + (d.main ? 1 : 0) + (hitKeys.has(d.key) ? 1.5 : 0);
    if (s > bs) { bs = s; best = d; }
  }
  return best;
}

function localAnswer(lang, q, hits, I) {
  const t = T[lang];
  const n = norm(q).trim();
  if (/^(salom|assalomu|hi|hello|hey|привет|здравствуй)/.test(n) && n.length < 30) return { answer: t.hi, sources: [] };
  if (/^(rahmat|raxmat|thanks|thank you|спасибо)/.test(n)) return { answer: t.thanks, sources: [] };
  const def = I && findDef(I, q, hits);
  if (!def && (!hits.length || hits[0].s < 1.5)) return { answer: t.none, sources: [] };
  let sents = hits.length ? bestSentences(hits, q) : [];
  if (def) sents = [def.text, ...sents.filter(x => x !== def.text && !def.text.includes(x))].slice(0, 4);
  const top = def ? { key: def.key, title: def.title } : hits[0].c;
  const body = sents.length ? sents.map(x => (sents.length > 1 ? '- ' + x : x)).join('\n') : excerpt(hits[0].c.body);
  const ans = `${body}\n\n«${top.title}» ${t.from}. ${t.more}`;
  const src = [{ key: top.key, title: top.title }]; const seen = new Set([top.key]);
  for (const h of hits) if (!seen.has(h.c.key) && h.s >= hits[0].s * 0.45) { seen.add(h.c.key); src.push({ key: h.c.key, title: h.c.title }); }
  return { answer: ans, sources: src.slice(0, 3) };
}

// Til modeli: Groq (admin kaliti bo'lsa) yoki bepul ochiq xizmat (kalitsiz)
const PROVIDERS = {
  groq: k => ({ name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', headers: { Authorization: `Bearer ${k.key}` }, model: k.model || 'llama-3.3-70b-versatile' }),
  free: () => ({ name: 'Pollinations', url: 'https://text.pollinations.ai/openai', headers: {}, model: 'openai', free: true })
};
// Bepul xizmat cheklovi: bitta IP dan ~45 soniyada 1 ta javob
let freeNext = 0;
const FREE_GAP = 46000, sleep = ms => new Promise(r => setTimeout(r, ms));

async function llmAnswer(prov, lang, q, history, hits) {
  if (prov.free) {
    // navbat: har bir so'rov o'z vaqtini band qiladi (bir vaqtda kelgan savollar ham to'qnashmaydi)
    const now = Date.now(), slot = Math.max(now, freeNext), wait = slot - now;
    const course = hits.length && hits[0].s >= 1.5;
    if (wait > (course ? 0 : 50000)) throw new Error('BUSY');   // kursga oid bo'lsa kutmaymiz — materialdan darhol javob
    freeNext = slot + FREE_GAP;
    if (wait > 0) await sleep(wait);
  }
  const LN = { uz: "o'zbek tilida (lotin yozuvi)", en: 'in English', ru: 'на русском языке' }[lang];
  const relevant = hits.length && hits[0].s >= 1.5 ? hits : [];
  const ctx = relevant.map((h, i) => `[${i + 1}] «${h.c.title}» — ${h.c.head}\n${plain(h.c.body).slice(0, 1400)}`).join('\n\n');
  const sys = `Sen TarmoqAkademiya ta'lim platformasining aqlli AI yordamchisisan. Platformada "Kompyuter tarmoqlari" kursi o'qitiladi, lekin sen HAR QANDAY mavzudagi savolga javob berasan: fan, texnika, dasturlash, matematika, til, tarix, kundalik hayot va boshqalar. ` +
    `Har doim ${LN} javob ber (foydalanuvchi boshqa tilda yozsa ham, agar u aniq boshqa tilni so'ramasa). Javob aniq, to'g'ri va tushunarli bo'lsin: oddiy savolga 2-6 gap, murakkab savolga ro'yxat, bosqichlar yoki misol bilan. ` +
    `Bilmasang yoki ishonching komil bo'lmasa, to'qib chiqarma — buni ochiq ayt. Zararli, noqonuniy yoki xavfli ishlarga yordam berma. ` +
    `Savol kompyuter tarmoqlariga oid bo'lsa, quyidagi kurs materiallariga tayan va kerak bo'lsa tegishli darsni eslat. Test savollarining javobini shunchaki aytish o'rniga tushunchani tushuntir. ` +
    `Formatlash: **qalin**, \`buyruq\`, "- " ro'yxat; jadval va sarlavha ishlatma.` + (ctx ? `\n\nKurs materiallari:\n${ctx}` : '');
  const msgs = [{ role: 'system', content: sys }];
  for (const m of (Array.isArray(history) ? history : []).slice(-6)) {
    if (m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string') msgs.push({ role: m.role, content: m.text.slice(0, 1500) });
  }
  msgs.push({ role: 'user', content: q });
  const r = await fetch(prov.url, {
    method: 'POST', signal: AbortSignal.timeout(45000),
    headers: { ...prov.headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: prov.model, messages: msgs, temperature: 0.4, max_tokens: 900 })
  });
  if (!r.ok) { if (prov.free && r.status === 402) freeNext = Date.now() + FREE_GAP; throw new Error(prov.free && r.status === 402 ? 'BUSY' : `${prov.name} ${r.status}`); }
  const d = await r.json();
  const text = d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
  if (!text || !text.trim()) throw new Error(`${prov.name}: bo'sh javob`);
  if (prov.free && /free limit|pollinations|rate limit|try again/i.test(text) && text.length < 800) { freeNext = Date.now() + FREE_GAP; throw new Error('BUSY'); }
  const src = []; const seen = new Set();
  for (const h of relevant) if (!seen.has(h.c.key) && h.s >= relevant[0].s * 0.5) { seen.add(h.c.key); src.push({ key: h.c.key, title: h.c.title }); }
  return { answer: text.trim(), sources: src.slice(0, 3) };
}

function createAssistant(root, lessons, getKey) {
  let INDEX = null;
  const index = () => (INDEX ||= buildIndex(root, lessons));
  return {
    reload() { INDEX = null; },
    async answer(lang, q, history) {
      lang = LANGS.includes(lang) ? lang : 'uz';
      const I = index()[lang];
      // oldingi savol ham qidiruvga qo'shiladi ("bu nima uchun kerak?" kabi davomli savollar uchun)
      const prev = (Array.isArray(history) ? history : []).filter(m => m && m.role === 'user' && typeof m.text === 'string').slice(-1).map(m => m.text).join(' ');
      let hits = search(I, q);
      if ((!hits.length || hits[0].s < 1.5) && prev) hits = search(I, prev + ' ' + q);
      const k = getKey();
      const chain = [];
      if (k && k.key) chain.push(PROVIDERS.groq(k));
      if (process.env.AI_OFFLINE !== '1') chain.push(PROVIDERS.free());
      let busy = false;
      for (const prov of chain) {
        try { return { ...(await llmAnswer(prov, lang, q, history, hits)), mode: 'ai' }; }
        catch (e) { if (e.message === 'BUSY') busy = true; else console.error('AI yordamchi:', e.message); }
      }
      const loc = localAnswer(lang, q, hits, I);
      if (busy && loc.answer === T[lang].none) return { answer: T[lang].busy, sources: [], mode: 'busy' };
      return { ...loc, mode: 'local' };
    }
  };
}

module.exports = { createAssistant };
