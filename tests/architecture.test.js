'use strict';

// Guard the migration contract before production code is split into modules.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const exists = file => fs.existsSync(path.join(root, file));

const html = read('index.html');
const app = read('app.js');
const loader = read('tests/load.js');
const unit = read('tests/unit.test.js');
const fsrs = read('src/domain/fsrs.js');
const quiz = read('src/domain/quiz.js');
const learningQueues = read('src/domain/learning-queues.js');
const conversation = read('src/domain/conversation.js');
const learningModule = read('src/learning/learning.js');
const statistics = read('src/domain/statistics.js');
const state = read('src/core/state.js');
const logger = read('src/core/logger.js');
const socialClient = read('src/services/social-client.js');
const communityView = read('src/community/community-view.js');
const socialActions = read('src/community/social-actions.js');
const localStorageModule = read('src/data/local-storage.js');
const indexedDbModule = read('src/data/indexed-db.js');
const recordingStore = read('src/data/recording-store.js');
const dictionarySchema = read('src/dictionary/schema.js');
const dictionaryProvider = read('src/dictionary/provider.js');
const dictionaryRepository = read('src/dictionary/repository.js');
const dictionaryPackProvider = read('src/dictionary/pack-provider.js');
const morphology = read('src/domain/morphology.js');
const studio = read('studio.js');
const stateTests = read('tests/state.test.js');
const pkg = JSON.parse(read('package.json'));
const workflow = read('.github/workflows/test.yml');

assert.match(html, /<script\s+type=["']module["']\s+src=["'](?:\.\/)?app\.js["']\s*>/i,
  'index.html must load app.js as a native ES module');

const imports = [...app.matchAll(/^import\s+(?:\{([^}]+)\}|[^'"]+)\s+from\s+['"]([^'"]+)['"];?\s*$/gm)];
assert.ok(imports.length > 0, 'app.js should declare its module dependencies explicitly');

for (const [, bindings, specifier] of imports) {
  assert.ok(specifier.startsWith('./') || specifier.startsWith('../'),
    'runtime imports must remain local and auditable: ' + specifier);
  const target = path.posix.normalize(path.posix.join(path.posix.dirname('app.js'), specifier));
  assert.ok(!target.startsWith('../') && exists(target),
    'runtime import target must exist inside the repository: ' + specifier);
  if (bindings) {
    const source = read(target);
    for (const binding of bindings.split(',').map(x => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) {
      assert.match(source, new RegExp('\\bexport\\s+(?:async\\s+)?(?:const|let|var|function|class)\\s+' + binding.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b'),
        target + ' must export imported binding ' + binding);
    }
  }
}

assert.match(app, /from ['"]\.\/src\/domain\/fsrs\.js['"]/);
assert.match(fsrs, /export function fsrs\(/);
assert.ok(app.includes("from './src/domain/quiz.js'") || app.includes('from "./src/domain/quiz.js"'));
assert.ok(quiz.includes('export function isQuizAnswerCorrect('));
assert.ok(learningQueues.includes('export function buildLearningQueues('));
assert.ok(learningQueues.includes('export function evaluateSpeechTranscript('));
assert.ok(conversation.includes('export function buildGeminiContents('));
assert.ok(learningModule.includes("from '../domain/conversation.js'"));
assert.ok(learningModule.includes("from './vocabulary.js'"));
assert.ok(loader.includes('src/learning/vocabulary.js'));
assert.ok(learningModule.includes("from '../domain/learning-queues.js'"));
assert.ok(app.includes("from './src/domain/statistics.js'"));
assert.ok(statistics.includes('export function calculateStreak('));
assert.ok(statistics.includes('export function buildDailyStats('));
assert.ok(app.includes("from './src/core/logger.js'"));
assert.ok(logger.includes('export function createLogger('));
assert.ok(app.includes("from './src/services/social-client.js'"));
assert.ok(socialClient.includes('export function createSocialClient('));
assert.ok(app.includes("from './src/community/community-view.js'"));
assert.ok(communityView.includes('export function createCommunityView('));
assert.ok(app.includes("from './src/community/social-actions.js'"));
assert.ok(socialActions.includes('export function createSocialActions('));
assert.ok(app.includes("from './src/core/state.js'"));
assert.ok(state.includes('export function createUiState('));
assert.ok(state.includes('export function resetSearchState('));
assert.ok(app.includes("from './src/data/local-storage.js'"));
assert.ok(app.includes("from './src/data/indexed-db.js'"));
assert.ok(app.includes("from './src/data/recording-store.js'"));
assert.ok(app.includes("from './src/dictionary/repository.js'"));
assert.ok(dictionarySchema.includes('export function normalizeDictionaryEntry('));
assert.ok(dictionaryProvider.includes('export async function fetchDictionaryEntry('));
assert.ok(dictionaryRepository.includes('export function createDictionaryRepository('));
assert.ok(dictionaryRepository.includes('fetchLexicalPackEntry'));
assert.ok(dictionaryPackProvider.includes('export async function fetchLexicalPackEntry('));
assert.ok(morphology.includes('export function analyseMorphology('));
assert.ok(app.includes('dictionaryLookup:word=>dictionaryRepository.lookup(word)'));
assert.ok(recordingStore.includes('export function createRecordingStore('));
assert.ok(app.includes("from './studio.js'"));
assert.ok(studio.includes('export function initStudio('));
assert.ok(loader.includes('studio.js'));
for (const binding of ['openDatabase','getValue','putValue','getAllValues','getAllKeys','deleteValue']) assert.ok(indexedDbModule.includes('function '+binding), 'IndexedDB module must export '+binding);
for (const binding of ['namespaceStorageKey','loadNamespace','saveNamespace','removeNamespace','readSelectedProfile','writeSelectedProfile']) {
  assert.ok(localStorageModule.includes('export function ' + binding) || localStorageModule.includes('export const ' + binding),
    'local storage module must export ' + binding);
}
assert.ok(stateTests.includes('reset must preserve the shared search-state object identity'));
assert.ok(loader.includes('src/core/state.js'));
assert.ok(loader.includes('src/core/logger.js'));
assert.ok(loader.includes('src/services/social-client.js'));
assert.ok(loader.includes('src/community/community-view.js'));
assert.ok(loader.includes('src/community/social-actions.js'));
assert.ok(loader.includes('src/data/local-storage.js'));
assert.ok(loader.includes('src/data/indexed-db.js'));
assert.ok(loader.includes('src/domain/statistics.js'));
assert.ok(loader.includes('src/domain/quiz.js'));
assert.ok(loader.includes('src/domain/learning-queues.js'));
assert.ok(loader.includes('src/domain/conversation.js'));
assert.match(loader, /i18n\.js/);
assert.match(loader, /data\.js/);
assert.match(loader, /src\/domain\/fsrs\.js/);
assert.match(loader, /app\.js/);
assert.ok(unit.includes("require('./load.js')"),
  'characterization tests must continue to use the compatibility loader until migrated deliberately');

for (const script of ['test', 'e2e', 'test:rules', 'test:statistics', 'test:state', 'test:storage']) {
  assert.ok(typeof pkg.scripts?.[script] === 'string' && pkg.scripts[script].length,
    'package.json must retain the ' + script + ' script');
}
assert.match(pkg.scripts.test, /unit\.test\.js/);
assert.match(pkg.scripts.test, /smoke\.test\.js/);
assert.match(workflow, /run:\s*npm run e2e/);
assert.doesNotMatch(workflow, /continue-on-error:\s*true/,
  'browser E2E failures must remain fatal to CI');

for (const file of [
  'tests/unit.test.js',
  'tests/fsrs.test.js',
  'src/domain/fsrs.js',
  'src/domain/quiz.js',
  'tests/quiz.test.js',
  'tests/statistics.test.js',
  'tests/state.test.js',
  'tests/storage.test.js',
  'src/core/state.js',
  'src/core/logger.js',
  'src/services/social-client.js',
  'src/community/community-view.js',
  'src/community/social-actions.js',
  'src/data/local-storage.js',
  'src/data/indexed-db.js',
  'src/data/recording-store.js',
  'src/dictionary/schema.js',
  'src/dictionary/provider.js',
  'src/dictionary/repository.js',
  'src/dictionary/pack-provider.js',
  'scripts/build-lexical-pack.mjs',
  'src/domain/morphology.js',
  'tests/dictionary-database.test.js',
  'src/domain/statistics.js',
  'tests/smoke.test.js',
  'tests/e2e/app.spec.js',
  'tests/firestore.rules.test.js',
  'tests/load.js',
  'docs/ARCHITECTURE.md'
]) {
  assert.ok(exists(file), 'required test or architecture file is missing: ' + file);
}

console.log('Architecture contract passed');
