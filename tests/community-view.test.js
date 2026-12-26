'use strict';
const assert = require('node:assert/strict');
const { createCommunityView } = require('../src/community/community-view');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const U = value => esc(value);
const base = {
  cfg: () => ({ lb: false, lbn: '' }),
  lists: () => [{ id: 'list-1', name: 'Travel', words: [{t:'train'}] }],
  sessions: () => [],
  streak: () => 2,
  getUser: () => null,
  getSocial: () => ({ profile:null, search:null, friends:[], notifications:[], requests:[] }),
  esc, U, DAY: 864e5
};
const view = createCommunityView(base);
const signedOut = view();
assert.match(signedOut, /community-social/);
assert.match(signedOut, /با Google وارد شو/);
assert.match(signedOut, /چالش دوستانه/);
const signedIn = createCommunityView({
  ...base,
  getUser: () => ({ uid:'alice', displayName:'Alice' }),
  getSocial: () => ({
    profile:{ username:'alice_1', displayName:'Alice' },
    search:{ uid:'bob', username:'bob_2', displayName:'Bob' },
    friends:[{uid:'charlie',username:'charlie',displayName:'Charlie'}],
    notifications:[{id:'n1',type:'friend-request',displayName:'Bob',read:false}],
    requests:[{id:'r1',fromUid:'bob',fromName:'Bob',username:'bob_2'}]
  })
})();
assert.match(signedIn, /alice_1/);
assert.match(signedIn, /Charlie/);
assert.match(signedIn, /Bob/);
assert.match(signedIn, /social-notification-read/);
assert.match(signedIn, /social-respond/);
assert.match(signedIn, /social-report/);
const moderatorView = createCommunityView({ ...base, isModerator:()=>true, getSocial:()=>({ ...base.getSocial(), reports:[{id:'r1',category:'spam',targetUid:'bob',detail:'spam details'}] }) })();
assert.match(moderatorView, /مدیریت گزارش‌ها/);
assert.match(moderatorView, /social-moderation-resolve/);
assert.match(moderatorView, /spam details/);
console.log('Community view tests passed');
