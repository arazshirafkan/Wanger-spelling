const fs = require('node:fs');
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require('@firebase/rules-unit-testing');
const {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
} = require('firebase/firestore');

const PROJECT_ID = 'spelling-rules-test';
let testEnv;

function db(uid, email = `${uid}@example.com`) {
  return testEnv.authenticatedContext(uid, {
    email,
    email_verified: true,
  }).firestore();
}

async function run() {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
    },
  });

  try {
    await testEnv.clearFirestore();

    const alice = db('alice');
    const bob = db('bob');

    // User data must remain isolated by UID.
    await assertSucceeds(setDoc(doc(alice, 'users/alice/items/list-1'), { v: '[]', u: 1 }));
    await assertFails(setDoc(doc(alice, 'users/bob/items/list-1'), { v: '[]', u: 1 }));

    // Shares: verified sender, truthful sender identity, bounded payload.
    const share = {
      to: 'bob@example.com',
      fromUid: 'alice',
      from: 'alice@example.com',
      name: 'Common words',
      words: [{ t: 'colour', tr: 'رنگ' }],
      status: 'pending',
      at: Date.now(),
    };
    await assertSucceeds(setDoc(doc(alice, 'shares/share-valid'), share));
    await assertSucceeds(getDoc(doc(bob, 'shares/share-valid')));
    await assertFails(setDoc(doc(alice, 'shares/share-spoof'), {
      ...share,
      from: 'victim@example.com',
    }));
    await assertFails(setDoc(doc(alice, 'shares/share-self'), {
      ...share,
      to: 'alice@example.com',
    }));
    await assertFails(updateDoc(doc(bob, 'shares/share-valid'), { status: 'accepted' }));
    await assertSucceeds(deleteDoc(doc(bob, 'shares/share-valid')));

    const unverified = testEnv.authenticatedContext('unverified', {
      email: 'unverified@example.com',
      email_verified: false,
    }).firestore();
    await assertFails(setDoc(doc(unverified, 'shares/unverified'), {
      ...share,
      fromUid: 'unverified',
      from: 'unverified@example.com',
    }));

    // Leaderboard writes are owner-only and bounded.
    await assertSucceeds(setDoc(doc(alice, 'boards/alice'), {
      name: 'Alice',
      w7: 120,
      xp: 900,
      at: Date.now(),
    }));
    await assertFails(setDoc(doc(alice, 'boards/bob'), {
      name: 'Alice',
      w7: 120,
      xp: 900,
      at: Date.now(),
    }));
    await assertFails(setDoc(doc(alice, 'boards/alice'), {
      name: 'Alice',
      w7: 120,
      xp: 999999999,
      at: Date.now(),
    }));
    await assertSucceeds(deleteDoc(doc(alice, 'boards/alice')));
    await assertFails(deleteDoc(doc(bob, 'boards/alice')));

    // Challenges start with an empty score map and accept only one bounded
    // score under the authenticated participant's own UID.
    const challenge = {
      fromUid: 'alice',
      fromName: 'Alice',
      words: ['cat', 'dog'],
      scores: {},
      at: Date.now(),
    };
    await assertSucceeds(setDoc(doc(alice, 'challenges/challenge-valid'), challenge));
    // A known challenge can be fetched from its shared link, but collection
    // enumeration is denied to every authenticated user.
    await assertSucceeds(getDoc(doc(bob, 'challenges/challenge-valid')));
    await assertFails(getDocs(collection(bob, 'challenges')));
    await assertFails(setDoc(doc(alice, 'challenges/challenge-forged'), {
      ...challenge,
      scores: { mallory: { name: 'Mallory', score: 2, total: 2, at: Date.now() } },
    }));
    await assertSucceeds(updateDoc(doc(bob, 'challenges/challenge-valid'), {
      'scores.bob': { name: 'Bob', score: 1, total: 2, at: Date.now() },
    }));
    await assertFails(updateDoc(doc(bob, 'challenges/challenge-valid'), {
      'scores.alice': { name: 'Alice', score: 2, total: 2, at: Date.now() },
    }));
    await assertFails(updateDoc(doc(bob, 'challenges/challenge-valid'), {
      'scores.bob': { name: 'Bob', score: 3, total: 2, at: Date.now() },
    }));
    await assertFails(updateDoc(doc(bob, 'challenges/challenge-valid'), {
      'scores.bob': { name: 'Bob', score: 2, total: 2, at: Date.now() },
    }));

    console.log('Firestore rules tests passed.');
  } finally {
    await testEnv.cleanup();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
