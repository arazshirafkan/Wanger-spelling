export function createSocialActions({ getCloud, getUser, getSocial, setSocial, setView, render, toast, query, promptUser, logger, translate = value => value, isModerator = () => false }) {
  const available = () => !!getCloud() && !!getUser();
  const serverErrors = {
    'Username must be 3–20 characters: a-z, 0-9 or underscore.': 'نام کاربری باید ۳ تا ۲۰ نویسه و فقط شامل حروف انگلیسی، عدد یا زیرخط باشد.',
    'That username is already taken.': 'این نام کاربری قبلاً انتخاب شده است.',
    'Enter a valid username.': 'یک نام کاربری معتبر وارد کن.',
    'Profile not found.': 'پروفایل پیدا نشد.',
    'Invalid friend.': 'کاربر انتخاب‌شده معتبر نیست.',
    'Create your public profile before adding friends.': 'پیش از افزودن دوست، پروفایل عمومی خودت را بساز.',
    'You are already friends.': 'شما از قبل دوست هستید.',
    'A request is already pending.': 'درخواست دوستی از قبل در انتظار پاسخ است.',
    'Daily friend request limit reached.': 'به سقف روزانه‌ی درخواست دوستی رسیدی.',
    'Invalid report.': 'گزارش تخلف معتبر نیست.',
    'Daily report limit reached.': 'به سقف روزانه‌ی گزارش تخلف رسیدی.',
    'Friend request not found.': 'درخواست دوستی پیدا نشد.',
    'Daily profile search limit reached.': 'به سقف روزانه‌ی جست‌وجوی پروفایل رسیدی.'
  };
  const fail = (event, error, fallback) => {
    logger?.error(event, error);
    toast(serverErrors[error?.message] || fallback);
  };
  const refresh = () => {
    if (!available()) return Promise.resolve();
    return getCloud().socialLoad().then(data => {
      setSocial({ ...getSocial(), ...data });
      render();
    }).catch(error => fail('social.load', error, 'دریافت اطلاعات اجتماعی ممکن نشد.'));
  };
  const refreshReports = () => {
    if (!isModerator() || !available()) return Promise.resolve();
    return getCloud().listReports().then(result => {
      setSocial({ ...getSocial(), reports: result.reports || [] });
      render();
    }).catch(error => fail('social.moderation.list', error, 'بارگذاری گزارش‌ها انجام نشد.'));
  };
  return {
    community() { setView('community'); render(); refresh(); if (isModerator()) refreshReports(); },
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
    'social-moderation-refresh'() { refreshReports(); },
    'social-moderation-resolve'(id, decision) {
      if (!isModerator() || !available()) return;
      const status = decision === 'actioned' ? 'actioned' : decision === 'dismissed' ? 'dismissed' : '';
      if (!status) return;
      const resolution = (promptUser(translate('توضیح نتیجه‌ی بررسی (اختیاری)')) || '').slice(0, 500);
      getCloud().resolveReport({ reportId: id, status, resolution }).then(() => {
        toast('نتیجه‌ی بررسی ثبت شد.');
        refreshReports();
      }).catch(error => fail('social.moderation.resolve', error, 'ثبت نتیجه‌ی بررسی انجام نشد.'));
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
