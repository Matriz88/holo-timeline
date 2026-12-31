import { describe, expect, it } from 'vitest';
import {
  barToTrack,
  chapters,
  densityPath,
  laneOrder,
  railPath,
  trackIndex,
  yearMarks,
  dateToPosition,
  imageCandidates,
  monthlyDensity,
  positionToDate,
  sortEvents,
  timeRange,
  trackToBar,
} from './timeline';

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
    const events = [{ id: 'b', date: '2021' }, { id: 'a', date: '2020' }];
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
  const dates = ['2020-01-01', '2020-01-02', '2020-01-11'];

  it('maps evenly spaced events onto time', () => {
    expect(trackToBar(0.5, dates)).toBeCloseTo(0.1);
    expect(barToTrack(0.1, dates)).toBeCloseTo(0.5);
    expect(trackToBar(0.75, dates)).toBeCloseTo(0.55);
    expect(barToTrack(0.55, dates)).toBeCloseTo(0.75);
  });

  it('keeps the ends', () => {
    expect(trackToBar(1, dates)).toBe(1);
    expect(barToTrack(0, dates)).toBe(0);
    expect(barToTrack(1, dates)).toBe(1);
  });

  it('handles events sharing a date', () => {
    const same = ['2020-01-01', '2020-01-01', '2020-01-11'];
    expect(barToTrack(0, same)).toBe(0.5);
    expect(trackToBar(0.25, same)).toBe(0);
  });
});

describe('imageCandidates', () => {
  const base = { moments: [], talents: [], highlight: false };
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
});

describe('yearMarks', () => {
  it('marks the first event of each year and keeps a minimum gap', () => {
    expect(yearMarks(['2016', '2017-01', '2017-02', '2018'], 3)).toEqual([
      { year: '2016', x: 0 },
      { year: '2017', x: 3 },
      { year: '2018', x: 6 },
    ]);
  });
});

describe('chapters', () => {
  it('splits the range by year', () => {
    const result = chapters(timeRange(['2020-07-01', '2022-01-01']));
    expect(result.map((c) => c.year)).toEqual([2020, 2021, 2022]);
    expect(result[0]!.from).toBe(0);
    expect(result[1]!.from).toBe(result[0]!.to);
    expect(result[2]!.to).toBe(1);
  });
});

describe('densityPath', () => {
  it('is a closed area inside its box', () => {
    const events = [{ date: '2020-01-01' }, { date: '2020-03-01' }];
    const path = densityPath(events, timeRange(events.map((e) => e.date)));
    expect(path.startsWith('M 0 100 L')).toBe(true);
    expect(path.endsWith('L 1000 100 Z')).toBe(true);
  });
});
