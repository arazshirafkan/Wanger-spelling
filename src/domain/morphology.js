const PREFIXES = ['anti','auto','co','counter','de','dis','en','ex','extra','hyper','il','im','in','ir','inter','macro','micro','mis','mono','multi','non','over','post','pre','pro','re','semi','sub','super','trans','tri','un','under'];
const SUFFIXES = ['ability','ible','able','ation','ition','ition','ment','ness','less','ful','ous','ious','ive','ative','al','ial','ity','ty','ship','hood','ism','ist','ize','ise','ify','fy','en','ly','ward','wards','er','or','ist'];

const unique = values => [...new Set(values.filter(Boolean))];

function regularForms(word, partOfSpeech) {
  const value = String(word || '').toLowerCase();
  const forms = [];
  const add = (form, label) => { if (form && form !== value) forms.push({ form, label, verified: false, method: 'orthographic heuristic' }); };
  const consonantY = /[^aeiou]y$/.test(value);
  const cvc = /[^aeiou][aeiou][^aeiouwxy]$/.test(value) && value.length > 2;
  if (['noun','unknown'].includes(partOfSpeech)) {
    add(value + 's', 'possible plural');
    add(value.endsWith('s') || value.endsWith('x') || value.endsWith('z') || /(?:ch|sh)$/.test(value) ? value + 'es' : consonantY ? value.slice(0,-1)+'ies' : value + 's', 'possible plural');
  }
  if (['verb','unknown'].includes(partOfSpeech)) {
    add(value + 's', 'possible third-person singular');
    add(value.endsWith('e') ? value + 'd' : consonantY ? value.slice(0,-1)+'ied' : cvc ? value + value.slice(-1)+'ed' : value+'ed', 'possible past tense');
    add(value.endsWith('ie') ? value.slice(0,-2)+'ying' : value.endsWith('e') && !value.endsWith('ee') ? value.slice(0,-1)+'ing' : cvc ? value+value.slice(-1)+'ing' : value+'ing', 'possible gerund / present participle');
  }
  if (['adjective','adverb','unknown'].includes(partOfSpeech)) {
    add(value.endsWith('y') ? value.slice(0,-1)+'ier' : value+'er', 'possible comparative');
    add(value.endsWith('y') ? value.slice(0,-1)+'iest' : value+'est', 'possible superlative');
  }
  return [...new Map(forms.map(item => [item.form, item])).values()];
}

export function analyseMorphology(word, entry = null) {
  const normalized = String(word || '').trim().toLowerCase();
  if (!normalized) return { verifiedForms: [], possibleForms: [], derivedWords: [], possibleAffixes: [] };
  const verifiedForms = (entry?.forms || []).map(item => ({
    form: item.form, tags: item.tags || [], partOfSpeech: item.partOfSpeech || '',
    verified: true, method: 'Wiktionary entry'
  }));
  const derivedWords = unique(entry?.relations?.derived || []);
  const possibleForms = unique((entry?.definitions || []).map(item => item.partOfSpeech || 'unknown'))
    .flatMap(part => regularForms(normalized, part));
  const possibleAffixes = [];
  for (const prefix of PREFIXES.sort((a,b) => b.length-a.length)) {
    if (normalized.startsWith(prefix) && normalized.length > prefix.length + 2) {
      possibleAffixes.push({ type: 'possible prefix', affix: prefix, remainder: normalized.slice(prefix.length), verified: false });
      break;
    }
  }
  for (const suffix of SUFFIXES.sort((a,b) => b.length-a.length)) {
    if (normalized.endsWith(suffix) && normalized.length > suffix.length + 2) {
      possibleAffixes.push({ type: 'possible suffix', affix: suffix, remainder: normalized.slice(0,-suffix.length), verified: false });
      break;
    }
  }
  return {
    verifiedForms: [...new Map(verifiedForms.map(item => [item.form.toLowerCase()+'|'+item.partOfSpeech, item])).values()],
    possibleForms: [...new Map(possibleForms.map(item => [item.form, item])).values()],
    derivedWords,
    possibleAffixes
  };
}
