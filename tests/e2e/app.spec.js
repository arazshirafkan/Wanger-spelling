const {test,expect}=require('@playwright/test');

test.beforeEach(async({page})=>{
  // Keep browser tests deterministic and independent of public APIs and Firebase auth.
  await page.route('https://api.datamuse.com/**',route=>route.abort());
  await page.route('https://api.mymemory.translated.net/**',route=>route.abort());
  await page.route('https://www.gstatic.com/firebasejs/**',route=>route.abort());
  await page.addInitScript(()=>{localStorage.clear();localStorage.setItem('sp_seen','1')});
  await page.goto('/');
  await expect(page.locator('#nl')).toBeVisible();
});

test('home loads with bottom navigation',async({page})=>{
  await expect(page.locator('#nav')).toBeVisible();
  await expect(page.locator('#nl')).toBeVisible();
});

test('create a list, open dictionary search and add a word',async({page})=>{
  await page.fill('#nl','Demo');
  await page.click('[data-a=newlist]');
  await expect(page.locator('#sq')).toBeVisible();
  await page.fill('#sq','aardv');
  await expect(page.locator('#sr')).toContainText('aardvark');
  await page.locator('[data-a=addone][data-v=aardvark]').click();
  await expect(page.locator('[data-a=addone][data-v=aardvark]')).toHaveCount(0);
  await page.locator('button[data-a=open]').last().click();
  await expect(page.locator('body')).toContainText('aardvark');
});

test('test mode with wrong answers shows red correct spelling in results',async({page})=>{
  await page.fill('#nl','Demo');
  await page.click('[data-a=newlist]');
  await expect(page.locator('#sq')).toBeVisible();
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await expect(page.locator('[data-a=addone][data-v=cat]')).toHaveCount(0);
  await page.locator('button[data-a=open]').last().click();
  await page.locator('[data-a=quiz][data-m=test]').click();
  await expect(page.locator('#ans')).toBeVisible();
  await page.fill('#ans','zzz');
  await page.locator('[data-a=check]').click();
  await expect(page.locator('[data-a=next]')).toBeVisible();
  await page.locator('[data-a=next]').click();
  await expect(page.locator('.bad').first()).toContainText('cat');
});

test('language switch to English',async({page})=>{
  await page.selectOption('#lng','en');
  await expect(page.locator('body')).toContainText('Word lists');
});

test('studio opens and exposes offline learning tools',async({page})=>{
  await page.evaluate(()=>localStorage.setItem('sp_seen','1'));
  await page.reload();
  await page.fill('#nl','Studio demo');
  await page.locator('[data-a=newlist]').click();
  await page.locator('#nav [data-a=studio]').click();
  await expect(page.locator('#app h1')).toContainText('استودیو');
  await expect(page.locator('[data-a=sttool][data-v=audio]')).toBeVisible();
  await expect(page.locator('[data-a=sttool][data-v=cards]')).toBeVisible();
  await expect(page.locator('[data-a=sttool][data-v=report]')).toBeVisible();
});
