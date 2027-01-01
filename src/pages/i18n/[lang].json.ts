import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { findTranslationErrors, findUntranslated } from '../../i18n/check';
import { translateEvent } from '../../i18n/format';
import { DEFAULT_LOCALE, LOCALES } from '../../i18n/locales';
import { uiStrings } from '../../i18n/ui';
import { loadTimeline } from '../../lib/load';

export function getStaticPaths() {
  return LOCALES.map((lang) => ({ params: { lang } }));
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang!;
  const { events, talents } = await loadTimeline();
  const ui = uiStrings(lang);
  const translations = (await getCollection('translations')).find((entry) => entry.id === lang)?.data ?? {};
  const names = (await getCollection('names')).find((entry) => entry.id === lang)?.data ?? {};

  if (lang !== DEFAULT_LOCALE) {
    const errors = findTranslationErrors(
      lang,
      { ui, events: translations, names },
      { ui: uiStrings(DEFAULT_LOCALE), events, talents: new Set(talents.keys()) },
    );
    if (errors.length > 0) throw new Error(`Invalid translation:\n- ${errors.join('\n- ')}`);
    const untranslated = findUntranslated(events, translations);
    if (untranslated.length > 0) console.warn(`${lang}: shown in English: ${untranslated.join(', ')}`);
  }

  return Response.json({
    ui,
    events: Object.fromEntries(
      events.map((event) => {
        const { title, summary, moments } = translateEvent(event, translations[event.id]);
        return [event.id, { title, summary, moments: moments.map((m) => m.title) }];
      }),
    ),
    names: Object.fromEntries([...talents.values()].map(({ id, name }) => [id, names[id] ?? name])),
  });
};
