export type Scheme = 'light' | 'dark';

export const SCHEME_KEY = 'holo-timeline:color-scheme';

export const isScheme = (value: unknown): value is Scheme => value === 'light' || value === 'dark';

/** The choice to save after a click on the toggle: null goes back to following the system. */
export function toggled(saved: Scheme | null, system: Scheme): Scheme | null {
  const target = (saved ?? system) === 'dark' ? 'light' : 'dark';
  return target === system ? null : target;
}
