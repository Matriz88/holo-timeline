import type { TimelineEvent } from '../lib/timeline';

export interface EventTranslation {
  title?: string | undefined;
  summary?: string | undefined;
  moments?: string[] | undefined;
}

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

/** Odd items are the names of the `{slot}` placeholders, even items the text around them. */
export const splitSlots = (text: string): string[] => text.split(/\{(\w+)\}/);

export function translateEvent(event: TimelineEvent, translation?: EventTranslation): TimelineEvent {
  if (!translation) return event;
  // Moments match by position: with a different count, some would take another's title.
  const moments = translation.moments?.length === event.moments.length ? translation.moments : [];
  return {
    ...event,
    title: translation.title ?? event.title,
    summary: translation.summary ?? event.summary,
    moments: event.moments.map((m, i) => ({ ...m, title: moments[i] ?? m.title })),
  };
}
