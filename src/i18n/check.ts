import type { TimelineEvent } from '../lib/timeline';
import type { EventTranslation } from './format';

interface Translation {
  ui: Record<string, string>;
  events: Record<string, EventTranslation>;
  names: Record<string, string>;
}

interface English {
  ui: Record<string, string>;
  events: readonly TimelineEvent[];
  talents: ReadonlySet<string>;
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(' ');

export function findTranslationErrors(lang: string, translation: Translation, english: English): string[] {
  const errors: string[] = [];
  const report = (message: string) => errors.push(`${lang}: ${message}`);

  for (const [key, text] of Object.entries(english.ui)) {
    const translated = translation.ui[key];
    if (!translated) report(`missing interface text "${key}"`);
    else if (placeholders(translated) !== placeholders(text)) report(`wrong placeholders in "${key}"`);
  }
  for (const key of Object.keys(translation.ui)) {
    if (!(key in english.ui)) report(`unknown interface text "${key}"`);
  }

  const ids = new Set(english.events.map((e) => e.id));
  for (const id of Object.keys(translation.events)) {
    if (!ids.has(id)) report(`unknown event "${id}"`);
  }

  for (const id of Object.keys(translation.names)) {
    if (!english.talents.has(id)) report(`unknown talent "${id}"`);
  }
  return errors;
}

/** Events shown in English, in part or in full. They do not stop the build. */
export function findUntranslated(events: readonly TimelineEvent[], translations: Record<string, EventTranslation>): string[] {
  return events
    .filter(({ id, moments }) => {
      const event = translations[id];
      return !event?.title || !event.summary || moments.length !== (event.moments?.length ?? 0);
    })
    .map((e) => e.id);
}
