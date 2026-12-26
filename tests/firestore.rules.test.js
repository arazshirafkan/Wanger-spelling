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

    // Client applications cannot forge leaderboard rows or challenge results.
    await assertFails(setDoc(doc(alice, 'boards/alice'), {
      name: 'Alice', w7: 120, xp: 900, at: Date.now(),
    }));
    await assertSucceeds(setDoc(doc(alice, 'challenges/challenge-forged'), {
      fromUid: 'alice', fromName: 'Alice', words: ['cat'], scores: {}, at: Date.now(),
    }));
    await assertFails(updateDoc(doc(alice, 'challenges/challenge-forged'), {
      'scores.alice': { name: 'Alice', score: 1, total: 1, at: Date.now() },
    }));
    await assertFails(setDoc(doc(bob, 'challenges/challenge-forged-by-bob'), {
      fromUid: 'alice', fromName: 'Alice', words: ['cat'], scores: {}, at: Date.now(),
    }));
    await assertFails(setDoc(doc(alice, 'users/alice/notifications/fake'), {
      type: 'friend-request', fromUid: 'mallory', read: false,
    }));
    await assertFails(setDoc(doc(alice, 'profiles/alice'), {
      uid: 'alice', username: 'alice', displayName: 'Alice',
    }));
    await assertFails(setDoc(doc(alice, 'friendRequests/alice_bob'), {
      fromUid: 'alice', toUid: 'bob', status: 'pending',
    }));
    await assertFails(setDoc(doc(alice, 'reports/fake'), {
      reporterUid: 'alice', targetUid: 'bob', category: 'spam',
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
