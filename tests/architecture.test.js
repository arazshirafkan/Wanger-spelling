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
assert.match(app, /firebasejs\/13\.5\.1\//, 'browser Firebase CDN imports must match the patched SDK version');
assert.doesNotMatch(app, /from ['"]\.\/i18n\.js['"]/, 'the full translation catalog must not be a startup dependency');
assert.match(app, /import\('\.\/i18n\.js'\)/, 'non-Persian locales must load the legacy translation catalog on demand');
assert.match(app, /classList\.remove\('sp-seen'\)/, 'opening onboarding must reveal the dialog after first-run suppression');
assert.match(app, /querySelector\('\[data-a=inext\]'\)\?\.focus\(\)/, 'onboarding must move focus into its modal controls');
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
const backupModule = read('src/data/backup.js');
const localeRegistry = read('src/i18n/locale-registry.js');
const studio = read('studio.js');
const stateTests = read('tests/state.test.js');
const pkg = JSON.parse(read('package.json'));
const workflow = read('.github/workflows/test.yml');
const serviceWorker = read('sw.js');
const firebase = JSON.parse(read('firebase.json'));
const functionsPkg = JSON.parse(read('functions/package.json'));

assert.match(html, /id=["']intro["'][^>]*role=["']dialog["']/, 'first-run onboarding must be present in the initial HTML');
assert.match(html, /rel=["']preload["'] href=["']style\.css["'] as=["']style["']/, 'the main stylesheet must be preloaded without blocking first paint');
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
assert.ok(app.includes("from './src/i18n/locale-registry.js'"));
assert.ok(app.includes("from './src/data/backup.js'"));
assert.match(backupModule, /export function createBackup/);
assert.match(backupModule, /export function parseBackup/);
assert.match(backupModule, /export function mergeBackup/);
assert.ok(loader.includes('src/data/backup.js'));
assert.match(serviceWorker, /src\/data\/backup\.js/);
assert.match(serviceWorker, /const C='sp-v31'/);
assert.doesNotMatch(serviceWorker, /'i18n\.js'/, 'the full translation catalog must not be precached for Persian-first sessions');
assert.match(localeRegistry, /export const LOCALES/);
assert.match(localeRegistry, /export function resolveLocale/);
assert.match(localeRegistry, /export function formatLocaleNumber/);
assert.match(localeRegistry, /export function formatLocaleDate/);
assert.ok(loader.includes('src/i18n/locale-registry.js'));
assert.match(serviceWorker, /src\/i18n\/locale-registry\.js/);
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
assert.match(unit, /parts\.localeRegistry/);
assert.match(unit, /parts\.backup/);
assert.ok(unit.includes("require('./load.js')"),
  'characterization tests must continue to use the compatibility loader until migrated deliberately');

for (const script of ['test', 'e2e', 'test:rules', 'test:statistics', 'test:state', 'test:storage']) {
  assert.ok(typeof pkg.scripts?.[script] === 'string' && pkg.scripts[script].length,
    'package.json must retain the ' + script + ' script');
}
assert.match(pkg.scripts.test, /unit\.test\.js/);
assert.match(pkg.scripts.test, /smoke\.test\.js/);
assert.match(workflow, /run:\s*npm run e2e/);
assert.match(workflow, /runs-on:\s*macos-15/);
assert.ok((pkg.devDependencies?.firebase || '').startsWith('^13.'), 'Firebase test SDK must remain on the patched v13 line');
assert.ok((pkg.devDependencies?.['@firebase/rules-unit-testing'] || '').startsWith('^6.'), 'Rules test SDK must remain on the patched v6 line');
assert.equal(pkg.overrides?.glob, '^14.0.6', 'transitive glob must stay on the patched version');
assert.equal(pkg.overrides?.minimatch, '^11.0.8', 'transitive minimatch must stay on the patched version');
assert.equal(firebase.functions?.runtime, 'nodejs22',
  'Firebase Functions must use the currently supported Node.js 22 runtime');
assert.equal(functionsPkg.engines?.node, '22',
  'Functions package engine must match the Firebase runtime');
assert.ok((functionsPkg.dependencies?.['firebase-admin'] || '').startsWith('^14.'), 'Firebase Admin must remain on the patched v14 line');
assert.ok((functionsPkg.dependencies?.['firebase-functions'] || '').startsWith('^7.'), 'Cloud Functions SDK must remain on the patched v7 line');
assert.ok((pkg.devDependencies?.['firebase-tools'] || '').startsWith('^16.'),
  'Firebase CLI must stay on the Node.js 24 / Java 25 compatible major');
assert.match(workflow, /node-version:\s*24/,
  'CI must use Node.js 24 for root dependencies requiring Node.js 24.12 or newer; Functions deploy separately on nodejs22');
assert.equal(pkg.devDependencies?.['@playwright/test'], '1.66.1', 'Playwright must match the pinned browser container');
assert.match(workflow, /mcr\.microsoft\.com\/playwright:v1\.66\.1-noble/, 'browser CI must use the matching prebuilt Playwright image');
assert.match(workflow, /java-version:\s*'25'/,
  'Firestore emulator CI must use Java 25');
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
  'src/data/backup.js',
  'src/i18n/locale-registry.js',
  'src/domain/statistics.js',
  'tests/smoke.test.js',
  'tests/e2e/app.spec.js',
  'tests/safari-smoke.mjs',
  'tests/firestore.rules.test.js',
  'tests/load.js',
  'docs/ARCHITECTURE.md'
]) {
  assert.ok(exists(file), 'required test or architecture file is missing: ' + file);
}

console.log('Architecture contract passed');
