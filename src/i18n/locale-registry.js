export const DEFAULT_LOCALE = 'fa';

export const LOCALES = Object.freeze({
  fa: Object.freeze({
    id: 'fa', tag: 'fa', intl: 'fa-IR', direction: 'rtl',
    fallback: 'fa', name: 'فارسی', fontStack: 'Vazirmatn, Tahoma, sans-serif'
  }),
  en: Object.freeze({
    id: 'en', tag: 'en', intl: 'en-GB', direction: 'ltr',
    fallback: 'fa', name: 'English', fontStack: 'Inter, Arial, sans-serif'
  }),
  ru: Object.freeze({
    id: 'ru', tag: 'ru', intl: 'ru-RU', direction: 'ltr',
    fallback: 'fa', name: 'Русский', fontStack: 'Inter, Arial, sans-serif'
  }),
  zh: Object.freeze({
    id: 'zh', tag: 'zh-Hans', intl: 'zh-CN', direction: 'ltr',
    fallback: 'fa', name: '中文', fontStack: '"Noto Sans SC", "Microsoft YaHei", sans-serif'
  })
});

export function resolveLocale(code) {
  const key = String(code || '').trim().toLowerCase().split(/[-_]/)[0];
  return LOCALES[key] || LOCALES[DEFAULT_LOCALE];
}

export function formatLocaleNumber(value, code, options = {}) {
  return new Intl.NumberFormat(resolveLocale(code).intl, options).format(value);
}

export function formatLocaleDate(value, code, options = {}) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new TypeError('A valid date is required');
  return new Intl.DateTimeFormat(resolveLocale(code).intl, options).format(date);
}

export function selectLocaleFallback(code, availableLocales = Object.keys(LOCALES)) {
  const locale = resolveLocale(code);
  if (availableLocales.includes(locale.id)) return locale.id;
  if (availableLocales.includes(locale.fallback)) return locale.fallback;
  return DEFAULT_LOCALE;
}

export function getPluralCategory(value, code) {
  return new Intl.PluralRules(resolveLocale(code).intl).select(value);
}
