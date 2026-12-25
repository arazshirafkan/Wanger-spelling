// Studio: Audio, Video, Mind map, Slide deck, Flash cards, Quiz, Infographic, Reports.
// Everything works offline from the user's word lists. An optional Gemini key adds AI enhancements.
export function initStudio(X){
  const {H,views,render,esc,U,tr,toast,lists,getL,put,cfg,info,say,tts,sessions,morph,syl,sched,mlang,LOC,getLang,setView,day,DAY,streak,inWL,enVoice,KL,LOCAL,loadWL}=X;
  const $=s=>document.querySelector(s);
  const TOOLS=[['audio','🎧','درس صوتی','Audio'],['video','🎬','درس تصویری','Video'],['mind','🧠','نقشه‌ی ذهنی','Mind map'],['slides','📊','اسلاید','Slide deck'],['cards','🗂','فلش‌کارت','Flash cards'],['quiz','❓','آزمون چندگزینه‌ای','Quiz'],['info','🖼','اینفوگرافیک','Infographic'],['report','📄','گزارش','Reports']];
  const ST={src:'',au:null,vid:null,mm:{by:'letter',ai:null,z:1},sl:{i:0,notes:null},fc:null,qz:null,rep:{ai:''},inf:{ai:[]},busy:false};
  const LC={fa:'fa-IR',en:'en-GB',ru:'ru-RU',zh:'zh-CN'},LN={fa:'Persian',en:'English',ru:'Russian',zh:'Simplified Chinese'};
  const WS=()=>{const ls=lists();if(ST.src!=='all'&&!getL(ST.src))ST.src=ls[0]?ls[0].id:'';
    return ST.src==='all'?ls.flatMap(l=>l.words.map(w=>({w,l}))):((getL(ST.src)||{words:[]}).words.map(w=>({w,l:getL(ST.src)})))};
  const name=()=>ST.src==='all'?'All':(getL(ST.src)||{name:''}).name;
  const shuf=a=>a.slice().sort(()=>Math.random()-.5),rnd=a=>a[Math.floor(Math.random()*a.length)];
  const back='<button class=link data-a=studio>← استودیو</button>';
  const empty=()=>'<div class="card center"><div style="font-size:42px">🗂</div><b>این منبع کلمه‌ای ندارد.</b></div>';
  const dl=(n,b)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click()};
  const printWin=h=>{const x=window.open('','_blank');if(!x){alert('پنجره‌ی جدید مسدود شد');return}x.document.write(tr(h).replace('dir=rtl',getLang()==='fa'?'dir=rtl':'dir=ltr'));x.document.close()};
  const svg2png=(str,n,w,h)=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);c.toBlob(b=>dl(n,b))};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(str)};
  const prefetch=()=>WS().slice(0,60).forEach(({w})=>info(w.t));
  const stopAll=()=>{if(ST.au){ST.au.on=false;clearTimeout(ST.au.t)}if(ST.vid)ST.vid.on=false;if(window.speechSynthesis)speechSynthesis.cancel()};
  const wlist=n=>WS().slice(0,n).map(x=>x.w.t+(x.w.tr?' ('+x.w.tr+')':'')).join(', ');

  // ---------- optional AI (Gemini, user's own key) ----------
  const key=()=>localStorage.getItem('sp_gk')||'',has=()=>!!key();
  async function pickModel(){const m=localStorage.getItem('sp_gm');if(m)return m;
    const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':key()}});if(!r.ok)throw new Error('models '+r.status);
    const L=((await r.json()).models||[]).filter(x=>(x.supportedGenerationMethods||[]).includes('generateContent')&&/flash/.test(x.name)&&!/image|tts|live|audio|thinking|lite|embed|vision/.test(x.name));
    const ver=n=>parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/)||[0,0])[1]);L.sort((a,b)=>ver(b.name)-ver(a.name));
    if(!L.length)throw new Error('no model');const n=L[0].name.replace('models/','');localStorage.setItem('sp_gm',n);return n}
  async function ai(prompt,json){
    if(!has())throw new Error('nokey');
    for(let t=0;t<2;t++){const m=await pickModel();
      const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(m)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key()},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:json?{responseMimeType:'application/json'}:{}})});
      if(r.status===404&&t===0){localStorage.removeItem('sp_gm');continue}
      if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error((e.error&&e.error.message)||('HTTP '+r.status))}
      const j=await r.json(),tx=(((j.candidates||[])[0]||{}).content||{parts:[]}).parts.map(p=>p.text||'').join('');
      return json?JSON.parse(tx.replace(/^```(?:json)?\s*|\s*```$/g,'')):tx}}
  const aiBtn=(a,t)=>has()?`<button class=sec data-a=${a}>✨ ${t}</button>`:'';
  async function withAI(fn){if(ST.busy)return;ST.busy=true;toast('✨ …');
    try{await fn()}catch(e){toast(e.message==='nokey'?'کلید Gemini را در تنظیمات وارد کن':'هوش مصنوعی پاسخ نداد؛ نسخه‌ی آفلاین استفاده می‌شود')}
    ST.busy=false;render()}

  // ---------- hub ----------
  views.studio=()=>{const ls=lists();WS();
    return `<h1>🎨 استودیو</h1><div class=card><label style="margin-top:0">منبع</label><select id=stsrc>${ls.map(l=>`<option value="${l.id}" ${ST.src===l.id?'selected':''}>${U(l.name)}</option>`).join('')}<option value=all ${ST.src==='all'?'selected':''}>همه‌ی لیست‌ها</option></select><p class=mut style="margin:8px 0 0"><small>${has()?'✨ هوش مصنوعی Gemini فعال است':'بدون هوش مصنوعی؛ برای بهبود، کلید Gemini را در تنظیمات وارد کن.'}</small></p></div>
    ${ls.length?`<div class=grid>${TOOLS.map(([k,i,n,e])=>`<div class="card tap tile" data-a=sttool data-v=${k}><div style="font-size:34px">${i}</div><b>${n}</b><br><small>${e}</small></div>`).join('')}</div>`:'<div class="card center"><div style="font-size:42px">📚</div><b>هنوز لیستی نداری.</b></div>'}`};
  H.studio=()=>{stopAll();setView('studio');render()};
  H.stsrc=v=>{ST.src=v;ST.au=null;ST.vid=null;ST.mm.ai=null;ST.sl.notes=null;ST.fc=null;ST.qz=null;ST.rep.ai='';ST.inf.ai=[];render()};
  H.sttool=k=>{stopAll();prefetch();loadWL();if(k==='cards')ST.fc=fcBuild();if(k==='quiz')ST.qz=qzBuild();if(k==='slides')ST.sl.i=0;if(k==='video')ST.vid=null;if(k==='audio')ST.au=null;setView('st_'+k);render()};

  // ---------- 1. Audio ----------
  function auBuild(){const ws=WS(),S=[{lang:'en-GB',text:ws.length+' words.',show:name()}];
    ws.slice(0,60).forEach(({w})=>{S.push({lang:'en-GB',text:w.ps||w.t,show:w.t});S.push({lang:'en-GB',text:[...w.t].join(', '),show:[...w.t].join(' · ')});S.push({lang:'en-GB',text:w.ps||w.t,show:w.t});
      if(w.tr&&mlang()!=='en')S.push({lang:LC[mlang()],text:w.tr,show:w.tr});
      const x=(info(w.t)||{}).x||w.sx;if(x)S.push({lang:'en-GB',text:x,show:x});S.push({pause:600})});return S}
  function auUI(){const A=ST.au,s=A&&A.q[A.i],e=$('#aucur'),b=$('#aubar'),p=$('#aupl');if(e)e.textContent=s&&s.show?s.show:'…';if(b)b.style.width=(A.q.length?A.i/A.q.length*100:0)+'%';if(p)p.textContent=A.on?'⏸':'▶'}
  function auSpeak(i){const A=ST.au;if(!A)return;if(!A.on||i>=A.q.length){A.on=false;if(i>=A.q.length)A.i=0;auUI();return}
    A.i=i;auUI();const sg=A.q[i];
    if(sg.pause){A.t=setTimeout(()=>auSpeak(i+1),sg.pause);return}
    if(!window.speechSynthesis){A.on=false;toast('مرورگر شما پخش صدا را پشتیبانی نمی‌کند');auUI();return}
    const u=new SpeechSynthesisUtterance(sg.text);u.lang=sg.lang;u.rate=A.rate;if(sg.pitch)u.pitch=sg.pitch;
    const vs=speechSynthesis.getVoices(),v=sg.lang==='en-GB'?(sg.alt?vs.filter(x=>x.lang.startsWith('en'))[1]||enVoice():enVoice()):vs.find(x=>x.lang.replace('_','-').startsWith(sg.lang.slice(0,2)));if(v)u.voice=v;
    u.onend=()=>{if(A.on&&A.i===i)auSpeak(i+1)};u.onerror=e=>{if(e.error==='interrupted'||e.error==='canceled')return;if(A.on)auSpeak(i+1)};speechSynthesis.cancel();speechSynthesis.speak(u)}
  const AU=()=>ST.au||(ST.au={q:auBuild(),i:0,on:false,rate:.9});
  views.st_audio=()=>{const A=AU();return `${back}<h1>🎧 درس صوتی</h1><p class=mut>درس صوتی خودکار از کلمه‌های لیست: تلفظ، هجی‌کردن، معنی و مثال.</p>
    <div class="card qcard"><div id=aucur class=wd dir=auto>${esc((A.q[A.i]||{}).show||'…')}</div><div class=pg><i id=aubar style="width:${A.q.length?A.i/A.q.length*100:0}%"></i></div>
    <div class=row style="justify-content:center"><button class=sec data-a=stauprev aria-label="قبلی">⏮</button><button class=play style="width:76px;height:76px;font-size:30px" id=aupl data-a=staup aria-label="پخش">${A.on?'⏸':'▶'}</button><button class=sec data-a=staunext aria-label="بعدی">⏭</button></div>
    <div class=row style="justify-content:center"><button class=sec data-a=staurate data-v=.7>🐢</button><button class=sec data-a=staurate data-v=.9>🙂</button><button class=sec data-a=staurate data-v=1.15>🐇</button></div></div>
    <div class=row>${aiBtn('staiai','پادکست با هوش مصنوعی')}</div><h2>متن درس</h2><div class=card style="padding:4px 16px;max-height:300px;overflow:auto">${A.q.filter(s=>s.show).map(s=>`<div class=w><span dir=ltr>${U(s.show)}</span></div>`).join('')}</div>`};
  H.staup=()=>{const A=AU();if(A.on){A.on=false;clearTimeout(A.t);if(window.speechSynthesis)speechSynthesis.cancel();auUI();return}if(!A.ai)A.q=auBuild();A.on=true;auSpeak(A.i)};
  H.stauprev=()=>{const A=AU();A.i=Math.max(0,A.i-1);if(A.on){if(window.speechSynthesis)speechSynthesis.cancel();clearTimeout(A.t);auSpeak(A.i)}else auUI()};
  H.staunext=()=>{const A=AU();A.i=Math.min(A.q.length-1,A.i+1);if(A.on){if(window.speechSynthesis)speechSynthesis.cancel();clearTimeout(A.t);auSpeak(A.i)}else auUI()};
  H.staurate=v=>{AU().rate=+v;toast('✓')};
  H.staiai=()=>withAI(async()=>{const r=await ai('[PODCAST] Write a friendly short podcast dialogue (max 220 words) between two hosts, A and B, that teaches these English spelling words naturally; say each word and spell it once. Words: '+wlist(25)+'. Return JSON: [{"s":"A","t":"..."}]',true);
    const A=AU();A.q=r.slice(0,40).map(x=>({lang:'en-GB',text:String(x.t).slice(0,400),show:String(x.t).slice(0,400),alt:x.s==='B',pitch:x.s==='B'?1.15:1}));A.ai=true;A.i=0;A.on=false});

  // ---------- 2. Video (canvas lesson, in-app narration, silent WebM export) ----------
  const VW=640,VH=360;
  function vScenes(){const ws=WS().slice(0,30),S=[{k:'t',a:name(),b:ws.length}];ws.forEach(({w})=>S.push({k:'w',a:w.t,b:w.tr||'',c:(info(w.t)||{}).x||w.sx||''}));S.push({k:'e'});return S}
  function vDraw(g,sc,p,i,n){const gr=g.createLinearGradient(0,0,VW,VH);gr.addColorStop(0,'#4f46e5');gr.addColorStop(1,'#7c3aed');g.fillStyle=gr;g.fillRect(0,0,VW,VH);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.globalAlpha=1;
    if(sc.k==='t'){g.font='700 40px system-ui,sans-serif';g.fillText(String(sc.a).slice(0,24),VW/2,VH/2-10);g.font='22px system-ui,sans-serif';g.globalAlpha=Math.min(1,p*2);g.fillText(sc.b+' words',VW/2,VH/2+40)}
    else if(sc.k==='w'){const L=[...sc.a],k=Math.min(L.length,Math.ceil(p*L.length*1.8));g.font='700 64px system-ui,sans-serif';g.fillText(L.slice(0,k).join(''),VW/2,VH/2-40);
      g.globalAlpha=p>.45?Math.min(1,(p-.45)*4):0;g.font='28px system-ui,sans-serif';g.fillText(String(sc.b).slice(0,40),VW/2,VH/2+30);
      g.globalAlpha=p>.65?Math.min(1,(p-.65)*4):0;g.font='italic 20px system-ui,sans-serif';g.fillText(String(sc.c).slice(0,70),VW/2,VH/2+80)}
    else{g.font='700 50px system-ui,sans-serif';g.fillText('🎉',VW/2,VH/2-20);g.font='24px system-ui,sans-serif';g.fillText('Well done!',VW/2,VH/2+30)}
    g.globalAlpha=1;g.fillStyle='rgba(255,255,255,.4)';g.fillRect(0,VH-6,VW*((i+p)/n),6)}
  function vSay(V){const sc=V.s[V.i];if(V.mute||!sc||sc.k!=='w')return;tts(sc.a+'. '+(sc.c||''),.85)}
  function vLoop(){const V=ST.vid;if(!V||!V.on)return;const el=$('#vc');if(!el){V.on=false;return}
    const g=el.getContext('2d'),sc=V.s[V.i],dur=sc.k==='w'?4200:3000,p=Math.min(1,(performance.now()-V.t0)/dur);vDraw(g,sc,p,V.i,V.s.length);
    if(p>=1){V.i++;if(V.i>=V.s.length){V.on=false;V.i=0;if(V.rec){V.rec.stop();V.rec=null}const b=$('#vpl');if(b)b.textContent='▶';return}V.t0=performance.now();vSay(V)}
    requestAnimationFrame(vLoop)}
  const VD=()=>ST.vid||(ST.vid={s:vScenes(),i:0,on:false,t0:0,mute:false});
  views.st_video=()=>{const V=VD();return `${back}<h1>🎬 درس تصویری</h1><p class=mut>درس تصویریِ خودکار با روایت صوتی. ذخیره‌ی فایل فقط تصویر است (صدای گوینده در فایل ضبط نمی‌شود).</p>
    <div class=card style="padding:8px"><canvas id=vc width=${VW} height=${VH} style="width:100%;border-radius:12px"></canvas></div>
    <div class=row style="justify-content:center"><button class=sec data-a=stvrestart aria-label="از اول">⏮</button><button id=vpl data-a=stvplay>${V.on?'⏸':'▶'}</button><button class=sec data-a=stvrec>⏺ ذخیره‌ی ویدیو</button></div><div class=row style="justify-content:center">${aiBtn('stvai','روایت با هوش مصنوعی')}</div>`};
  H.stvplay=()=>{const V=VD();if(V.on){V.on=false;if(window.speechSynthesis)speechSynthesis.cancel();const b=$('#vpl');if(b)b.textContent='▶';return}V.on=true;V.t0=performance.now();const b=$('#vpl');if(b)b.textContent='⏸';vSay(V);requestAnimationFrame(vLoop)};
  H.stvrestart=()=>{const V=VD();V.i=0;V.t0=performance.now();if(!V.on)vDraw($('#vc').getContext('2d'),V.s[0],1,0,V.s.length)};
  H.stvrec=()=>{if(typeof MediaRecorder==='undefined'){toast('مرورگر شما ضبط ویدیو را پشتیبانی نمی‌کند');return}
    const V=VD(),c=$('#vc'),ch=[];V.on=false;V.i=0;V.mute=true;const mr=new MediaRecorder(c.captureStream(30));V.rec=mr;
    mr.ondataavailable=e=>ch.push(e.data);mr.onstop=()=>{V.mute=false;dl('studio-video.webm',new Blob(ch,{type:'video/webm'}))};mr.start();V.on=true;V.t0=performance.now();requestAnimationFrame(vLoop)};
  H.stvai=()=>withAI(async()=>{const r=await ai('[NARRATION] Write one short friendly narration sentence (max 18 words) in English for each of these words, using the word. Words: '+wlist(30)+'. Return JSON: [{"w":"...","say":"..."}]',true),V=VD(),M={};r.forEach(x=>{M[String(x.w).toLowerCase()]=String(x.say).slice(0,140)});
    V.s.forEach(s=>{if(s.k==='w'&&M[s.a.toLowerCase()])s.c=M[s.a.toLowerCase()]})});

  // ---------- 3. Mind map ----------
  const PF=['under','over','inter','super','anti','mis','dis','non','pre','sub','un','re','in','im','il','ir','de','en'];
  const famKey=t=>{const m=morph(t);if(!m.length)return t.slice(0,3);if(m.length===3)return m[1];return PF.includes(m[0])?m[1]:m[0]};
  const GB={letter:w=>w.t[0].toUpperCase(),len:w=>w.t.length+' حرف',status:w=>w.box>=cfg().ms?'یادگرفته‌شده':(w.miss||0)>=2?'کلمه‌های سخت':(w.h?'در حال یادگیری':'کلمه‌های تازه'),kind:w=>(w.k&&KL[w.k])||'بدون اشتباه',fam:w=>famKey(w.t)};
  function mmGroups(){if(ST.mm.ai)return ST.mm.ai;const M={};WS().forEach(({w})=>{const k=GB[ST.mm.by](w);(M[k]=M[k]||[]).push(w.t)});
    return Object.entries(M).sort((a,b)=>b[1].length-a[1].length).slice(0,14).map(([n,items])=>({name:n,items}))}
  function mmSVG(){const G=mmGroups(),W=1100,H0=900,cx=550,cy=450,R1=185,R2=345,n=G.length||1;let L='',N='';
    G.forEach((g,i)=>{const a=2*Math.PI*i/n-Math.PI/2,gx=cx+R1*Math.cos(a),gy=cy+R1*Math.sin(a),col='hsl('+Math.round(i*360/n)+',65%,45%)',it=g.items.slice(0,14),m=it.length,arc=Math.min(2*Math.PI/n*.9,m*.17);
      L+=`<line x1="${cx}" y1="${cy}" x2="${gx}" y2="${gy}" stroke="${col}" stroke-width="3"/>`;
      it.forEach((t,j)=>{const b=a+(m>1?(j/(m-1)-.5)*arc:0),x=cx+R2*Math.cos(b),y=cy+R2*Math.sin(b),c=Math.cos(b);L+=`<line x1="${gx}" y1="${gy}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="1.5" opacity=".6"/>`;N+=`<text x="${x}" y="${y}" font-size="15" text-anchor="${c>.2?'start':c<-.2?'end':'middle'}" dy=".35em" fill="#222">${esc(t)}</text>`});
      N+=`<circle cx="${gx}" cy="${gy}" r="36" fill="${col}"/><text x="${gx}" y="${gy}" font-size="13" fill="#fff" text-anchor="middle" dy=".35em" font-weight="700">${esc(tr(g.name).slice(0,12))}</text>`;
      if(g.items.length>14)N+=`<text x="${gx}" y="${gy+52}" font-size="12" text-anchor="middle" fill="#555">+${g.items.length-14}</text>`});
    N+=`<circle cx="${cx}" cy="${cy}" r="64" fill="#4f46e5"/><text x="${cx}" y="${cy}" fill="#fff" font-size="18" text-anchor="middle" dy=".35em" font-weight="800">${esc(name().slice(0,14))}</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H0}" width="${W}" height="${H0}" font-family="system-ui,sans-serif"><rect width="${W}" height="${H0}" fill="#fff"/>${L}${N}</svg>`}
  views.st_mind=()=>{const by=ST.mm.by;return `${back}<h1>🧠 نقشه‌ی ذهنی</h1><div class=row style="margin:0 0 8px">${[['letter','حرف اول'],['len','طول کلمه'],['status','وضعیت یادگیری'],['kind','نوع اشتباه'],['fam','خانواده‌ی کلمه']].map(([k,t])=>`<button class="${by===k&&!ST.mm.ai?'':'sec'}" data-a=stmmby data-v=${k}>${t}</button>`).join('')}</div>
    <div class=card style="padding:6px;overflow:auto;touch-action:pan-x pan-y pinch-zoom"><div style="width:${ST.mm.z*100}%;min-width:100%">${mmSVG().replace(/ width="\d+" height="\d+"/,' width="100%"')}</div></div>
    <div class=row><button class=sec data-a=stmmz data-v=1.5>＋</button><button class=sec data-a=stmmz data-v=.75>－</button><button class=sec data-a=stmmsvg>SVG</button><button class=sec data-a=stmmpng>PNG</button>${aiBtn('stmmai','گروه‌بندی معنایی با هوش مصنوعی')}</div>`};
  H.stmmby=v=>{ST.mm.by=v;ST.mm.ai=null;render()};
  H.stmmz=v=>{ST.mm.z=Math.max(1,Math.min(4,ST.mm.z*+v));render()};
  H.stmmsvg=()=>dl('mind-map.svg',new Blob([mmSVG()],{type:'image/svg+xml'}));
  H.stmmpng=()=>svg2png(mmSVG(),'mind-map.png',1100,900);
  H.stmmai=()=>withAI(async()=>{const r=await ai('[GROUP] Group these English words into 3-8 meaningful themes. Write theme names in '+LN[getLang()]+'. Use only the given words. Words: '+WS().slice(0,80).map(x=>x.w.t).join(', ')+'. Return JSON: [{"name":"...","words":["..."]}]',true);
    ST.mm.ai=r.slice(0,10).map(g=>({name:String(g.name).slice(0,20),items:(g.words||[]).map(String).slice(0,30)}))});

  // ---------- 4. Slide deck ----------
  function slDeck(){const ws=WS(),N=ST.sl.notes||{},S=[{k:'t',a:name(),b:ws.length+' کلمه'}];
    ws.slice(0,40).forEach(({w})=>{const n=N[w.t.toLowerCase()]||{};S.push({k:'w',a:w.t,b:w.tr||'',c:n.example||(info(w.t)||{}).x||w.sx||'',d:syl(w.t),e:n.tip||w.nt||'',m:morph(w.t)})});
    const hard=ws.filter(({w})=>(w.miss||0)>=2).slice(0,10);if(hard.length)S.push({k:'h',a:hard.map(x=>x.w.t)});S.push({k:'e'});return S}
  function slHTML(s){
    if(s.k==='t')return `<div class=slide style="text-align:center"><h1 style="font-size:34px" dir=auto>${U(s.a)}</h1><p style="font-size:20px">${s.b}</p></div>`;
    if(s.k==='w')return `<div class=slide><div class=wd dir=ltr style="font-size:46px">${esc(s.a)}</div><div dir=ltr class=mut>${esc(s.d)}</div>${s.b?`<p style="font-size:22px">${U(s.b)}</p>`:''}${s.c?`<p dir=ltr><i>${esc(s.c)}</i></p>`:''}${s.e?`<p>💡 ${U(s.e)}</p>`:''}${s.m.length?`<p dir=ltr class=mut>🧩 ${esc(s.m.join(' + '))}</p>`:''}</div>`;
    if(s.k==='h')return `<div class=slide><h2 style="font-size:22px">کلمات دشوار 🔥</h2><div dir=ltr style="font-size:22px">${s.a.map(esc).join(' · ')}</div></div>`;
    return '<div class="slide center"><div style="font-size:60px">🎉</div><h2>پایان</h2></div>'}
  views.st_slides=()=>{const D=slDeck(),i=Math.min(ST.sl.i,D.length-1);return `${back}<h1>📊 اسلاید</h1><div id=slbox class=card style="padding:0;overflow:hidden">${slHTML(D[i])}</div>
    <div class=row style="justify-content:center"><button class=sec data-a=stslprev aria-label="قبلی">‹</button><span class=chip>${i+1}/${D.length}</span><button class=sec data-a=stslnext aria-label="بعدی">›</button></div>
    <div class=row style="justify-content:center"><button class=sec data-a=stslfs>⛶</button><button class=sec data-a=stslprint>🖨 PDF</button>${aiBtn('stslai','مثال و ترفند با هوش مصنوعی')}</div>`};
  H.stslprev=()=>{ST.sl.i=Math.max(0,ST.sl.i-1);render()};H.stslnext=()=>{ST.sl.i=Math.min(slDeck().length-1,ST.sl.i+1);render()};
  H.stslfs=()=>{const e=$('#slbox');if(e&&e.requestFullscreen)e.requestFullscreen()};
  H.stslprint=()=>printWin('<html dir=rtl><meta charset=utf-8><style>@page{size:landscape;margin:0}body{margin:0;font-family:system-ui,sans-serif}.slide{page-break-after:always;height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}.wd{font-weight:800}.mut{color:#666}</style>'+slDeck().map(slHTML).join('')+'<script>onload=()=>print()<\/script>');
  H.stslai=()=>withAI(async()=>{const r=await ai('[NOTES] For each word write one natural example sentence and a short memory tip written in '+LN[getLang()]+'. Words: '+WS().slice(0,25).map(x=>x.w.t).join(', ')+'. Return JSON: [{"w":"...","example":"...","tip":"..."}]',true),M={};
    r.forEach(x=>{M[String(x.w).toLowerCase()]={example:String(x.example).slice(0,160),tip:String(x.tip).slice(0,160)}});ST.sl.notes=M});

  // ---------- 5. Flash cards ----------
  function fcBuild(){const ws=WS().slice().sort((a,b)=>(a.w.due||0)-(b.w.due||0)).slice(0,40);return {c:shuf(ws),i:0,flip:false,ok:0,no:0,mode:(ST.fc&&ST.fc.mode)||'w2m'}}
  const FC=()=>ST.fc||(ST.fc=fcBuild());
  views.st_cards=()=>{const F=FC();if(!F.c.length)return `${back}<h1>🗂 فلش‌کارت</h1>${empty()}`;
    if(F.i>=F.c.length)return `${back}<h1>🗂 فلش‌کارت</h1><div class="card center"><div style="font-size:46px">🎉</div><h2>${F.ok} ✅ · ${F.no} ❌</h2><button class=cta data-a=stfcrestart>دوباره</button></div>`;
    const w=F.c[F.i].w,i=info(w.t)||{},def=w.tr||i.d||'',ex=i.x||w.sx||'',m=F.mode;
    const front=m==='w2m'?`<div class=wd dir=ltr>${esc(w.t)}</div>`:m==='m2w'?`<div style="font-size:24px">${def?U(def):esc((ex||'').replace(new RegExp(w.t,'ig'),'____')||(w.t[0]+' …'))}</div>`:`<button class=play data-a=say2 data-v="${esc(w.t)}" aria-label="پخش صدا">🔊</button>`;
    const bk=`<div class=wd dir=ltr>${esc(w.t)}</div><div dir=ltr class=mut>${esc(syl(w.t))}</div>${def?`<p>${U(def)}</p>`:''}${ex?`<small dir=ltr>${esc(ex)}</small>`:''}${w.nt?`<p>📝 ${U(w.nt)}</p>`:''}`;
    return `${back}<h1>🗂 فلش‌کارت</h1><div class=row style="margin:0 0 8px">${[['w2m','کلمه ← معنی'],['m2w','معنی ← کلمه'],['a2w','صدا ← کلمه']].map(([k,t])=>`<button class="${m===k?'':'sec'}" data-a=stfcmode data-v=${k}>${t}</button>`).join('')}</div>
    <div class=pg><i style="width:${F.i/F.c.length*100}%"></i></div><div class="card qcard tap" style="min-height:240px;display:flex;flex-direction:column;justify-content:center" data-a=stfcflip>${F.flip?bk:front}</div>
    ${F.flip?'<div class=row style="justify-content:center"><button class=sec data-a=stfcno>❌ نمی‌دانم</button><button data-a=stfcok>✅ می‌دانم</button></div>':'<p class="center mut">برای دیدن پاسخ بزن</p>'}<div class=row>${aiBtn('stfcai','ساخت ترفند حافظه با هوش مصنوعی')}</div>`};
  H.say2=v=>say(v);
  H.stfcmode=v=>{const F=FC();F.mode=v;F.flip=false;render();if(v==='a2w'&&F.c[F.i])say(F.c[F.i].w.t)};
  H.stfcflip=()=>{const F=FC();F.flip=!F.flip;render()};
  H.stfcrestart=()=>{ST.fc=fcBuild();render()};
  const fcAnswer=ok=>{const F=FC(),c=F.c[F.i];if(!c)return;const l=getL(c.l.id),wd=l&&l.words.find(x=>x.t===c.w.t);
    if(wd){sched(wd,ok,Date.now(),false);wd.box=ok?Math.min((wd.box||0)+1,5):0;put('L_'+l.id,l)}
    ok?F.ok++:F.no++;F.i++;F.flip=false;render();if(F.mode==='a2w'&&F.c[F.i])say(F.c[F.i].w.t)};
  H.stfcok=()=>fcAnswer(true);H.stfcno=()=>fcAnswer(false);
  H.stfcai=()=>withAI(async()=>{const need=WS().filter(x=>!x.w.nt).slice(0,30);if(!need.length)return;
    const r=await ai('[TIPS] For each English word write a short memory tip for spelling it, written in '+LN[getLang()]+'. Words: '+need.map(x=>x.w.t).join(', ')+'. Return JSON: [{"w":"...","tip":"..."}]',true),M={};r.forEach(x=>{M[String(x.w).toLowerCase()]=String(x.tip).slice(0,140)});
    let n=0;need.forEach(({w,l})=>{const t=M[w.t.toLowerCase()];if(t){const L=getL(l.id),o=L.words.find(x=>x.t===w.t);if(o){o.nt=t;n++}put('L_'+L.id,L)}});toast('✓ '+n)});

  // ---------- 6. Quiz (multiple choice) ----------
  function corrupt(w){const out=new Set(),L=w.length,V='aeiou',ops=[
    ()=>{if(L<3)return null;const i=1+Math.floor(Math.random()*(L-2));return w.slice(0,i)+w[i+1]+w[i]+w.slice(i+2)},
    ()=>{const m=w.match(/([a-z])\1/);return m?w.replace(m[0],m[1]):null},
    ()=>{const k=[...w].findIndex((c,j)=>j>0&&/[bcdfglmnprst]/.test(c)&&w[j+1]&&V.includes(w[j+1]));return k>0?w.slice(0,k+1)+w[k]+w.slice(k+1):null},
    ()=>{const k=[...w].findIndex(c=>V.includes(c));if(k<0)return null;const r=V.replace(w[k],'');return w.slice(0,k)+r[Math.floor(Math.random()*r.length)]+w.slice(k+1)},
    ()=>/ie/.test(w)?w.replace('ie','ei'):/ei/.test(w)?w.replace('ei','ie'):null,
    ()=>/ous$/.test(w)?w.replace(/ous$/,'us'):/tion$/.test(w)?w.replace(/tion$/,'sion'):/able$/.test(w)?w.replace(/able$/,'ible'):null];
    for(let t=0;t<40&&out.size<3;t++){const c=rnd(ops)();if(c&&c!==w&&!inWL(c))out.add(c)}return [...out]}
  const KQ={spell:'کدام املا درست است؟',m2w:'کدام کلمه با این معنی می‌خواند؟',w2m:'معنی این کلمه چیست؟',fill:'جای خالی را پر کن'};
  function qzBuild(){const ws=WS().map(x=>x.w),T=ws.map(w=>w.t),withTr=ws.filter(w=>w.tr),extra=()=>shuf(LOCAL().filter(x=>!T.includes(x))).slice(0,3),Q=[];
    shuf(ws).slice(0,10).forEach(w=>{const ks=['spell'];if(w.tr){ks.push('m2w');if(withTr.length>=4)ks.push('w2m')}
      const x=(info(w.t)||{}).x||w.sx;if(x&&new RegExp('\\b'+w.t.replace(/[^a-z]/gi,'')+'\\b','i').test(x))ks.push('fill');
      const k=rnd(ks);let q,opts,a;
      if(k==='spell'){const c=corrupt(w.t);if(c.length<2)return;q=null;opts=shuf([w.t,...c]);a=w.t}
      else if(k==='m2w'){q=w.tr;opts=shuf([w.t,...shuf(T.filter(t=>t!==w.t)).concat(extra()).slice(0,3)]);a=w.t}
      else if(k==='w2m'){q=w.t;opts=shuf([w.tr,...shuf(withTr.filter(o=>o.t!==w.t)).slice(0,3).map(o=>o.tr)]);a=w.tr}
      else{q=x.replace(new RegExp('\\b'+w.t.replace(/[^a-z]/gi,'')+'\\b','i'),'_____');opts=shuf([w.t,...shuf(T.filter(t=>t!==w.t)).concat(extra()).slice(0,3)]);a=w.t}
      Q.push({k,q,opts,a})});return {q:Q,i:0,score:0,pick:null,wrong:[]}}
  const QZ=()=>ST.qz||(ST.qz=qzBuild());
  views.st_quiz=()=>{const Z=QZ();if(!Z.q.length)return `${back}<h1>❓ آزمون چندگزینه‌ای</h1>${empty()}`;
    if(Z.i>=Z.q.length)return `${back}<h1>❓ آزمون چندگزینه‌ای</h1><div class="card center"><div style="font-size:46px">${Z.score/Z.q.length>=.8?'🎉':'💪'}</div><h2>${Z.score} از ${Z.q.length}</h2>${Z.wrong.map(w=>`<div class=w><b dir=ltr class=bad>${esc(w)}</b></div>`).join('')}<button class=cta data-a=stqzrestart>دوباره</button></div>`;
    const q=Z.q[Z.i];return `${back}<h1>❓ آزمون چندگزینه‌ای</h1><div class=pg><i style="width:${Z.i/Z.q.length*100}%"></i></div>
    <div class="card"><b>${q.t||KQ[q.k]||''}</b>${q.q?`<p style="font-size:22px" dir=auto>${q.k==='m2w'||q.k==='w2m'?U(q.q):esc(q.q)}</p>`:''}</div>
    ${q.opts.map((o,j)=>`<button class="cta ${Z.pick===null?'sec':(o===q.a?'':(Z.pick===j?'sec bad':'sec'))}" data-a=stqzpick data-v=${j} ${Z.pick!==null?'disabled':''} style="${Z.pick!==null&&o===q.a?'':''}"><span dir=auto>${q.k==='w2m'?U(o):esc(o)}</span>${Z.pick!==null&&o===q.a?' ✅':''}${Z.pick===j&&o!==q.a?' ❌':''}</button>`).join('')}
    ${Z.pick!==null?'<button class=cta data-a=stqznext>بعدی</button>':''}<div class=row>${aiBtn('stqzai','سؤال‌های متنوع با هوش مصنوعی')}</div>`};
  H.stqzpick=v=>{const Z=QZ(),q=Z.q[Z.i];if(Z.pick!==null)return;Z.pick=+v;if(q.opts[+v]===q.a)Z.score++;else Z.wrong.push(typeof q.a==='string'&&q.k!=='w2m'?q.a:(q.q||q.a));render()};
  H.stqznext=()=>{const Z=QZ();Z.i++;Z.pick=null;render()};
  H.stqzrestart=()=>{ST.qz=qzBuild();render()};
  H.stqzai=()=>withAI(async()=>{const r=await ai('[QUIZ] Write 8 varied multiple-choice questions (spelling, meaning, usage in a sentence) to test these English words. Write in English; put the correct option index in "answer" (0-3). Words: '+wlist(25)+'. Return JSON: [{"q":"...","options":["","","",""],"answer":0}]',true);
    ST.qz={q:r.slice(0,10).filter(x=>Array.isArray(x.options)&&x.options.length>=2).map(x=>({k:'ai',t:'',q:String(x.q).slice(0,200),opts:x.options.map(o=>String(o).slice(0,100)),a:String(x.options[x.answer]).slice(0,100)})),i:0,score:0,pick:null,wrong:[]}});

  // ---------- 7. Infographic ----------
  function infoSVG(){const ws=WS().map(x=>x.w),n=ws.length,ms=cfg().ms,mast=ws.filter(w=>w.box>=ms).length,hard=ws.filter(w=>(w.miss||0)>=2),learn=ws.filter(w=>w.box<ms&&w.h).length,fresh=n-mast-learn,
      ss=sessions().filter(s=>ST.src==='all'||s.listId===ST.src),acc=ss.reduce((a,s)=>a+s.total,0)?Math.round(ss.reduce((a,s)=>a+s.score,0)/ss.reduce((a,s)=>a+s.total,0)*100):0,T=x=>esc(tr(x));
    const len={};ws.forEach(w=>{const k=Math.min(12,w.t.length);len[k]=(len[k]||0)+1});const lk=Object.keys(len).map(Number).sort((a,b)=>a-b),lmax=Math.max(1,...Object.values(len));
    const days=Array.from({length:7},(_,i)=>{const k=day(Date.now()-(6-i)*DAY);return ss.filter(s=>day(s.d)===k).reduce((a,s)=>a+s.total,0)}),dmax=Math.max(1,...days);
    const C=2*Math.PI*70,seg=(v,off,col)=>`<circle cx="230" cy="470" r="70" fill="none" stroke="${col}" stroke-width="34" stroke-dasharray="${n?v/n*C:0} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 230 470)"/>`;
    let o=0,donut='';[[mast,'#16a34a'],[learn,'#f59e0b'],[Math.max(0,fresh),'#94a3b8']].forEach(([v,c])=>{donut+=seg(v,o/ (n||1)*C,c);o+=v});
    const tile=(x,y,v,l,c)=>`<rect x="${x}" y="${y}" width="190" height="96" rx="16" fill="${c}"/><text x="${x+95}" y="${y+46}" text-anchor="middle" font-size="36" font-weight="800" fill="#fff">${v}</text><text x="${x+95}" y="${y+78}" text-anchor="middle" font-size="16" fill="#fff">${T(l)}</text>`;
    const ins=ST.inf.ai.slice(0,3).map((t,i)=>`<text x="40" y="${1130+i*34}" font-size="18" fill="#334">• ${esc(String(t).slice(0,70))}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1260" width="900" height="1260" font-family="system-ui,sans-serif"><rect width="900" height="1260" fill="#f4f5fb"/><rect width="900" height="170" fill="#4f46e5"/>
    <text x="450" y="85" text-anchor="middle" font-size="44" font-weight="800" fill="#fff">${esc(name().slice(0,26))}</text><text x="450" y="130" text-anchor="middle" font-size="20" fill="#e0e0ff">${new Date().toLocaleDateString(LOC[getLang()])}</text>
    ${tile(40,210,n,'کلمه','#4f46e5')}${tile(250,210,mast,'یادگرفته‌شده','#16a34a')}${tile(460,210,acc+'٪','میانگین','#0ea5e9')}${tile(670,210,streak(),'روز پیاپی','#f59e0b')}
    <text x="40" y="390" font-size="24" font-weight="700" fill="#223">${T('وضعیت یادگیری')}</text>${donut}<text x="230" y="478" text-anchor="middle" font-size="26" font-weight="800" fill="#223">${n?Math.round(mast/n*100):0}٪</text>
    <g font-size="17" fill="#223"><rect x="400" y="430" width="18" height="18" fill="#16a34a"/><text x="428" y="445">${T('یادگرفته‌شده')} ${mast}</text><rect x="400" y="470" width="18" height="18" fill="#f59e0b"/><text x="428" y="485">${T('در حال یادگیری')} ${learn}</text><rect x="400" y="510" width="18" height="18" fill="#94a3b8"/><text x="428" y="525">${T('کلمه‌های تازه')} ${Math.max(0,fresh)}</text></g>
    <text x="40" y="610" font-size="24" font-weight="700" fill="#223">${T('طول کلمه')}</text>${lk.map((k,i)=>`<rect x="${50+i*64}" y="${770-len[k]/lmax*120}" width="48" height="${len[k]/lmax*120}" rx="6" fill="#4f46e5"/><text x="${74+i*64}" y="795" text-anchor="middle" font-size="15" fill="#223">${k}</text><text x="${74+i*64}" y="${762-len[k]/lmax*120}" text-anchor="middle" font-size="14" fill="#223">${len[k]}</text>`).join('')}
    <text x="40" y="850" font-size="24" font-weight="700" fill="#223">${T('۷ روز اخیر')}</text>${days.map((v,i)=>`<rect x="${50+i*118}" y="${990-v/dmax*100}" width="90" height="${Math.max(3,v/dmax*100)}" rx="6" fill="#0ea5e9"/><text x="${95+i*118}" y="${980-v/dmax*100}" text-anchor="middle" font-size="14" fill="#223">${v}</text>`).join('')}
    <text x="40" y="1050" font-size="24" font-weight="700" fill="#223">${T('کلمات دشوار')} 🔥</text><text x="40" y="1090" font-size="20" fill="#b91c1c">${esc(hard.slice(0,8).map(w=>w.t).join(' · ')||'—')}</text>${ins}</svg>`}
  views.st_info=()=>`${back}<h1>🖼 اینفوگرافیک</h1><div class=card style="padding:6px;overflow:auto">${infoSVG().replace(/ width="900" height="1260"/,' width="100%"')}</div><div class=row><button class=sec data-a=stinfsvg>SVG</button><button data-a=stinfpng>PNG</button>${aiBtn('stinfai','نکته‌های کلیدی با هوش مصنوعی')}</div>`;
  H.stinfsvg=()=>dl('infographic.svg',new Blob([infoSVG()],{type:'image/svg+xml'}));
  H.stinfpng=()=>svg2png(infoSVG(),'infographic.png',900,1260);
  H.stinfai=()=>withAI(async()=>{const ws=WS().map(x=>x.w),r=await ai('[INSIGHTS] Learner data for an English spelling list: words='+ws.length+', mastered='+ws.filter(w=>w.box>=cfg().ms).length+', hardest='+ws.filter(w=>(w.miss||0)>=2).slice(0,8).map(w=>w.t).join(',')+'. Give 3 short practical study insights (max 12 words each) in '+LN[getLang()]+'. Return JSON: ["..."]',true);ST.inf.ai=r.map(String)});

  // ---------- 8. Reports ----------
  function repData(){const ws=WS().map(x=>x.w),ss=sessions().filter(s=>ST.src==='all'||s.listId===ST.src),ms=cfg().ms,tot=ss.reduce((a,s)=>a+s.total,0),sc=ss.reduce((a,s)=>a+s.score,0),kc={};
    ss.forEach(s=>(s.kinds||[]).forEach(k=>{kc[k]=(kc[k]||0)+1}));
    return {ws,ss,n:ws.length,mast:ws.filter(w=>w.box>=ms).length,due:ws.filter(w=>(w.due||0)<=Date.now()).length,acc:tot?Math.round(sc/tot*100):0,kc,hard:ws.filter(w=>(w.miss||0)>=2).sort((a,b)=>(b.miss||0)-(a.miss||0)),
      rows:ws.slice().sort((a,b)=>(b.miss||0)-(a.miss||0)||(a.box||0)-(b.box||0)).slice(0,60)}}
  function recs(d){const r=[];if(d.ss.length&&d.acc<70)r.push('میانگین نمره زیر ۷۰٪ است؛ پیش از آزمون، حالت «تمرین» را انجام بده.');if(d.due)r.push(d.due+' کلمه برای مرور هوشمند آماده است.');
    if(d.hard.length)r.push('روی این کلمه‌ها تمرکز کن: '+d.hard.slice(0,5).map(w=>w.t).join('، '));const top=Object.keys(d.kc).sort((a,b)=>d.kc[b]-d.kc[a])[0];if(top&&KL[top])r.push('بیشترین اشتباه: '+KL[top]);
    if(!d.ss.length)r.push('هنوز آزمونی نداده‌ای؛ با «آزمون کامل» شروع کن.');if(d.n&&d.mast===d.n)r.push('همه‌ی کلمه‌ها یادگرفته‌شده‌اند 🎉');return r}
  const repText=()=>{const d=repData();return name()+'\n'+d.n+' کلمه · '+d.mast+' یادگرفته · میانگین '+d.acc+'٪ · '+d.ss.length+' آزمون\n'+recs(d).join('\n')+(ST.rep.ai?'\n\n'+ST.rep.ai:'')};
  const repHTML=d=>`<html dir=rtl><meta charset=utf-8><title>${esc(name())}</title><style>body{font-family:system-ui,sans-serif;padding:24px;max-width:800px;margin:auto}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:start}</style><h1>${esc(name())}</h1><p>${d.n} کلمه · ${d.mast} یادگرفته‌شده · میانگین ${d.acc}٪ · ${d.ss.length} آزمون</p><ul>${recs(d).map(r=>`<li>${esc(r)}</li>`).join('')}</ul>${ST.rep.ai?`<p style="white-space:pre-wrap">${esc(ST.rep.ai)}</p>`:''}<table><tr><th>کلمه</th><th>ترجمه</th><th>سطح</th><th>اشتباه</th></tr>${d.rows.map(w=>`<tr><td dir=ltr>${esc(w.t)}</td><td>${U(w.tr||'')}</td><td>${w.box||0}/5</td><td>${w.miss||0}</td></tr>`).join('')}</table><script>onload=()=>print()<\/script>`;
  views.st_report=()=>{const d=repData();return `${back}<h1>📄 گزارش</h1><div class=row style="margin:0 0 8px"><span class=chip>${d.n} کلمه</span><span class=chip>⭐ ${d.n?Math.round(d.mast/d.n*100):0}٪</span><span class=chip>${d.acc}٪ میانگین</span><span class=chip>${d.ss.length} آزمون</span></div><div class=pg><i style="width:${d.n?d.mast/d.n*100:0}%"></i></div>
    <h2>پیشنهاد</h2><div class=card>${recs(d).map(r=>`<p style="margin:6px 0">• ${esc(r)}</p>`).join('')||'—'}</div>${ST.rep.ai?`<div class=card style="white-space:pre-wrap">${esc(ST.rep.ai)}</div>`:''}
    <h2>کلمه‌ها</h2><div class=card style="padding:4px 16px">${d.rows.map(w=>`<div class=w><span dir=ltr>${esc(w.t)}</span><small>${U(w.tr||'')} · ${w.box||0}/5 · ${w.miss||0}×</small></div>`).join('')||'<span class=mut>—</span>'}</div>
    <div class=row><button data-a=streppr>🖨 PDF</button><button class=sec data-a=strepshare>📋</button><button class=sec data-a=strepcsv>CSV</button><button class=sec data-a=strepmd>Markdown</button>${aiBtn('strepai','تحلیل و برنامه‌ی مطالعه با هوش مصنوعی')}</div>`};
  H.streppr=()=>printWin(repHTML(repData()));
  H.strepshare=()=>{const t=tr(repText());(navigator.share?navigator.share({text:t}):navigator.clipboard.writeText(t).then(()=>toast('کپی شد'))).catch(()=>prompt('گزارش',t))};
  H.strepcsv=()=>{const d=repData(),q=x=>'"'+String(x).replace(/"/g,'""')+'"';dl('report.csv',new Blob(['\ufeff'+['word,meaning,level,misses'].concat(d.ws.map(w=>[w.t,w.tr||'',w.box||0,w.miss||0].map(q).join(','))).join('\n')],{type:'text/csv'}))};
  H.strepmd=()=>{const d=repData();dl('report.md',new Blob(['# '+name()+'\n\n'+d.n+' words · '+d.mast+' mastered · '+d.acc+'% average\n\n'+recs(d).map(r=>'- '+r).join('\n')+'\n\n| word | meaning | level | misses |\n|---|---|---|---|\n'+d.rows.map(w=>'| '+w.t+' | '+(w.tr||'')+' | '+(w.box||0)+'/5 | '+(w.miss||0)+' |').join('\n')+(ST.rep.ai?'\n\n'+ST.rep.ai:'')],{type:'text/markdown'}))};
  H.strepai=()=>withAI(async()=>{const d=repData();ST.rep.ai=await ai('[REPORT] You are a spelling coach. Learner data: '+JSON.stringify({words:d.n,mastered:d.mast,accuracy:d.acc,sessions:d.ss.length,hardWords:d.hard.slice(0,8).map(w=>w.t),mistakeTypes:d.kc})+'. Write a short analysis and a 7-day study plan (max 200 words) in '+LN[getLang()]+'.',false)});

  return {corrupt,famKey,mmGroups,mmSVG,infoSVG,vScenes,vDraw,auBuild,slDeck,slHTML,fcBuild,qzBuild,repData,recs,ai,pickModel,ST};
}
