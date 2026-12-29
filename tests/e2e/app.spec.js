const {test,expect}=require('@playwright/test');

test.beforeEach(async({page})=>{
  // Keep browser tests deterministic and independent of public APIs and Firebase auth.
  await page.route('https://api.datamuse.com/**',route=>route.abort());
  await page.route('https://api.dictionaryapi.dev/**',route=>route.abort());
  await page.route('https://api.mymemory.translated.net/**',route=>route.abort());
  await page.route('https://www.gstatic.com/firebasejs/**',route=>route.abort());
  await page.addInitScript(()=>{if(window.name!=='wanger-e2e-cleaned'){localStorage.clear();localStorage.setItem('sp_seen','1');window.name='wanger-e2e-cleaned'}});
  await page.goto('/');
  await expect(page.locator('#nl')).toBeVisible();
});

test('responsive navigation adapts to desktop and mobile',async({page})=>{
  const nav=page.locator('#nav');
  await expect(nav).toBeVisible();
  await expect(page.locator('#nl')).toBeVisible();
  await page.setViewportSize({width:1280,height:900});
  await expect(nav).toHaveCSS('flex-direction','column');
  await page.setViewportSize({width:390,height:844});
  await expect(nav).toHaveCSS('flex-direction','row');
  await expect(nav.locator('button')).toHaveCount(7);
  await nav.locator('[data-a=stats]').click();
  await expect(page.locator('#app h1')).toContainText('گزارش پیشرفت');
  await nav.locator('[data-a=settings]').click();
  await expect(page.locator('#app h1')).toContainText('تنظیمات');
});

test('vocabulary cards are keyboard accessible',async({page})=>{
  await page.fill('#nl','Keyboard demo');
  await page.locator('[data-a=newlist]').click();
  await page.locator('#nav [data-a=home]').click();
  const card=page.locator('.home-lists [data-a=open]').last();
  await expect(card).toHaveAttribute('role','button');
  await expect(card).toHaveAttribute('tabindex','0');
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#app h1')).toContainText('Keyboard demo');
});

test('list actions are keyboard accessible',async({page})=>{
  await page.fill('#nl','Accessible menu');
  await page.locator('[data-a=newlist]').click();
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await page.locator('.add-page [data-a=open]').first().click();
  const history=page.locator('.menu-page .mrow[data-a=hist]');
  await expect(history).toHaveAttribute('role','button');
  await expect(history).toHaveAttribute('tabindex','0');
  await history.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#app')).toContainText('تاریخچه');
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
  await expect(page.locator('.fbp')).toHaveAttribute('role','status');
  await expect(page.locator('.fbp')).toHaveAttribute('aria-live','polite');
  await expect(page.locator('[data-a=next]')).toBeVisible();
  await page.locator('[data-a=next]').click();
  await expect(page.locator('.bad').first()).toContainText('cat');
});

test('language switch to English',async({page})=>{
  await page.selectOption('#lng','en');
  await expect(page.locator('body')).toContainText('Vocabulary lists');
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

test('custom words and pronunciation preferences persist in a list',async({page})=>{
  await page.fill('#nl','Pronunciation demo');
  await page.locator('[data-a=newlist]').click();
  await page.locator('#cw summary').click();
  await page.fill('#cw_t','Kubernetes');
  await page.fill('#cw_m','سامانه‌ی مدیریت خوشه‌ها');
  await page.fill('#cw_p','koo-ber-NET-eez');
  await expect(page.locator('#cw_p')).toHaveValue('koo-ber-NET-eez');
  await page.locator('[data-a=cwadd]').click();
  await page.locator('button[data-a=open]').last().click();
  await page.locator('[data-a=edit]').click();
  await expect(page.locator('#wl')).toContainText('Kubernetes');
  await page.locator('#wl [data-a=pron]').first().click();
  await expect(page.locator('#pps')).toBeVisible();
  await expect(page.locator('#pps')).toHaveValue('koo-ber-NET-eez');
  await page.fill('#pps','koo-ber-NET-eez');
  await page.locator('[data-a=pronps]').click();
  await expect(page.locator('#pps')).toHaveValue('koo-ber-NET-eez');
});

test('local learning data survives a full page reload',async({page})=>{
  await page.fill('#nl','Persistent vocabulary');
  await page.locator('[data-a=newlist]').click();
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await expect(page.locator('body')).toContainText('cat');
  await page.reload();
  await expect(page.locator('body')).toContainText('Persistent vocabulary');
  await page.locator('.home-lists [data-a=open]').last().click();
  await expect(page.locator('body')).toContainText('cat');
});

test('signature motion is present and respects reduced-motion accessibility',async({page})=>{
  const motion=await page.locator('#app').evaluate(el=>({
    workspace:getComputedStyle(el).animationName,
    hero:getComputedStyle(el.querySelector('.hero')).animationName,
    ambient:getComputedStyle(el.querySelector('.hero'),'::before').animationName
  }));
  expect(motion.workspace).not.toBe('none');
  expect(motion.hero).toBe('hero-arrive');
  expect(motion.ambient).toBe('hero-breathe');
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await page.locator('#app').evaluate(el=>({
    workspace:getComputedStyle(el).animationName,
    hero:getComputedStyle(el.querySelector('.hero')).animationName,
    ambient:getComputedStyle(el.querySelector('.hero'),'::before').animationName
  }));
  expect(reduced.workspace).toBe('none');
  expect(reduced.hero).toBe('none');
  expect(reduced.ambient).toBe('none');
});

test('premium workspace remains readable in dark and AMOLED themes',async({page})=>{
  const root=page.locator('html');
  await root.evaluate(el=>el.dataset.theme='dark');
  const dark=await root.evaluate(el=>getComputedStyle(el).getPropertyValue('--bg').trim());
  expect(dark).toBe('#090d18');
  await root.evaluate(el=>el.dataset.theme='black');
  const black=await root.evaluate(el=>getComputedStyle(el).getPropertyValue('--bg').trim());
  expect(black).toBe('#05070c');
  await root.evaluate(el=>delete el.dataset.theme);
  await page.setViewportSize({width:375,height:812});
  await expect(page.locator('#nav button')).toHaveCount(7);
  await expect(page.locator('.hero')).toBeVisible();
});

test('mobile and tablet layouts do not create page-level horizontal overflow',async({page})=>{
  for(const viewport of [{width:360,height:800},{width:390,height:844},{width:768,height:1024}]){
    await page.setViewportSize(viewport);
    const dimensions=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width+1);
    await expect(page.locator('#nav')).toBeVisible();
  }
});


test('adaptive learning dashboard starts a real spaced-review session',async({page})=>{
  await page.fill('#nl','Learning test');
  await page.locator('[data-a=newlist]').click();
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find(name => name.startsWith('sp2_'));
    const records = JSON.parse(localStorage.getItem(key) || '{}');
    const record = Object.values(records).find(item => item?.v?.words?.some(word => word.t === 'cat'));
    if (!record) throw new Error('Could not locate seeded vocabulary list');
    const word = record.v.words.find(item => item.t === 'cat');
    word.l = Date.now() - 86400000;
    word.s = 30;
    word.box = 1;
    word.due = 0;
    word.miss = 0;
    word.pend = false;
    record.u = Date.now();
    localStorage.setItem(key, JSON.stringify(records));
  });
  await page.reload();
  await expect(page.locator('#nl')).toBeVisible();
  await page.locator('#nav [data-a=learning]').click();
  await expect(page.locator('#app h1')).toContainText('یادگیری هوشمند زبان');
  await expect(page.locator('#app')).toContainText('برنامه‌ی امروز');
  await page.locator('[data-a=learnreview]').click();
  await expect(page.locator('#ans')).toBeVisible();
  await expect(page.locator('.qcard')).toBeVisible();
  await page.fill('#ans','cat');
  await page.locator('[data-a=check]').click();
  await page.locator('[data-a=next]').click();
  await expect(page.locator('#app')).toContainText('نتیجه');
  await page.locator('#nav [data-a=learning]').click();
  await expect(page.locator('.learning-stat').first()).toContainText('1 / 15');
});

test('practice lab produces a multiple-choice exercise from saved words',async({page})=>{
  await page.fill('#nl','Practice test');
  await page.locator('[data-a=newlist]').click();
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await page.locator('#nav [data-a=learning]').click();
  await page.locator('[data-a=learnpractice]').click();
  await expect(page.locator('.learning-question')).toBeVisible();
  await expect(page.locator('.learning-options button')).toHaveCount(4);
  await page.locator('.learning-options button').first().click();
  await expect(page.locator('.learning-good, .learning-bad')).toBeVisible();
});


test('listening dictation launches the existing audio-first quiz flow',async({page})=>{
  await page.fill('#nl','Listening test');
  await page.locator('[data-a=newlist]').click();
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await page.locator('#nav [data-a=learning]').click();
  await page.locator('[data-a=learndictation]').click();
  await expect(page.locator('#ans')).toBeVisible();
  await expect(page.locator('.qcard .play')).toBeVisible();
});

test('community workspace exposes opt-in leaderboard and friendly challenge controls',async({page})=>{
  await page.fill('#nl','Community test');
  await page.locator('[data-a=newlist]').click();
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await page.locator('#nav [data-a=home]').click();
  await page.locator('#nav [data-a=community]').click();
  await expect(page.locator('.community-page')).toBeVisible();
  await expect(page.locator('.community-hero h1')).toContainText('رقابت سالم');
  await expect(page.locator('.community-consent')).toContainText('خاموش');
  await expect(page.locator('#community-list')).toBeVisible();
  await expect(page.locator('[data-a=community-board]')).toBeVisible();
  await expect(page.locator('[data-a=community-login]')).toBeVisible();
  await expect(page.locator('[data-a=community-login]')).toHaveCount(1);
  await page.setViewportSize({width:360,height:800});
  const dimensions=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width+1);
});

test('skip-to-content link is keyboard reachable and targets the main app',async({page})=>{
  const skip=page.locator('.skip-link');
  await expect(skip).toHaveAttribute('href','#app');
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)');
});

test('community exposes accessible profile and social controls without requiring sign-in to learn',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.locator('#nav [data-a=community]').click();
  await expect(page.locator('.community-social')).toBeVisible();
  await expect(page.locator('.community-social')).toContainText('پروفایل و دوستان');
  await expect(page.locator('.community-social')).toContainText('با Google وارد شو');
  await page.setViewportSize({width:390,height:844});
  const dimensions=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width+1);
});

test('interface direction switches cleanly between RTL and LTR',async({page})=>{
  await expect(page.locator('html')).toHaveAttribute('dir','rtl');
  await page.selectOption('#lng','en');
  await expect(page.locator('html')).toHaveAttribute('dir','ltr');
  await expect(page.locator('body')).toContainText('Vocabulary lists');
  await page.selectOption('#lng','fa');
  await expect(page.locator('html')).toHaveAttribute('dir','rtl');
});

test('vocabulary discovery requires recall and productive use before mastery',async({page})=>{
  await page.fill('#nl','Vocabulary mastery');
  await page.locator('[data-a=newlist]').click();
  await page.locator('#nav [data-a=learning]').click();
  await page.locator('[data-a=vocabdiscover]').click();
  await page.locator('[data-a=vocab-open][data-v=reluctant]').click();
  await expect(page.locator('.vocab-detail h1')).toContainText('reluctant');
  await page.locator('[data-a=vocab-add]').click();
  await page.locator('[data-a=vocab-recall]').click();
  await page.locator('[data-a=vocab-reveal]').click();
  await page.locator('[data-a=vocab-rate][data-v=good]').click();
  await page.locator('[data-a=vocab-sentence]').click();
  await page.fill('#vocab-sentence','She was reluctant to accept the offer.');
  await page.locator('[data-a=vocab-sentence-save]').click();
  await page.locator('#vocab-usage-confirm').check();
  await page.locator('[data-a=vocab-usage-submit]').click();
  const mastery=await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(name=>name.startsWith('sp2_'));
    const records=JSON.parse(localStorage.getItem(key)||'{}');
    const list=Object.values(records).find(item=>item?.v?.words?.some(word=>word.t==='reluctant'));
    return list?.v?.words?.find(word=>word.t==='reluctant')?.mastery;
  });
  expect(mastery).toMatchObject({recall:true,usage:true,mastered:true});
});

test('contextual reading opens tappable vocabulary profiles',async({page})=>{
  await page.fill('#nl','Reading practice');
  await page.locator('[data-a=newlist]').click();
  await page.locator('#nav [data-a=learning]').click();
  await page.locator('[data-a=vocabreading]').click();
  await page.locator('[data-a=vocab-context][data-v=university]').click();
  await expect(page.locator('.vocab-story')).toContainText('Preparing for an exam');
  await page.locator('[data-a=vocab-context-word][data-v=approach]').click();
  await expect(page.locator('.vocab-detail h1')).toContainText('approach');
});



test('locale switching updates document language and writing direction',async({page})=>{
  const root=page.locator('html');
  await page.selectOption('#lng','en');
  await expect(root).toHaveAttribute('lang','en');
  await expect(root).toHaveAttribute('dir','ltr');
  await page.selectOption('#lng','ru');
  await expect(root).toHaveAttribute('lang','ru');
  await expect(root).toHaveAttribute('dir','ltr');
  await page.selectOption('#lng','zh');
  await expect(root).toHaveAttribute('lang','zh-Hans');
  await expect(root).toHaveAttribute('dir','ltr');
  await page.selectOption('#lng','fa');
  await expect(root).toHaveAttribute('lang','fa');
  await expect(root).toHaveAttribute('dir','rtl');
});

test('primary workspaces preserve landmarks and avoid horizontal overflow',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Run the exhaustive viewport matrix once; other browser projects retain core-route responsive smoke coverage.');
  const viewports=[{width:360,height:800},{width:390,height:844},{width:768,height:1024},{width:1024,height:900},{width:1440,height:1000}];
  const routes=['stats','settings','studio','learning','community','home'];
  await expect(page.locator('main#app')).toBeVisible();
  await expect(page.locator('.skip-link')).toHaveAttribute('href','#app');
  const nav=page.locator('#nav');
  for(const viewport of viewports){
    await page.setViewportSize(viewport);
    for(const route of routes){
      await nav.locator('[data-a='+route+']').click();
      await expect(page.locator('main#app')).toBeVisible();
      const metrics=await page.evaluate(()=>({
        viewport:document.documentElement.clientWidth,
        content:document.documentElement.scrollWidth,
        appClient:document.querySelector('#app').clientWidth,
        appScroll:document.querySelector('#app').scrollWidth,
        navClient:document.querySelector('#nav').clientWidth,
        navScroll:document.querySelector('#nav').scrollWidth
      }));
      expect(metrics.content,route+' at '+viewport.width+'px has page overflow').toBeLessThanOrEqual(metrics.viewport+1);
      expect(metrics.appScroll,route+' at '+viewport.width+'px has app overflow').toBeLessThanOrEqual(metrics.appClient+1);
      if(metrics.navScroll>metrics.navClient+1){
        const overflow=await page.locator('#nav').evaluate(el=>getComputedStyle(el).overflowX);
        expect(['auto','scroll'],route+' at '+viewport.width+'px must keep overflowing navigation intentionally scrollable').toContain(overflow);
      }
    }
  }
});

test('primary navigation exposes names and current-page state',async({page})=>{
  const nav=page.locator('#nav');
  for(const button of await nav.locator('button').all()){
    await expect(button).toHaveAttribute('aria-label',/\S+/);
    await expect(button).toHaveAttribute('aria-current',/^(page|false)$/);
  }
  await nav.locator('[data-a=stats]').focus();
  await page.keyboard.press('Enter');
  await expect(nav.locator('[data-a=stats]')).toHaveAttribute('aria-current','page');
});


test('skip navigation link is reachable and visibly focused by keyboard',async({page})=>{
  const skip=page.locator('.skip-link');
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#app')).toBeFocused();
});


test('light and dark semantic text tokens meet WCAG AA contrast on surfaces',async({page})=>{
  const audit=async()=>{
    return page.evaluate(()=>{
      const parse=value=>{
        const normalized=value.trim();
        if(/^#[0-9a-f]{3}$/i.test(normalized)){
          return normalized.slice(1).split('').map(part=>parseInt(part+part,16));
        }
        if(/^#[0-9a-f]{6}$/i.test(normalized)){
          return [1,3,5].map(index=>parseInt(normalized.slice(index,index+2),16));
        }
        const match=normalized.match(/\d+(?:\.\d+)?/g);
        if(!match||match.length<3)return null;
        return match.slice(0,3).map(Number);
      };
      const luminance=rgb=>{
        const channels=rgb.map(value=>{
          const c=value/255;
          return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
        });
        return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
      };
      const root=getComputedStyle(document.documentElement);
      const surfaces=['--surface','--surface-2'];
      const names=['--text','--muted','--primary','--accent','--success','--danger'];
      return surfaces.flatMap(surfaceName=>{
        const surface=parse(root.getPropertyValue(surfaceName).trim());
        return names.map(name=>{
          const foreground=parse(root.getPropertyValue(name).trim());
          if(!surface||!foreground)return {name:name+' on '+surfaceName,ratio:0};
          const a=luminance(foreground),b=luminance(surface);
          return {name:name+' on '+surfaceName,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
        });
      });
    });
  };
  for(const theme of ['light','dark','black']){
    await page.locator('html').evaluate((el,value)=>el.dataset.theme=value,theme);
    const results=await audit();
    for(const result of results){
      expect(result.ratio,theme+' '+result.name+' contrast').toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('primary learning forms expose programmatic labels',async({page})=>{
  const audit=async route=>{
    const issues=await page.evaluate(()=>{
      const visible=el=>!el.hidden&&el.getAttribute('aria-hidden')!=='true'&&el.getClientRects().length>0;
      const labelledText=el=>{
        const ids=(el.getAttribute('aria-labelledby')||'').split(/\\s+/).filter(Boolean);
        return ids.map(id=>document.getElementById(id)?.textContent||'').join(' ').trim();
      };
      const hasName=el=>(el.getAttribute('aria-label')||'').trim()||labelledText(el)||(el.labels&&[...el.labels].map(label=>label.textContent||'').join(' ').trim())||(el.innerText||el.textContent||'').trim()||(el.getAttribute('title')||'').trim();
      const controls=[...document.querySelectorAll('input,select,textarea')].filter(el=>visible(el)&&el.type!=='hidden');
      const buttons=[...document.querySelectorAll('button,[role=button]')].filter(visible);
      const links=[...document.querySelectorAll('a[href]')].filter(visible);
      const images=[...document.querySelectorAll('img')].filter(visible);
      return {
        controls:controls.filter(el=>!hasName(el)).map(el=>({tag:el.tagName,type:el.type||'',id:el.id,placeholder:el.getAttribute('placeholder')||''})),
        buttons:buttons.filter(el=>!hasName(el)).map(el=>({tag:el.tagName,id:el.id,action:el.getAttribute('data-a')||''})),
        links:links.filter(el=>!hasName(el)).map(el=>({href:el.getAttribute('href')||''})),
        images:images.filter(el=>!el.hasAttribute('alt')).map(el=>({src:el.getAttribute('src')||''}))
      };
    });
    expect(issues,route+' has accessibility naming defects').toEqual({controls:[],buttons:[],links:[],images:[]});
  };
  await audit('home');
  for(const route of ['settings','stats','studio','learning','community']){
    await page.locator('#nav [data-a='+route+']').click();
    await audit(route);
  }
  await page.locator('#nav [data-a=home]').click();
  await page.fill('#nl','Accessible labels');
  await page.locator('[data-a=newlist]').click();
  await audit('dictionary');
  await page.fill('#sq','cat');
  await page.locator('[data-a=addone][data-v=cat]').click();
  await page.locator('.add-page [data-a=open]').first().click();
  await page.locator('[data-a=quiz][data-m=test]').click();
  await audit('quiz');
});


test('offline startup keeps local lists and precached runtime modules available',async({page,context},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Run the service-worker offline contract once on desktop Chromium.');
  test.setTimeout(60_000);
  await page.fill('#nl','Offline resilience');
  await page.locator('[data-a=newlist]').click();
  await expect(page.getByText('Offline resilience')).toBeVisible();

  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller){
      await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
    }
  });

  const cache=await page.evaluate(async()=>{
    const store=await caches.open('sp-v31');
    const base=location.href;
    return {
      locale:!!(await store.match(new URL('src/i18n/locale-registry.js',base).href)),
      backup:!!(await store.match(new URL('src/data/backup.js',base).href)),
      app:!!(await store.match(new URL('app.js',base).href))
    };
  });
  expect(cache).toEqual({locale:true,backup:true,app:true});

  await context.setOffline(true);
  try{
    await page.reload();
    await expect(page.locator('#nl')).toBeVisible();
    await expect(page.getByText('Offline resilience')).toBeVisible();
  }finally{
    await context.setOffline(false);
  }
});


test('backup export and restore round-trip data and reject malformed files safely',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='chromium-desktop','Run backup file interaction once on desktop Chromium.');
  test.setTimeout(60_000);
  await page.fill('#nl','Backup recovery');
  await page.locator('[data-a=newlist]').click();
  await expect(page.getByText('Backup recovery')).toBeVisible();
  await page.locator('#nav [data-a=settings]').click();

  const [download]=await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-a=export]').click()
  ]);
  const backupPath=await download.path();
  expect(backupPath).toBeTruthy();

  await page.evaluate(()=>{for(const key of Object.keys(localStorage))if(key.startsWith('sp2_'))localStorage.removeItem(key)});
  await page.reload();
  await page.locator('#nav [data-a=settings]').click();
  const restoredDialog=page.waitForEvent('dialog');
  await page.locator('#fi').setInputFiles(backupPath);
  const restored=await restoredDialog;
  await restored.accept();
  await page.locator('#nav [data-a=home]').click();
  await expect(page.getByText('Backup recovery')).toBeVisible();

  await page.locator('#nav [data-a=settings]').click();
  const invalidDialog=page.waitForEvent('dialog');
  await page.locator('#fi').setInputFiles({
    name:'malformed-backup.json',
    mimeType:'application/json',
    buffer:Buffer.from('{"records":')
  });
  const invalid=await invalidDialog;
  await invalid.accept();
  await page.locator('#nav [data-a=home]').click();
  await expect(page.getByText('Backup recovery')).toBeVisible();
});


test('core workspaces render in every browser project without horizontal overflow',async({page})=>{
  for(const route of ['stats','settings','studio','learning','community']){
    await page.locator('#nav [data-a='+route+']').click();
    const metrics=await page.evaluate(()=>({
      viewport:document.documentElement.clientWidth,
      document:document.documentElement.scrollWidth,
      app:document.querySelector('#app').scrollWidth,
      appClient:document.querySelector('#app').clientWidth
    }));
    expect(metrics.document,route+' page overflow').toBeLessThanOrEqual(metrics.viewport+1);
    expect(metrics.app,route+' app overflow').toBeLessThanOrEqual(metrics.appClient+1);
  }
});


test('first-run onboarding is a labelled modal with managed focus',async({page})=>{
  await page.evaluate(()=>localStorage.removeItem('sp_seen'));
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#intro')).toBeVisible();
  await expect(page.locator('#intro')).toHaveAttribute('role','dialog');
  await expect(page.locator('#intro')).toHaveAttribute('aria-modal','true');
  await expect(page.locator('#intro h1')).toContainText('لیست خودت را بساز');
  await expect(page.locator('#nl')).toBeVisible();
  await expect(page.locator('#intro [data-a=inext]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#intro [data-a=iclose]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#intro [data-a=inext]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#intro')).toBeHidden();
  await expect(page.locator('#app')).toBeFocused();
  await expect(page.locator('#app')).not.toHaveAttribute('inert');
});
