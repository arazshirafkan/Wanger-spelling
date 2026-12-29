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


    // Public reads must remain limited to explicit, non-sensitive field allowlists.
    await testEnv.withSecurityRulesDisabled(async context => {
      const adminDb = context.firestore();
      await Promise.all([
        setDoc(doc(adminDb, 'profiles/public-user'), {
          uid: 'public-user', username: 'learner', displayName: 'Learner',
          leaderboardOptIn: false, updatedAt: Date.now(),
        }),
        setDoc(doc(adminDb, 'handles/learner'), {
          uid: 'public-user', username: 'learner', displayName: 'Learner', updatedAt: Date.now(),
        }),
        setDoc(doc(adminDb, 'boards/public-user'), {
          name: 'Learner', w7: 3, xp: 12, weekKey: '2026-12-28', at: Date.now(),
        }),
        setDoc(doc(adminDb, 'profiles/private-leak'), {
          uid: 'private-leak', username: 'leak', displayName: 'Leak',
          email: 'private@example.com', privateNotes: 'must never be public',
        }),
        setDoc(doc(adminDb, 'handles/private-leak'), {
          uid: 'private-leak', username: 'private-leak', displayName: 'Leak',
          email: 'private@example.com',
        }),
        setDoc(doc(adminDb, 'boards/private-leak'), {
          name: 'Leak', w7: 1, xp: 1, weekKey: '2026-12-28', at: Date.now(),
          email: 'private@example.com',
        }),
      ]);
    });
    await assertSucceeds(getDoc(doc(alice, 'profiles/public-user')));
    await assertSucceeds(getDoc(doc(alice, 'handles/learner')));
    await assertSucceeds(getDoc(doc(alice, 'boards/public-user')));
    await assertFails(getDoc(doc(alice, 'profiles/private-leak')));
    await assertFails(getDoc(doc(alice, 'handles/private-leak')));
    await assertFails(getDoc(doc(alice, 'boards/private-leak')));
    const anonymous = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonymous, 'profiles/public-user')));
    await assertFails(getDoc(doc(anonymous, 'handles/learner')));
    await assertFails(getDoc(doc(anonymous, 'boards/public-user')));

    console.log('Firestore rules tests passed.');
  } finally {
    await testEnv.cleanup();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
