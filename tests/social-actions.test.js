'use strict';
const assert = require('node:assert/strict');
const { createSocialActions } = require('../src/community/social-actions');
const calls = [];
let state = { profile:null, search:null, friends:[], notifications:[], requests:[] };
let currentView = 'home', renders = 0;
const cloud = {
  socialLoad: async () => ({ profile:{username:'alice'}, friends:[], notifications:[], requests:[] }),
  setProfile: async payload => calls.push(['profile',payload]),
  searchProfile: async payload => ({found:true,uid:'bob',username:payload.username,displayName:'Bob'}),
  sendFriend: async payload => calls.push(['friend',payload]),
  respondFriend: async payload => calls.push(['respond',payload]),
  markNotificationRead: async id => calls.push(['read',id]),
  reportUser: async payload => calls.push(['report',payload])
};
const elements = {'#social-username':{value:'alice_1'},'#social-display':{value:'Alice'},'#social-search-input':{value:'bob_2'}};
const actions = createSocialActions({
  getCloud:()=>cloud,getUser:()=>({uid:'alice'}),getSocial:()=>state,setSocial:value=>{state=value},
  setView:value=>{currentView=value},render:()=>{renders++},toast:message=>calls.push(['toast',message]),
  query:selector=>elements[selector],promptUser:(message,initial)=>message.startsWith('نوع')?'spam':'details',
  logger:{error:(event)=>calls.push(['error',event])}
});
const wait = () => new Promise(resolve => setTimeout(resolve, 0));
(async()=>{
  actions.community();
  await wait();
  assert.equal(currentView,'community');
  assert.equal(state.profile.username,'alice');
  actions['social-profile-save'](); await wait();
  actions['social-search'](); await wait();
  assert.equal(state.search.uid,'bob');
  actions['social-add']('bob'); await wait();
  actions['social-respond']('req-1','yes'); await wait();
  actions['social-notification-read']('note-1'); await wait();
  actions['social-report']('bob'); await wait();
  assert.ok(calls.some(x=>x[0]==='profile'));
  assert.ok(calls.some(x=>x[0]==='friend'));
  assert.ok(calls.some(x=>x[0]==='respond'));
  assert.ok(calls.some(x=>x[0]==='read'));
  assert.ok(calls.some(x=>x[0]==='report'));
  assert.ok(renders>=3);
  const errors = [];
  const failing = createSocialActions({
    getCloud:()=>({...cloud,searchProfile:async()=>{throw Object.assign(new Error('offline'),{code:'unavailable'})}}),
    getUser:()=>({uid:'alice'}),getSocial:()=>state,setSocial:value=>{state=value},
    setView:()=>{},render:()=>{},toast:message=>errors.push(['toast',message]),
    query:selector=>elements[selector],promptUser:()=>'',logger:{error:(event,error)=>errors.push(['log',event,error.code])}
  });
  failing['social-search'](); await wait();
  assert.ok(errors.some(x=>x[0]==='log'&&x[1]==='social.profile.search'));
  assert.ok(errors.some(x=>x[0]==='toast'));
  const moderatorCalls = [];
  const moderatorActions = createSocialActions({
    getCloud:()=>({...cloud,listReports:async()=>({reports:[{id:'r1',category:'spam'}]}),resolveReport:async payload=>moderatorCalls.push(payload)}),
    getUser:()=>({uid:'mod'}),getSocial:()=>state,setSocial:value=>{state=value},
    setView:()=>{},render:()=>{},toast:message=>moderatorCalls.push(message),
    query:selector=>elements[selector],promptUser:()=>'',isModerator:()=>true
  });
  await moderatorActions['social-moderation-refresh']();
  await wait();
  assert.ok(state.reports?.some(report=>report.id==='r1'));
  moderatorActions['social-moderation-resolve']('r1','dismissed');
  await wait();
  assert.ok(moderatorCalls.some(item=>item?.reportId==='r1'&&item?.status==='dismissed'));
  console.log('Social actions tests passed');
})().catch(error=>{console.error(error);process.exitCode=1});
