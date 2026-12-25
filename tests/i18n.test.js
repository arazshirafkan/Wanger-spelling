const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8');
const match = source.match(/export const TXT=\`([\s\S]*?)\`;/);
if (!match) throw new Error('Could not find the TXT translation catalog');

const rows = match[1].trim().split('\n');
const seen = new Map();
const errors = [];
for (let i = 0; i < rows.length; i++) {
  const columns = rows[i].split(/(?<!\\)\|/).map(v => v.replace(/\\\|/g, '|'));
  if (columns.length !== 4) errors.push(\`line \${i + 1}: expected 4 locale columns, got \${columns.length}\`);
  if (columns.some(v => !v.trim())) errors.push(\`line \${i + 1}: empty translation\`);
  if (columns.length === 4) {
    const previous = seen.get(columns[0]);
    if (previous && previous.some((value, index) => value !== columns[index + 1])) {
      errors.push(\`line \${i + 1}: duplicate source key has conflicting translations: \${columns[0]}\`);
    } else if (!previous) seen.set(columns[0], columns.slice(1));
  }
}
const expected = [
  'روز پیاپی|day streak|дней подряд|连续天数',
  'هر لیست|Each list|Каждый список|每个列表',
  'روزهای هفته|Days of the week|Дни недели|一周七天',
  'املای تلفظ|Pronunciation respelling|Фонетическая запись произношения|发音拼写'
];
for (const entry of expected) {
  const key = entry.split('|')[0];
  if (!rows.some(row => row.startsWith(entry))) errors.push('missing reviewed translation: ' + key);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(\`Localization structure passed: \${rows.length} four-language entries (fa/en/ru/zh).\`);
