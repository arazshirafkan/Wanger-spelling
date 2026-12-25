// Run: node tests/unit.test.js  (extracts the pure logic from index.html and checks it)
const fs=require('fs'),path=require('path'),cp=require('child_process'),os=require('os');
const js=require('./load.js')(),parts=require('./load.js').parts();
for(const f of ['app.js','i18n.js','data.js','studio.js']){const t=path.join(os.tmpdir(),'chk_'+f.replace('.js','.mjs'));fs.writeFileSync(t,fs.readFileSync(path.join(__dirname,'..',f),'utf8'));cp.execFileSync(process.execPath,['--check',t])}
const tmp=path.join(os.tmpdir(),'sp_check.mjs');fs.writeFileSync(tmp,js);
cp.execFileSync(process.execPath,['--check',tmp]);
const blk=js.slice(js.indexOf('const KL='),js.indexOf('function quizType'));
const st=js.match(/function streak\(\)\{[\s\S]*?return n\}/)[0];
const code=`const esc=s=>String(s??''),DAY=864e5,day=t=>new Date(t).toLocaleDateString('en-CA');
const cfg=()=>({fx:false}),getL=()=>null;let S=[];const sessions=()=>S;
${parts.data}\n${blk}\n${st}
const bad=[];const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))bad.push(m+': '+JSON.stringify(a)+' != '+JSON.stringify(b))};
eq(kind('accommodate','acommodate'),'double','double');eq(kind('knife','nife'),'silent','silent');eq(kind('separate','seperate'),'vowel','vowel');
eq(diff('colour','color')[2],['u'],'diff');eq(UKUS.colour,'color','uk pair');eq(homo('there'),['their',"they're"],'homophones');
let w={};schedOld(w,true);eq([w.iv,w.ez],[1,2.55],'sm2 first');schedOld(w,false);eq(w.iv,0,'sm2 wrong');
{const c={};fsrs(c,true,0);eq(c.iv>=3&&c.iv<=5,true,'fsrs first good '+c.iv);const s1=c.s;fsrs(c,true,c.iv*DAY);eq(c.s>s1,true,'fsrs stability grows');
 const f={};fsrs(f,true,0);const s2=f.s;fsrs(f,false,5*DAY);eq(f.s<s2&&f.iv===0,true,'fsrs lapse');
 eq(Math.abs(fR(10,10)-0.9)<1e-9,true,'retrievability at t=S');eq(Math.abs(fI(10,.9)-10)<1e-9,true,'interval=S at 0.9')}
WL=['agree','happy','play','run','teach'];
eq(morph('unhappiness'),['un','happy','ness'],'morph1');eq(morph('running'),['run','ing'],'morph2');eq(morph('teacher'),['teach','er'],'morph3');eq(morph('disagree'),['dis','agree'],'morph4');eq(morph('zzzing'),[],'morph none');
eq(PACKS.mis[1].length,40,'misspelled pack');eq(SENT.length,26,'sentence count');
SENT.forEach(([x,y])=>eq(rx(x).test(y),true,'sentence has word: '+x));
const d=n=>({d:Date.now()-n*DAY});
S=[d(0),d(1),d(2)];eq(streak(),3,'streak');S=[d(1),d(3),d(4)];eq(streak(),3,'streak freeze');S=[d(1),d(4)];eq(streak(),1,'streak break');
eq(syl('accommodate'),'ac-com-mo-da-te','syl');
{const r=wsGrid(['apple','banana','cherry'],12),dirs=[[0,1],[1,0],[1,1],[0,-1],[-1,0],[-1,-1],[1,-1],[-1,1]];
 r.placed.forEach(w=>{let f=false;for(let y=0;y<12;y++)for(let x=0;x<12;x++)for(const [dy,dx] of dirs)if([...w].every((c,k)=>(r.g[y+dy*k]||[])[x+dx*k]===c))f=true;eq(f,true,'wordsearch '+w)});eq(r.placed.length>=2,true,'wordsearch count')}
eq(Object.keys(PACKS).length>=10,true,'packs');eq(PACKS.days[1].length,7,'days');eq(PACKS.months[1].length,12,'months');
eq(DICT.length,12,'dict');eq(PACKS.dict[1].every(x=>x.includes(' ')),true,'dict sentences');
return bad;`;
const bad=new Function(code)();
{const i0=js.indexOf("const LANGS="),i1=js.indexOf("{const _a=window.alert");
 const [a,b]=new Function('localStorage','esc','TXT',js.slice(i0,i1)+"\nlang='en';const a=tr('\\uE000روشن\\uE001 روشن');lang='fa';const b=tr('\\uE000روشن\\uE001 روشن');return [a,b]")({getItem:()=>null},x=>x,new Function(parts.i18n+';return TXT')());
 if(a!=='روشن Light')bad.push('tr should protect user text, got '+a);if(b!=='روشن روشن')bad.push('tr in fa should only strip markers, got '+b)}
{const wl=fs.readFileSync(path.join(__dirname,'..','words.txt'),'utf8').split('\n'),S=new Set(wl),cmp=(a,b)=>{const x=a.toLowerCase(),y=b.toLowerCase();return x<y?-1:x>y?1:a<b?-1:a>b?1:0};
 if(wl.length<120000)bad.push('words.txt too small: '+wl.length);if(JSON.stringify(wl)!==JSON.stringify([...wl].sort(cmp)))bad.push('words.txt not sorted');
 if(new Set(wl.map(x=>x.toLowerCase())).size!==wl.length)bad.push('words.txt has duplicates ignoring case');
 ['a','job','accommodate','aardvark',"don't",'Monday','London','Iran','wifi','aeroplane','colour','xylophone','march'].forEach(x=>{if(!S.has(x))bad.push('missing word '+x)});
 if(wl.some(x=>/[^A-Za-z'-]/.test(x)))bad.push('words.txt has odd characters');
 ['honourary','labourious','humourous'].forEach(x=>{if(S.has(x))bad.push('wrong British word '+x)})}
{const keys=js.match(/const TXT=`([\s\S]*?)`;/)[1].trim().split('\n').map(l=>l.split(/(?<!\\)\|/)[0].replace(/\\\|/g,'|'));
 [...js.match(/function tip\(w,k\)\{([\s\S]*?)\n\}/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]).filter(x=>/[آ-ی]/.test(x)).forEach(x=>{if(!keys.includes(x))bad.push('tip not translated: '+x)})}
js.match(/const TXT=`([\s\S]*?)`;/)[1].trim().split('\n').forEach((l,i)=>{const p=l.split(/(?<!\\)\|/);if(p.length!==4||p.some(x=>x===''))bad.push('i18n line '+(i+1)+': '+l)});
if(bad.length){console.log('FAILED\n'+bad.join('\n'));process.exit(1)}console.log('All tests passed');
