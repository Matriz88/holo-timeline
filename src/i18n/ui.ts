import en from './ui/en.json';

export type UiKey = keyof typeof en;

const files = import.meta.glob<Record<string, string>>('./ui/*.json', { eager: true, import: 'default' });

export function uiStrings(lang: string): Record<string, string> {
  const strings = files[`./ui/${lang}.json`];
  if (!strings) throw new Error(`Missing interface texts: src/i18n/ui/${lang}.json`);
  return strings;
}

export const t = (key: UiKey): string => en[key];
