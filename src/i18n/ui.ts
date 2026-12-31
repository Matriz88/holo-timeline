import type en from './ui/en.json';

export type UiKey = keyof typeof en;

const files = import.meta.glob<Record<string, string>>('./ui/*.json', { eager: true, import: 'default' });

export function useUi(lang: string) {
  const strings = files[`./ui/${lang}.json`];
  if (!strings) throw new Error(`Missing interface texts: src/i18n/ui/${lang}.json`);
  const fallback = files['./ui/en.json']!;
  return (key: UiKey): string => strings[key] ?? fallback[key]!;
}
