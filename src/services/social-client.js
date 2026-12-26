export function createSocialClient({ db, firestore, call, getUid }) {
  const invoke = (name, payload) => call(name)(payload).then(result => result.data);
  const uid = () => {
    const value = getUid?.();
    if (!value) throw new Error('Authentication required.');
    return value;
  };
  return {
    setProfile: payload => invoke('setPublicProfile', payload),
    searchProfile: payload => invoke('searchPublicProfile', payload),
    sendFriend: payload => invoke('sendFriendRequest', payload),
    respondFriend: payload => invoke('respondFriendRequest', payload),
    reportUser: payload => invoke('reportUser', payload),
    listReports: () => invoke('listOpenReports', {}),
    resolveReport: payload => invoke('resolveReport', payload),
    markNotificationRead: id => firestore.updateDoc(firestore.doc(db, 'users', uid(), 'notifications', id), { read: true }),
    load: async () => {
      const current = uid();
      const [profile, friends, notifications, requests] = await Promise.all([
        firestore.getDoc(firestore.doc(db, 'profiles', current)),
        firestore.getDocs(firestore.collection(db, 'friendships', current, 'friends')),
        firestore.getDocs(firestore.query(
          firestore.collection(db, 'users', current, 'notifications'),
          firestore.orderBy('createdAt', 'desc'), firestore.limit(20)
        )),
        firestore.getDocs(firestore.query(
          firestore.collection(db, 'friendRequests'),
          firestore.where('toUid', '==', current),
          firestore.limit(50)
        ))
      ]);
      return {
        profile: profile.exists() ? profile.data() : null,
        friends: friends.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        notifications: notifications.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        requests: requests.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter(item => item.status === 'pending').slice(0, 20)
      };
    }
  };
}
