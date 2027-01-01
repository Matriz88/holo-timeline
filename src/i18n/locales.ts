export const LOCALES = ['en', 'it', 'fr', 'de', 'ja', 'ko'] as const;
export const DEFAULT_LOCALE = 'en';
export const LANG_KEY = 'lang';

export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);
