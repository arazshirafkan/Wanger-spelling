const {test,expect}=require('@playwright/test');
test.beforeEach(async({page})=>{await page.goto('/');await page.evaluate(()=>localStorage.clear());await page.reload()});
test('home loads with bottom navigation',async({page})=>{
  await expect(page.locator('#nav')).toBeVisible();
  await expect(page.locator('#nl')).toBeVisible();
});
test('create a list, open dictionary search and add a word',async({page})=>{
  await page.fill('#nl','Demo');await page.click('[data-a=newlist]');
  await expect(page.locator('#sq')).toBeVisible();
  await page.fill('#sq','aardv');
  await expect(page.locator('#sr')).toContainText('aardvark');
  await page.click('[data-a=addone][data-v=aardvark]');
  await page.click('button[data-a=open] >> nth=1');
  await expect(page.locator('body')).toContainText('aardvark');
});
test('test mode with wrong answers shows red correct spelling in results',async({page})=>{
  await page.fill('#nl','Demo');await page.click('[data-a=newlist]');
  await page.fill('#sq','cat');await page.click('[data-a=addone][data-v=cat]');
  await page.click('button[data-a=open] >> nth=1');
  await page.click('[data-a=quiz][data-m=test]');
  await page.fill('#ans','zzz');await page.click('[data-a=check]');
  await page.click('[data-a=next]');
  await expect(page.locator('.bad').first()).toContainText('cat');
});
test('language switch to English',async({page})=>{
  await page.selectOption('#lng','en');
  await expect(page.locator('body')).toContainText('Word lists');
});
