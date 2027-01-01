import { isScheme, SCHEME_KEY, toggled, type Scheme } from '../lib/theme';

const scheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!;
const themeColors = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
const system = matchMedia('(prefers-color-scheme: dark)');

const chosen = () => (isScheme(scheme.content) ? scheme.content : null);

function apply(choice: Scheme | null) {
  scheme.content = choice ?? 'light dark';
  for (const color of themeColors) {
    const own = color.dataset.scheme;
    if (choice) color.media = own === choice ? 'all' : 'not all';
    else color.media = `(prefers-color-scheme: ${own})`;
  }
}

function save(choice: Scheme | null) {
  try {
    if (choice) localStorage.setItem(SCHEME_KEY, choice);
    else localStorage.removeItem(SCHEME_KEY);
  } catch {
    // With storage blocked the choice lasts until the page is closed.
  }
}

document.querySelector('.theme-toggle')!.addEventListener('click', () => {
  const choice = toggled(chosen(), system.matches ? 'dark' : 'light');
  apply(choice);
  save(choice);
});

addEventListener('storage', (e) => {
  if (e.key === SCHEME_KEY || e.key === null) apply(isScheme(e.newValue) ? e.newValue : null);
});

apply(chosen());
