/** Pure calculations: no DOM, no Astro. Dates are "YYYY", "YYYY-MM" or "YYYY-MM-DD". */

export type EventType = 'debut' | 'departure' | 'live' | 'milestone' | 'media' | 'company';

export interface Moment {
  date: string;
  title: string;
  talents: string[];
  youtube?: string;
}

export interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  summary: string;
  type: EventType;
  branch: string;
  talents: string[];
  moments: Moment[];
  highlight: boolean;
  youtube?: string;
  image?: string;
  sources: string[];
}

export interface TimeRange {
  start: number;
  end: number;
}

const DAY = 86_400_000;

/** A partial date counts as the first instant of its month or year. */
export function toTime(date: string): number {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Chronological order; a partial date comes before the full dates it contains. */
export function sortEvents<T extends { date: string; id: string }>(events: readonly T[]): T[] {
  const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  return [...events].sort((a, b) => compare(a.date, b.date) || compare(a.id, b.id));
}

/** Events per month from the first to the last event, empty months included. Year-only dates count in January. */
export function monthlyDensity(events: readonly { date: string }[]): { month: string; count: number }[] {
  const counts = new Map<number, number>();
  for (const { date } of events) {
    const [year = 0, month = 1] = date.split('-').map(Number);
    const index = year * 12 + month - 1;
    counts.set(index, (counts.get(index) ?? 0) + 1);
  }
  if (counts.size === 0) return [];
  const first = Math.min(...counts.keys());
  const last = Math.max(...counts.keys());
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const index = first + i;
    const month = String((index % 12) + 1).padStart(2, '0');
    return { month: `${Math.floor(index / 12)}-${month}`, count: counts.get(index) ?? 0 };
  });
}

export function timeRange(dates: readonly string[]): TimeRange {
  if (dates.length === 0) return { start: 0, end: 0 };
  const times = dates.map(toTime);
  return { start: Math.min(...times), end: Math.max(...times) };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Position on the bar (0 to 1), proportional to time. */
export function dateToPosition(date: string, { start, end }: TimeRange): number {
  return end === start ? 0 : clamp((toTime(date) - start) / (end - start));
}

export function positionToDate(position: number, { start, end }: TimeRange): string {
  const time = start + clamp(position) * (end - start);
  return new Date(Math.round(time / DAY) * DAY).toISOString().slice(0, 10);
}

/**
 * The track spaces events evenly; the bar spaces them by time.
 * `dates` are the event dates in chronological order.
 */
export function trackToBar(track: number, dates: readonly string[]): number {
  if (dates.length < 2) return 0;
  const range = timeRange(dates);
  const exact = clamp(track) * (dates.length - 1);
  const index = Math.min(Math.floor(exact), dates.length - 2);
  const from = dateToPosition(dates[index]!, range);
  const to = dateToPosition(dates[index + 1]!, range);
  return from + (to - from) * (exact - index);
}

export function barToTrack(bar: number, dates: readonly string[]): number {
  if (dates.length < 2) return 0;
  const range = timeRange(dates);
  const points = dates.map((date) => dateToPosition(date, range));
  const position = clamp(bar);
  const next = points.findIndex((point) => point > position);
  if (next === -1) return 1;
  const index = next - 1;
  const from = points[index]!;
  return (index + (position - from) / (points[next]! - from)) / (dates.length - 1);
}

export interface ImageCandidate {
  src: string;
  kind: 'official' | 'thumbnail' | 'portrait';
}

const thumbnail = (id: string, file: 'hqdefault' | 'maxresdefault'): ImageCandidate => ({
  src: `https://i.ytimg.com/vi/${id}/${file}.jpg`,
  kind: 'thumbnail',
});

/** Images to try in order for an event frame. An empty list means the typographic frame. */
export function imageCandidates(
  event: Pick<TimelineEvent, 'image' | 'youtube' | 'moments' | 'talents' | 'highlight'>,
  talentImage: (id: string) => string | undefined,
): ImageCandidate[] {
  const candidates: ImageCandidate[] = [];
  if (event.image) candidates.push({ src: event.image, kind: 'official' });

  const videos = [event.youtube, event.moments.find((m) => m.youtube)?.youtube];
  for (const id of new Set(videos)) {
    if (!id) continue;
    if (event.highlight) candidates.push(thumbnail(id, 'maxresdefault'));
    candidates.push(thumbnail(id, 'hqdefault'));
  }

  const firstTalent = event.talents[0] ?? event.moments.flatMap((m) => m.talents)[0];
  const portrait = firstTalent ? talentImage(firstTalent) : undefined;
  if (portrait) candidates.push({ src: portrait, kind: 'portrait' });

  return candidates;
}

/**
 * Track coordinate of a date, in events: 0 is the first event, 1 the second, and so on.
 * A date shared with an event lands on it, so "2026-09" meets the first event of that month.
 */
export function trackIndex(date: string, dates: readonly string[]): number {
  const match = dates.findIndex((d) => d.startsWith(date));
  if (match !== -1) return match;
  return barToTrack(dateToPosition(date, timeRange(dates)), dates) * Math.max(0, dates.length - 1);
}

export interface Branch {
  id: string;
  start: string;
  end?: string | undefined;
  mergesInto?: string | undefined;
}

/** Lines from top to bottom: each branch that merges sits below the one it merges into. */
export function laneOrder(branches: readonly Branch[]): string[] {
  const byStart = [...branches].sort((a, b) => toTime(a.start) - toTime(b.start));
  const children = (id: string) => byStart.filter((b) => b.mergesInto === id);
  const tree = (b: Branch): string[] => [b.id, ...children(b.id).flatMap(tree)];
  const roots = byStart.filter((b) => !b.mergesInto);
  // Lines that receive merges go last, so the merging lines stay next to them.
  const receives = (b: Branch) => Number(children(b.id).length > 0);
  return roots.sort((a, b) => receives(a) - receives(b)).flatMap(tree);
}

const BEND = 0.8;
const n = (value: number) => Math.round(value * 1000) / 1000;

/**
 * SVG path of one branch line. x is the track coordinate, y the lane (0.5 is the first).
 * A branch sprouts from the line it will merge into, or from the oldest branch.
 */
export function railPath(
  branch: Branch,
  branches: readonly Branch[],
  dates: readonly string[],
): string {
  const order = laneOrder(branches);
  const lane = (id: string) => order.indexOf(id) + 0.5;
  const oldest = [...branches].sort((a, b) => toTime(a.start) - toTime(b.start))[0]!;
  const parent = branch.mergesInto ?? oldest.id;
  const from = trackIndex(branch.start, dates);
  const y = lane(branch.id);

  const curve = (x: number, fromY: number, toY: number) =>
    `C ${n(x - BEND / 2)} ${fromY} ${n(x - BEND / 2)} ${toY} ${n(x)} ${toY}`;

  const birth =
    parent === branch.id
      ? `M ${n(from - BEND)} ${y} L ${n(from)} ${y}`
      : `M ${n(from - BEND)} ${lane(parent)} ${curve(from, lane(parent), y)}`;

  // An open line runs well past the last event, to the edge of the screen.
  if (!branch.end) return `${birth} L ${n(dates.length - 1 + 40)} ${y}`;

  const to = Math.max(trackIndex(branch.end, dates), from);
  if (!branch.mergesInto) return `${birth} L ${n(to)} ${y}`;
  const bendStart = Math.max(to - BEND, from);
  return `${birth} L ${n(bendStart)} ${y} ${curve(Math.max(to, bendStart + BEND), y, lane(branch.mergesInto))}`;
}

/** Where each year starts on the track, pushed apart so the big numbers never overlap. */
export function yearMarks(dates: readonly string[], minGap: number): { year: string; x: number }[] {
  const marks: { year: string; x: number }[] = [];
  dates.forEach((date, i) => {
    const year = date.slice(0, 4);
    const previous = marks.at(-1);
    if (previous?.year === year) return;
    marks.push({ year, x: previous ? Math.max(i, previous.x + minGap) : i });
  });
  return marks;
}

/** One chapter per year of the range, as positions on the bar. */
export function chapters(range: TimeRange): { year: number; from: number; to: number }[] {
  const first = new Date(range.start).getUTCFullYear();
  const last = new Date(range.end).getUTCFullYear();
  return Array.from({ length: last - first + 1 }, (_, i) => ({
    year: first + i,
    from: dateToPosition(String(first + i), range),
    to: dateToPosition(String(first + i + 1), range),
  }));
}

/** Smoothed monthly density as a filled SVG area in a 1000 x 100 box. */
export function densityPath(events: readonly { date: string }[], range: TimeRange): string {
  const months = monthlyDensity(events);
  const weights = [1, 2, 3, 2, 1];
  const smooth = months.map((_, i) =>
    weights.reduce((sum, w, k) => sum + w * (months[i + k - 2]?.count ?? 0), 0),
  );
  const max = Math.max(1, ...smooth);
  const points = months.map(({ month }, i) => {
    const x = dateToPosition(`${month}-15`, range) * 1000;
    return `L ${n(x)} ${n(100 - (smooth[i]! / max) * 92 - 4)}`;
  });
  return `M 0 100 ${points.join(' ')} L 1000 100 Z`;
}
