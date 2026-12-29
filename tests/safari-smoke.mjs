import assert from 'node:assert/strict';

const base = process.env.SAFARI_WEBDRIVER_URL || 'http://127.0.0.1:4444';
const appUrl = process.env.WANGER_APP_URL || 'http://127.0.0.1:8123/';
let sessionId;

async function webdriver(method, route, body) {
  const response = await fetch(base + route, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.value?.error) {
    throw new Error('Safari WebDriver ' + method + ' ' + route + ': ' +
      JSON.stringify(payload.value || payload));
  }
  return payload;
}

async function script(source, args = []) {
  const result = await webdriver('POST', '/session/' + sessionId + '/execute/sync', {
    script: source,
    args
  });
  return result.value?.value;
}

async function waitFor(check, description, timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for Safari: ' + description);
}

try {
  const created = await webdriver('POST', '/session', {
    capabilities: {
      alwaysMatch: {
        browserName: 'safari',
        'safari:automaticInspection': false,
        'safari:automaticProfiling': false
      }
    }
  });
  sessionId = created.value?.sessionId || created.sessionId;
  assert.ok(sessionId, 'SafariDriver must return a WebDriver session ID');

  await webdriver('POST', '/session/' + sessionId + '/url', { url: appUrl });
  await waitFor(() => script('return document.readyState === "complete" && !!document.querySelector("#nl")'),
    'the Wanger home page to finish loading');

  assert.equal(await script('return document.documentElement.lang'), 'fa');
  assert.equal(await script('return document.documentElement.dir'), 'rtl');

  for (const route of ['stats', 'settings', 'studio', 'learning', 'community', 'home']) {
    await script('document.querySelector("#nav [data-a=" + JSON.stringify(arguments[0]) + "]")?.click(); return true', [route]);
    await waitFor(() => script('return !!document.querySelector("#app") && document.querySelector("#app").textContent.trim().length > 0'),
      route + ' workspace');
  }

  await script('document.querySelector("#lng").value = "en"; document.querySelector("#lng").dispatchEvent(new Event("change",{bubbles:true}));');
  await waitFor(() => script('return document.documentElement.lang === "en" && document.documentElement.dir === "ltr"'),
    'English LTR locale');
  await script('document.querySelector("#lng").value = "zh"; document.querySelector("#lng").dispatchEvent(new Event("change",{bubbles:true}));');
  await waitFor(() => script('return document.documentElement.lang === "zh-Hans"'),
    'canonical Simplified Chinese language tag');
  await script('document.querySelector("#lng").value = "fa"; document.querySelector("#lng").dispatchEvent(new Event("change",{bubbles:true}));');
  await waitFor(() => script('return document.documentElement.lang === "fa" && document.documentElement.dir === "rtl"'),
    'Persian RTL locale');

  await webdriver('POST', '/session/' + sessionId + '/window/rect', { width: 390, height: 844 });
  for (const route of ['home', 'stats', 'settings', 'studio', 'learning', 'community']) {
    await script('document.querySelector("#nav [data-a=" + JSON.stringify(arguments[0]) + "]")?.click(); return true', [route]);
    const overflow = await script('return {viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth,app:document.querySelector("#app").scrollWidth,appClient:document.querySelector("#app").clientWidth}');
    assert.ok(overflow.document <= overflow.viewport + 1,
      'Safari ' + route + ' at narrow width must not create page-level horizontal overflow: ' + JSON.stringify(overflow));
    assert.ok(overflow.app <= overflow.appClient + 1,
      'Safari ' + route + ' at narrow width must not create app-level horizontal overflow: ' + JSON.stringify(overflow));
  }

  console.log('Safari desktop smoke passed: core routes, locale direction/tags and narrow responsive layout.');
} finally {
  if (sessionId) {
    await webdriver('DELETE', '/session/' + sessionId).catch(() => {});
  }
}
