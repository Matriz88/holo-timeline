import { describe, expect, it } from 'vitest';
import branchesYaml from '../data/branches.yaml?raw';
import css from '../styles/global.css?raw';
import { toggled } from './theme';

describe('toggled', () => {
  it('saves the scheme opposite to the system', () => {
    expect(toggled(null, 'light')).toBe('dark');
    expect(toggled(null, 'dark')).toBe('light');
  });

  it('follows the system again when the target matches it', () => {
    expect(toggled('dark', 'light')).toBeNull();
    expect(toggled('light', 'dark')).toBeNull();
  });

  it('always leaves the scheme on screen, even after the system caught up with the choice', () => {
    expect(toggled('dark', 'dark')).toBe('light');
    expect(toggled('light', 'light')).toBe('dark');
  });
});

type Rgb = [number, number, number];

const rgb = (hex: string): Rgb => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  return [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
};

const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const mix = (a: Rgb, b: Rgb, share: number) => a.map((v, i) => v * share + b[i]! * (1 - share)) as Rgb;

const pair = (token: string) => {
  const [, light, dark] = css.match(new RegExp(`--color-${token}: light-dark\\((#\\w+), (#\\w+)\\)`))!;
  return { light: rgb(light!), dark: rgb(dark!) };
};

const bg = pair('page');
const paper = pair('paper');
const ink = pair('ink');
const shade = rgb(css.match(/--color-shade: (#\w+)/)![1]!);
const white: Rgb = [255, 255, 255];

const branches = branchesYaml
  .split(/^(?=[\w-]+:)/m)
  .filter((block) => /^[\w-]+:/.test(block))
  .map((block) => {
    const light = block.match(/ color: "(#\w+)"/)![1]!;
    const dark = block.match(/ colorDark: "(#\w+)"/)?.[1] ?? light;
    return { id: block.slice(0, block.indexOf(':')), light: rgb(light), dark: rgb(dark) };
  });

describe('contrast', () => {
  it.each(['light', 'dark'] as const)('keeps text readable in the %s scheme', (scheme) => {
    for (const surface of [bg[scheme], paper[scheme]]) {
      expect(contrast(ink[scheme], surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(mix(ink[scheme], bg[scheme], 0.68), surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(branches)('keeps $id visible on dark surfaces', ({ dark }) => {
    expect(contrast(dark, bg.dark)).toBeGreaterThanOrEqual(3);
    expect(contrast(dark, paper.dark)).toBeGreaterThanOrEqual(3);
  });

  it.each(branches)('keeps white text readable on $id', ({ light, dark }) => {
    expect(contrast(white, mix(light, shade, 0.68))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(white, mix(dark, shade, 0.68))).toBeGreaterThanOrEqual(4.5);
  });
});
