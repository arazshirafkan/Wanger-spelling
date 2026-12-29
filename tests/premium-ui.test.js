import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

assert.match(html, /href="style\\.css"/, 'shared stylesheet remains linked');
assert.ok(!html.includes('premium.css'), 'no extra stylesheet request is required for offline mode');
for (const token of ['--premium-radius', '--premium-glow', 'nav#nav', '.hero', '.qcard']) {
  assert.ok(css.includes(token), `premium visual contract includes ${token}`);
}
for (const animation of ['premium-page-in', 'premium-card-in', 'premium-float', 'premium-orbit']) {
  assert.ok(css.includes(`@keyframes ${animation}`), `animation ${animation} is defined`);
}
assert.match(css, /prefers-reduced-motion:\\s*reduce/, 'reduced-motion preference is respected');
assert.match(css, /:focus/, 'keyboard focus styling is retained');
assert.match(css, /inset-inline-start|inset-inline-end|border-inline/, 'logical properties support RTL and LTR');
console.log('Premium UI contract: all assertions passed.');
