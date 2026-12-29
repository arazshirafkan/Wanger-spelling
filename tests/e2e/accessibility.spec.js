const {test,expect}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;

test.beforeEach(async({page})=>{
  await page.route('https://api.datamuse.com/**',route=>route.abort());
  await page.route('https://api.dictionaryapi.dev/**',route=>route.abort());
  await page.route('https://api.mymemory.translated.net/**',route=>route.abort());
  await page.route('https://www.gstatic.com/firebasejs/**',route=>route.abort());
  await page.addInitScript(()=>{if(window.name!=='wanger-e2e-cleaned'){localStorage.clear();localStorage.setItem('sp_seen','1');window.name='wanger-e2e-cleaned'}});
  await page.goto('/');
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}' });
  await expect(page.locator('#nl')).toBeVisible();
});

async function audit(page,route){
  const root=page.locator('html');
  const previous=await root.getAttribute('data-theme');
  for(const theme of ['light','dark','black']){
    await root.evaluate((el,value)=>{el.dataset.theme=value},theme);
    const results=await new AxeBuilder({page})
      .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa'])
      .analyze();
    const violations=results.violations.map(item=>({
      id:item.id,
      impact:item.impact,
      help:item.help,
      helpUrl:item.helpUrl,
      nodes:item.nodes.map(node=>({target:node.target,summary:node.failureSummary}))
    }));
    expect(violations,route+' ('+theme+') WCAG axe violations').toEqual([]);
  }
  await root.evaluate((el,value)=>{if(value)el.dataset.theme=value;else delete el.dataset.theme},previous);
}

test('WCAG 2.2 A/AA automated audit across primary workspaces',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Run the complete multi-theme axe audit once; other browser projects retain keyboard and route smoke coverage.');
  test.setTimeout(120_000);
  await audit(page,'home');
  for(const route of ['settings','stats','studio','learning','community']){
    await page.locator('#nav [data-a='+route+']').click();
    await audit(page,route);
  }
});

test('WCAG 2.2 A/AA audit for dictionary and quiz journeys',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Run the complete multi-theme axe audit once; other browser projects retain keyboard and route smoke coverage.');
  test.setTimeout(90_000);
  await page.fill('#nl','Accessibility audit');
  await page.locator('[data-a=newlist]').click();
  await audit(page,'dictionary');
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await page.locator('.add-page [data-a=open]').first().click();
  await page.locator('[data-a=quiz][data-m=test]').click();
  await audit(page,'quiz');
});

test('visual evidence snapshots at mobile, tablet and desktop widths',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Capture the full responsive screenshot matrix once; other browser projects retain functional responsive checks.');
  test.setTimeout(180_000);
  const routes=['home','stats','settings','studio','learning','community'];
  const sizes=[{name:'mobile-390',width:390,height:844},{name:'tablet-768',width:768,height:1024},{name:'desktop-1440',width:1440,height:1000}];
  for(const size of sizes){
    await page.setViewportSize({width:size.width,height:size.height});
    for(const route of routes){
      if(route!=='home')await page.locator('#nav [data-a='+route+']').click();
      else await page.locator('#nav [data-a=home]').click();
      await expect(page.locator('#app')).toBeVisible();
      await page.screenshot({path:testInfo.outputPath(size.name+'-'+route+'.png'),fullPage:true,animations:'disabled'});
    }
  }
});


test('visual and WCAG evidence covers vocabulary, history, quiz and result states',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Deep multi-theme accessibility and screenshot evidence runs once on canonical Chromium.');
  test.setTimeout(240_000);
  const sizes=[
    {name:'mobile-390',width:390,height:844},
    {name:'tablet-768',width:768,height:1024},
    {name:'desktop-1440',width:1440,height:1000}
  ];
  for(const size of sizes){
    await page.evaluate(()=>{
      localStorage.clear();
      localStorage.setItem('sp_seen','1');
    });
    await page.reload();
    await page.setViewportSize({width:size.width,height:size.height});
    await page.fill('#nl','Visual QA sample');
    await page.locator('[data-a=newlist]').click();
    await expect(page.locator('.add-page')).toBeVisible();
    await page.screenshot({path:testInfo.outputPath(size.name+'-dictionary-search.png'),fullPage:true,animations:'disabled'});
    if(size.name==='mobile-390')await audit(page,size.name+' dictionary search');
    await page.fill('#sq','cat');
    await page.locator('[data-a=addone][data-v=cat]').click();
    await page.locator('.add-page [data-a=open]').first().click();
    await expect(page.locator('.menu-page')).toBeVisible();
    await page.screenshot({path:testInfo.outputPath(size.name+'-list-menu.png'),fullPage:true,animations:'disabled'});
    if(size.name==='mobile-390')await audit(page,size.name+' list menu');
    await page.locator('.menu-page .mrow[data-a=hist]').click();
    await expect(page.locator('#app')).toContainText('تاریخچه');
    await page.screenshot({path:testInfo.outputPath(size.name+'-history.png'),fullPage:true,animations:'disabled'});
    if(size.name==='mobile-390')await audit(page,size.name+' history');
    await page.locator('#nav [data-a=home]').click();
    await page.locator('.home-lists [data-a=open]').last().click();
    await page.locator('[data-a=edit]').click();
    await expect(page.locator('#wl')).toContainText('cat');
    await page.screenshot({path:testInfo.outputPath(size.name+'-word-list.png'),fullPage:true,animations:'disabled'});
    if(size.name==='mobile-390')await audit(page,size.name+' word list');
    await page.locator('#nav [data-a=home]').click();
    await page.locator('.home-lists [data-a=open]').last().click();
    await page.locator('[data-a=quiz][data-m=test]').click();
    await expect(page.locator('#ans')).toBeVisible();
    await page.screenshot({path:testInfo.outputPath(size.name+'-quiz.png'),fullPage:true,animations:'disabled'});
    if(size.name==='mobile-390')await audit(page,size.name+' quiz');
    await page.fill('#ans','cat');
    await page.locator('[data-a=check]').click();
    await expect(page.locator('.fbp')).toBeVisible();
    await page.screenshot({path:testInfo.outputPath(size.name+'-quiz-feedback.png'),fullPage:true,animations:'disabled'});
    await page.locator('[data-a=next]').click();
    await page.screenshot({path:testInfo.outputPath(size.name+'-results.png'),fullPage:true,animations:'disabled'});
    if(size.name==='mobile-390')await audit(page,size.name+' results');
  }
});
