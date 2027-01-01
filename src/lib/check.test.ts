import { describe, expect, it } from 'vitest';
import { findDataErrors, type CheckInput } from './check';

const event = { id: 'e', date: '2022-01-01', branch: 'jp', talents: ['sora'], moments: [] };
const file = 'src/content/events/2022.yaml';

const input = (over: Partial<CheckInput> = {}): CheckInput => ({
  years: [{ file, year: 2022, events: [event] }],
  talents: [{ id: 'sora', branch: 'jp' }],
  branches: [{ id: 'jp' }],
  faces: [],
  ...over,
});

const withEvent = (change: object) => input({ years: [{ file, year: 2022, events: [{ ...event, ...change }] }] });

describe('findDataErrors', () => {
  it('accepts consistent data', () => {
    expect(findDataErrors(input())).toEqual([]);
  });

  it('names the file and event of an unknown talent', () => {
    expect(findDataErrors(withEvent({ talents: ['nobody'] }))).toEqual([`${file}: event "e": unknown talent "nobody"`]);
  });

  it('checks talents inside moments', () => {
    expect(findDataErrors(withEvent({ moments: [{ talents: ['nobody'] }] }))[0]).toContain('moment 1');
  });

  it('checks branches and mergesInto', () => {
    expect(findDataErrors(withEvent({ branch: 'xx' }))[0]).toContain('unknown branch "xx"');
    expect(findDataErrors(input({ branches: [{ id: 'jp', mergesInto: 'xx' }] }))[0]).toContain('merges into');
    expect(findDataErrors(input({ talents: [{ id: 'sora', branch: 'xx' }] }))[0]).toContain('talent "sora"');
  });

  it('rejects an event dated after its branch ended', () => {
    const branches = [{ id: 'jp', end: '2022-01-01' }];
    expect(findDataErrors(input({ branches }))).toEqual([]);
    expect(findDataErrors(input({ branches: [{ id: 'jp', end: '2021-12-31' }] }))[0]).toContain('ended on 2021-12-31');
  });

  it('asks for the face of every artwork, and of known talents only', () => {
    const talents = [{ id: 'sora', branch: 'jp', image: 'https://hololivepro.com/sora.png' }];
    expect(findDataErrors(input({ talents }))[0]).toContain('no face');
    expect(findDataErrors(input({ talents, faces: ['sora'] }))).toEqual([]);
    expect(findDataErrors(input({ faces: ['nobody'] }))[0]).toContain('unknown talent "nobody"');
  });

  it('rejects ids repeated across files', () => {
    const years = [
      { file, year: 2022, events: [event] },
      { file: 'src/content/events/2023.yaml', year: 2023, events: [{ ...event, date: '2023' }] },
    ];
    expect(findDataErrors(input({ years }))[0]).toContain('duplicate id');
  });

  it('rejects a date outside the year of the file', () => {
    expect(findDataErrors(withEvent({ date: '2021-12-31' }))[0]).toContain('outside year 2022');
  });

  it('rejects a year that does not match the file name', () => {
    expect(findDataErrors(input({ years: [{ file, year: 2023, events: [] }] }))[0]).toContain('does not match');
  });
});
