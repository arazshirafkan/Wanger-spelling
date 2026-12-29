// Runs the real app script in Node with a tiny fake browser, drives the main flows and
// reports untranslated Persian text left in en/ru/zh. Run: node tests/smoke.test.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const js=require('./load.js')();
const words=fs.readFileSync(path.join(root,'words.txt'),'utf8');
const els={},handlers={};
let document;
const mkEl=()=>{
  const listeners={},focusable=[mkElBase(),mkElBase()];
  const el={innerHTML:'',style:{},dataset:{},hidden:false,value:'',textContent:'',children:[],classList:{toggle(){},add(){},remove(){}},
    addEventListener(type,fn){(listeners[type]=listeners[type]||[]).push(fn)},
    dispatchEvent(event){for(const fn of listeners[event.type]||[])fn({...event,target:this,currentTarget:this})},
    querySelector(){return focusable[0]},querySelectorAll(){return this.id==='intro'?focusable:[]},
    contains(node){return node===this||this.children.includes(node)||focusable.includes(node)},
    focus(){if(document)document.activeElement=this},click(){},appendChild(child){this.children.push(child)},remove(){},setAttribute(){},removeAttribute(){},
    getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true}),getBoundingClientRect:()=>({left:0,top:0,width:1,height:1})};
  return el;
};
function mkElBase(){return {offsetParent:{},type:'button',labels:[],previousElementSibling:null,hasAttribute(){return false},setAttribute(){},focus(){if(document)document.activeElement=this}}}
const q=sel=>{
  if(els[sel])return els[sel];
  if(sel.startsWith('#')&&document?.body?.children){const found=document.body.children.find(el=>el.id===sel.slice(1));if(found)return found}
  return (els[sel]=mkEl());
};
document={activeElement:null,querySelector:q,querySelectorAll:()=>[],getElementById:id=>q('#'+id),createElement:()=>mkEl(),body:mkEl(),documentElement:mkEl(),addEventListener:(t,f)=>{(handlers[t]=handlers[t]||[]).push(f)}};
const store={},localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
const alerts=[],win={},clip=[],printed=[];win.open=()=>({document:{write:h=>printed.push(h),close(){}}});
const params={document,window:win,localStorage,
  navigator:{language:'fa',userAgent:'smoke',standalone:false,clipboard:{writeText:x=>{clip.push(x);return Promise.resolve()}}},
  location:{protocol:'file:',hash:'',search:'',pathname:'/',origin:'x'},history:{replaceState(){},pushState(){}},
  addEventListener:()=>{},matchMedia:()=>({matches:false}),getComputedStyle:()=>({color:'#000'}),requestAnimationFrame:()=>0,
  alert:m=>alerts.push(m),confirm:()=>true,prompt:()=>null,
  Audio:class{play(){return Promise.resolve()}pause(){}load(){}},SpeechSynthesisUtterance:class{},indexedDB:undefined,innerWidth:400,innerHeight:800,
  fetch:u=>String(u)==='words.txt'?Promise.resolve({ok:true,text:()=>Promise.resolve(words)}):String(u).includes('datamuse.com/words?max=300&sp=')?Promise.resolve({ok:true,json:()=>Promise.resolve([{word:'zzyzx'}])}):Promise.reject(new Error('offline'))};
win.alert=params.alert;win.confirm=params.confirm;win.prompt=params.prompt;
const fn=new Function(...Object.keys(params),js+"\n;return {H,get:()=>({D,view,Q,lang,lid,pf}),setLang:l=>{lang=l;render()},render,sessions,lists,getL,put,cfg,csvRow,csvq,handleShareText,tr,drawIntro,setIN:v=>{UI_STATE.introStep=v},getWL:()=>WL,loadWL,dictList,searchState:AS}");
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
  click('stats');noErr('stats');ok(A.get().view==='stats','reports navigation opens the reports view');grab('stats');A.put('C',{...A.cfg(),pin:'1234'});click('settings');ok(A.get().view==='stats','settings navigation preserves parent PIN protection');A.put('C',{...A.cfg(),pin:''});click('settings');noErr('settings');ok(A.get().view==='settings','settings navigation opens settings after PIN is cleared');grab('settings');click('studio');ok(A.get().view==='studio'&&app().includes('data-a=sttool'),'studio navigation opens studio tools');ok(q('#nav').innerHTML.includes('aria-current=\"page\"'),'active navigation item exposes aria-current');click('home');grab('home');handlers.keydown[0]({key:'Enter',target:{tagName:'DIV',closest:()=>({dataset:{a:'home'}})},preventDefault(){}});ok(A.get().view==='home','keyboard activation navigates to home');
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
  handlers.change.forEach(fn=>fn({target:{id:'dfi',dataset:{},files:[{text:()=>Promise.resolve('xylophonic\nfoo-bar\nnot a word!\n')}]}}));await tick(500);
  handlers.input.forEach(fn=>fn({target:{id:'sq',value:'xylophon'}}));ok(A.dictList().includes('xylophonic'),'imported dictionary words are searchable in the index');ok(q('#sr').innerHTML.includes('xylophonic'),'imported dictionary words render in search results');click('home');
  // ---- v17: extra translation audits (prompts, printed pages, report, intro) ----
  const lits=new Set();for(const m of js.matchAll(/\b(?:alert|confirm|prompt|toast|undoToast)\('([^']+)'/g))lits.add(m[1]);
  const lf={};const P=/[\u0600-\u06FF][\u0600-\u06FF\u200c\s]*/g;const mk=(src,s)=>(s.match(P)||[]).forEach(r=>{lf[r.trim()]=(lf[r.trim()]||'')+src+' '});
  for(const L of['en','ru','zh']){A.setLang(L);
    for(const x of lits)mk(L+' literal:'+x.slice(0,40),A.tr(x));
    printed.length=0;click('sheet',lid);click('wsearch',lid);click('cert',lid);click('stats');click('report');await tick(20);
    mk(L+' printed',printed.join(' '));mk(L+' report',clip.join(' '));
    for(let i=0;i<3;i++){A.setIN(i);A.drawIntro();mk(L+' intro'+i,q('#intro').innerHTML)}click('home')}
  A.setLang('fa');
  const L3=Object.keys(lf).filter(x=>x&&x!=='فارسی');
  if(L3.length){console.log('UNTRANSLATED in prompts/prints/report/intro ('+L3.length+'):\n'+L3.map(x=>x+'  <-  '+lf[x]).join('\n'));fails.push(L3.length+' untranslated strings in prompts or printed pages')}
  console.log(L2.length?'UNTRANSLATED ('+L2.length+'):\n'+L2.join('\n'):'no untranslated Persian found');
  if(L2.length)fails.push(L2.length+' untranslated strings');
  console.log(fails.length?'SMOKE FAILED\n'+fails.join('\n'):'Smoke test passed');
  process.exit(fails.length?1:0);
})().catch(e=>{console.log('SMOKE CRASH',e);process.exit(1)});
