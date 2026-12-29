const {test,expect}=require('@playwright/test');
const fs=require('node:fs');

test.beforeEach(async({page})=>{
  await page.route('https://api.datamuse.com/**',route=>route.abort());
  await page.route('https://api.dictionaryapi.dev/**',route=>route.abort());
  await page.route('https://api.mymemory.translated.net/**',route=>route.abort());
  await page.route('https://www.gstatic.com/firebasejs/**',route=>route.abort());
  await page.addInitScript(()=>{if(window.name!=='wanger-e2e-cleaned'){localStorage.clear();localStorage.setItem('sp_seen','1');window.name='wanger-e2e-cleaned'}});
  await page.goto('/');
  await expect(page.locator('#nl')).toBeVisible();
});

test('collect reproducible initial-load performance baseline',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Performance baseline is collected on Chromium desktop only to keep measurements comparable.');
  const response=await page.reload({waitUntil:'load'});
  expect(response&&response.ok()).toBeTruthy();
  const metrics=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const resources=performance.getEntriesByType('resource');
    const byType={};
    for(const item of resources){
      const type=item.initiatorType||'other';
      byType[type]=(byType[type]||0)+(item.transferSize||0);
    }
    return {
      capturedAt:new Date().toISOString(),
      url:location.href,
      navigation:nav?{
        dnsMs:Math.round(nav.domainLookupEnd-nav.domainLookupStart),
        connectMs:Math.round(nav.connectEnd-nav.connectStart),
        responseMs:Math.round(nav.responseEnd-nav.requestStart),
        domContentLoadedMs:Math.round(nav.domContentLoadedEventEnd-nav.startTime),
        loadEventMs:Math.round(nav.loadEventEnd-nav.startTime),
        transferBytes:nav.transferSize||0
      }:null,
      resourceTransferBytes:resources.reduce((sum,item)=>sum+(item.transferSize||0),0),
      resourceBytesByInitiator:byType,
      scriptCount:document.scripts.length,
      styleSheetCount:document.styleSheets.length,
      domNodeCount:document.querySelectorAll('*').length,
      horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,
      viewport:{width:innerWidth,height:innerHeight}
    };
  });
  expect(metrics.horizontalOverflow).toBe(false);
  expect(metrics.resourceTransferBytes).toBeLessThan(5_000_000);
  expect(metrics.domNodeCount).toBeLessThan(20_000);
  fs.mkdirSync(testInfo.outputPath(),{recursive:true});
  fs.writeFileSync(testInfo.outputPath('performance-baseline.json'),JSON.stringify(metrics,null,2));
});


test('guest startup defers Firestore and Functions SDK downloads',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Cloud SDK deferral is verified once on desktop Chromium.');
  const requests=[];
  page.on('request',request=>requests.push(request.url()));
  await page.reload({waitUntil:'load'});
  await page.waitForTimeout(750);
  expect(requests.some(url=>url.includes('/firebase-firestore.js'))).toBe(false);
  expect(requests.some(url=>url.includes('/firebase-functions.js'))).toBe(false);
  expect(requests.some(url=>url.includes('/firebase-auth.js'))).toBe(false);
  await expect.poll(()=>requests.some(url=>url.includes('/firebase-auth.js')),{timeout:8_000}).toBe(true);
});


test('Persian startup defers the full translation catalog until a non-Persian locale is selected',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Run translation lazy-load contract once on desktop Chromium.');
  const requests=[];
  page.on('request',request=>requests.push(request.url()));
  await page.reload({waitUntil:'load'});
  await page.waitForTimeout(500);
  expect(requests.some(url=>url.endsWith('/i18n.js'))).toBe(false);
  await page.selectOption('#lng','en');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('#nav')).toContainText('Home');
  await expect.poll(()=>requests.some(url=>url.endsWith('/i18n.js'))).toBe(true);
});
