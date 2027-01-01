/** Dates are "YYYY", "YYYY-MM" or "YYYY-MM-DD". */

export type EventType = 'debut' | 'departure' | 'live' | 'milestone' | 'media' | 'company';

export interface Moment {
  date: string;
  title: string;
  talents: string[];
  youtube?: string;
  youtubeExternal?: string;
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

export function toTime(date: string): number {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export function sortEvents<T extends { date: string; id: string }>(events: readonly T[]): T[] {
  const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  return [...events].sort((a, b) => compare(a.date, b.date) || compare(a.id, b.id));
}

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

export function dateToPosition(date: string, { start, end }: TimeRange): number {
  return end === start ? 0 : clamp((toTime(date) - start) / (end - start));
}

export function positionToDate(position: number, { start, end }: TimeRange): string {
  const time = start + clamp(position) * (end - start);
  return new Date(Math.round(time / DAY) * DAY).toISOString().slice(0, 10);
}

/** `points` are the ascending bar positions of the events on the track. */
export function trackToBar(track: number, points: readonly number[]): number {
  if (points.length < 2) return points[0] ?? 0;
  const exact = clamp(track) * (points.length - 1);
  const index = Math.min(Math.floor(exact), points.length - 2);
  const from = points[index]!;
  return from + (points[index + 1]! - from) * (exact - index);
}

export function barToTrack(bar: number, points: readonly number[]): number {
  if (points.length < 2) return 0;
  const position = clamp(bar);
  const next = points.findIndex((point) => point > position);
  if (next === -1) return 1;
  if (next === 0) return 0;
  const index = next - 1;
  const from = points[index]!;
  return (index + (position - from) / (points[next]! - from)) / (points.length - 1);
}

export interface ImageCandidate {
  src: string;
  kind: 'official' | 'thumbnail' | 'portrait';
}

const thumbnail = (id: string, file: 'hqdefault' | 'maxresdefault'): ImageCandidate => ({
  src: `https://i.ytimg.com/vi/${id}/${file}.jpg`,
  kind: 'thumbnail',
});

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

/** Widths of the ordinary frames, as shares of a highlight. */
const FRAME_SIZES = [0.66, 0.88];

/** Scattered for variety, and the same for an event on every build and under any filter. */
export function frameSize(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FRAME_SIZES[hash % FRAME_SIZES.length]!;
}

/** Places a date among evenly spaced events, as a fractional event index. */
function trackScale(dates: readonly string[]): (date: string) => number {
  const range = timeRange(dates);
  const points = dates.map((d) => dateToPosition(d, range));
  return (date) => {
    const match = dates.findIndex((d) => d.startsWith(date));
    if (match !== -1) return match;
    return barToTrack(dateToPosition(date, range), points) * Math.max(0, dates.length - 1);
  };
}

export function trackIndex(date: string, dates: readonly string[]): number {
  return trackScale(dates)(date);
}

/** Smallest share of the bar for a year, so that its label stays readable. */
const MIN_YEAR = 0.08;

/** The bar position of each event: all get the same room, except in years with very few. */
export function barPoints(dates: readonly string[]): number[] {
  const year = (date: string) => date.slice(0, 4);
  const counts = new Map<string, number>();
  for (const date of dates) counts.set(year(date), (counts.get(year(date)) ?? 0) + 1);
  let total = 0;
  const before = dates.map((date) => {
    const start = total;
    total += Math.max(1, (dates.length * MIN_YEAR) / counts.get(year(date))!);
    return start;
  });
  const last = before.at(-1) || 1;
  return before.map((start) => start / last);
}

function barScale(dates: readonly string[]): (date: string) => number {
  const index = trackScale(dates);
  const points = barPoints(dates);
  return (date) => trackToBar(index(date) / Math.max(1, dates.length - 1), points);
}

export interface Branch {
  id: string;
  start: string;
  end?: string | undefined;
  mergesInto?: string | undefined;
}

export function laneOrder(branches: readonly Branch[]): string[] {
  const byStart = [...branches].sort((a, b) => toTime(a.start) - toTime(b.start));
  const children = (id: string) => byStart.filter((b) => b.mergesInto === id);
  const tree = (b: Branch): string[] => [b.id, ...children(b.id).flatMap(tree)];
  const roots = byStart.filter((b) => !b.mergesInto);
  const receives = (b: Branch) => Number(children(b.id).length > 0);
  return roots.sort((a, b) => receives(a) - receives(b)).flatMap(tree);
}

export function railSpan(branch: Branch, dates: readonly string[]): { from: number; to: number } {
  const from = trackIndex(branch.start, dates);
  const to = branch.end ? trackIndex(branch.end, dates) : dates.length - 1;
  return { from, to: Math.max(from, to) };
}

const BEND = 0.8;
const n = (value: number) => Math.round(value * 1000) / 1000;

/** x is the track coordinate, y the lane (0.5 is the first). Only `visible` branches take a lane. */
export function railPath(
  branch: Branch,
  branches: readonly Branch[],
  dates: readonly string[],
  visible?: readonly string[],
): string {
  const order = laneOrder(branches).filter((id) => !visible || visible.includes(id));
  const lane = (id: string) => order.indexOf(id) + 0.5;
  const oldest = [...branches].sort((a, b) => toTime(a.start) - toTime(b.start))[0]!;
  const parent = branch.mergesInto ?? oldest.id;
  const { from, to } = railSpan(branch, dates);
  const y = lane(branch.id);

  const curve = (x: number, fromY: number, toY: number) =>
    `C ${n(x - BEND / 2)} ${fromY} ${n(x - BEND / 2)} ${toY} ${n(x)} ${toY}`;

  const birth =
    parent === branch.id || !order.includes(parent)
      ? `M ${n(from - BEND)} ${y} L ${n(from)} ${y}`
      : `M ${n(from - BEND)} ${lane(parent)} ${curve(from, lane(parent), y)}`;

  if (!branch.end) return `${birth} L ${n(dates.length - 1 + 40)} ${y}`;

  if (!branch.mergesInto || !order.includes(branch.mergesInto)) return `${birth} L ${n(to)} ${y}`;
  const bendStart = Math.max(to - BEND, from);
  return `${birth} L ${n(bendStart)} ${y} ${curve(Math.max(to, bendStart + BEND), y, lane(branch.mergesInto))}`;
}

/** `from` and `to` are the indexes of the first and last event of the year. */
export interface YearMark {
  year: string;
  x: number;
  from: number;
  to: number;
}

/** Labels are evenly spaced so they never overlap: `yearPosition` keeps them in step with the events. */
export function yearMarks(dates: readonly string[], gap: number): YearMark[] {
  const marks: YearMark[] = [];
  dates.forEach((date, i) => {
    const year = date.slice(0, 4);
    const previous = marks.at(-1);
    if (previous?.year === year) previous.to = i;
    else marks.push({ year, x: marks.length * gap, from: i, to: i });
  });
  return marks;
}

/** How far a year label may move from the centre while its events go by, in events. */
const YEAR_DRIFT = 2;

/** The point of the year labels to centre while `index` is the current, fractional, event. */
export function yearPosition(index: number, marks: readonly YearMark[]): number {
  const stops = marks.flatMap(({ x, from, to }) => {
    const drift = Math.min((to - from) / 2, YEAR_DRIFT);
    return [
      { index: from, x: x - drift },
      { index: to, x: x + drift },
    ];
  });
  const next = stops.findIndex((stop) => stop.index > index);
  if (next === -1) return stops.at(-1)?.x ?? 0;
  if (next === 0) return stops[0]!.x;
  const a = stops[next - 1]!;
  const b = stops[next]!;
  return a.x + ((b.x - a.x) * (index - a.index)) / (b.index - a.index);
}

export function chapters(dates: readonly string[]): { year: number; from: number; to: number }[] {
  const range = timeRange(dates);
  const position = barScale(dates);
  const first = new Date(range.start).getUTCFullYear();
  const last = new Date(range.end).getUTCFullYear();
  return Array.from({ length: last - first + 1 }, (_, i) => ({
    year: first + i,
    from: position(String(first + i)),
    to: position(String(first + i + 1)),
  }));
}

const WEIGHTS = [1, 2, 3, 2, 1];
const smooth = (counts: readonly number[]) =>
  counts.map((_, i) => WEIGHTS.reduce((sum, w, k) => sum + w * (counts[i + k - 2] ?? 0), 0));

function densityScale(events: readonly { date: string }[], dates: readonly string[]) {
  const position = barScale(dates);
  const months = monthlyDensity(events);
  const totals = smooth(months.map((m) => m.count));
  const max = Math.max(1, ...totals);
  return {
    months,
    totals,
    point: (value: number, i: number) =>
      `L ${n(position(`${months[i]!.month}-15`) * 1000)} ${n(100 - (value / max) * 92 - 4)}`,
  };
}

/** `dates` are those of every event: the bar keeps its scale when `events` is filtered. */
export function densityPath(events: readonly { date: string }[], dates: readonly string[]): string {
  const { totals, point } = densityScale(events, dates);
  return `M 0 100 ${totals.map(point).join(' ')} L 1000 100 Z`;
}

export function densityLayers(
  events: readonly { date: string; branch: string }[],
  order: readonly string[],
  dates: readonly string[],
): { branch: string; path: string }[] {
  const { months, point } = densityScale(events, dates);
  let below = months.map(() => 0);
  return order.map((branch) => {
    const counts = new Map(
      monthlyDensity(events.filter((e) => e.branch === branch)).map((m) => [m.month, m.count]),
    );
    if (counts.size === 0) return { branch, path: '' };
    const own = smooth(months.map((m) => counts.get(m.month) ?? 0));
    const top = below.map((value, i) => value + own[i]!);
    const floor = below.some(Boolean) ? below.map(point).reverse().join(' ') : '';
    below = top;
    return { branch, path: `M 0 100 ${top.map(point).join(' ')} L 1000 100 ${floor} Z` };
  });
}
