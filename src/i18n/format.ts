import type { TimelineEvent } from '../lib/timeline';

export interface EventTranslation {
  title?: string | undefined;
  summary?: string | undefined;
  moments?: string[] | undefined;
}

/** A partial date shows only the month or the year. */
export function formatDate(date: string, lang: string): string {
  const parts = date.split('-').map(Number);
  const [year = 0, month = 1, day = 1] = parts;
  return new Intl.DateTimeFormat(lang, {
    timeZone: 'UTC',
    year: 'numeric',
    month: parts.length > 1 ? 'long' : undefined,
    day: parts.length > 2 ? 'numeric' : undefined,
  }).format(Date.UTC(year, month - 1, day));
}

/** Anything without a translation stays in English. */
export function translateEvent(event: TimelineEvent, translation?: EventTranslation): TimelineEvent {
  if (!translation) return event;
  return {
    ...event,
    title: translation.title ?? event.title,
    summary: translation.summary ?? event.summary,
    moments: event.moments.map((m, i) => ({ ...m, title: translation.moments?.[i] ?? m.title })),
  };
}
