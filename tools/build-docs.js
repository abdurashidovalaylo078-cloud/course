#!/usr/bin/env node
/* O'quv-metodik hujjatlar (docs-src/uz/*.md) → docs/*.pdf
   Ishlatish: node tools/build-docs.js [nom ...] */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { md2html, printPdf, BROWSER, esc } = require('./build-materials');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'docs-src', 'uz');
const OUT = path.join(ROOT, 'docs');
const DOCS = {
  'konseptual-asos': { tag: "1 · KONSEPTUAL ASOS" },
  'oquv-metodik-reja': { tag: "2 · O'QUV-METODIK REJA", landscape: true },
  'maruza-matni': { tag: "3 · NAZARIY MATERIAL · MA'RUZA MATNI" },
  'taqdimot': { tag: "3 · NAZARIY MATERIAL · TAQDIMOT", slides: true },
  'platforma': { tag: "5 · MULTIMEDIA VA PLATFORMA" }
};
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">`;
const LOGO = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M12 7.2v4.3M12 11.5 6.5 16.3M12 11.5l5.5 4.8"/></svg>`;
const BASE = `
*{box-sizing:border-box}
body{margin:0;font:10.6pt/1.62 'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;color:#2b2842;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h2{font-size:14pt;color:#1f1660;margin:7mm 0 2.5mm;padding:1.2mm 0 1.2mm 4mm;border-left:4px solid #5b3fd6;break-after:avoid}
h3{font-size:11.5pt;color:#3d27a8;margin:5mm 0 1.5mm;break-after:avoid}
p{margin:0 0 2.6mm;text-align:justify}
ul,ol{margin:0 0 3mm;padding-left:6mm}
li{margin:0 0 1.2mm}
li::marker{color:#5b3fd6;font-weight:700}
strong{color:#1f1660}
code{font:600 9pt 'JetBrains Mono',Consolas,monospace;background:#efeaff;color:#4b32c3;padding:.2mm 1.4mm;border-radius:3px}
pre{font:9pt/1.55 'JetBrains Mono',Consolas,monospace;background:#16113f;color:#e8e4ff;padding:4mm 5mm;border-radius:6px;margin:2mm 0 4mm;white-space:pre-wrap;break-inside:avoid}
table{width:100%;border-collapse:collapse;margin:2mm 0 4.5mm;font-size:9.6pt}
th{background:#3d27a8;color:#fff;text-align:left;padding:2.2mm 3mm;font-weight:700}
td{padding:2mm 3mm;border-bottom:1px solid #e3def7;vertical-align:top}
tr{break-inside:avoid}
tbody tr:nth-child(even) td{background:#f7f5ff}
.note{background:#f4f1ff;border-left:4px solid #7a5cff;border-radius:0 6px 6px 0;padding:3mm 4.5mm;margin:2mm 0 4mm;font-size:10pt;break-inside:avoid}`;

function docPage(meta, title, body) {
  return `<!doctype html><html lang="uz"><head><meta charset="utf-8">${FONTS}<style>
@page{size:A4 ${meta.landscape ? 'landscape' : 'portrait'};margin:16mm 16mm 19mm 16mm;
  @bottom-left{content:"TarmoqAkademiya — Kompyuter tarmoqlari · O'quv-metodik majmua";font:600 8pt 'Plus Jakarta Sans','Segoe UI',sans-serif;color:#8a87a3}
  @bottom-right{content:counter(page) " / " counter(pages);font:700 8pt 'Plus Jakarta Sans','Segoe UI',sans-serif;color:#5b3fd6}}
${BASE}
${meta.landscape ? `table{font-size:8.8pt}th,td{padding:1.5mm 2.2mm}
table:has(th:nth-child(3)) :is(td,th):nth-child(n+3):not(:last-child){text-align:center;white-space:nowrap}
table:has(th:nth-child(3)) :is(td,th):first-child{text-align:center;white-space:nowrap}` : ''}
table:has(th:nth-child(2):last-child) td:first-child{font-weight:700;color:#1f1660;width:38%}
.cover{margin:0 0 8mm;padding:10mm 12mm 9mm;border-radius:10px;background:linear-gradient(120deg,#1f1660 0%,#3d27a8 55%,#6d4dff 100%);color:#fff;position:relative;overflow:hidden}
.cover::after{content:"";position:absolute;right:-30mm;top:-25mm;width:95mm;height:95mm;border-radius:50%;border:14mm solid rgba(255,255,255,.06)}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:12pt}
.brand svg{width:30px;height:30px;padding:5px;border-radius:8px;background:rgba(255,255,255,.16)}
.brand small{display:block;font-size:7.5pt;letter-spacing:.18em;opacity:.75;font-weight:700}
.tag{margin-top:8mm;font:700 8.5pt 'JetBrains Mono',monospace;letter-spacing:.14em;opacity:.85}
h1{font-size:22pt;line-height:1.18;margin:3mm 0 1mm;font-weight:800}
.sub{font-size:10pt;opacity:.8;font-weight:600}
</style></head><body>
<div class="cover"><div class="brand">${LOGO}<span>TarmoqAkademiya<small>KOMPYUTER TARMOQLARI · O'QUV-METODIK MAJMUA</small></span></div>
<div class="tag">${esc(meta.tag)}</div><h1>${esc(title)}</h1><div class="sub">"Kompyuter tarmoqlari" fani bo'yicha elektron o'quv kursi</div></div>
${body}</body></html>`;
}

function slidesPage(md) {
  const parts = md.replace(/\r/g, '').split(/\n-{3,}\n/).map(s => s.trim()).filter(Boolean);
  const n = parts.length;
  const slides = parts.map((p, i) => {
    const { title, html } = md2html(p);
    if (i === 0) {
      const lines = p.split('\n').slice(1).map(s => s.trim()).filter(Boolean);
      return `<section class="s first"><div class="brand">${LOGO}<span>TarmoqAkademiya<small>KOMPYUTER TARMOQLARI</small></span></div>
<div class="ft"><div class="kick">MA'RUZA TAQDIMOTI</div><h1>${esc(title)}</h1>${lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>
<div class="ring"></div></section>`;
    }
    return `<section class="s"><header><span class="dot"></span>${esc(title)}</header><div class="body">${html}</div>
<footer><span>TarmoqAkademiya · Subnetting asoslari</span><b>${i + 1} / ${n}</b></footer></section>`;
  }).join('');
  return `<!doctype html><html lang="uz"><head><meta charset="utf-8">${FONTS}<style>
@page{size:338.67mm 190.5mm;margin:0}
${BASE}
body{font-size:17pt;line-height:1.5}
.s{width:338.67mm;height:190.5mm;position:relative;overflow:hidden;break-after:page;padding:16mm 22mm 20mm;background:#fff;display:flex;flex-direction:column}
.s:last-child{break-after:auto}
.s header{font-size:27pt;font-weight:800;color:#1f1660;display:flex;align-items:center;gap:5mm;margin-bottom:8mm;letter-spacing:-.01em}
.s header .dot{width:5mm;height:13mm;border-radius:3mm;background:linear-gradient(#6d4dff,#3d27a8);flex:none}
.s .body{flex:1;display:flex;flex-direction:column;justify-content:center}
.s p{text-align:left;margin:0 0 4mm}
.s ul,.s ol{padding-left:10mm;margin:0 0 4mm}.s li{margin:0 0 3mm}
.s code{font-size:15pt;padding:.4mm 2mm}
.s pre{font-size:14.5pt;padding:6mm 8mm;border-radius:10px}
.s table{font-size:14pt;margin:0 0 5mm}.s th,.s td{padding:2.6mm 4mm}
.s footer{position:absolute;left:22mm;right:22mm;bottom:8mm;display:flex;justify-content:space-between;font-size:10pt;color:#8a87a3;font-weight:600;border-top:1px solid #e8e5f3;padding-top:3mm}
.s footer b{color:#5b3fd6}
.s::before{content:"";position:absolute;right:0;top:0;width:60mm;height:3mm;background:linear-gradient(90deg,#6d4dff,#3d27a8)}
.first{background:linear-gradient(125deg,#1f1660 0%,#3d27a8 55%,#6d4dff 100%);color:#fff;padding:20mm 26mm;justify-content:space-between}
.first::before{display:none}
.first .brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:17pt}
.first .brand svg{width:46px;height:46px;padding:8px;border-radius:12px;background:rgba(255,255,255,.16)}
.first .brand small{display:block;font-size:9pt;letter-spacing:.2em;opacity:.75}
.first .kick{font:700 12pt 'JetBrains Mono',monospace;letter-spacing:.2em;opacity:.8}
.first h1{font-size:46pt;margin:4mm 0 6mm;line-height:1.1;font-weight:800}
.first p{font-size:16pt;opacity:.85;margin:0 0 2mm}
.first .ring{position:absolute;right:-40mm;top:-40mm;width:170mm;height:170mm;border-radius:50%;border:22mm solid rgba(255,255,255,.07)}
</style></head><body>${slides}</body></html>`;
}

async function main() {
  if (!BROWSER) { console.error('Chrome yoki Edge topilmadi'); process.exit(1); }
  const only = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ta-docs-'));
  let failed = 0;
  for (const [name, meta] of Object.entries(DOCS)) {
    if (only.length && !only.includes(name)) continue;
    const src = path.join(SRC, name + '.md');
    if (!fs.existsSync(src)) { console.log(`– ${name}: manba yo'q`); continue; }
    const md = fs.readFileSync(src, 'utf8');
    let html;
    if (meta.slides) html = slidesPage(md);
    else { const r = md2html(md); html = docPage(meta, r.title, r.html); }
    const hf = path.join(tmp, name + '.html'), out = path.join(OUT, name + '.pdf');
    fs.writeFileSync(hf, html);
    if (fs.existsSync(out)) fs.rmSync(out);
    try { await printPdf(hf, out, path.join(tmp, 'profile')); console.log(`✓ docs/${name}.pdf (${Math.round(fs.statSync(out).size / 1024)} KB)`); }
    catch (e) { failed++; console.log(`✗ ${name}: ${e.message}`); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (failed) process.exit(1);
}
main();
