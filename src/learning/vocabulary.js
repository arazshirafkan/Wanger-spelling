import { analyseMorphology } from '../domain/morphology.js';
// Vocabulary learning extension: discovery, contextual reading and productive use.
export function initVocabulary(X) {
  const { get, put, lists, getL, info, say, sched, esc, toast, setView, render, dictionaryLookup, meaningLanguage } = X;
  const $ = (s) => document.querySelector(s);
  const safe = (value) => esc(String(value ?? ''));
  const seeds = [
    { word:'reluctant', meaning:'Unwilling or hesitant to do something.', fa:'بی‌میل، مردد', ipa:'/rɪˈlʌk.tənt/', example:'She was reluctant to accept the offer.', synonyms:['hesitant','unwilling'], antonyms:['willing','eager'], collocations:['reluctant to agree','reluctant to admit','deeply reluctant'] },
    { word:'consistent', meaning:'Always behaving or happening in a similar way.', fa:'ثابت‌قدم، باثبات', ipa:'/kənˈsɪs.tənt/', example:'Consistent practice leads to steady progress.', synonyms:['steady','reliable'], antonyms:['inconsistent','irregular'], collocations:['consistent effort','highly consistent','remain consistent'] },
    { word:'approach', meaning:'A way of dealing with a situation or problem.', fa:'رویکرد، روش', ipa:'/əˈprəʊtʃ/', example:'We need a different approach to this problem.', synonyms:['method','strategy'], antonyms:['—'], collocations:['practical approach','take an approach','approach a problem'] },
    { word:'maintain', meaning:'To keep something at the same level or in good condition.', fa:'حفظ کردن، نگه داشتن', ipa:'/meɪnˈteɪn/', example:'It is difficult to maintain focus for hours.', synonyms:['preserve','sustain'], antonyms:['neglect','abandon'], collocations:['maintain balance','maintain focus','maintain standards'] },
    { word:'subtle', meaning:'Not obvious; delicate or difficult to notice.', fa:'ظریف، نامحسوس', ipa:'/ˈsʌt.əl/', example:'There is a subtle difference between the two words.', synonyms:['slight','delicate'], antonyms:['obvious','noticeable'], collocations:['subtle difference','subtle change','subtle hint'] },
    { word:'inevitable', meaning:'Certain to happen and impossible to avoid.', fa:'اجتناب‌ناپذیر', ipa:'/ɪˈnev.ɪ.tə.bəl/', example:'Change is inevitable in a growing organisation.', synonyms:['unavoidable','certain'], antonyms:['avoidable','uncertain'], collocations:['almost inevitable','inevitable result','seem inevitable'] },
    { word:'allocate', meaning:'To give something officially for a particular purpose.', fa:'اختصاص دادن، تخصیص دادن', ipa:'/ˈæl.ə.keɪt/', example:'The team allocated more time to research.', synonyms:['assign','distribute'], antonyms:['withhold'], collocations:['allocate resources','allocate time','allocate a budget'] },
    { word:'reliable', meaning:'Able to be trusted or depended on.', fa:'قابل اعتماد', ipa:'/rɪˈlaɪ.ə.bəl/', example:'We need reliable information before making a decision.', synonyms:['dependable','trustworthy'], antonyms:['unreliable'], collocations:['reliable source','highly reliable','reliable evidence'] },
    { word:'clarify', meaning:'To make something easier to understand.', fa:'روشن کردن، شفاف‌سازی کردن', ipa:'/ˈklær.ɪ.faɪ/', example:'Could you clarify what you mean?', synonyms:['explain','make clear'], antonyms:['confuse','complicate'], collocations:['clarify a point','clarify expectations','further clarify'] },
    { word:'evaluate', meaning:'To judge the quality, importance or value of something.', fa:'ارزیابی کردن', ipa:'/ɪˈvæl.ju.eɪt/', example:'We should evaluate the results carefully.', synonyms:['assess','review'], antonyms:['ignore'], collocations:['evaluate performance','evaluate options','carefully evaluate'] }
  ];
  const contexts = [
    { id:'work', title:'A new project at work', level:'B1', text:'Mina joined a design team that had to deliver a project in six weeks. At first, she was reluctant to change the original plan. Her manager asked the team to clarify the main goals, allocate time for research, and evaluate each option. They chose a practical approach and maintained consistent communication. A few subtle problems appeared, but the team found reliable solutions before the deadline.', words:['reluctant','clarify','allocate','evaluate','approach','maintain','consistent','subtle','reliable'] },
    { id:'university', title:'Preparing for an exam', level:'B1', text:'Preparing for an exam is not about reading the same page again and again. A more effective approach is to test your memory, notice weak areas, and review them later. Some progress may feel slow, but consistent effort makes improvement more reliable. It is also useful to explain difficult ideas in your own words.', words:['approach','consistent','reliable'] },
    { id:'daily', title:'Making a difficult decision', level:'B2', text:'When the choices are complicated, it helps to clarify what matters most. You can evaluate the risks, allocate enough time, and ask someone you trust for advice. The final decision may not be perfect, but uncertainty is sometimes inevitable. A calm and thoughtful approach can make the process easier.', words:['clarify','evaluate','allocate','inevitable','approach'] }
  ];
  let selected = seeds[0], query = '', lookup = null, contextId = 'work', sentence = '', recallRevealed = false, recallPassed = false;
  const words = () => lists().flatMap(list => (list.words || []).map(word => ({...word, listId:list.id, listName:list.name})));
  const findWord = term => words().find(w => String(w.t).toLowerCase() === String(term).toLowerCase());
  const detail = term => { const key=String(term).toLowerCase(),seed=seeds.find(w=>w.word.toLowerCase()===key); if(lookup?.word?.toLowerCase()===key)return lookup; if(seed)return seed; const owned=findWord(term); if(owned)return {word:owned.t,meaning:owned.definition||info(term)?.d||'Definition is not available offline.',fa:owned.tr||'',ipa:owned.ipa||'',example:owned.ex||info(term)?.x||'',synonyms:owned.synonyms||[],antonyms:owned.antonyms||[],collocations:owned.collocations||[]}; return {word:term,meaning:info(term)?.d||'Definition is not available offline.',fa:'',example:info(term)?.x||'',synonyms:[],antonyms:[],collocations:[]}; };
  const toVocabularyEntry = entry => {
    const first=entry.definitions?.[0]||{};
    const example=entry.definitions?.flatMap(x=>x.examples||[]).find(x=>x.text)?.text||'';
    const translations=entry.translations||{};
    const preferred=typeof meaningLanguage==='function'?meaningLanguage():'en';
    const languageCode=preferred==='zh'?'zh':preferred;
    const translation=(translations[languageCode]||[])[0]?.translation||'';
    return {
      word:entry.word, meaning:first.definition||'', fa:translation,
      ipa:entry.pronunciations?.find(x=>x.ipa)?.ipa||'',
      example, synonyms:entry.relations?.synonyms||[], antonyms:entry.relations?.antonyms||[],
      collocations:[], etymology:entry.etymologies?.map(x=>x.text).filter(Boolean).join('\n')||'',
      derivedWords:entry.relations?.derived||[], sourceUrls:entry.sourceUrls||[],
      lexicalEntry:entry, audio:entry.audio||[]
    };
  };
  const enrichWord = async term => {
    if(typeof dictionaryLookup!=='function')return;
    try{
      const entry=await dictionaryLookup(term);
      if(!entry)return;
      lookup=toVocabularyEntry(entry);
      if(String(selected?.word||'').toLowerCase()===String(term).toLowerCase()){
        selected=lookup;
        if(typeof render==='function')render();
      }
    }catch(_){}
  };
  const ensureList = () => {
    const existing = lists()[0];
    if (existing) return existing;
    const id = 'vocabulary-' + Math.random().toString(36).slice(2,9);
    const list = {id, name:'My Vocabulary', c:Date.now(), words:[]};
    put('L_'+id, list);
    return list;
  };
  const addWord = (entry) => {
    const term = String(entry?.word || entry?.t || '').trim().toLowerCase();
    if (!/^[a-z][a-z'-]{1,39}$/.test(term)) { toast('Enter a single English word (2–40 letters).'); return false; }
    const existing = findWord(term);
    if (existing) { toast('This word is already in your vocabulary.'); selected = detail(term); setView('worddetail'); render(); return true; }
    const list = ensureList();
    list.words = [...(list.words || []), {t:term, tr:entry.fa || entry.translation || '', definition:entry.meaning || entry.definition || entry.d || '', ex:entry.example || '', ipa:entry.ipa || '', synonyms:entry.synonyms || [], antonyms:entry.antonyms || [], collocations:entry.collocations || [], miss:0, box:0, due:0, mastery:{recall:false, usage:false, mastered:false}, addedAt:Date.now()}];
    put('L_'+list.id, list);
    selected = {...entry, word:term};
    toast('Added to My Vocabulary.');
    return true;
  };
  const discoveryView = () => {
    const q=query.trim().toLowerCase();
    const matches=seeds.filter(w=>!q || w.word.includes(q) || w.meaning.toLowerCase().includes(q) || w.fa.includes(q));
    const mine=words();
    return `<section class="learning-page vocabulary-page">
      <button class="link" data-a="learning">← Back to learning</button><span class="learning-eyebrow">WORD DISCOVERY</span><h1>Discover words with meaning</h1>
      <p class="learning-intro">Learn a word through its meaning, pronunciation, examples and common word partnerships. Then save it and practise using it.</p>
      <div class="vocab-search"><input id="vocab-search" value="${safe(query)}" placeholder="Search a word, meaning or translation…" autocomplete="off"><button class="cta" data-a="vocab-search-submit">Search</button></div>
      <div class="vocab-grid">${matches.map(w=>`<button class="vocab-word-card" data-a="vocab-open" data-v="${safe(w.word)}"><span>${safe(w.ipa)}</span><b dir="ltr">${safe(w.word)}</b><small>${safe(w.fa)} · ${safe(w.meaning)}</small></button>`).join('') || '<p>No starter words match. Search an English word to look it up.</p>'}</div>
      <div class="learning-card vocab-lookup"><h2>Look up another word</h2><form id="vocab-lookup-form"><input id="vocab-lookup-input" maxlength="40" placeholder="e.g. thoughtful"><button class="cta" type="submit">Find word</button></form><p class="learning-note">Dictionary lookup uses a free public dictionary API when online. Saved words remain available offline.</p></div>
      <div class="learning-section-head"><div><span class="learning-eyebrow">YOUR COLLECTION</span><h2>My vocabulary · ${mine.length} words</h2></div></div>
      <div class="learning-card">${mine.slice(-8).reverse().map(w=>`<button class="learning-word vocab-owned" data-a="vocab-open" data-v="${safe(w.t)}"><b dir="ltr">${safe(w.t)}</b><span>${safe(w.tr || 'Meaning not added')}</span><small>${w.mastery?.mastered?'Mastered':w.mastery?.recall?'Recall passed · usage pending':'In progress'}</small></button>`).join('') || '<p>Your saved words will appear here.</p>'}</div>
    </section>`;
  };
  const detailView = () => {
    const term=selected?.word || selected?.t || 'reluctant';
    const d=detail(term), owned=findWord(term), lexical=d.lexicalEntry||null;
    const morphology=analyseMorphology(term,lexical);
    const verified=morphology.verifiedForms.map(x=>'<span>'+safe(x.form)+' · '+safe(x.tags.join(', '))+'</span>').join('');
    const derived=(d.derivedWords||morphology.derivedWords||[]).map(x=>'<span>'+safe(x)+'</span>').join('');
    const source=(d.sourceUrls||[])[0];
    const etymology=d.etymology||'';
    const definitions=(lexical?.definitions||[]).map(item=>'<div class="vocab-sense"><b>'+safe(item.partOfSpeech)+'</b><p>'+safe(item.definition)+'</p>'+(item.examples||[]).map(example=>'<blockquote dir="ltr">'+safe(example.text)+'</blockquote>').join('')+'</div>').join('');
    const license=lexical?.license?.name||'CC BY-SA 4.0';
    const possibleAffixes=morphology.possibleAffixes.map(x=>'<span>'+safe(x.type)+': '+safe(x.affix)+' + '+safe(x.remainder)+' (heuristic)</span>').join('');
    const possibleForms=morphology.possibleForms.slice(0,8).map(x=>'<span>'+safe(x.form)+'</span>').join('');
    return '<section class="learning-page vocabulary-page"><button class="link" data-a="vocab-discover">← Word discovery</button>'+
      '<span class="learning-eyebrow">WORD PROFILE</span><div class="learning-card vocab-detail"><div class="vocab-word-heading"><div><h1 dir="ltr">'+safe(d.word)+'</h1><p dir="ltr">'+safe(d.ipa||'')+'</p></div><button class="learning-icon-btn" data-a="vocab-say" data-v="'+safe(d.word)+'" aria-label="Play pronunciation">🔊</button></div>'+
      '<h3>Meaning and senses</h3>'+(definitions||'<p>'+safe(d.meaning||d.d||'Definition not available.')+'</p>')+(d.fa?'<p class="vocab-translation">'+safe(d.fa)+'</p>':'')+
      (!definitions?'<h3>Example in context</h3><blockquote dir="ltr">'+safe(d.example||d.x||'No example is available yet.')+'</blockquote>':'')+
      '<div class="vocab-columns"><div><h3>Synonyms</h3><p>'+safe((d.synonyms||[]).join(' · ')||'Not available')+'</p></div><div><h3>Antonyms</h3><p>'+safe((d.antonyms||[]).join(' · ')||'Not available')+'</p></div></div>'+
      '<h3>Common collocations</h3><div class="vocab-chips">'+((d.collocations||[]).map(x=>'<span>'+safe(x)+'</span>').join('')||'<span>Explore examples to discover common combinations.</span>')+'</div>'+
      (etymology?'<h3>Etymology</h3><p>'+safe(etymology)+'</p>':'')+
      (verified?'<h3>Verified word forms</h3><div class="vocab-chips">'+verified+'</div>':'')+
      (derived?'<h3>Derived words</h3><div class="vocab-chips">'+derived+'</div>':'')+
      (possibleAffixes?'<h3>Possible word structure</h3><div class="vocab-chips">'+possibleAffixes+'</div><p class="learning-note">Possible segmentation only. It is not a verified etymology.</p>':'')+
      (possibleForms?'<h3>Possible regular forms</h3><div class="vocab-chips">'+possibleForms+'</div><p class="learning-note">Automatically inferred spelling patterns. Irregular forms require a source entry.</p>':'')+
      (source?'<p class="learning-note">Dictionary data: <a href="'+safe(source)+'" target="_blank" rel="noopener">Wiktionary</a> · '+safe(license)+' · <a href="https://opendictionary.dev/" target="_blank" rel="noopener">Open Dictionary API</a></p>':'')+
      '<div class="learning-actions">'+(owned?'<span class="learning-chip">Saved in '+safe(owned.listName)+'</span>':'<button class="cta" data-a="vocab-add" data-v="'+safe(d.word)+'">Add to my vocabulary</button>')+
      '<button class="sec" data-a="vocab-recall" data-v="'+safe(d.word)+'">Practise recall</button><button class="sec" data-a="vocab-sentence" data-v="'+safe(d.word)+'">Use in a sentence</button></div>'+
      '</div></section>';
  };
  const recallView = () => `<section class="learning-page vocabulary-page"><button class="link" data-a="vocab-open" data-v="${safe(selected.word)}">← Word profile</button><span class="learning-eyebrow">ACTIVE RECALL</span><h1>Remember without hints</h1><div class="learning-card vocab-recall"><p>What does this word mean?</p><h2 dir="ltr">${safe(selected.word)}</h2><button class="sec" data-a="vocab-reveal">Reveal meaning</button>${recallRevealed?'<div class="vocab-answer"><b>'+safe(selected.fa || selected.meaning || 'Meaning unavailable')+'</b><p>'+safe(selected.example || '')+'</p><div class="learning-actions"><button class="sec" data-a="vocab-rate" data-v="again">Again</button><button class="sec" data-a="vocab-rate" data-v="hard">Hard</button><button class="cta" data-a="vocab-rate" data-v="good">Good</button><button class="cta" data-a="vocab-rate" data-v="easy">Easy</button></div></div>':''}</div></section>`;
  const sentenceView = () => `<section class="learning-page vocabulary-page"><button class="link" data-a="vocab-open" data-v="${safe(selected.word)}">← Word profile</button><span class="learning-eyebrow">LEARN TO USE IT</span><h1>Build your own sentence</h1><div class="learning-card vocab-recall"><p>Write a natural sentence using this word:</p><h2 dir="ltr">${safe(selected.word)}</h2><textarea id="vocab-sentence" rows="3" maxlength="500" placeholder="Write your own sentence in English…">${safe(sentence)}</textarea><div class="learning-actions"><button class="cta" data-a="vocab-sentence-save">Save sentence</button></div><p class="learning-note">The app checks that the target word appears in a meaningful-length sentence. Grammar feedback is not claimed unless a tutor or human reviewer checks it.</p>${sentence?'<div class="vocab-answer" dir="ltr">'+safe(sentence)+'</div><label class="vocab-confirm"><input type="checkbox" id="vocab-usage-confirm"> I can use this word naturally and correctly.</label><button class="cta" data-a="vocab-usage-submit">Confirm usage</button>':''}</div></section>`;
  const readingView = () => {
    const story=contexts.find(x=>x.id===contextId)||contexts[0];
    const highlighted=story.text.split(/\b/).map(part=>story.words.includes(part.toLowerCase())?'<button class="context-word" data-a="vocab-context-word" data-v="'+safe(part.toLowerCase())+'">'+safe(part)+'</button>':safe(part)).join('');
    return `<section class="learning-page vocabulary-page"><button class="link" data-a="learning">← Back to learning</button><span class="learning-eyebrow">VOCABULARY IN CONTEXT</span><h1>Read. Notice. Understand.</h1><p class="learning-intro">Learn vocabulary inside realistic situations instead of memorising isolated translations.</p><div class="vocab-context-tabs">${contexts.map(s=>'<button class="'+(s.id===story.id?'active':'')+'" data-a="vocab-context" data-v="'+s.id+'">'+safe(s.title)+'</button>').join('')}</div><article class="learning-card vocab-story"><span class="learning-chip">${story.level} · Short reading</span><h2>${safe(story.title)}</h2><p dir="ltr" class="vocab-story-text">${highlighted}</p><p class="learning-note">Tap any highlighted word to see its meaning and save it.</p></article></section>`;
  };
  const views = { vocabdiscover:discoveryView, worddetail:detailView, vocabrecall:recallView, vocabsentence:sentenceView, vocabreading:readingView };
  const actions = {
    vocabdiscover(){query='';setView('vocabdiscover');render();},
    vocabreading(){contextId='work';setView('vocabreading');render();},
    'vocab-search-submit'(){query=$('#vocab-search')?.value||'';render();},
    vocabOpen(term){selected=detail(term);setView('worddetail');render();if(!selected.lexicalEntry)enrichWord(term);},
    'vocab-open'(term){selected=detail(term);setView('worddetail');render();if(!selected.lexicalEntry)enrichWord(term);},
    async vocabLookup(term){
      const value=String(term||$('#vocab-lookup-input')?.value||'').trim().toLowerCase();
      if(!/^[a-z][a-z'-]{0,39}$/.test(value)){toast('Enter a valid English word.');return;}
      try{
        if(typeof dictionaryLookup!=='function')throw new Error('Dictionary service unavailable');
        const entry=await dictionaryLookup(value);
        if(!entry)throw new Error('not found');
        lookup=toVocabularyEntry(entry);selected=lookup;setView('worddetail');render();
      }catch(_){toast('No dictionary entry found. Check the spelling or try again online.');}
    },
    'vocab-add'(term){const d=detail(term);addWord(d);},
    'vocab-say'(term){say(term);},
    'vocab-recall'(term){selected=detail(term);recallRevealed=false;recallPassed=false;setView('vocabrecall');render();},
    'vocab-reveal'(){recallRevealed=true;render();},
    'vocab-rate'(rating){if(!['again','hard','good','easy'].includes(rating))return;const term=selected.word,owned=findWord(term);if(!owned){addWord(selected);}const word=findWord(term);if(!word)return;const list=getL(word.listId);const target=list?.words.find(w=>w.t.toLowerCase()===term.toLowerCase());if(!target)return;const ok=rating!=='again',now=Date.now();sched(target,ok,now,rating==='easy');if(rating==='hard'){const goodDue=Number(target.due)||now+86400000;target.due=now+Math.max(6*60*60*1000,Math.round((goodDue-now)*0.75));}target.mastery={...(target.mastery||{}),recall:ok,recallAt:now,usage:!!target.mastery?.usage,mastered:ok&&!!target.mastery?.usage};if(rating==='again'){target.miss=(target.miss||0)+1;target.pend=true;}else target.pend=false;put('L_'+list.id,list);recallPassed=ok;const messages={again:'Not recalled. This word is scheduled for another review.',hard:'Recall saved as difficult. The next review is scheduled sooner.',good:'Recall saved. Now use the word in your own sentence.',easy:'Easy recall saved with a longer review interval.'};toast(messages[rating]);setView('worddetail');render();},
    'vocab-sentence'(term){selected=detail(term);sentence='';setView('vocabsentence');render();},
    'vocab-sentence-save'(){sentence=String($('#vocab-sentence')?.value||'').trim();const term=selected.word;const hasWord=new RegExp('(^|[^a-z])'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z]|$)','i').test(sentence);if(!hasWord||sentence.split(/\s+/).length<4){toast('Use the target word in a sentence of at least four words.');return;}toast('Sentence saved. Review it and confirm whether you used the word naturally.');render();},
    'vocab-usage-submit'(){if(!$('#vocab-usage-confirm')?.checked){toast('Confirm your own usage before marking this step complete.');return;}const term=selected.word,owned=findWord(term);if(!owned){addWord(selected);}const word=findWord(term),list=getL(word.listId),target=list?.words.find(w=>w.t.toLowerCase()===term.toLowerCase());if(!target)return;target.lastSentence=sentence;target.mastery={...(target.mastery||{}),usage:true,usageAt:Date.now(),mastered:!!target.mastery?.recall};put('L_'+list.id,list);toast(target.mastery.mastered?'Mastered: recall and usage steps are complete.':'Usage saved. Pass a recall review to complete mastery.');setView('worddetail');render();},
    'vocab-context'(id){contextId=id;render();},
    'vocab-context-word'(term){selected=detail(term);setView('worddetail');render();}
  };
  document.addEventListener('submit',e=>{if(e.target.id==='vocab-lookup-form'){e.preventDefault();actions.vocabLookup($('#vocab-lookup-input')?.value);}});
  return {views,actions};
}
