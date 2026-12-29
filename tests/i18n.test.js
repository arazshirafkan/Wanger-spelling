const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8');
const tick = String.fromCharCode(96);
const marker = 'export const TXT=' + tick;
const start = source.indexOf(marker);
const end = start < 0 ? -1 : source.indexOf(tick + ';', start + marker.length);
if (start < 0 || end < 0) throw new Error('Could not find the TXT translation catalog');

const rows = source.slice(start + marker.length, end).trim().split('\n');
const seen = new Map();
const errors = [];
for (let i = 0; i < rows.length; i++) {
  const columns = rows[i].split(/(?<!\\)\|/).map(function (v) { return v.replace(/\\\|/g, '|'); });
  if (columns.length !== 4) errors.push('line ' + (i + 1) + ': expected 4 locale columns, got ' + columns.length);
  if (columns.some(function (v) { return !v.trim(); })) errors.push('line ' + (i + 1) + ': empty translation');
  if (columns.length === 4) {
    const previous = seen.get(columns[0]);
    if (previous && previous.some(function (value, index) { return value !== columns[index + 1]; })) {
      errors.push('line ' + (i + 1) + ': duplicate source key has conflicting translations: ' + columns[0]);
    } else if (!previous) {
      seen.set(columns[0], columns.slice(1));
    }
  }
}
const expected = [
  ['روز پیاپی', 'day streak', 'дней подряд', '连续天数'],
  ['هر لیست', 'Each list', 'Каждый список', '每个列表'],
  ['روزهای هفته', 'Days of the week', 'Дни недели', '一周七天'],
  ['املای تلفظ', 'Pronunciation respelling', 'Фонетическая запись произношения', '发音拼写'],
  ['پروفایل و دوستان', 'Profile & friends', 'Профиль и друзья', '个人资料与好友'],
  ['کاربر انتخاب‌شده معتبر نیست.', 'The selected user is invalid.', 'Выбранный пользователь недействителен.', '所选用户无效。'],
  ['درخواست دوستی پیدا نشد.', 'Friend request not found.', 'Запрос в друзья не найден.', '未找到好友请求。'],
  ['گزارش تخلف معتبر نیست.', 'The abuse report is invalid.', 'Жалоба недействительна.', '举报内容无效。'],
  ['گزارش تخلف', 'Report abuse', 'Пожаловаться на нарушение', '举报违规行为'],
  ['ویرایش (کلمه و معنی، ترفند حافظه)', 'Edit (word and meaning, memory tip)', 'Редактировать (слово и значение, подсказка для памяти)', '编辑（单词和释义、记忆提示）'],
  ['گفتار', 'Speech', 'Речь', '语音'],
  ['به سقف روزانه‌ی جست‌وجوی پروفایل رسیدی.', 'Daily profile search limit reached.', 'Достигнут дневной лимит поиска профилей.', '已达到每日个人资料搜索上限。'],
  ['گزارش کپی شد', 'Report copied', 'Отчёт скопирован', '报告已复制'],
  ['کاربر هدف', 'Reported user', 'Пользователь', '被举报用户'],
  ['بدون توضیح', 'No details', 'Без подробностей', '无补充说明'],
  ['گزارش بازی وجود ندارد.', 'No open reports.', 'Нет открытых жалоб.', '没有待处理的举报。'],
  ['هرزنامه', 'Spam', 'Спам', '垃圾信息'],
  ['آزار و اذیت', 'Harassment', 'Домогательства', '骚扰'],
  ['جعل هویت', 'Impersonation', 'Выдача себя за другого', '冒充他人'],
  ['سایر', 'Other', 'Другое', '其他'],
  ['مدیریت گزارش‌ها', 'Report moderation', 'Модерация жалоб', '举报管理'],
  ['گزارش‌های باز را بررسی و نتیجه را ثبت کن.', 'Review open reports and record a decision.', 'Проверьте открытые жалобы и зафиксируйте решение.', '审核未处理的举报并记录处理结果。'],
  ['بارگذاری گزارش‌ها', 'Load reports', 'Загрузить жалобы', '加载举报'],
  ['اقدام انجام شد', 'Action taken', 'Приняты меры', '已采取措施'],
  ['رد گزارش', 'Dismiss report', 'Отклонить жалобу', '驳回举报'],
  ['توضیح نتیجه‌ی بررسی (اختیاری)', 'Review resolution (optional)', 'Комментарий к решению (необязательно)', '处理说明（可选）'],
  ['نتیجه‌ی بررسی ثبت شد.', 'Review decision saved.', 'Решение по жалобе сохранено.', '审核结果已保存。'],
  ['ثبت نتیجه‌ی بررسی انجام نشد.', 'Could not save the review decision.', 'Не удалось сохранить решение по жалобе.', '无法保存审核结果。'],
  ['بارگذاری گزارش‌ها انجام نشد.', 'Could not load reports.', 'Не удалось загрузить жалобы.', '无法加载举报。'],
  ['گزارش بررسی شد', 'Report reviewed', 'Жалоба рассмотрена', '举报已审核'],
  ['ذخیره‌ی تنظیم رتبه‌بندی انجام نشد.', 'Could not save leaderboard preference.', 'Не удалось сохранить настройку рейтинга.', '无法保存排行榜设置。'],
  ['اتصال سرویس ابری برقرار نشد؛ حالت محلی همچنان فعال است.', 'Could not connect to cloud services. Local mode is still available.', 'Не удалось подключиться к облачным сервисам. Локальный режим доступен.', '无法连接云服务，本地模式仍可使用。'],
  ['ساخت چالش یا شروع امن آن انجام نشد', 'Could not create the challenge or start a secure attempt', 'Не удалось создать испытание или начать защищённую попытку', '无法创建挑战或启动安全尝试'],
  ['چالش پیدا نشد یا امکان شروع امن آن نبود', 'Challenge not found or a secure attempt could not be started', 'Испытание не найдено или не удалось начать защищённую попытку', '未找到挑战或无法启动安全尝试'],
  ['ثبت نتیجه‌ی معتبر انجام نشد؛ آزمون را کامل و دوباره بررسی کن.', 'Could not submit a valid result. Complete the challenge and try again.', 'Не удалось отправить корректный результат. Завершите испытание и повторите попытку.', '无法提交有效结果。请完成挑战后重试。'],
  ['نوع گزارش تخلف را وارد کن: spam, harassment, impersonation, other', 'Choose a report category: spam, harassment, impersonation, or other', 'Выберите категорию жалобы: spam, harassment, impersonation или other', '请选择举报类别：spam、harassment、impersonation 或 other'],
  ['متن گفتگو و بخشی از واژگان برای پردازش به سرویس Gemini ارسال می‌شود. اطلاعات شخصی یا محرمانه وارد نکن.', 'Your conversation and a portion of your vocabulary are sent to Gemini for processing. Do not enter personal or confidential information.', 'Ваш диалог и часть словарного запаса отправляются в Gemini для обработки. Не вводите личные или конфиденциальные данные.', '对话内容和部分词汇会发送到 Gemini 进行处理。请勿输入个人或机密信息。'],
  ['برنامه‌ی روزانه‌ات بر اساس حافظه و عملکرد واقعی تو تنظیم می‌شود.', 'Your daily plan adapts to your memory and actual performance.', 'Ваш ежедневный план адаптируется к памяти и реальным результатам.', '每日计划会根据你的记忆和实际表现进行调整。']
];
for (const entry of expected) {
  if (!rows.some(function (row) {
    const columns = row.split(/(?<!\\)\|/).map(function (v) { return v.replace(/\\\|/g, '|'); });
    return columns.join('|') === entry.join('|');
  })) errors.push('missing reviewed translation: ' + entry[0]);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Localization structure passed: ' + rows.length + ' four-language entries (fa/en/ru/zh).');


(async () => {
  const {
    LOCALES, resolveLocale, formatLocaleNumber, formatLocaleDate,
    selectLocaleFallback, getPluralCategory
  } = await import('../src/i18n/locale-registry.js');
  assert.deepEqual(Object.keys(LOCALES), ['fa', 'en', 'ru', 'zh']);
  assert.equal(resolveLocale('fa-IR').direction, 'rtl');
  assert.equal(resolveLocale('en-GB').direction, 'ltr');
  assert.equal(resolveLocale('zh-CN').tag, 'zh-Hans');
  assert.equal(resolveLocale('unknown').id, 'fa');
  assert.equal(selectLocaleFallback('en', ['fa']), 'fa');
  assert.equal(selectLocaleFallback('ru', ['ru']), 'ru');
  assert.equal(getPluralCategory(2, 'ru'), 'few');
  assert.equal(getPluralCategory(1, 'en'), 'one');
  assert.ok(formatLocaleNumber(1234.5, 'en').includes('1'));
  assert.ok(formatLocaleDate(new Date('2026-12-29T12:00:00Z'), 'zh').length > 0);
  assert.throws(() => formatLocaleDate('not-a-date', 'en'), /valid date/);
  console.log('Locale registry tests passed: direction, fallback, formatting and plural rules.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
