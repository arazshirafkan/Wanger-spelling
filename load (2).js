const fs=require('fs'),path=require('path');
// Rebuilds one script from i18n.js + data.js + app.js (module syntax removed) for the tests
module.exports=()=>{const r=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),st=t=>t.replace(/^export /gm,'');
  return st(r('i18n.js'))+'\n'+st(r('data.js'))+'\n'+st(r('studio.js'))+'\n'+r('app.js').replace(/^import .*$/gm,'')};
module.exports.parts=()=>({i18n:fs.readFileSync(path.join(__dirname,'..','i18n.js'),'utf8').replace(/^export /gm,''),data:fs.readFileSync(path.join(__dirname,'..','data.js'),'utf8').replace(/^export /gm,'')});
