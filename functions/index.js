'use strict';
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const logger = require('firebase-functions/logger');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { randomUUID } = require('node:crypto');
const { validateChallengeSubmission, validateUsername, sanitizeDisplayName } = require('./src/domain');

initializeApp();
const db = getFirestore();
const REGION = 'us-central1';
const callable = handler => onCall({ region: REGION, maxInstances: 10 }, handler);
const requireUser = request => {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Sign in is required.');
  return request.auth.uid;
};
const weekKey = date => {
  const d = new Date(date);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
};

exports.startChallenge = callable(async request => {
  const uid = requireUser(request);
  const id = String(request.data?.challengeId || '');
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) throw new HttpsError('invalid-argument', 'Invalid challenge ID.');
  const ref = db.doc('challenges/' + id);
  const attemptId = randomUUID();
  await db.runTransaction(async tx => {
    const attemptsQuery = ref.collection('attempts').where('uid', '==', uid).limit(3);
    const [snap, priorAttempts] = await Promise.all([tx.get(ref), tx.get(attemptsQuery)]);
    if (!snap.exists) throw new HttpsError('not-found', 'Challenge not found.');
    const data = snap.data();
    if (!Array.isArray(data.words) || data.words.length < 1 || data.words.length > 20 || !data.words.every(word => typeof word === 'string' && word.trim().length > 0 && word.length <= 120)) throw new HttpsError('failed-precondition', 'Challenge data is invalid.');
    if (data.scores?.[uid]) throw new HttpsError('already-exists', 'You have already submitted this challenge.');
    if (priorAttempts.size >= 3) throw new HttpsError('resource-exhausted', 'Too many challenge attempts.');
    if (Number(data.at || 0) > Date.now() + 5 * 60 * 1000) throw new HttpsError('failed-precondition', 'Challenge timestamp is invalid.');
    if (Date.now() - Number(data.at || 0) > 30 * 864e5) throw new HttpsError('deadline-exceeded', 'This challenge has expired.');
    tx.create(ref.collection('attempts').doc(attemptId), {
      uid, status: 'started', startedAt: FieldValue.serverTimestamp(),
      wordCount: data.words.length
    });
  });
  return { attemptId };
});

exports.submitChallengeScore = callable(async request => {
  const uid = requireUser(request);
  const challengeId = String(request.data?.challengeId || '');
  const attemptId = String(request.data?.attemptId || '');
  const answers = request.data?.answers;
  const displayName = sanitizeDisplayName(request.data?.name, 'Learner');
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(challengeId) || !/^[a-f0-9-]{36}$/i.test(attemptId)) throw new HttpsError('invalid-argument', 'Invalid challenge attempt.');
  const challengeRef = db.doc('challenges/' + challengeId);
  const attemptRef = challengeRef.collection('attempts').doc(attemptId);
  const profileRef = db.doc('profiles/' + uid);
  const boardRef = db.doc('boards/' + uid);
  let result;
  await db.runTransaction(async tx => {
    const [challengeSnap, attemptSnap, profileSnap, boardSnap] = await Promise.all([
      tx.get(challengeRef), tx.get(attemptRef), tx.get(profileRef), tx.get(boardRef)
    ]);
    if (!challengeSnap.exists || !attemptSnap.exists) throw new HttpsError('not-found', 'Challenge attempt not found.');
    const challenge = challengeSnap.data(), attempt = attemptSnap.data();
    if (attempt.uid !== uid || attempt.status !== 'started') throw new HttpsError('permission-denied', 'This attempt is not available.');
    const elapsed = Date.now() - (attempt.startedAt?.toMillis?.() || Date.now());
    if (elapsed < Math.max(1500, attempt.wordCount * 450)) throw new HttpsError('failed-precondition', 'Please complete the challenge before submitting.');
    if (elapsed > 15 * 60 * 1000) throw new HttpsError('deadline-exceeded', 'The challenge attempt expired.');
    const checked = validateChallengeSubmission(challenge.words, answers);
    if (!checked.valid) throw new HttpsError('invalid-argument', 'Answers do not match the challenge.');
    if (challenge.scores?.[uid]) throw new HttpsError('already-exists', 'A score has already been submitted.');
    if (Object.keys(challenge.scores || {}).length >= 100) throw new HttpsError('resource-exhausted', 'This challenge has reached its participant limit.');
    const now = Date.now();
    result = { score: checked.score, total: checked.total, at: now };
    tx.update(challengeRef, { scores: { ...(challenge.scores || {}), [uid]: { name: displayName, ...result } } });
    tx.update(attemptRef, { status: 'submitted', submittedAt: FieldValue.serverTimestamp(), score: checked.score });
    if (challenge.fromUid && challenge.fromUid !== uid) {
      const notificationRef = db.collection('users').doc(challenge.fromUid).collection('notifications').doc();
      tx.set(notificationRef, { type: 'challenge-result', fromUid: uid, displayName, challengeId, score: checked.score, total: checked.total, createdAt: FieldValue.serverTimestamp(), read: false });
    }
    const profile = profileSnap.exists ? profileSnap.data() : {};
    if (profile.leaderboardOptIn === true) {
      const board = boardSnap.exists ? boardSnap.data() : {};
      const currentWeek = weekKey(now);
      const sameWeek = board.weekKey === currentWeek;
      tx.set(boardRef, {
        name: sanitizeDisplayName(profile.displayName || displayName),
        w7: (sameWeek ? Number(board.w7 || 0) : 0) + checked.total,
        xp: Number(board.xp || 0) + checked.score * 10,
        weekKey: currentWeek,
        at: now
      }, { merge: true });
    }
  });
  logger.info('challenge.score.validated', { challengeId, score: result.score, total: result.total });
  return result;
});

exports.setLeaderboardOptIn = callable(async request => {
  const uid = requireUser(request);
  const enabled = request.data?.enabled === true;
  const name = sanitizeDisplayName(request.data?.name, 'Learner');
  const profileRef = db.doc('profiles/' + uid);
  const boardRef = db.doc('boards/' + uid);
  await db.runTransaction(async tx => {
    const [profile, board] = await Promise.all([tx.get(profileRef), tx.get(boardRef)]);
    tx.set(profileRef, { displayName: name, leaderboardOptIn: enabled, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    if (enabled) {
      const currentWeek = weekKey(Date.now());
      if (!board.exists || board.data().weekKey !== currentWeek) tx.set(boardRef, { name, w7: 0, xp: 0, weekKey: currentWeek, at: Date.now() });
      else tx.set(boardRef, { name }, { merge: true });
    } else {
      tx.delete(boardRef);
    }
  });
  return { enabled };
});

exports.setPublicProfile = callable(async request => {
  const uid = requireUser(request);
  const username = validateUsername(request.data?.username);
  if (!username) throw new HttpsError('invalid-argument', 'Username must be 3–20 characters: a-z, 0-9 or underscore.');
  const displayName = sanitizeDisplayName(request.data?.displayName, 'Learner');
  const profileRef = db.doc('profiles/' + uid);
  const handleRef = db.doc('handles/' + username);
  await db.runTransaction(async tx => {
    const [profileSnap, handleSnap] = await Promise.all([tx.get(profileRef), tx.get(handleRef)]);
    if (handleSnap.exists && handleSnap.data().uid !== uid) throw new HttpsError('already-exists', 'That username is already taken.');
    const old = profileSnap.exists ? profileSnap.data().username : null;
    if (old && old !== username) tx.delete(db.doc('handles/' + old));
    tx.set(handleRef, { uid, username, displayName, updatedAt: FieldValue.serverTimestamp() });
    tx.set(profileRef, { uid, username, displayName, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  });
  return { username, displayName };
});

exports.searchPublicProfile = callable(async request => {
  const uid = requireUser(request);
  const username = validateUsername(request.data?.username);
  if (!username) throw new HttpsError('invalid-argument', 'Enter a valid username.');
  const handleRef = db.doc('handles/' + username), rateRef = db.doc('rateLimits/' + uid);
  let handle = null;
  await db.runTransaction(async tx => {
    const [snap, rate] = await Promise.all([tx.get(handleRef), tx.get(rateRef)]);
    const today = new Date().toISOString().slice(0, 10), current = rate.exists ? rate.data() : {};
    const count = current.searchDay === today ? Number(current.searchCount || 0) : 0;
    if (count >= 100) throw new HttpsError('resource-exhausted', 'Daily profile search limit reached.');
    tx.set(rateRef, { searchDay: today, searchCount: count + 1 }, { merge: true });
    handle = snap.exists ? snap.data() : null;
  });
  if (!handle || handle.uid === uid) return { found: false };
  return { found: true, uid: handle.uid, username: handle.username, displayName: handle.displayName };
});

exports.sendFriendRequest = callable(async request => {
  const uid = requireUser(request);
  const targetUid = String(request.data?.targetUid || '');
  if (!targetUid || targetUid.includes('/') || targetUid === uid || targetUid.length > 128) throw new HttpsError('invalid-argument', 'Invalid friend.');
  const [senderSnap, targetSnap] = await Promise.all([db.doc('profiles/' + uid).get(), db.doc('profiles/' + targetUid).get()]);
  if (!targetSnap.exists) throw new HttpsError('not-found', 'Profile not found.');
  if (!senderSnap.exists || !senderSnap.data().username) throw new HttpsError('failed-precondition', 'Create your public profile before adding friends.');
  const sender = senderSnap.data();
  const requestId = uid + '_' + targetUid;
  const requestRef = db.doc('friendRequests/' + requestId);
  const friendshipRef = db.doc('friendships/' + uid + '/friends/' + targetUid);
  const notificationRef = db.collection('users').doc(targetUid).collection('notifications').doc();
  const rateRef = db.doc('rateLimits/' + uid);
  await db.runTransaction(async tx => {
    const [existing, friendship, rate] = await Promise.all([tx.get(requestRef), tx.get(friendshipRef), tx.get(rateRef)]);
    if (friendship.exists) throw new HttpsError('already-exists', 'You are already friends.');
    if (existing.exists && existing.data().status === 'pending') throw new HttpsError('already-exists', 'A request is already pending.');
    const today = new Date().toISOString().slice(0, 10), current = rate.exists ? rate.data() : {};
    const count = current.friendDay === today ? Number(current.friendCount || 0) : 0;
    if (count >= 30) throw new HttpsError('resource-exhausted', 'Daily friend request limit reached.');
    tx.set(rateRef, { friendDay: today, friendCount: count + 1 }, { merge: true });
    tx.set(requestRef, { fromUid: uid, toUid: targetUid, fromName: sanitizeDisplayName(sender.displayName), username: sender.username, status: 'pending', createdAt: FieldValue.serverTimestamp() });
    tx.set(notificationRef, { type: 'friend-request', fromUid: uid, displayName: sanitizeDisplayName(sender.displayName), username: sender.username || '', requestId, createdAt: FieldValue.serverTimestamp(), read: false });
  });
  logger.info('social.friend_request.sent', { event: 'request_created' });
  return { sent: true };
});

exports.respondFriendRequest = callable(async request => {
  const uid = requireUser(request);
  const requestId = String(request.data?.requestId || '');
  const accept = request.data?.accept === true;
  const requestRef = db.doc('friendRequests/' + requestId);
  await db.runTransaction(async tx => {
    const snap = await tx.get(requestRef);
    if (!snap.exists || snap.data().toUid !== uid || snap.data().status !== 'pending') throw new HttpsError('not-found', 'Friend request not found.');
    const data = snap.data();
    const [meSnap, themSnap] = accept ? await Promise.all([tx.get(db.doc('profiles/' + uid)), tx.get(db.doc('profiles/' + data.fromUid))]) : [null, null];
    tx.update(requestRef, { status: accept ? 'accepted' : 'declined', respondedAt: FieldValue.serverTimestamp() });
    if (accept) {
      const me = meSnap.exists ? meSnap.data() : {}, them = themSnap.exists ? themSnap.data() : {};
      tx.set(db.doc('friendships/' + uid + '/friends/' + data.fromUid), { uid: data.fromUid, username: them.username || '', displayName: sanitizeDisplayName(them.displayName), since: FieldValue.serverTimestamp() });
      tx.set(db.doc('friendships/' + data.fromUid + '/friends/' + uid), { uid, username: me.username || '', displayName: sanitizeDisplayName(me.displayName), since: FieldValue.serverTimestamp() });
      const notificationRef = db.collection('users').doc(data.fromUid).collection('notifications').doc();
      tx.set(notificationRef, { type: 'friend-accepted', fromUid: uid, displayName: sanitizeDisplayName(me.displayName), createdAt: FieldValue.serverTimestamp(), read: false });
    }
  });
  logger.info('social.friend_request.responded', { event: 'request_responded', accepted: accept });
  return { accepted: accept };
});

exports.reportUser = callable(async request => {
  const uid = requireUser(request);
  const targetUid = String(request.data?.targetUid || '');
  const category = String(request.data?.category || '');
  const detail = String(request.data?.detail || '').trim().slice(0, 500);
  if (!targetUid || targetUid.includes('/') || targetUid === uid || targetUid.length > 128 || !['spam','harassment','impersonation','other'].includes(category)) throw new HttpsError('invalid-argument', 'Invalid report.');
  if (!(await db.doc('profiles/' + targetUid).get()).exists) throw new HttpsError('not-found', 'Profile not found.');
  const ref = db.collection('reports').doc(), rateRef = db.doc('rateLimits/' + uid);
  await db.runTransaction(async tx => {
    const rate = await tx.get(rateRef), today = new Date().toISOString().slice(0, 10), current = rate.exists ? rate.data() : {};
    const count = current.reportDay === today ? Number(current.reportCount || 0) : 0;
    if (count >= 5) throw new HttpsError('resource-exhausted', 'Daily report limit reached.');
    tx.set(rateRef, { reportDay: today, reportCount: count + 1 }, { merge: true });
    tx.create(ref, { reporterUid: uid, targetUid, category, detail, status: 'open', createdAt: FieldValue.serverTimestamp() });
  });
  logger.warn('social.report.created', { category, reportId: ref.id });
  return { reported: true };
});

exports.listOpenReports = callable(async request => {
  requireUser(request);
  if (request.auth.token.moderator !== true) throw new HttpsError('permission-denied', 'Moderator access required.');
  const snapshot = await db.collection('reports').where('status', '==', 'open').limit(50).get();
  const reports = snapshot.docs.map(doc => {
    const data = doc.data();
    return { id: doc.id, targetUid: data.targetUid, category: data.category, detail: data.detail, createdAt: data.createdAt?.toMillis?.() || 0 };
  });
  reports.sort((a, b) => a.createdAt - b.createdAt);
  return { reports };
});

exports.resolveReport = callable(async request => {
  const moderatorUid = requireUser(request);
  if (request.auth.token.moderator !== true) throw new HttpsError('permission-denied', 'Moderator access required.');
  const reportId = String(request.data?.reportId || '');
  const status = String(request.data?.status || '');
  const resolution = String(request.data?.resolution || '').trim().slice(0, 500);
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(reportId) || !['actioned', 'dismissed'].includes(status)) {
    throw new HttpsError('invalid-argument', 'Invalid moderation decision.');
  }
  const ref = db.doc('reports/' + reportId);
  await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().status !== 'open') throw new HttpsError('not-found', 'Open report not found.');
    const data = snap.data();
    tx.update(ref, { status, resolution, reviewedAt: FieldValue.serverTimestamp(), reviewedBy: moderatorUid });
    const notification = db.collection('users').doc(data.reporterUid).collection('notifications').doc();
    tx.set(notification, { type: 'report-reviewed', status, createdAt: FieldValue.serverTimestamp(), read: false });
  });
  logger.info('social.report.reviewed', { reportId, status });
  return { resolved: true, status };
});
