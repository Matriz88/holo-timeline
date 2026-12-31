/** DOM only: scrolling, playhead, keyboard, play, filters and the event sheet. */
import {
  barToTrack,
  dateToPosition,
  densityPath,
  railPath,
  timeRange,
  trackToBar,
  yearMarks,
  type Branch,
} from '../lib/timeline';
import { watchImages } from './images';

const $ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  [...root.querySelectorAll<T>(selector)];

const stage = $('.stage');
const viewport = $('.viewport');
const years = $('.years');
const empty = $('.empty');
const bar = $('.bar');
const playhead = $('.playhead');
const playButton = $<HTMLButtonElement>('.play');
const dialog = $<HTMLDialogElement>('.sheet');
const media = $('.sheet-media');
const filters = $('#filters');

const branches = JSON.parse(document.body.dataset.branches!) as Branch[];
const all = $$<HTMLLIElement>('.event');
const range = timeRange(all.map((li) => li.dataset.date!));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

let shown = all;
let dates = shown.map((li) => li.dataset.date!);
/** null forces the next render to refresh the readout, even with nothing on screen. */
let current: HTMLLIElement | null | undefined;
/** Where the last arrow press is heading, while the smooth scroll catches up. */
let target: number | undefined;

/* ---------- position ---------- */

const maxScroll = () => viewport.scrollWidth - viewport.clientWidth;
const progress = () => (maxScroll() > 0 ? viewport.scrollLeft / maxScroll() : 0);
const currentIndex = () => Math.round(progress() * Math.max(0, shown.length - 1));

/** The visible dates cover only part of the bar when filters are on. */
const fullBar = (date: string) => dateToPosition(date, range);

function barPosition(): number {
  if (shown.length === 0) return 0;
  if (shown.length === 1) return fullBar(dates[0]!);
  const from = fullBar(dates[0]!);
  const to = fullBar(dates.at(-1)!);
  return from + trackToBar(progress(), dates) * (to - from);
}

function trackPosition(position: number): number {
  if (shown.length < 2) return 0;
  const from = fullBar(dates[0]!);
  const to = fullBar(dates.at(-1)!);
  return to === from ? 0 : barToTrack((position - from) / (to - from), dates);
}

function render() {
  const k = reduced.matches ? 1 : 0.55;
  years.style.setProperty('--k', String(k));
  years.style.transform = `translateX(${-viewport.scrollLeft * k}px)`;
  playhead.style.transform = `translateX(${barPosition() * bar.clientWidth}px)`;

  const event = shown[currentIndex()];
  if (event === current) return;
  current?.classList.remove('is-current');
  event?.classList.add('is-current');
  current = event;
  const label = event?.dataset.label ?? '';
  const title = event ? $('.card-title', event).textContent! : '';
  $('.readout-date').textContent = label;
  $('.readout-title').textContent = title;
  bar.setAttribute('aria-valuenow', String(event ? shown.indexOf(event) : 0));
  bar.setAttribute('aria-valuetext', `${label}, ${title}`);
}

let frame = 0;
const schedule = () => {
  frame ||= requestAnimationFrame(() => {
    frame = 0;
    render();
  });
};
viewport.addEventListener('scroll', schedule, { passive: true });
new ResizeObserver(schedule).observe(viewport);

function goTo(index: number, smooth = true) {
  const clamped = Math.min(shown.length - 1, Math.max(0, index));
  const left = shown.length > 1 ? (clamped / (shown.length - 1)) * maxScroll() : 0;
  target = smooth ? clamped : undefined;
  viewport.scrollTo({ left, behavior: smooth && !reduced.matches ? 'smooth' : 'instant' });
}
viewport.addEventListener('scrollend', () => (target = undefined));

const step = (by: number) => goTo((target ?? currentIndex()) + by);

// A mouse wheel only scrolls vertically: send it along the track.
stage.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    target = undefined;
    viewport.scrollLeft += e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 32 : e.deltaY;
  },
  { passive: false },
);

// scrollend is not everywhere: a gesture also cancels the pending arrow target.
viewport.addEventListener('pointerdown', () => (target = undefined));

/* ---------- bar ---------- */

function seek(clientX: number) {
  const box = bar.getBoundingClientRect();
  const position = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
  target = undefined;
  viewport.scrollTo({ left: trackPosition(position) * maxScroll(), behavior: 'instant' });
}
bar.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  bar.setPointerCapture(e.pointerId);
  seek(e.clientX);
});
bar.addEventListener('pointermove', (e) => {
  if (bar.hasPointerCapture(e.pointerId)) seek(e.clientX);
});

/* ---------- play ---------- */

const SECONDS_PER_EVENT = 1.8;
let playing = 0;

function setPlaying(on: boolean) {
  cancelAnimationFrame(playing);
  playing = 0;
  target = undefined;
  playButton.setAttribute('aria-pressed', String(on));
  $('.play-label').textContent = on ? playButton.dataset.pause! : playButton.dataset.play!;
  if (!on || reduced.matches || shown.length < 2) return;

  if (progress() > 0.999) viewport.scrollLeft = 0;
  let position = viewport.scrollLeft;
  let last = performance.now();
  const tick = (now: number) => {
    const speed = maxScroll() / (shown.length - 1) / SECONDS_PER_EVENT;
    position += (speed * Math.max(0, now - last)) / 1000;
    last = now;
    viewport.scrollLeft = position;
    if (position >= maxScroll()) return setPlaying(false);
    playing = requestAnimationFrame(tick);
  };
  playing = requestAnimationFrame(tick);
}

const isPlaying = () => playButton.getAttribute('aria-pressed') === 'true';
playButton.addEventListener('click', () => setPlaying(!isPlaying()));

// Any gesture of the visitor stops the story.
for (const type of ['pointerdown', 'wheel', 'keydown']) {
  addEventListener(
    type,
    (e) => {
      if (!isPlaying() || (e.target as Element).closest?.('.play')) return;
      if (e instanceof KeyboardEvent && e.code === 'Space') return;
      setPlaying(false);
    },
    { capture: true, passive: true },
  );
}

/* ---------- keyboard ---------- */

addEventListener('keydown', (e) => {
  if (dialog.open || filters.matches(':popover-open') || e.altKey || e.ctrlKey || e.metaKey) return;
  // Links ignore Space, so it stays play and pause on a focused frame.
  const onControl = (e.target as Element).closest('button, input');

  if (e.code === 'Space') {
    if (onControl || reduced.matches) return;
    e.preventDefault();
    if (!e.repeat) setPlaying(!isPlaying());
    return;
  }

  const moves: Record<string, () => void> = {
    ArrowLeft: () => step(-1),
    ArrowRight: () => step(1),
    Home: () => goTo(0),
    End: () => goTo(shown.length - 1),
  };
  // A focused slider also answers to up and down.
  const vertical: Record<string, string> = { ArrowUp: 'ArrowRight', ArrowDown: 'ArrowLeft' };
  const move = moves[(e.target === bar && vertical[e.key]) || e.key];
  if (!move) return;
  e.preventDefault();
  move();
});

/* ---------- filters ---------- */

function applyFilters() {
  const checked = (name: string) =>
    new Set($$<HTMLInputElement>(`input[name="${name}"]:checked`, filters).map((i) => i.value));
  const byBranch = checked('branch');
  const byType = checked('type');
  const anchor = current;

  shown = all.filter((li) => {
    const match =
      (byBranch.size === 0 || byBranch.has(li.dataset.branch!)) &&
      (byType.size === 0 || byType.has(li.dataset.type!));
    li.hidden = !match;
    return match;
  });
  dates = shown.map((li) => li.dataset.date!);
  shown.forEach((li, i) => {
    li.style.setProperty('--i', String(i));
    li.classList.toggle('up', i % 2 === 0);
    li.classList.toggle('down', i % 2 === 1);
  });

  stage.style.setProperty('--count', String(Math.max(1, shown.length)));
  $<SVGSVGElement>('.rails').setAttribute(
    'viewBox',
    `0 0 ${Math.max(1, shown.length - 1)} ${branches.length}`,
  );
  for (const path of $$<SVGPathElement>('.rails path')) {
    const branch = branches.find((b) => b.id === path.dataset.branch)!;
    path.setAttribute('d', dates.length ? railPath(branch, branches, dates) : '');
    path.classList.toggle('off', byBranch.size > 0 && !byBranch.has(branch.id));
  }
  years.replaceChildren(
    ...yearMarks(dates, Number(years.dataset.gap)).map(({ year, x }) => {
      const span = document.createElement('span');
      span.textContent = year;
      span.style.setProperty('--x', String(x));
      return span;
    }),
  );
  $('.density path').setAttribute('d', densityPath(shown.map((li) => ({ date: li.dataset.date! })), range));

  const active = byBranch.size + byType.size;
  const badge = $('.filters-on');
  badge.hidden = active === 0;
  badge.textContent = String(active);
  $('.filters-count').textContent = filters.dataset
    .count!.replace('{shown}', String(shown.length))
    .replace('{total}', String(all.length));
  empty.hidden = shown.length > 0;

  // Stay as close as possible to the event that was on screen.
  const from = anchor?.dataset.date ?? '';
  const next = shown.findIndex((li) => li.dataset.date! >= from);
  current?.classList.remove('is-current');
  current = null;
  goTo(next === -1 ? shown.length - 1 : next, false);
  schedule();
}

filters.addEventListener('change', applyFilters);
for (const button of $$('[data-reset]')) {
  button.addEventListener('click', () => {
    for (const input of $$<HTMLInputElement>('input:checked', filters)) input.checked = false;
    applyFilters();
  });
}

/* ---------- event sheet ---------- */

let opened: HTMLLIElement | undefined;
/** True when opening added a history entry, so closing can go back. */
let pushed = false;

function loadVideo(id: string) {
  const iframe = document.createElement('iframe');
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.title = $('#sheet-title').textContent!;
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  media.replaceChildren(iframe);
}

function fill(li: HTMLLIElement) {
  dialog.style.setProperty('--branch', li.style.getPropertyValue('--branch'));
  dialog.dataset.type = li.dataset.type!;
  $('.sheet-date').textContent = li.dataset.label!;
  $('#sheet-title').textContent = $('.card-title', li).textContent;

  const details = $('.details', li).cloneNode(true) as HTMLElement;
  $('.sheet-body').replaceChildren(...details.childNodes);

  const video = li.dataset.video;
  if (video) {
    const poster = document.createElement('button');
    poster.type = 'button';
    poster.className = 'poster';
    poster.setAttribute('aria-label', dialog.dataset.playLabel!);
    const img = document.createElement('img');
    img.alt = '';
    img.dataset.kind = 'thumbnail';
    img.dataset.fallbacks = JSON.stringify([
      { src: `https://i.ytimg.com/vi/${video}/hqdefault.jpg`, kind: 'thumbnail' },
    ]);
    img.src = `https://i.ytimg.com/vi/${video}/maxresdefault.jpg`;
    poster.append(img);
    poster.addEventListener('click', () => loadVideo(video));
    media.replaceChildren(poster);
  } else {
    const frame = $('.frame', li).cloneNode(true) as HTMLElement;
    $<HTMLImageElement>('img', frame)?.setAttribute('loading', 'eager');
    media.replaceChildren(frame);
  }
  watchImages(dialog);
}

/** The frame grows into the sheet where the browser can do it; otherwise CSS fades it in. */
function morph(li: HTMLLIElement | undefined, opening: boolean, update: () => void) {
  const card = li && !li.hidden ? $('.frame', li) : undefined;
  if (!card || reduced.matches || !document.startViewTransition) return update();

  const name = (on: HTMLElement) => (on.style.viewTransitionName = 'sheet');
  const clear = () => {
    card.style.viewTransitionName = '';
    dialog.style.viewTransitionName = '';
    document.documentElement.classList.remove('morphing');
  };
  document.documentElement.classList.add('morphing');
  name(opening ? card : dialog);
  const transition = document.startViewTransition(() => {
    clear();
    document.documentElement.classList.add('morphing');
    update();
    name(opening ? dialog : card);
  });
  void transition.finished.finally(clear);
}

/** Makes the sheet match the address. */
function sync(animate = true) {
  const li = all.find((e) => e.id === decodeURIComponent(location.hash.slice(1)));
  if (li) {
    if (dialog.open && opened === li) return;
    const open = () => {
      fill(li);
      if (!dialog.open) dialog.showModal();
    };
    setPlaying(false);
    opened = li;
    if (animate) morph(li, true, open);
    else open();
  } else if (dialog.open) {
    const from = opened;
    morph(from, false, () => {
      dialog.close();
      media.replaceChildren();
      if (from && !from.hidden) $('.card', from).focus({ preventScroll: true });
    });
  }
}

function close() {
  if (pushed) {
    pushed = false;
    return history.back();
  }
  history.replaceState(null, '', location.pathname + location.search);
  sync();
}

$('.events').addEventListener('click', (e) => {
  const card = (e.target as Element).closest<HTMLAnchorElement>('.card');
  if (!card || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  history.pushState(null, '', card.hash);
  pushed = true;
  sync();
});
/** Puts the linked event in the middle of the stage. */
function center() {
  const index = shown.findIndex((li) => li.id === decodeURIComponent(location.hash.slice(1)));
  if (index !== -1) goTo(index, false);
}

// popstate also covers an address edited by hand; listening to hashchange too would run twice.
addEventListener('popstate', () => {
  pushed = false;
  if (!dialog.open) center();
  sync();
});

$('.sheet-close').addEventListener('click', close);
// Esc and a click outside: close through the address, with the same animation.
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  close();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const box = dialog.getBoundingClientRect();
    const inside =
      e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    if (!inside) close();
    return;
  }
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[data-video]');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  loadVideo(link.dataset.video!);
  dialog.scrollTo({ top: 0 });
});
// The browser can close the sheet on its own, for example on a repeated Esc.
dialog.addEventListener('close', () => {
  media.replaceChildren();
  if (location.hash.slice(1) === opened?.id) {
    history.replaceState(null, '', location.pathname + location.search);
  }
});

/* ---------- start ---------- */

playButton.hidden = reduced.matches;
reduced.addEventListener('change', () => {
  setPlaying(false);
  playButton.hidden = reduced.matches;
  schedule();
});

watchImages(stage);
// After load, so the browser's own jump to the fragment does not override the centering.
addEventListener('load', () => {
  requestAnimationFrame(() => {
    center();
    sync(false);
  });
});
render();
