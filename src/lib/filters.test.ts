import { describe, expect, it } from 'vitest';
import { available, filterEvents, isSensitive, type FilterState } from './filters';

const event = (id: string, change: object = {}) => ({
  id,
  branch: 'jp',
  type: 'debut',
  talents: ['sora'],
  highlight: false,
  sensitive: false,
  ...change,
});

const events = [
  event('debut'),
  event('fes', { type: 'live', highlight: true }),
  event('exit', { type: 'contract-end', sensitive: true }),
  event('notice', { branch: 'cover', type: 'company', talents: ['chris'], sensitive: true }),
];

const initial: FilterState = {
  branches: new Set(),
  types: new Set(),
  talent: '',
  highlightsOnly: false,
  sensitive: false,
};

const apply = (change: Partial<FilterState> = {}) => {
  const { pool, shown, withheld } = filterEvents(events, { ...initial, ...change });
  return { pool: pool.map((e) => e.id), shown: shown.map((e) => e.id), withheld };
};

describe('sensitive events at first', () => {
  it('leaves them out of the events shown and of the totals', () => {
    expect(apply()).toEqual({ pool: ['debut', 'fes'], shown: ['debut', 'fes'], withheld: 2 });
    expect(available(events, false).map((e) => e.id)).toEqual(['debut', 'fes']);
  });
});

describe('sensitive events asked for', () => {
  it('adds them in place, next to all the others', () => {
    const all = ['debut', 'fes', 'exit', 'notice'];
    expect(apply({ sensitive: true })).toEqual({ pool: all, shown: all, withheld: 0 });
  });
});

describe('link to a sensitive event', () => {
  it('asks for the sensitive events only when the link needs them', () => {
    expect(isSensitive(events, 'exit')).toBe(true);
    expect(isSensitive(events, 'debut')).toBe(false);
    expect(isSensitive(events, 'nowhere')).toBe(false);
    expect(isSensitive(events, '')).toBe(false);
  });

  it('shows the linked event once they are on', () => {
    expect(apply({ sensitive: isSensitive(events, 'exit') }).shown).toContain('exit');
  });
});

describe('with the other filters', () => {
  it('still applies them to the sensitive events', () => {
    expect(apply({ sensitive: true, types: new Set(['contract-end']) }).shown).toEqual(['exit']);
    expect(apply({ sensitive: true, branches: new Set(['cover']) }).shown).toEqual(['notice']);
    expect(apply({ sensitive: true, highlightsOnly: true }).shown).toEqual(['fes']);
  });

  it('counts the hidden events that match them', () => {
    expect(apply({ types: new Set(['contract-end']) })).toMatchObject({ shown: [], withheld: 1 });
    expect(apply({ types: new Set(['milestone']) })).toMatchObject({ shown: [], withheld: 0 });
    expect(apply({ highlightsOnly: true }).withheld).toBe(0);
  });

  it('tells apart a talent with only sensitive events', () => {
    expect(apply({ talent: 'chris' })).toMatchObject({ shown: [], withheld: 1 });
    expect(apply({ talent: 'chris', sensitive: true }).shown).toEqual(['notice']);
  });
});
