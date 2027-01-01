export const QUERY_MAX = 100;

export function cleanQuery(raw: string): string {
  const text = raw
    .replace(/[\p{C}<>]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return [...text].slice(0, QUERY_MAX).join('').trim();
}

// NFC puts kana voicing marks and Hangul back together, so that only Latin accents are ignored.
const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase();

export function matchesQuery(text: string, query: string): boolean {
  const words = fold(query).split(' ').filter(Boolean);
  const haystack = fold(text);
  return words.length > 0 && words.every((word) => haystack.includes(word));
}
