import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

assert.match(html, /href="style\.css"/, 'shared stylesheet remains linked');
assert.ok(!html.includes('premium.css'), 'no extra stylesheet request is required for offline mode');

for (const token of ['class="hero"', 'class="card', 'class=qtop', 'class="card qcard', 'class="fbp']) {
  assert.ok(app.includes(token), 'application markup includes ' + token);
}
for (const selector of ['#app .hero', '.hero', '.card', 'nav#nav', '.qtop', '.qcard', '.fbp', '#sheet .sh', '#toast', '#intro']) {
  assert.ok(css.includes(selector), 'premium visual contract styles ' + selector);
}
for (const token of ['--premium-radius', '--premium-glow', '--premium-ease']) {
  assert.ok(css.includes(token), 'premium design token ' + token + ' exists');
}
for (const animation of ['premium-page-in', 'premium-card-in', 'premium-float', 'hero-arrive', 'hero-breathe', 'hero-orbit']) {
  assert.ok(css.includes('@keyframes ' + animation), 'animation ' + animation + ' is defined');
}
assert.match(css, /prefers-reduced-motion:\s*reduce/, 'reduced-motion preference is respected');
assert.match(css, /:focus-visible/, 'keyboard focus styling is retained');
assert.match(css, /inset-inline-start|inset-inline-end|border-inline-start/, 'logical properties support RTL and LTR');
assert.ok(css.includes('html[dir="rtl"] h1'), 'RTL typography avoids negative tracking');
assert.ok(css.includes('#087f78'), 'hero gradient uses a high-contrast teal stop');
assert.match(css, /hover:\s*hover.*pointer:\s*fine/s, 'hover lift is limited to fine-pointer devices');
assert.match(css, /data-theme="dark"/, 'dark theme is covered');
assert.match(css, /data-theme="black"/, 'AMOLED theme is covered');
assert.match(css, /max-width: 899px/, 'mobile navigation layout is covered');
assert.match(css, /max-width: 520px/, 'compact mobile layout is covered');
assert.match(css, /type="checkbox"/, 'native checkbox controls are excluded from generic field styling');
console.log('Premium UI contract: all assertions passed.');
