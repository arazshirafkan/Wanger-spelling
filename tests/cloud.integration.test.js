const fs = require('node:fs');
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require('@firebase/rules-unit-testing');
const {
  collection, doc, getDoc, getDocs, onSnapshot, query, setDoc, updateDoc, where,
} = require('firebase/firestore');

const PROJECT_ID = 'spelling-integration-test';
const waitFor = (subscribe) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => { unsubscribe(); reject(new Error('Firestore listener timed out')); }, 5000);
  const unsubscribe = subscribe(value => { clearTimeout(timer); unsubscribe(); resolve(value); }, reject);
});

async function main() {
  const env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
  });
  try {
    await env.clearFirestore();
    const alice = env.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true }).firestore();
    const bob = env.authenticatedContext('bob', { email: 'bob@example.com', email_verified: true }).firestore();

    // Device/account sync: data written by one client is observable by a second
    // client session for the same UID, and remains available after a fresh read.
    const item = doc(alice, 'users/alice/items/L_words');
    await assertSucceeds(setDoc(item, { v: JSON.stringify({ name: 'Travel', words: ['train', 'station'] }), u: 10 }));
    const secondDevice = env.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true }).firestore();
    const restored = await assertSucceeds(getDoc(doc(secondDevice, 'users/alice/items/L_words')));
    if (!restored.exists() || JSON.parse(restored.data().v).words.length !== 2) throw new Error('Same-account restore failed');
    await assertFails(getDoc(doc(bob, 'users/alice/items/L_words')));

    // Real Firestore listener delivery, not a mocked API response.
    const observed = await waitFor((next, error) => onSnapshot(
      query(collection(secondDevice, 'users/alice/items')),
      snapshot => { if (!snapshot.empty) next(snapshot.docs[0].data()); },
      error,
    ));
    if (JSON.parse(observed.v).name !== 'Travel') throw new Error('Live sync listener returned unexpected data');

    // Send/receive list: sender creates; recipient queries by their own email.
    const share = {
      to: 'bob@example.com', fromUid: 'alice', from: 'alice@example.com',
      name: 'Common words', words: [{ t: 'colour', tr: 'رنگ' }],
      status: 'pending', at: Date.now(),
    };
    await assertSucceeds(setDoc(doc(alice, 'shares/share-1'), share));
    const inbox = await assertSucceeds(getDocs(query(collection(bob, 'shares'), where('to', '==', 'bob@example.com'))));
    if (inbox.size !== 1 || inbox.docs[0].data().words[0].t !== 'colour') throw new Error('Share inbox did not receive the list');
    await assertFails(getDocs(query(collection(alice, 'shares'), where('to', '==', 'bob@example.com'))));

    // Online challenge: creator creates an unscored challenge; another UID can
    // fetch the known ID and submit only its own bounded score exactly once.
    const challenge = doc(alice, 'challenges/challenge-1');
    await assertSucceeds(setDoc(challenge, {
      fromUid: 'alice', fromName: 'Alice', words: ['cat', 'dog'], scores: {}, at: Date.now(),
    }));
    const sharedChallenge = await assertSucceeds(getDoc(doc(bob, 'challenges/challenge-1')));
    if (!sharedChallenge.exists()) throw new Error('Challenge was not readable by its participant');
    await assertSucceeds(updateDoc(doc(bob, 'challenges/challenge-1'), {
      'scores.bob': { name: 'Bob', score: 2, total: 2, at: Date.now() },
    }));
    await assertFails(updateDoc(doc(bob, 'challenges/challenge-1'), {
      'scores.alice': { name: 'Alice', score: 2, total: 2, at: Date.now() },
    }));

    // Public opt-in leaderboard: write and read the real collection.
    await assertSucceeds(setDoc(doc(alice, 'boards/alice'), {
      name: 'Alice', w7: 42, xp: 120, at: Date.now(),
    }));
    const board = await assertSucceeds(getDocs(query(collection(bob, 'boards'))));
    if (!board.docs.some(d => d.id === 'alice' && d.data().w7 === 42)) throw new Error('Leaderboard entry missing');
    await assertFails(setDoc(doc(bob, 'boards/alice'), {
      name: 'Bob', w7: 1, xp: 1, at: Date.now(),
    }));

    console.log('Cloud integration passed: per-user sync/restore, live listener, list send/receive, challenge, leaderboard, and cross-user isolation.');
  } finally {
    await env.cleanup();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
