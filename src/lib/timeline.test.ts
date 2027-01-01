import { describe, expect, it } from 'vitest';
import facePage from '../../tools/face.html?raw';
import {
  EYE_LINE,
  EYE_TO_CHIN,
  barPoints,
  barToTrack,
  chapters,
  densityLayers,
  densityPath,
  laneOrder,
  railPath,
  railSpan,
  trackIndex,
  yearMarks,
  yearPosition,
  dateToPosition,
  castOf,
  frameSize,
  groupPortraits,
  hiddenCount,
  imageCandidates,
  portraitStyle,
  spread,
  monthlyDensity,
  positionToDate,
  sortEvents,
  timeRange,
  trackToBar,
  isNear,
} from './timeline';

describe('isNear', () => {
  it('keeps 20 events on each side of the current one', () => {
    expect([79, 80, 100, 120, 121].map((index) => isNear(index, 100))).toEqual([false, true, true, true, false]);
  });
});

describe('sortEvents', () => {
  it('orders by date, partial dates first, then by id', () => {
    const events = [
      { id: 'c', date: '2020-08' },
      { id: 'b', date: '2020-06-05' },
      { id: 'a', date: '2020-06-05' },
      { id: 'd', date: '2020' },
    ];
    expect(sortEvents(events).map((e) => e.id)).toEqual(['d', 'a', 'b', 'c']);
  });

  it('leaves the input untouched', () => {
    const events = [
      { id: 'b', date: '2021' },
      { id: 'a', date: '2020' },
    ];
    sortEvents(events);
    expect(events[0]!.id).toBe('b');
  });
});

describe('monthlyDensity', () => {
  it('counts per month and fills the gaps across years', () => {
    const events = [{ date: '2021-11-01' }, { date: '2021-11-30' }, { date: '2022-01' }];
    expect(monthlyDensity(events)).toEqual([
      { month: '2021-11', count: 2 },
      { month: '2021-12', count: 0 },
      { month: '2022-01', count: 1 },
    ]);
  });

  it('handles no events', () => {
    expect(monthlyDensity([])).toEqual([]);
  });
});

describe('date and position', () => {
  const range = timeRange(['2020-01-01', '2020-01-11']);

  it('is proportional to time', () => {
    expect(dateToPosition('2020-01-06', range)).toBe(0.5);
    expect(positionToDate(0.5, range)).toBe('2020-01-06');
  });

  it('clamps outside the range', () => {
    expect(dateToPosition('2019', range)).toBe(0);
    expect(dateToPosition('2021', range)).toBe(1);
    expect(positionToDate(2, range)).toBe('2020-01-11');
  });

  it('copes with a single date', () => {
    expect(dateToPosition('2020', timeRange(['2020']))).toBe(0);
  });
});

describe('track and bar', () => {
  const points = [0.2, 0.3, 1];

  it('maps evenly spaced events onto their bar positions', () => {
    expect(trackToBar(0.5, points)).toBeCloseTo(0.3);
    expect(barToTrack(0.3, points)).toBeCloseTo(0.5);
    expect(trackToBar(0.75, points)).toBeCloseTo(0.65);
    expect(barToTrack(0.65, points)).toBeCloseTo(0.75);
  });

  it('clamps outside the first and last event', () => {
    expect(trackToBar(0, points)).toBe(0.2);
    expect(barToTrack(0, points)).toBe(0);
    expect(barToTrack(1, points)).toBe(1);
  });

  it('handles a single event', () => {
    expect(trackToBar(0.5, [0.4])).toBe(0.4);
    expect(barToTrack(0.9, [0.4])).toBe(0);
  });
});

describe('barPoints', () => {
  const many = (year: number, count: number) => Array<string>(count).fill(String(year));

  it('spaces events evenly', () => {
    expect(barPoints([...many(2020, 2), ...many(2021, 3)])).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it('widens a year with very few events', () => {
    const points = barPoints([...many(2016, 1), ...many(2017, 99)]);
    expect(points[1]).toBeCloseTo(8 / 106);
    expect(points.at(-1)).toBe(1);
  });

  it('copes with a single event', () => {
    expect(barPoints(['2016'])).toEqual([0]);
  });
});

describe('imageCandidates', () => {
  const base = { moments: [], talents: [], highlight: false, sensitive: false };
  const portraits = (id: string) => (id === 'x' ? 'https://hololivepro.com/x.png' : undefined);

  it('follows image, video, moment video, talent', () => {
    const candidates = imageCandidates(
      {
        ...base,
        highlight: true,
        image: 'https://hololivepro.com/a.png',
        youtube: 'aaaaaaaaaaa',
        moments: [{ date: '2020', title: 'm', talents: ['x'], youtube: 'bbbbbbbbbbb' }],
      },
      portraits,
    );
    expect(candidates.map((c) => c.src.replace('https://', ''))).toEqual([
      'hololivepro.com/a.png',
      'i.ytimg.com/vi/aaaaaaaaaaa/maxresdefault.jpg',
      'i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg',
      'i.ytimg.com/vi/bbbbbbbbbbb/maxresdefault.jpg',
      'i.ytimg.com/vi/bbbbbbbbbbb/hqdefault.jpg',
      'hololivepro.com/x.png',
    ]);
  });

  it('uses only hqdefault for small frames', () => {
    const [first] = imageCandidates({ ...base, youtube: 'aaaaaaaaaaa' }, portraits);
    expect(first!.src).toContain('hqdefault');
  });

  it('is empty when nothing is available', () => {
    expect(imageCandidates(base, portraits)).toEqual([]);
  });

  it('falls back to the portrait of an only talent, wherever it is listed', () => {
    const moments = [{ date: '2020', title: 'm', talents: ['x'] }];
    for (const event of [
      { ...base, talents: ['x'] },
      { ...base, moments },
      { ...base, talents: ['x'], moments },
    ]) {
      expect(imageCandidates(event, portraits)).toEqual([{ src: 'https://hololivepro.com/x.png', kind: 'portrait' }]);
    }
  });

  it('shows no portrait when several talents are involved', () => {
    const moments = [{ date: '2020', title: 'm', talents: ['y'] }];
    expect(imageCandidates({ ...base, talents: ['x', 'y'] }, portraits)).toEqual([]);
    expect(imageCandidates({ ...base, talents: ['x'], moments }, portraits)).toEqual([]);
  });

  it('shows no picture for a sensitive event', () => {
    const event = { ...base, sensitive: true, talents: ['x'], youtube: 'aaaaaaaaaaa' };
    expect(imageCandidates({ ...event, image: 'https://hololivepro.com/a.png' }, portraits)).toEqual([]);
  });
});

describe('castOf', () => {
  it('lists everyone once, moments included', () => {
    const moments = [{ date: '2020', title: 'm', talents: ['b', 'c'] }];
    expect(castOf({ talents: ['a', 'b'], moments })).toEqual(['a', 'b', 'c']);
  });
});

describe('spread', () => {
  const list = (n: number) => Array.from({ length: n }, (_, i) => i);

  it('keeps a short list whole', () => {
    expect(spread(list(4), 4)).toEqual([0, 1, 2, 3]);
  });

  it('picks along the whole list, first and last included', () => {
    expect(spread(list(5), 4)).toEqual([0, 1, 3, 4]);
    expect(spread(list(8), 4)).toEqual([0, 2, 5, 7]);
  });
});

describe('groupPortraits', () => {
  const face = { x: 50, eyes: 17, chin: 21 };
  const event = {
    talents: [] as string[],
    moments: [],
    type: 'live' as const,
    sensitive: false,
    wholeCast: false,
  };
  const of = (talents: string) => ({ ...event, talents: talents.split('') });
  /** Lowercase talents have an artwork, uppercase ones don't. */
  const portraitOf = (id: string) => (id === id.toLowerCase() ? { src: id, face } : undefined);
  const shown = (group: ReturnType<typeof groupPortraits>) => group?.portraits.map((p) => p.src).join('');

  it('is for several talents only', () => {
    expect(groupPortraits(of('a'), portraitOf)).toBeUndefined();
    expect(shown(groupPortraits(of('ab'), portraitOf))).toBe('ab');
  });

  it('shows four at most, and counts the whole cast', () => {
    const group = groupPortraits(of('abcdefgh'), portraitOf)!;
    expect(shown(group)).toBe('acfh');
    expect(group.total).toBe(8);
  });

  it('chooses among the talents with an artwork', () => {
    const group = groupPortraits(of('AbcdeF'), portraitOf)!;
    expect(shown(group)).toBe('bcde');
    expect(group.total).toBe(6);
    expect(groupPortraits(of('AB'), portraitOf)).toBeUndefined();
  });

  it('shows nobody for a sensitive event', () => {
    expect(groupPortraits({ ...of('ab'), sensitive: true }, portraitOf)).toBeUndefined();
  });

  it.each([{ type: 'departure' as const }, { wholeCast: true }])('shows everyone or nobody with %o', (change) => {
    const group = (talents: string) => groupPortraits({ ...of(talents), ...change }, portraitOf);
    expect(group('abcd')?.whole).toBe(true);
    expect(group('abcde')).toBeUndefined();
    expect(group('abC')).toBeUndefined();
  });
});

describe('hiddenCount', () => {
  it('counts the talents left out of a frame of that size', () => {
    expect(hiddenCount(8, 4, 4)).toBe(4);
    expect(hiddenCount(8, 4, 2)).toBe(6);
    expect(hiddenCount(3, 3, 4)).toBe(0);
    expect(hiddenCount(8, 3, 4)).toBe(5);
  });
});

describe('portraitStyle', () => {
  it('puts faces of any artwork at the same size and height', () => {
    expect(portraitStyle({ x: 50, eyes: 15, chin: 18 })).toBe('width: 400cqh; left: calc(50cqw - 200cqh); top: -24cqh');
    expect(portraitStyle({ x: 40, eyes: 30, chin: 36 })).toBe('width: 200cqh; left: calc(50cqw - 80cqh); top: -24cqh');
  });
});

describe('tools/face.html', () => {
  it('previews a face where the site puts it', () => {
    expect(facePage).toContain(`const EYE_LINE = ${EYE_LINE};`);
    expect(facePage).toContain(`const EYE_TO_CHIN = ${EYE_TO_CHIN};`);
  });
});

describe('frameSize', () => {
  it('gives an event the same size every time', () => {
    expect(frameSize('tokino-sora-debut')).toBe(frameSize('tokino-sora-debut'));
  });

  it('spreads events over two sizes', () => {
    const sizes = new Set(['a', 'b'].map(frameSize));
    expect(sizes.size).toBe(2);
  });
});

describe('trackIndex', () => {
  const dates = ['2020-01-01', '2020-01-02', '2020-01-11', '2020-02-07', '2020-02-09'];

  it('lands on the first event matching a full or partial date', () => {
    expect(trackIndex('2020-01-11', dates)).toBe(2);
    expect(trackIndex('2020-02', dates)).toBe(3);
  });

  it('interpolates between events and clamps outside them', () => {
    expect(trackIndex('2020-01-06', dates)).toBeGreaterThan(1);
    expect(trackIndex('2020-01-06', dates)).toBeLessThan(2);
    expect(trackIndex('2019', dates)).toBe(0);
    expect(trackIndex('2021', dates)).toBe(4);
  });
});

const branches = [
  { id: 'root', start: '2016' },
  { id: 'main', start: '2017' },
  { id: 'side', start: '2018' },
  { id: 'id', start: '2020', end: '2021', mergesInto: 'main' },
];

describe('laneOrder', () => {
  it('keeps merging lines under their target', () => {
    expect(laneOrder(branches)).toEqual(['root', 'side', 'main', 'id']);
  });
});

describe('railPath', () => {
  const dates = ['2016', '2017', '2018', '2019', '2020', '2021', '2022'];

  it('sprouts from the merge target and flows back into it', () => {
    const path = railPath(branches[3]!, branches, dates);
    expect(path.startsWith('M 3.2 2.5 C')).toBe(true);
    expect(path.endsWith(' 5 2.5')).toBe(true);
  });

  it('runs past the last event while the branch is open', () => {
    expect(railPath(branches[1]!, branches, dates).endsWith('L 46 2.5')).toBe(true);
  });

  it('closes up the lanes and drops the bends towards hidden branches', () => {
    expect(railPath(branches[3]!, branches, dates, ['id'])).toBe('M 3.2 0.5 L 4 0.5 L 5 0.5');
  });
});

describe('railSpan', () => {
  const dates = ['2016', '2017', '2018', '2019', '2020', '2021', '2022'];

  it('stops a closed branch at its end and an open one at the last event', () => {
    expect(railSpan(branches[3]!, dates)).toEqual({ from: 4, to: 5 });
    expect(railSpan(branches[1]!, dates)).toEqual({ from: 1, to: 6 });
  });
});

describe('yearMarks', () => {
  it('gives every year the same room and remembers its events', () => {
    expect(yearMarks(['2016', '2017-01', '2017-02', '2018'], 8)).toEqual([
      { year: '2016', x: 0, from: 0, to: 0 },
      { year: '2017', x: 8, from: 1, to: 2 },
      { year: '2018', x: 16, from: 3, to: 3 },
    ]);
  });
});

describe('yearPosition', () => {
  const marks = yearMarks(['2016', '2017-01', '2017-02', '2018'], 8);

  it('keeps the year of the current event in view, however few events it has', () => {
    expect(yearPosition(0, marks)).toBe(0);
    expect(yearPosition(1, marks)).toBe(7.5);
    expect(yearPosition(2, marks)).toBe(8.5);
    expect(yearPosition(3, marks)).toBe(16);
  });

  it('slides from one year to the next between their events', () => {
    expect(yearPosition(0.5, marks)).toBe(3.75);
    expect(yearPosition(1.5, marks)).toBe(8);
  });

  it('lets a long year drift only a little', () => {
    const long = yearMarks(Array<string>(101).fill('2020'), 8);
    expect(yearPosition(0, long)).toBe(-2);
    expect(yearPosition(50, long)).toBe(0);
    expect(yearPosition(100, long)).toBe(2);
  });

  it('copes with no events', () => {
    expect(yearPosition(0, [])).toBe(0);
  });
});

describe('chapters', () => {
  it('gives each year room for its events', () => {
    const result = chapters(['2020-07-01', '2021-01-01', '2021-02-01', '2021-03-01', '2022-01-01']);
    expect(result).toEqual([
      { year: 2020, from: 0, to: 0.25 },
      { year: 2021, from: 0.25, to: 1 },
      { year: 2022, from: 1, to: 1 },
    ]);
  });
});

describe('densityPath', () => {
  it('is a closed area inside its box', () => {
    const events = [{ date: '2020-01-01' }, { date: '2020-03-01' }];
    const path = densityPath(
      events,
      events.map((e) => e.date),
    );
    expect(path.startsWith('M 0 100 L')).toBe(true);
    expect(path.endsWith('L 1000 100 Z')).toBe(true);
  });
});

describe('densityLayers', () => {
  const events = [
    { date: '2020-01-01', branch: 'a' },
    { date: '2020-03-01', branch: 'b' },
  ];
  const dates = events.map((e) => e.date);

  it('returns one closed area per branch, in the given order', () => {
    const layers = densityLayers(events, ['b', 'a'], dates);
    expect(layers.map((l) => l.branch)).toEqual(['b', 'a']);
    for (const { path } of layers) expect(path.startsWith('M 0 100 L') && path.endsWith('Z')).toBe(true);
  });

  it('leaves a branch without events empty', () => {
    expect(densityLayers(events, ['a', 'b', 'c'], dates)[2]!.path).toBe('');
  });

  it('stacks up to the outline of all events together', () => {
    const top = densityLayers(events, ['a', 'b'], dates)[1]!.path;
    const outline = densityPath(events, dates).replace(/ Z$/, '');
    expect(top.startsWith(outline)).toBe(true);
  });
});
