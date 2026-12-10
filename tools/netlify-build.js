// Netlify qurish bosqichi: PDF materiallarni sahifalar papkasiga maxfiy nomli joyga ko'chiradi.
// Ularni server funksiyasi foydalanuvchi tekshirilgandan keyin olib beradi.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const secret = crypto.createHash('sha256').update('ta-files:' + (process.env.SITE_ID || 'local')).digest('hex').slice(0, 24);
const dest = path.join(ROOT, 'public', '_files', secret);
fs.rmSync(path.join(ROOT, 'public', '_files'), { recursive: true, force: true });
for (const dir of ['materials', 'docs']) fs.cpSync(path.join(ROOT, dir), path.join(dest, dir), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'public', '_files', 'index.html'), '');
console.log('Materiallar tayyor:', fs.readdirSync(path.join(dest, 'materials')).join(', '));
