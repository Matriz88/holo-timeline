import { describe, expect, it } from 'vitest';
import type { TimelineEvent } from '../lib/timeline';
import { formatDate, translateEvent } from './format';

describe('formatDate', () => {
  it('shows only what is known', () => {
    expect(formatDate('2022-09-16', 'en')).toBe('September 16, 2022');
    expect(formatDate('2019-12', 'en')).toBe('December 2019');
    expect(formatDate('2019', 'en')).toBe('2019');
  });
});

describe('translateEvent', () => {
  const event = {
    title: 'Title',
    summary: 'Summary',
    moments: [
      { date: '2022', title: 'One', talents: [] },
      { date: '2022', title: 'Two', talents: [] },
    ],
  } as unknown as TimelineEvent;

  it('falls back to English field by field', () => {
    const result = translateEvent(event, { title: 'Translated title', moments: ['Translated one'] });
    expect([result.title, result.summary]).toEqual(['Translated title', 'Summary']);
    expect(result.moments.map((m) => m.title)).toEqual(['Translated one', 'Two']);
  });
});
