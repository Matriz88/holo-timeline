export type EventType = 'debut' | 'graduation' | 'contract-end' | 'live' | 'milestone' | 'media' | 'company';

export const isFarewell = (type: EventType) => type === 'graduation' || type === 'contract-end';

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
  sensitive: boolean;
  wholeCast: boolean;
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
  event: Pick<TimelineEvent, 'image' | 'youtube' | 'moments' | 'talents' | 'highlight' | 'sensitive'>,
  talentImage: (id: string) => string | undefined,
): ImageCandidate[] {
  if (event.sensitive) return [];
  const candidates: ImageCandidate[] = [];
  if (event.image) candidates.push({ src: event.image, kind: 'official' });

  const videos = [event.youtube, event.moments.find((m) => m.youtube)?.youtube];
  for (const id of new Set(videos)) {
    if (!id) continue;
    if (event.highlight) candidates.push(thumbnail(id, 'maxresdefault'));
    candidates.push(thumbnail(id, 'hqdefault'));
  }

  // One face would misrepresent an event of several talents: groupPortraits covers those.
  const [talent, ...others] = castOf(event);
  const portrait = talent && others.length === 0 ? talentImage(talent) : undefined;
  if (portrait) candidates.push({ src: portrait, kind: 'portrait' });

  return candidates;
}

export function castOf(event: Pick<TimelineEvent, 'talents' | 'moments'>): string[] {
  return [...new Set([...event.talents, ...event.moments.flatMap((m) => m.talents)])];
}

/** All percentages of the artwork's width, the vertical ones too. */
export interface Face {
  x: number;
  eyes: number;
  chin: number;
}

export interface Portrait {
  src: string;
  face: Face;
}

export interface Group {
  portraits: Portrait[];
  total: number;
  whole: boolean;
}

export const GROUP_SIZES = [4, 3, 2] as const;
const LARGEST = GROUP_SIZES[0];

export function spread<T>(items: readonly T[], count: number): T[] {
  if (items.length <= count) return [...items];
  return Array.from({ length: count }, (_, i) => items[Math.round((i * (items.length - 1)) / (count - 1))]!);
}

export function groupPortraits(
  event: Pick<TimelineEvent, 'talents' | 'moments' | 'type' | 'sensitive' | 'wholeCast'>,
  portraitOf: (id: string) => Portrait | undefined,
): Group | undefined {
  const cast = castOf(event);
  if (event.sensitive || cast.length < 2) return undefined;
  const found = cast.flatMap((id) => portraitOf(id) ?? []);
  const whole = isFarewell(event.type) || event.wholeCast;
  if (found.length === 0 || (whole && (cast.length > LARGEST || found.length < cast.length))) return undefined;
  return { portraits: spread(found, LARGEST), total: cast.length, whole };
}

export function hiddenCount(total: number, portraits: number, size: number): number {
  return total - Math.min(portraits, size);
}

export interface TalentProfile {
  name: string;
  url?: string | undefined;
  image?: string | undefined;
  icon?: string | undefined;
  face?: Face | undefined;
}

export function eventMedia(event: TimelineEvent, talents: ReadonlyMap<string, TalentProfile>) {
  const cast = castOf(event);
  const embed = (id: string | undefined) => (event.sensitive ? undefined : id);
  const avatarOf = (id: string) => (event.sensitive ? undefined : (talents.get(id)?.icon ?? talents.get(id)?.image));
  const images = imageCandidates(event, (id) => talents.get(id)?.image);
  const group = groupPortraits(event, (id) => {
    const { image, face } = talents.get(id)!;
    return image && face ? { src: image, face } : undefined;
  });
  return {
    cast,
    embed,
    avatarOf,
    images,
    group,
    video: embed(event.youtube ?? event.moments.find((m) => m.youtube)?.youtube),
    official: images.length > 0 || cast.some((id) => avatarOf(id)),
  };
}

export const EYE_LINE = 36;
export const EYE_TO_CHIN = 12;

// In cqh of the portrait's column, so that every face has the same size and height.
export function portraitStyle({ x, eyes, chin }: Face): string {
  const width = (EYE_TO_CHIN / (chin - eyes)) * 100;
  const at = (percent: number) => n((width * percent) / 100);
  return `width: ${n(width)}cqh; left: calc(50cqw - ${at(x)}cqh); top: ${n(EYE_LINE - at(eyes))}cqh`;
}

const FRAME_SIZES = [0.66, 0.88];

// A hash of the id, so an event keeps its size across builds and filters.
export function frameSize(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FRAME_SIZES[hash % FRAME_SIZES.length]!;
}

// Steps are 130px at least, so this many events on each side fill any screen.
const REACH = 20;

export function isNear(index: number, current: number): boolean {
  return Math.abs(index - current) <= REACH;
}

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

const MIN_YEAR = 0.08;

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

export interface YearMark {
  year: string;
  x: number;
  from: number;
  to: number;
}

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

const YEAR_DRIFT = 2;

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
    const counts = new Map(monthlyDensity(events.filter((e) => e.branch === branch)).map((m) => [m.month, m.count]));
    if (counts.size === 0) return { branch, path: '' };
    const own = smooth(months.map((m) => counts.get(m.month) ?? 0));
    const top = below.map((value, i) => value + own[i]!);
    const floor = below.some(Boolean) ? below.map(point).reverse().join(' ') : '';
    below = top;
    return { branch, path: `M 0 100 ${top.map(point).join(' ')} L 1000 100 ${floor} Z` };
  });
}
