import { describe, expect, it } from 'vitest';
import { cleanQuery, matchesQuery, QUERY_MAX } from './search';

describe('cleanQuery', () => {
  it('drops angle brackets and control characters, and collapses spaces', () => {
    expect(cleanQuery('  <script>alert(1)</script>\u0000\n ')).toBe('script alert(1) /script');
  });

  it('keeps the punctuation and symbols that titles use', () => {
    expect(cleanQuery("Gura's 3D ☆ #1")).toBe("Gura's 3D ☆ #1");
  });

  it('cuts a long query without splitting a character', () => {
    expect([...cleanQuery('😀'.repeat(QUERY_MAX + 5))]).toHaveLength(QUERY_MAX);
  });
});

describe('matchesQuery', () => {
  it('wants every word, in any order and case', () => {
    expect(matchesQuery('Hoshimachi Suisei goes 3D', '3d suisei')).toBe(true);
    expect(matchesQuery('Hoshimachi Suisei goes 3D', 'suisei live')).toBe(false);
  });

  it('ignores Latin accents and character width', () => {
    expect(matchesQuery('Début de Pekora', 'debut')).toBe(true);
    expect(matchesQuery('３Ｄ', '3d')).toBe(true);
  });

  it('tells voiced kana apart, and finds Korean text', () => {
    expect(matchesQuery('がうる・ぐら', 'か')).toBe(false);
    expect(matchesQuery('데뷔 방송', '데뷔')).toBe(true);
  });

  it('matches nothing when the query is empty', () => {
    expect(matchesQuery('anything', '')).toBe(false);
  });
});
