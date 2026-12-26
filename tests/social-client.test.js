'use strict';
const assert = require('node:assert/strict');
const { createSocialClient } = require('../src/services/social-client');
const calls = [];
const snapshots = {
  profile: { exists: () => true, data: () => ({ username: 'learner' }) },
  friends: { docs: [{ id: 'bob', data: () => ({ displayName: 'Bob' }) }] },
  notifications: { docs: [] },
  requests: { docs: [] }
};
const firestore = {
  doc: (...args) => ({ kind: 'doc', args }),
  collection: (...args) => ({ kind: 'collection', args }),
  query: (...args) => ({ kind: 'query', args }),
  where: (...args) => ({ kind: 'where', args }),
  orderBy: (...args) => ({ kind: 'orderBy', args }),
  limit: (...args) => ({ kind: 'limit', args }),
  getDoc: async ref => snapshots.profile,
  getDocs: async ref => { const collection = ref.kind === 'query' ? ref.args[0] : ref; const path = collection.args[1]; return path === 'friendships' ? snapshots.friends : path === 'friendRequests' ? snapshots.requests : snapshots.notifications; },
  updateDoc: async (...args) => calls.push(['updateDoc', ...args])
};
const call = name => payload => { calls.push([name, payload]); return Promise.resolve({ data: { ok: true } }); };
(async () => {
  const client = createSocialClient({ db: {}, firestore, call, getUid: () => 'alice' });
  assert.deepEqual(await client.setProfile({ username: 'learner' }), { ok: true });
  assert.deepEqual(await client.searchProfile({ username: 'bob' }), { ok: true });
  const state = await client.load();
  assert.equal(state.profile.username, 'learner');
  assert.equal(state.friends[0].displayName, 'Bob');
  await client.markNotificationRead('n1');
  await client.listReports();
  await client.resolveReport({ reportId: 'report-1', status: 'dismissed' });
  assert.ok(calls.some(x => x[0] === 'listOpenReports'));
  assert.ok(calls.some(x => x[0] === 'resolveReport'));
  assert.ok(calls.some(x => x[0] === 'setPublicProfile'));
  assert.ok(calls.some(x => x[0] === 'updateDoc'));
  await assert.rejects(createSocialClient({ db: {}, firestore, call, getUid: () => null }).load(), /Authentication required/);
  console.log('Social client service tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
