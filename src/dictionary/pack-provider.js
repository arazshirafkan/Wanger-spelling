import { normalizeDictionaryEntry, normalizeTranslations } from './schema.js';

const memory = new Map();

async function decompressGzip(data) {
  if (typeof DecompressionStream !== 'function' || typeof Response !== 'function' || typeof Blob !== 'function') {
    throw new Error('Gzip decompression is unavailable in this browser');
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

export function clearLexicalPackMemory() { memory.clear(); }

export async function fetchLexicalPackEntry(word, options = {}) {
  const normalized=String(word||'').trim().toLowerCase();
  const baseUrl=String(options.baseUrl||'').replace(/\/+$/,'');
  if(!baseUrl || !/^[a-z][a-z'-]{0,39}$/.test(normalized))return null;
  const prefix=normalized.length===1?normalized+'_':normalized.slice(0,2);
  const cacheKey='lexpack:v1:'+baseUrl+':'+prefix;
  const memoryKey=baseUrl+'|'+prefix;
  let content=memory.get(memoryKey)||'';
  if(!content){
    let binary=null;
    try{
      const cached=await options.get?.(cacheKey);
      if(cached?.data)binary=cached.data;
    }catch(_){}
    if(!binary){
      const fetchImpl=options.fetchImpl||globalThis.fetch;
      if(typeof fetchImpl!=='function')return null;
      const response=await fetchImpl(baseUrl+'/'+prefix+'.jsonl.gz',{headers:{Accept:'application/gzip'}});
      if(response.status===404)return null;
      if(!response.ok)throw new Error('Lexical pack returned HTTP '+response.status);
      binary=await response.arrayBuffer();
      try{await options.put?.(cacheKey,{schemaVersion:1,data:binary,fetchedAt:Date.now()});}catch(_){}
    }
    content=await decompressGzip(binary);
    memory.delete(memoryKey);
    memory.set(memoryKey,content);
    while(memory.size>4)memory.delete(memory.keys().next().value);
  }
  const entries=[],translations=[];
  for(const line of content.split(/\r?\n/)){
    if(!line)continue;
    let record;
    try{record=JSON.parse(line);}catch(_){continue;}
    if(record.word!==normalized)continue;
    if(record.entry)entries.push(record.entry);
    translations.push(...(record.translations||[]));
  }
  if(!entries.length)return null;
  const sourceUrls=['https://en.wiktionary.org/wiki/'+encodeURIComponent(normalized)];
  return {
    ...normalizeDictionaryEntry({
      word:normalized,
      entries,
      license:{name:'CC BY-SA 4.0',url:'https://creativecommons.org/licenses/by-sa/4.0/'},
      sourceUrls
    },normalized),
    translations:normalizeTranslations({translations}),
    source:'kaikki.org / Wiktextract / Wiktionary'
  };
}
