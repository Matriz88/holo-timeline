import { describe, expect, it } from 'vitest';
import type { TimelineEvent } from '../lib/timeline';
import { findTranslationErrors, findUntranslated } from './check';

const english = {
  ui: { source: 'Source {n}', close: 'Close' },
  events: [{ id: 'one', moments: [{ title: 'Day' }] }] as unknown as TimelineEvent[],
  talents: new Set(['sora']),
};

describe('findTranslationErrors', () => {
  it('accepts a correct translation', () => {
    const translation = {
      ui: { source: 'Fonte {n}', close: 'Chiudi' },
      events: { one: { title: 'Titolo', summary: 'Riassunto', moments: ['Giorno'] } },
      names: { sora: 'そら' },
    };
    expect(findTranslationErrors('it', translation, english)).toEqual([]);
  });

  it('names everything that is wrong', () => {
    const translation = {
      ui: { source: 'Fonte', extra: 'x' },
      events: { two: {} },
      names: { nobody: 'x' },
    };
    expect(findTranslationErrors('it', translation, english)).toEqual([
      'it: wrong placeholders in "source"',
      'it: missing interface text "close"',
      'it: unknown interface text "extra"',
      'it: unknown event "two"',
      'it: unknown talent "nobody"',
    ]);
  });
});

describe('findUntranslated', () => {
  it('lists events with a missing text or a different number of moments', () => {
    const complete = { title: 'Titolo', summary: 'Riassunto', moments: ['Giorno'] };
    expect(findUntranslated(english.events, { one: complete })).toEqual([]);
    expect(findUntranslated(english.events, { one: { ...complete, moments: [] } })).toEqual(['one']);
    expect(findUntranslated(english.events, {})).toEqual(['one']);
  });
});
