const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8');
const match = source.match(/export const TXT=`([\\s\\S]*?)`;/);
if (!match) throw new Error('Could not find the TXT translation catalog');
const rows = match[1].trim().split('\\n');
const seen = new Set(), errors = [];
for (let i = 0; i < rows.length; i++) {
  const columns = rows[i].split(/(?<!\\\\)\\|/).map(v => v.replace(/\\\\\\|/g, '|'));
  if (columns.length !== 4) errors.push(`line ${i + 1}: expected 4 locale columns, got ${columns.length}`);
  if (columns.some(v => !v.trim())) errors.push(`line ${i + 1}: empty translation`);
  if (columns.length === 4) {
    if (seen.has(columns[0])) errors.push(`line ${i + 1}: duplicate Persian key: ${columns[0]}`);
    seen.add(columns[0]);
  }
}
const expected = [
  'روز پیاپی|day streak|дней подряд|连续天数',
  'هر لیست|Each list|Каждый список|每个列表',
  'روزهای هفته|Days of the week|Дни недели|一周七天',
  'املای تلفظ|Pronunciation respelling|Фонетическая запись произношения|发音拼写'
];
for (const entry of expected) if (!rows.some(row => row.startsWith(entry))) errors.push('missing reviewed translation: ' + entry);
if (errors.length) { console.error(errors.join('\\n')); process.exit(1); }
console.log(`Localization structure passed: ${rows.length} four-language entries (fa/en/ru/zh).`);
