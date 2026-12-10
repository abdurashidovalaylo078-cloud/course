'use strict';
/*
 * Nazariy materiallarni PDF ga aylantiradi.
 *   materials-src/<til>/<dars>.md  →  materials/<til>/<dars>.pdf
 * Ishga tushirish:  node tools/build-materials.js [dars-kaliti ...]
 * PDF Chrome (yoki Edge) yordamida, tashqi paketlarsiz yasaladi.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { MODULES } = require('../course-data');
const { COURSE_I18N } = require('../course-i18n');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'materials-src');
const OUT = path.join(ROOT, 'materials');
const LANGS = ['uz', 'en', 'ru'];
const BROWSERS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];
const BROWSER = BROWSERS.find(p => p && fs.existsSync(p));

const L = {
  uz: { mod: 'MODUL', les: 'DARS', course: 'Kompyuter tarmoqlari', foot: 'TarmoqAkademiya — Kompyuter tarmoqlari', page: 'sahifa' },
  en: { mod: 'MODULE', les: 'LESSON', course: 'Computer networks', foot: 'TarmoqAkademiya — Computer networks', page: 'page' },
  ru: { mod: 'МОДУЛЬ', les: 'УРОК', course: 'Компьютерные сети', foot: 'TarmoqAkademiya — Компьютерные сети', page: 'стр.' }
};

/* ---------- Markdown (kichik qism) → HTML ---------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
function md2html(md) {
  const lines = md.replace(/\r/g, '').split('\n');
  let html = '', i = 0, title = '';
  const para = [];
  const flush = () => { if (para.length) { html += `<p>${inline(para.join(' '))}</p>`; para.length = 0; } };
  while (i < lines.length) {
    const ln = lines[i];
    if (/^```/.test(ln)) {
      flush(); const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; html += `<pre>${esc(buf.join('\n'))}</pre>`; continue;
    }
    if (/^# /.test(ln)) { flush(); title = ln.slice(2).trim(); i++; continue; }
    if (/^### /.test(ln)) { flush(); html += `<h3>${inline(ln.slice(4))}</h3>`; i++; continue; }
    if (/^## /.test(ln)) { flush(); html += `<h2>${inline(ln.slice(3))}</h2>`; i++; continue; }
    if (/^\s*[-*] /.test(ln)) {
      flush(); html += '<ul>';
      while (i < lines.length && /^\s*[-*] /.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\s*[-*] /, ''))}</li>`;
      html += '</ul>'; continue;
    }
    if (/^\s*\d+[.)] /.test(ln)) {
      flush(); html += `<ol start="${parseInt(ln.trim(), 10) || 1}">`;   // raqamlash kod bloklaridan keyin ham davom etadi
      while (i < lines.length && /^\s*\d+[.)] /.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\s*\d+[.)] /, ''))}</li>`;
      html += '</ol>'; continue;
    }
    if (/^> ?/.test(ln)) {
      flush(); const buf = [];
      while (i < lines.length && /^> ?/.test(lines[i])) buf.push(lines[i++].replace(/^> ?/, ''));
      html += `<div class="note">${buf.map(inline).join('<br>')}</div>`; continue;
    }
    if (/^\s*\|/.test(ln) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      flush();
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(ln); i += 2;
      html += '<table><thead><tr>' + head.map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>';
      while (i < lines.length && /^\s*\|/.test(lines[i])) html += '<tr>' + cells(lines[i++]).map(c => `<td>${inline(c)}</td>`).join('') + '</tr>';
      html += '</tbody></table>'; continue;
    }
    if (!ln.trim()) { flush(); i++; continue; }
    para.push(ln.trim()); i++;
  }
  flush();
  return { title, html };
}

/* ---------- Sahifa shabloni ---------- */
function page(lang, key, title, body) {
  const mi = Number(key.split('-')[0]);
  const li = MODULES[mi].lessons.findIndex((l, i) => (l.k || `${mi}-${i}`) === key);   // ekrandagi tartib raqami
  const mod = lang === 'uz' ? MODULES[mi].title : COURSE_I18N[lang][mi].title;
  const t = L[lang], pad = n => String(n + 1).padStart(2, '0');
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:18mm 17mm 20mm 17mm;
  @bottom-left{content:"${t.foot}";font:600 8pt 'Plus Jakarta Sans','Segoe UI',sans-serif;color:#8a87a3}
  @bottom-right{content:counter(page) " / " counter(pages);font:700 8pt 'Plus Jakarta Sans','Segoe UI',sans-serif;color:#5b3fd6}}
*{box-sizing:border-box}
body{margin:0;font:10.6pt/1.62 'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;color:#2b2842;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cover{margin:0 0 9mm;padding:11mm 12mm 10mm;border-radius:10px;background:linear-gradient(120deg,#1f1660 0%,#3d27a8 55%,#6d4dff 100%);color:#fff;position:relative;overflow:hidden}
.cover::after{content:"";position:absolute;right:-30mm;top:-25mm;width:95mm;height:95mm;border-radius:50%;border:14mm solid rgba(255,255,255,.06)}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:12pt;letter-spacing:.02em}
.brand svg{width:30px;height:30px;padding:5px;border-radius:8px;background:rgba(255,255,255,.16);flex:none}
.brand small{display:block;font-size:7.5pt;letter-spacing:.18em;opacity:.75;font-weight:700}
.tag{margin-top:9mm;font:700 8.5pt 'JetBrains Mono',monospace;letter-spacing:.14em;opacity:.85}
h1{font-size:23pt;line-height:1.18;margin:3mm 0 2mm;font-weight:800;letter-spacing:-.01em}
.modname{font-size:10pt;opacity:.8;font-weight:600}
h2{font-size:14pt;color:#1f1660;margin:7mm 0 2.5mm;padding:1.2mm 0 1.2mm 4mm;border-left:4px solid #5b3fd6;break-after:avoid}
h3{font-size:11.5pt;color:#3d27a8;margin:5mm 0 1.5mm;break-after:avoid}
p{margin:0 0 2.6mm;text-align:justify}
ul,ol{margin:0 0 3mm;padding-left:6mm}
li{margin:0 0 1.2mm}
li::marker{color:#5b3fd6;font-weight:700}
strong{color:#1f1660}
code{font:600 9pt 'JetBrains Mono',Consolas,monospace;background:#efeaff;color:#4b32c3;padding:.2mm 1.4mm;border-radius:3px}
pre{font:9pt/1.55 'JetBrains Mono',Consolas,monospace;background:#16113f;color:#e8e4ff;padding:4mm 5mm;border-radius:6px;margin:2mm 0 4mm;white-space:pre-wrap;break-inside:avoid}
table{width:100%;border-collapse:collapse;margin:2mm 0 4.5mm;font-size:9.6pt;break-inside:avoid}
th{background:#3d27a8;color:#fff;text-align:left;padding:2.2mm 3mm;font-weight:700}
td{padding:2mm 3mm;border-bottom:1px solid #e3def7;vertical-align:top}
tbody tr:nth-child(even) td{background:#f7f5ff}
.note{background:#f4f1ff;border-left:4px solid #7a5cff;border-radius:0 6px 6px 0;padding:3mm 4.5mm;margin:2mm 0 4mm;font-size:10pt;break-inside:avoid}
</style></head><body>
<div class="cover"><div class="brand"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M12 7.2v4.3M12 11.5 6.5 16.3M12 11.5l5.5 4.8"/></svg><span>TarmoqAkademiya<small>${esc(t.course.toUpperCase())}</small></span></div>
<div class="tag">${t.mod} ${pad(mi)} · ${t.les} ${pad(li)}</div><h1>${esc(title)}</h1><div class="modname">${esc(mod)}</div></div>
${body}
</body></html>`;
}

/* ---------- PDF yasash ---------- */
function printPdf(htmlFile, pdfFile, profile) {
  return new Promise((res, rej) => {
    execFile(BROWSER, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-pdf-header-footer', `--user-data-dir=${profile}`,
      '--virtual-time-budget=8000', `--print-to-pdf=${pdfFile}`, 'file:///' + htmlFile.replace(/\\/g, '/')],
      { timeout: 90000 }, err => err && !fs.existsSync(pdfFile) ? rej(err) : res());
  });
}

async function main() {
  if (!BROWSER) { console.error('Chrome yoki Edge topilmadi'); process.exit(1); }
  const only = process.argv.slice(2);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ta-mat-'));
  const jobs = [];
  for (const lang of LANGS) {
    const dir = path.join(SRC, lang); if (!fs.existsSync(dir)) continue;
    fs.mkdirSync(path.join(OUT, lang), { recursive: true });
    for (const f of fs.readdirSync(dir).filter(f => /^\d-\d\.md$/.test(f))) {
      const key = f.slice(0, -3); if (only.length && !only.includes(key)) continue;
      jobs.push({ lang, key, src: path.join(dir, f), out: path.join(OUT, lang, key + '.pdf') });
    }
  }
  let done = 0, failed = [];
  const worker = async n => {
    const profile = path.join(tmp, 'profile' + n);
    while (jobs.length) {
      const j = jobs.shift();
      try {
        const { title, html } = md2html(fs.readFileSync(j.src, 'utf8'));
        const hf = path.join(tmp, `${j.lang}-${j.key}.html`);
        fs.writeFileSync(hf, page(j.lang, j.key, title, html));
        if (fs.existsSync(j.out)) fs.rmSync(j.out);
        await printPdf(hf, j.out, profile);
        done++; console.log(`✓ ${j.lang}/${j.key}.pdf (${Math.round(fs.statSync(j.out).size / 1024)} KB)`);
      } catch (e) { failed.push(`${j.lang}/${j.key}: ${e.message}`); }
    }
  };
  await Promise.all([1, 2, 3, 4].map(worker));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\nTayyor: ${done} ta PDF` + (failed.length ? `, xato: ${failed.length}\n` + failed.join('\n') : ''));
  if (failed.length) process.exit(1);
}
if (require.main === module) main();
module.exports = { md2html, printPdf, BROWSER, esc, inline };
