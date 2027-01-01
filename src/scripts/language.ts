import { formatDate, splitSlots } from '../i18n/format';
import { DEFAULT_LOCALE, isLocale, LANG_KEY, type Locale } from '../i18n/locales';

interface Dictionary {
  ui: Record<string, string>;
  events: Record<string, { title: string; summary: string; moments: string[] }>;
  names: Record<string, string>;
}

const root = document.documentElement;
const select = document.querySelector<HTMLSelectElement>('select.language')!;
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const all = (selector: string, parent: ParentNode = document) => [...parent.querySelectorAll<HTMLElement>(selector)];
let requested: Locale = DEFAULT_LOCALE;

function apply(lang: Locale, { ui, events, names }: Dictionary) {
  root.lang = lang;
  for (const el of all('[data-i18n]')) {
    el.textContent = ui[el.dataset.i18n!]!.replace('{n}', el.dataset.n ?? '');
  }
  for (const el of all('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr!.split(';')) {
      const [attribute, key] = pair.split(':') as [string, string];
      el.setAttribute(attribute, ui[key]!);
    }
  }
  for (const el of all('[data-i18n-rich]')) {
    const slots = new Map(all('[data-slot]', el).map((slot) => [slot.dataset.slot!, slot]));
    const parts = splitSlots(ui[el.dataset.i18nRich!]!);
    el.replaceChildren(...parts.map((part, i) => (i % 2 ? slots.get(part)! : part)));
  }
  for (const el of all('[data-talent]')) el.textContent = names[el.dataset.talent!]!;
  for (const time of all('time[datetime]')) {
    time.textContent = formatDate(time.getAttribute('datetime')!, lang);
  }
  for (const li of all('.event')) {
    const { title, summary, moments } = events[li.id]!;
    li.dataset.label = formatDate(li.dataset.date!, lang);
    for (const el of all('.card-title, .frame-label', li)) el.textContent = title;
    li.querySelector('.summary')!.textContent = summary;
    all('.moment-title', li).forEach((el, i) => (el.textContent = moments[i]!));
  }
  dispatchEvent(new Event('site:language'));
}

async function show(lang: Locale) {
  const previous = requested;
  requested = lang;
  select.value = lang;
  try {
    const response = await fetch(`${base}i18n/${lang}.json`);
    if (!response.ok) throw new Error(`${response.status} for ${response.url}`);
    const dictionary = (await response.json()) as Dictionary;
    if (requested === lang) apply(lang, dictionary);
  } catch (error) {
    console.error(error);
    if (requested === lang) select.value = requested = previous;
  } finally {
    if (requested === lang || requested === previous) root.classList.remove('translating');
  }
}

function saved(): Locale {
  try {
    const value = localStorage.getItem(LANG_KEY);
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

select.addEventListener('change', () => {
  const lang = isLocale(select.value) ? select.value : DEFAULT_LOCALE;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // With storage blocked the choice lasts until the page is closed.
  }
  void show(lang);
});

addEventListener('storage', (e) => {
  if ((e.key === LANG_KEY || e.key === null) && saved() !== requested) void show(saved());
});

select.value = DEFAULT_LOCALE;
if (saved() !== DEFAULT_LOCALE) void show(saved());
