export function createSocialActions({ getCloud, getUser, getSocial, setSocial, setView, render, toast, query, promptUser, logger, translate = value => value }) {
  const available = () => !!getCloud() && !!getUser();
  const fail = (event, error, fallback) => {
    logger?.error(event, error);
    toast(error?.message || fallback);
  };
  const refresh = () => {
    if (!available()) return Promise.resolve();
    return getCloud().socialLoad().then(data => {
      setSocial({ ...getSocial(), ...data });
      render();
    }).catch(error => fail('social.load', error, 'دریافت اطلاعات اجتماعی ممکن نشد.'));
  };
  return {
    community() { setView('community'); render(); refresh(); },
    socialRefresh: refresh,
    'social-profile-save'() {
      if (!available()) return;
      const username = (query('#social-username')?.value || '').trim();
      const displayName = (query('#social-display')?.value || '').trim();
      getCloud().setProfile({ username, displayName }).then(() => {
        toast('پروفایل ذخیره شد.');
        refresh();
      }).catch(error => fail('social.profile.save', error, 'ذخیره‌ی پروفایل انجام نشد.'));
    },
    'social-search'() {
      if (!available()) return;
      const username = (query('#social-search-input')?.value || '').trim();
      getCloud().searchProfile({ username }).then(result => {
        setSocial({ ...getSocial(), search: result.found ? result : null });
        render();
        if (!result.found) toast('کاربری با این نام پیدا نشد.');
      }).catch(error => fail('social.profile.search', error, 'جست‌وجو انجام نشد.'));
    },
    'social-add'(uid) {
      if (!available()) return;
      getCloud().sendFriend({ targetUid: uid }).then(() => {
        toast('درخواست دوستی ارسال شد.');
        refresh();
      }).catch(error => fail('social.friend.send', error, 'ارسال درخواست انجام نشد.'));
    },
    'social-respond'(id, decision) {
      if (!available()) return;
      const accept = decision === 'yes';
      getCloud().respondFriend({ requestId: id, accept }).then(() => {
        toast(accept ? 'درخواست پذیرفته شد.' : 'درخواست رد شد.');
        refresh();
      }).catch(error => fail('social.friend.respond', error, 'ثبت پاسخ انجام نشد.'));
    },
    'social-notification-read'(id) {
      if (!available()) return;
      getCloud().markNotificationRead(id).then(refresh)
        .catch(error => fail('social.notification.read', error, 'به‌روزرسانی اعلان انجام نشد.'));
    },
    'social-report'(uid) {
      if (!available()) return;
      const category = promptUser(translate('نوع گزارش تخلف را وارد کن: spam, harassment, impersonation, other'), 'spam');
      if (!['spam', 'harassment', 'impersonation', 'other'].includes(category)) return;
      const detail = (promptUser(translate('توضیح کوتاه (اختیاری)')) || '').slice(0, 500);
      getCloud().reportUser({ targetUid: uid, category, detail }).then(() => toast('گزارش برای بررسی ارسال شد.'))
        .catch(error => fail('social.report.submit', error, 'ارسال گزارش انجام نشد.'));
    }
  };
}
