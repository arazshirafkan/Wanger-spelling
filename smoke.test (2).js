// Runs the real app script in Node with a tiny fake browser, drives the main flows and
// reports untranslated Persian text left in en/ru/zh. Run: node tests/smoke.test.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const js=require('./load.js')();
const words=fs.readFileSync(path.join(root,'words.txt'),'utf8');
const els={},handlers={};
const P=()=>new Proxy(function(){},{get:()=>P(),apply:()=>P(),set:()=>true});
const mkEl=()=>({innerHTML:'',style:{},dataset:{},hidden:false,value:'',textContent:'',children:[],classList:{toggle(){},add(){},remove(){}},focus(){},click(){},appendChild(c){this.children.push(c)},remove(){},setAttribute(){},getContext:()=>P(),toBlob(cb){cb(new Blob(['x']))},getBoundingClientRect:()=>({left:0,top:0,width:1,height:1})});
const q=sel=>els[sel]||(els[sel]=mkEl());
const document={querySelector:q,querySelectorAll:()=>[],getElementById:id=>q('#'+id),createElement:()=>mkEl(),body:mkEl(),documentElement:mkEl(),addEventListener:(t,f)=>{(handlers[t]=handlers[t]||[]).push(f)}};
const store={},localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
const alerts=[],win={},clip=[],printed=[],AIMODE={v:'ok',done:0},spoken=[],plays=[],voices=[{name:'Daniel',lang:'en-GB',voiceURI:'uri-gb'},{name:'Samantha',lang:'en-US',voiceURI:'uri-us'},{name:'Karen',lang:'en-AU',voiceURI:'uri-au'}],synth={speaking:false,pending:false,getVoices:()=>voices,cancel(){},speak(u){spoken.push(u)},resume(){},onvoiceschanged:null};let ST_=0;win.open=()=>({document:{write:h=>printed.push(h),close(){}}});
const params={document,window:win,localStorage,
  navigator:{language:'fa',userAgent:'smoke',standalone:false,clipboard:{writeText:x=>{clip.push(x);return Promise.resolve()}}},
  location:{protocol:'file:',hash:'',search:'',pathname:'/',origin:'x'},history:{replaceState(){},pushState(){}},
  addEventListener:()=>{},matchMedia:()=>({matches:false}),getComputedStyle:()=>({color:'#000'}),requestAnimationFrame:()=>0,
  alert:m=>alerts.push(m),confirm:()=>true,prompt:()=>null,
  Image:class{set src(v){setTimeout(()=>this.onload&&this.onload(),0)}},Audio:class{constructor(s){this.src=s;this.readyState=4;this.currentTime=0}play(){plays.push(this.src);return Promise.resolve()}pause(){}load(){}},speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(x){this.text=x}},indexedDB:undefined,innerWidth:400,innerHeight:800,
  fetch:(u,o)=>{u=String(u);const J=x=>Promise.resolve({ok:true,json:()=>Promise.resolve(x)});
    if(u.includes('words_alpha.txt'))return Promise.resolve({ok:true,text:()=>Promise.resolve('quixoticness\nbcd\nxq\nzebrafishes\nxyzzyx\nAAA1\n')});
    if(u==='words.txt')return Promise.resolve({ok:true,text:()=>Promise.resolve(words)});
    if(u.includes('datamuse.com/words?max=300&sp='))return J([{word:'zzyzx'}]);
    if(u.includes('generativelanguage.googleapis.com/v1beta/models?'))return J({models:[{name:'models/gemini-2.5-flash-image',supportedGenerationMethods:['generateContent']},{name:'models/gemini-3.5-flash',supportedGenerationMethods:['generateContent']},{name:'models/gemini-3.6-flash',supportedGenerationMethods:['generateContent']},{name:'models/gemini-3.7-flash-lite',supportedGenerationMethods:['generateContent']},{name:'models/embedding-001',supportedGenerationMethods:['embedContent']}]});
    if(u.includes(':generateContent')){if(AIMODE.v==='fail')return Promise.resolve({ok:false,status:500,json:()=>Promise.resolve({error:{message:'boom'}})});
      if(AIMODE.v==='404once'&&!AIMODE.done){AIMODE.done=1;return Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})})}
      const p=JSON.parse(o.body).contents[0].parts[0].text,R={PODCAST:'[{"s":"A","t":"Hello"},{"s":"B","t":"c a t"}]',GROUP:'[{"name":"Animals","words":["cat","dog"]}]',NOTES:'[{"w":"cat","example":"The cat sat.","tip":"Think of a cat."}]',TIPS:'[{"w":"cat","tip":"tip"}]',NARRATION:'[{"w":"cat","say":"The cat is cute."}]',QUIZ:'[{"q":"Which is right?","options":["cat","kat","cet","caat"],"answer":0}]',REPORT:'Plan: practise daily.',INSIGHTS:'["Practise daily","Review hard words","Use spelling mode"]'},k=Object.keys(R).find(x=>p.includes('['+x+']'));
      return J({candidates:[{content:{parts:[{text:R[k]||'[]'}]}}]})}
    return Promise.reject(new Error('offline'))}};
win.speechSynthesis=synth;win.alert=params.alert;win.confirm=params.confirm;win.prompt=params.prompt;
const fn=new Function(...Object.keys(params),js+"\n;return {H,get:()=>({D,view,Q,lang,lid,pf}),setLang:l=>{lang=l;render()},render,sessions,lists,getL,put,cfg,csvRow,csvq,handleShareText,tr,drawIntro,setIN:v=>{IN=v},STU,ERRS,say,aud}");
const A=fn(...Object.values(params));
const app=()=>q('#app').innerHTML,tick=ms=>new Promise(r=>setTimeout(r,ms));
const click=(a,v,m)=>handlers.click[0]({target:{closest:()=>({dataset:{a,v,m}})}});
const fails=[],ok=(c,m)=>{if(!c)fails.push(m)};
const noErr=m=>ok(!app().includes('class=bad>خطا'),'render error in '+m+': '+app().slice(0,200));
(async()=>{
  ok(q('#intro')&&q('#intro').innerHTML.includes('data-a=inext'),'intro shows on first run');
  click('inext');click('inext');click('inext');ok(q('#intro').hidden===true,'intro closes');
  noErr('home');ok(app().includes('data-a=newlist'),'home has new-list form');
  q('#nl').value='Job';click('newlist');ok(app().includes('id=sq'),'add screen after new list');
  await tick(80);handlers.input[0]({target:{id:'sq',value:'aardv'}});
  ok(q('#sr').innerHTML.includes('aardvark'),'dictionary search finds aardvark');
  handlers.input[0]({target:{id:'sq',value:'colou'}});ok(q('#sr').innerHTML.includes('colourful'),'British words are in the dictionary');
  for(const w of['aardvark','cat','dog'])click('addone',w);
  const lid=A.get().lid;ok(A.getL(lid).words.length===3,'three words added');
  click('open',lid);noErr('menu');
  const snap={};const grab=n=>{snap[n]=app()+(q('#nav').innerHTML||'')};
  grab('menu');click('hist',lid);grab('hist');click('open',lid);click('recv');grab('rec');click('open',lid);click('edit');grab('edit');
  ok(app().includes('id=wq'),'edit view has search box');
  click('delword','0');ok(A.getL(lid).words.length===2,'word deleted');q('#toast').children[0].onclick();ok(A.getL(lid).words.length===3,'undo restores the word');
  click('col','#ef4444');ok(A.getL(lid).col==='#ef4444','colour saved');
  click('open',lid);
  // test mode run: first wrong, then right
  click('quiz',lid,'test');ok(A.get().view==='quiz','quiz starts');grab('quiz-ask');
  let n=0;
  while(A.get().view==='quiz'){const Q=A.get().Q,w=Q.words[Q.i];q('#ans').value=n%2?w:'zzz';click('check');if(n===0)grab('quiz-wrong');if(n===1)grab('quiz-right');n++;click('next')}
  ok(A.get().view==='result','result after quiz');noErr('result');ok(app().includes('id=qa'),'quick add on result');grab('result');
  const ws=A.getL(lid).words;ok(ws.some(w=>w.s>0),'FSRS stability recorded');ok(ws.some(w=>w.h),'history recorded');
  click('quiz',lid,'practise');ok(app().includes('class=wd'),'practise shows the word');click('home');
  click('stats');noErr('stats');grab('stats');click('settings');noErr('settings');grab('settings');click('home');grab('home');
  // language audit
  const left={};
  for(const L of['en','ru','zh']){A.setLang(L);
    for(const [n,h] of Object.entries(snap)){}
    for(const v of['home','menu','hist','rec','edit','stats','settings']){
      click('home');click('open',lid);
      if(v==='home')click('home');else if(v==='hist')click('hist',lid);else if(v==='rec')click('recv');else if(v==='edit')click('edit');else if(v==='stats')click('stats');else if(v==='settings')click('settings');
      const t=app()+q('#nav').innerHTML;(t.match(/[\u0600-\u06FF][\u0600-\u06FF\u200c\s]*/g)||[]).forEach(r=>{left[r.trim()]=1})}
    click('home');click('open',lid);click('quiz',lid,'test');
    let t=app();const Q=A.get().Q;q('#ans').value='zzz';click('check');t+=app();click('next');q('#ans').value=Q.words[Q.i]||'';click('check');t+=app();
    while(A.get().view==='quiz'){click('next')}t+=app();
    (t.match(/[\u0600-\u06FF][\u0600-\u06FF\u200c\s]*/g)||[]).forEach(r=>{left[r.trim()]=1})}
  A.setLang('fa');
  click('pack','fry');ok(A.getL(A.get().lid).words.length===100,'fry pack has 100 words');
  click('pack','dolch');ok(A.getL(A.get().lid).words.length===220,'dolch pack has 220 words');
  const L2=Object.keys(left).filter(x=>x&&x!=='فارسی');
  A.setLang('ru');click('pack','days');ok(A.getL(A.get().lid).words[0].tr==='Понедельник','pack meanings follow the UI language (ru)');
  A.setLang('zh');click('pack','months');ok(A.getL(A.get().lid).words[0].tr==='一月','pack meanings follow the UI language (zh)');A.setLang('fa');
  const mf=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));ok(mf.icons.some(i=>i.purpose==='maskable'),'manifest has a maskable icon');
  for(const f of(fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/'[\w.\/-]+\.(?:js|css|txt|svg|json|html)'/g)||[]))ok(fs.existsSync(path.join(root,f.slice(1,-1))),'service worker caches a missing file: '+f);
  // ---- v16 checks ----
  ok(JSON.stringify(A.csvRow('"a,b",c'))==='["a,b","c"]','csv: quoted comma');ok(JSON.stringify(A.csvRow('apple;سیب'))==='["apple","سیب"]','csv: semicolon');
  ok(A.csvq('say "hi"')==='"say ""hi"""','csv export escapes quotes');
  ok(A.handleShareText('The aardvark said colour')===true&&q('#sheet').innerHTML.includes('data-a=shpick'),'share target opens the list picker');
  const nb=A.lists().length;click('shpick','new');ok(A.lists().length===nb+1&&A.getL(A.get().lid).words.some(w=>w.t==='aardvark'),'shared words are added to a new list');
  A.put('C',{...A.cfg(),mlang:'ru'});click('pack','days');ok(A.getL(A.get().lid).words[0].tr==='Понедельник','meaning language is independent of the UI language');A.put('C',{...A.cfg(),mlang:'auto'});
  A.put('L_big',{id:'big',name:'Big',c:1,words:Array.from({length:250},(_,i)=>({t:'w'+i,tr:'',miss:0,pend:false,box:0,due:0}))});
  click('open','big');ok((app().match(/data-a=def/g)||[]).length<=100&&app().includes('data-a=mmore'),'long lists are paged in the menu');click('mmore');ok((app().match(/data-a=def/g)||[]).length>100,'show more works');
  click('settings');ok(app().includes('value=black')&&app().includes('data-s=voice')&&app().includes('data-s=mlang'),'settings has AMOLED theme, voice and meaning language');
  click('open','big');click('edit');ok(app().includes('aria-label="پخش صدا"'),'icon buttons have accessible labels');click('home');
  click('open',lid);click('addw');await tick(80);handlers.input[0]({target:{id:'sq',value:'don'}});ok(q('#sr').innerHTML.includes('don&#39;t'),'dictionary has contractions');
  handlers.input[0]({target:{id:'sq',value:'wif'}});ok(q('#sr').innerHTML.includes('wifi'),'dictionary has modern words');click('home');
  const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');ok(sw.includes('periodicsync')&&sw.includes('notificationclick'),'service worker has reminder handlers');
  ok(fs.readFileSync(path.join(root,'firestore.rules'),'utf8').includes('challenges'),'rules include challenges');
  ok(!!JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).share_target,'manifest has share_target');
  // ---- v17: dictionary, online extension, custom dictionary ----
  click('open',lid);click('addw');await tick(120);
  handlers.input[0]({target:{id:'sq',value:'londo'}});ok(q('#sr').innerHTML.includes('London'),'proper nouns keep their capital letter');
  handlers.input[0]({target:{id:'sq',value:'zzy'}});await tick(700);ok(q('#sr').innerHTML.includes('zzyzx'),'online search extends the offline dictionary');
  handlers.input[0]({target:{id:'sq',value:'qwertyish'}});ok(q('#sr').innerHTML.includes('data-v="qwertyish"'),'any typed word can be added');
  handlers.change[0]({target:{id:'dfi',dataset:{},files:[{text:()=>Promise.resolve('xylophonic\nfoo-bar\nnot a word!\n')}]}});await tick(100);
  handlers.input[0]({target:{id:'sq',value:'xylophon'}});ok(q('#sr').innerHTML.includes('xylophonic'),'imported dictionary words are searchable');click('home');
  // ---- v18: full dictionary download ----
  click('open',lid);click('addw');await tick(100);handlers.input[0]({target:{id:'sq',value:''}});ok(q('#sr').innerHTML.includes('data-a=dictdl'),'add screen offers the full dictionary download');
  click('dictdl');await tick(200);
  handlers.input[0]({target:{id:'sq',value:'quixot'}});ok(q('#sr').innerHTML.includes('quixoticness'),'downloaded dictionary words are searchable');
  handlers.input[0]({target:{id:'sq',value:'bcd'}});ok(!q('#sr').innerHTML.includes('data-v="bcd"')||q('#sr').innerHTML.includes('افزودن همین کلمه'),'junk without vowels is filtered out');
  handlers.input[0]({target:{id:'sq',value:'xq'}});ok(!(q('#sr').innerHTML.match(/class=dw[^>]*data-v="xq"/)),'two-letter junk is filtered out');
  click('home');
  // ---- v19: Studio ----
  const TOOLS=['audio','video','mind','slides','cards','quiz','info','report'];
  const lid0=A.lists()[0].id;click('studio');ok((app().match(/data-a=sttool/g)||[]).length===8,'studio hub shows 8 tools');ok(app().includes('id=stsrc'),'studio has a source picker');
  A.put('L_stw',{id:'stw',name:'Studio test',c:5,words:['cat','dog','colour','accommodate','believe','unhappiness','knife','rhythm','beautiful','necessary'].map((t,i)=>({t,tr:i<8?['گربه','سگ','رنگ','اقامت','باور','ناراحتی','چاقو','ریتم'][i]:'',miss:i%3,pend:false,box:i%4,due:0,h:i%2?'✓✗':''}))});
  handlers.change[0]({target:{id:'stsrc',value:'stw',dataset:{}}});
  for(const k of TOOLS){click('sttool',k);noErr('studio '+k);ok(!/undefined|NaN/.test(app()),'studio '+k+' prints undefined/NaN')}
  ok(A.STU.auBuild().length>10,'audio lesson has segments');ok(A.STU.vScenes().length>=3,'video has scenes');
  { const g=new Proxy({},{get:()=>function(){return new Proxy(function(){},{get:()=>()=>{}})},set:()=>true});for(const sc of A.STU.vScenes())A.STU.vDraw(g,sc,.7,1,5)}
  click('sttool','audio');click('staup');click('staup');click('staunext');click('stauprev');click('staurate','1.15');
  click('sttool','video');click('stvplay');click('stvplay');click('stvrestart');
  click('sttool','mind');for(const by of['letter','len','status','kind','fam']){click('stmmby',by);ok(app().includes('<svg')&&A.STU.mmGroups().length>0,'mind map groups by '+by)}click('stmmz','1.5');click('stmmsvg');click('stmmpng');
  click('sttool','slides');const nS=A.STU.slDeck().length;ok(nS>=4,'slide deck has slides');click('stslnext');click('stslprev');printed.length=0;click('stslprint');ok(printed.length===1&&printed[0].includes('class=slide'),'slides print to PDF');
  click('sttool','cards');click('stfcflip');ok(app().includes('data-a=stfcok'),'flash card flips');const wBefore=JSON.stringify(A.getL('stw').words);click('stfcok');click('stfcflip');click('stfcno');click('stfcmode','m2w');click('stfcmode','a2w');click('stfcrestart');ok(JSON.stringify(A.getL('stw').words)!==wBefore,'flash card answers update spaced repetition');
  { const F=A.STU.fcBuild();ok(F.c.length===10,'flash card deck size') }
  click('sttool','quiz');{const Z=A.STU.qzBuild();ok(Z.q.length>=5&&Z.q.every(x=>x.opts.includes(x.a)&&new Set(x.opts).size===x.opts.length),'quiz questions are valid (answer present, no duplicate options)')}
  for(let i=0;i<12&&A.get().view==='st_quiz'&&app().includes('data-a=stqzpick');i++){click('stqzpick','0');click('stqznext')}ok(app().includes('data-a=stqzrestart'),'quiz finishes');click('stqzrestart');
  { const c=A.STU.corrupt('accommodate');ok(c.length===3&&new Set(c).size===3&&!c.includes('accommodate'),'corrupt() gives 3 distinct wrong spellings') }
  click('sttool','info');ok(app().includes('<svg')&&!/NaN|undefined/.test(A.STU.infoSVG()),'infographic svg is clean');click('stinfsvg');click('stinfpng');
  click('sttool','report');ok(app().includes('data-a=streppr'),'report renders');printed.length=0;click('streppr');click('strepshare');click('strepcsv');click('strepmd');ok(printed.length===1,'report prints');
  click('studio');handlers.change[0]({target:{id:'stsrc',value:'all',dataset:{}}});for(const k of TOOLS){click('sttool',k);noErr('studio all '+k)}
  A.put('L_empty',{id:'empty',name:'Empty',c:9,words:[]});handlers.change[0]({target:{id:'stsrc',value:'empty',dataset:{}}});for(const k of TOOLS){click('sttool',k);noErr('studio empty '+k)}
  // ---- v19: optional AI (stubbed Gemini) ----
  handlers.change[0]({target:{id:'stsrc',value:'stw',dataset:{}}});
  click('sttool','audio');ok(!app().includes('data-a=staiai'),'AI buttons hidden without a key');
  handlers.change[0]({target:{id:'gk',value:'TESTKEY',dataset:{}}});ok(store.sp_gk==='TESTKEY','API key saved on this device only');
  ok(!JSON.stringify(A.get().D).includes('TESTKEY'),'API key is not inside synced data');
  click('sttool','audio');ok(app().includes('data-a=staiai'),'AI button appears with a key');
  click('staiai');await tick(60);ok(A.STU.ST.au&&A.STU.ST.au.ai&&A.STU.ST.au.q.some(s=>s.alt),'AI podcast script loaded');ok(store.sp_gm==='gemini-3.6-flash','newest flash model is picked automatically (not lite/image): '+store.sp_gm);
  click('sttool','video');click('stvai');await tick(60);ok(A.STU.ST.vid.s.some(s=>s.c==='The cat is cute.'),'AI narration applied');
  click('sttool','mind');click('stmmai');await tick(60);ok(A.STU.mmGroups()[0].name==='Animals','AI mind-map groups applied');
  click('sttool','slides');click('stslai');await tick(60);ok(A.STU.slDeck().some(s=>s.e==='Think of a cat.'),'AI slide notes applied');
  click('sttool','cards');click('stfcai');await tick(60);ok(A.getL('stw').words.some(w=>w.nt==='tip'),'AI memory tips saved to the list');
  click('sttool','quiz');click('stqzai');await tick(60);ok(A.STU.ST.qz.q[0].k==='ai'&&!app().includes('undefined'),'AI quiz applied');
  click('sttool','info');click('stinfai');await tick(60);ok(A.STU.infoSVG().includes('Practise daily'),'AI insights in infographic');
  click('sttool','report');click('strepai');await tick(60);ok(app().includes('Plan: practise daily.'),'AI report analysis shown');
  AIMODE.v='fail';click('sttool','report');ST_=0;click('strepai');await tick(60);ok(app().includes('data-a=streppr'),'AI failure keeps the offline report working');
  AIMODE.v='404once';AIMODE.done=0;store.sp_gm='gemini-old';click('strepai');await tick(60);ok(store.sp_gm==='gemini-3.6-flash','a 404 on a retired model triggers re-discovery');AIMODE.v='ok';
  // ---- v20: custom words and pronunciation options ----
  click('home');click('open',lid);click('addw');await tick(100);
  ok(app().includes('id=cw_t')&&app().includes('data-a=cwadd'),'custom word card is on the add screen');
  q('#cw_t').value='Kubernetes';q('#cw_m').value='x';q('#cw_p').value='koo-ber-NET-eez';q('#cw_v').value='dev';click('cwadd');
  const kw=A.getL(lid).words.find(w=>w.t==='Kubernetes');ok(kw&&kw.ps==='koo-ber-NET-eez'&&kw.pv==='dev'&&kw.tr==='x','custom word saved with meaning, respelling and voice choice');
  handlers.input[0]({target:{id:'sq',value:'kubern'}});ok(q('#sr').innerHTML.includes('Kubernetes'),'custom words join the dictionary');
  const n0=A.getL(lid).words.length;q('#cw_t').value='123';click('cwadd');ok(A.getL(lid).words.length===n0,'invalid custom word is rejected');
  q('#cw_t').value='kubernetes';click('cwadd');ok(A.getL(lid).words.length===n0,'duplicate custom word is rejected');
  q('#cw_t').value='ice cream';q('#cw_m').value='';q('#cw_p').value='';q('#cw_v').value='auto';click('cwadd');ok(A.getL(lid).words.some(w=>w.t==='ice cream'),'phrases can be added');
  q('#cw_t').value='Zorblax';q('#cw_p').value='zor-blax';q('#cw_v').value='uk';spoken.length=0;click('cwtest');ok(spoken.length===1&&spoken[0].text==='zor-blax','test button speaks the respelling');
  const cat=A.getL(lid).words.find(w=>w.t==='cat');
  plays.length=0;spoken.length=0;const fakeAudio=n=>({readyState:4,currentTime:0,play(){plays.push(n);return Promise.resolve()},pause(){}});A.aud.cat=fakeAudio('uk');A.aud['cat|us']=fakeAudio('us');
  A.say('cat');ok(plays.join()==='uk','auto prefers the dictionary UK recording');
  cat.pv='us';A.say('cat');ok(plays.pop()==='us','US option uses the US recording');
  const p0=plays.length;cat.pv='dev';spoken.length=0;A.say('cat');ok(plays.length===p0&&spoken.length===1&&spoken[0].text==='cat','device-voice option skips the recordings');
  cat.pv='v:uri-au';spoken.length=0;A.say('cat');ok(spoken[0]&&spoken[0].voice&&spoken[0].voice.voiceURI==='uri-au','a chosen device voice is used');
  delete cat.pv;cat.ps='kat';spoken.length=0;A.say('cat');ok(spoken.length===1&&spoken[0].text==='kat','a respelling is spoken instead of the word');delete cat.ps;
  A.put('C',{...A.cfg(),pron:'dev'});spoken.length=0;A.say('cat');ok(spoken.length===1,'global "device voice only" option works');A.put('C',{...A.cfg(),pron:'us'});plays.length=0;A.say('cat');ok(plays.join()==='us','global US dictionary option works');A.put('C',{...A.cfg(),pron:'auto'});
  click('edit');click('pron',String(A.getL(lid).words.findIndex(w=>w.t==='cat')));ok(q('#sheet').innerHTML.includes('data-a=pronset'),'pronunciation sheet opens from the word list');
  click('pronset','uk');ok(cat.pv==='uk','choice is saved');click('pronset','auto');ok(!cat.pv,'auto clears the choice');
  q('#pvv').value='uri-gb';click('pronvoice');ok(cat.pv==='v:uri-gb','a device voice can be picked in the sheet');
  q('#pps').value='kat';click('pronps');ok(cat.ps==='kat','respelling is saved');q('#pps').value='';click('pronps');ok(!cat.ps,'respelling can be removed');
  click('closesheet');click('settings');ok(app().includes('data-s=pron'),'settings has the pronunciation source option');click('home');
  // ---- v17: extra translation audits (prompts, printed pages, report, intro) ----
  const lits=new Set();for(const m of js.matchAll(/\b(?:alert|confirm|prompt|toast|undoToast)\('([^']+)'/g))lits.add(m[1]);
  const lf={};const P=/[\u0600-\u06FF][\u0600-\u06FF\u200c\s]*/g;const mk=(src,s)=>(s.match(P)||[]).forEach(r=>{lf[r.trim()]=(lf[r.trim()]||'')+src+' '});
  for(const L of['en','ru','zh']){A.setLang(L);
    for(const x of lits)mk(L+' literal:'+x.slice(0,40),A.tr(x));
    clip.length=0;printed.length=0;click('sheet',lid);click('wsearch',lid);click('cert',lid);click('stats');click('report');await tick(20);
    mk(L+' printed',printed.join(' '));mk(L+' report',clip.join(' '));
    for(let i=0;i<3;i++){A.setIN(i);A.drawIntro();mk(L+' intro'+i,q('#intro').innerHTML)}
    click('home');click('open',lid);click('addw');mk(L+' add custom',app());click('home');click('open',lid);click('edit');click('pron','0');mk(L+' pron sheet',q('#sheet').innerHTML);click('closesheet');click('home');
    click('studio');mk(L+' studio hub',app());clip.length=0;click('sttool','report');click('strepshare');await tick(20);mk(L+' studio report text',clip.join(' '));for(const k of TOOLS){click('sttool',k);mk(L+' studio '+k,app())}click('streppr');mk(L+' report print',printed.join(' '));click('home')}
  A.setLang('fa');
  const names=A.lists().flatMap(l=>[l.name,...l.words.map(w=>w.tr||'')]).filter(Boolean),L3=Object.keys(lf).filter(x=>x&&x!=='فارسی'&&!names.some(n=>n.includes(x)));
  if(L3.length){console.log('UNTRANSLATED in prompts/prints/report/intro ('+L3.length+'):\n'+L3.map(x=>x+'  <-  '+lf[x]).join('\n'));fails.push(L3.length+' untranslated strings in prompts or printed pages')}
  // ---- v19: stress test ----
  const crashes=[];click('home');const LISTH=['quiz','open','hist','share','sendto','challenge','sheet','wsearch','cert','hw','anki','exp','automean','del'];
  for(const name of LISTH){try{A.H[name](lid0,'test')}catch(e){crashes.push(name+'(validId): '+e.message)}click('home')}
  if(crashes.length){console.log('HANDLER CRASHES with a valid list id:\n'+crashes.join('\n'));fails.push(crashes.length+' handlers crash with valid input')}
  const e0=A.ERRS.length,ce=console.error;console.error=()=>{};for(const name of Object.keys(A.H)){for(const args of[[],['x','y'],[null]])click(name,...args);click('home')}
  console.error=ce;console.log('odd-input clicks caught by the safety net: '+(A.ERRS.length-e0)+' (the app stayed alive)');ok(app().includes('data-a=newlist'),'app still renders after the stress test');
  console.log(L2.length?'UNTRANSLATED ('+L2.length+'):\n'+L2.join('\n'):'no untranslated Persian found');
  if(L2.length)fails.push(L2.length+' untranslated strings');
  console.log(fails.length?'SMOKE FAILED\n'+fails.join('\n'):'Smoke test passed');
  process.exit(fails.length?1:0);
})().catch(e=>{console.log('SMOKE CRASH',e);process.exit(1)});
