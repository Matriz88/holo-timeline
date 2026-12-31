import {
  barPoints,
  barToTrack,
  densityLayers,
  densityPath,
  laneOrder,
  railPath,
  railSpan,
  trackToBar,
  yearMarks,
  yearPosition,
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
const startButton = $<HTMLButtonElement>('.play-start');
const played = $('.played');
const layers = $<SVGSVGElement>('.layers');
const peek = $('.peek');
const side = $('.sheet-side');
const dialog = $<HTMLDialogElement>('.sheet');
const media = $('.sheet-media');
const filters = $('#filters');

const branches = JSON.parse(document.body.dataset.branches!) as Branch[];
const all = $$<HTMLLIElement>('.event');
const allDates = all.map((li) => li.dataset.date!);
const allPoints = barPoints(allDates);
const pointsOf = (list: HTMLLIElement[]) => list.map((li) => allPoints[all.indexOf(li)]!);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 700px)');

let shown = all;
let dates = allDates;
let points = allPoints;
let marks = yearMarks(allDates, Number(years.dataset.gap));
/** null forces the next render to refresh the readout, even with nothing on screen. */
let current: HTMLLIElement | null | undefined;
let target: number | undefined;

const offset = () => (narrow.matches ? viewport.scrollTop : viewport.scrollLeft);
const maxScroll = () =>
  narrow.matches
    ? viewport.scrollHeight - viewport.clientHeight
    : viewport.scrollWidth - viewport.clientWidth;
const progress = () => (maxScroll() > 0 ? offset() / maxScroll() : 0);
const scrollAlong = (to: number, behavior: ScrollBehavior = 'instant') =>
  viewport.scrollTo({ [narrow.matches ? 'top' : 'left']: to, behavior });
const currentIndex = () => Math.round(progress() * Math.max(0, shown.length - 1));

function render() {
  const k = reduced.matches ? 1 : 0.55;
  years.style.setProperty('--k', String(k));
  const last = Math.max(0, shown.length - 1);
  const step = last > 0 ? maxScroll() / last : 0;
  const shift = -yearPosition(progress() * last, marks) * step * k;
  years.style.transform = `translate${narrow.matches ? 'Y' : 'X'}(${shift}px)`;
  const at = trackToBar(progress(), points);
  const width = bar.clientWidth;
  playhead.style.transform = `translateX(${at * width}px)`;
  played.style.transform = `translateX(${(at - 1) * width}px)`;
  layers.style.transform = `translateX(${(1 - at) * width}px)`;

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
  scrollAlong(left, smooth && !reduced.matches ? 'smooth' : 'instant');
}
viewport.addEventListener('scrollend', () => (target = undefined));
narrow.addEventListener('change', () => {
  const index = current ? shown.indexOf(current) : -1;
  if (index !== -1) goTo(index, false);
  schedule();
});

const step = (by: number) => goTo((target ?? currentIndex()) + by);

stage.addEventListener(
  'wheel',
  (e) => {
    if (narrow.matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    target = undefined;
    viewport.scrollLeft += e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 32 : e.deltaY;
  },
  { passive: false },
);

// scrollend is not everywhere: a gesture also cancels the pending arrow target.
viewport.addEventListener('pointerdown', () => (target = undefined));

function seek(clientX: number) {
  const box = bar.getBoundingClientRect();
  const position = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
  target = undefined;
  scrollAlong(barToTrack(position, points) * maxScroll());
}
bar.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  bar.setPointerCapture(e.pointerId);
  seek(e.clientX);
});

let peeked: HTMLLIElement | undefined;

function showPeek(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || shown.length === 0) return;
  const box = bar.getBoundingClientRect();
  const x = Math.min(box.width, Math.max(0, e.clientX - box.left));
  const li = shown[Math.round(barToTrack(x / box.width, points) * (shown.length - 1))]!;
  peek.hidden = false;
  if (li !== peeked) {
    peeked = li;
    const thumb = $('.frame', li).cloneNode(true) as HTMLElement;
    $<HTMLImageElement>('img', thumb)?.setAttribute('loading', 'eager');
    $('.peek-media').replaceChildren(thumb);
    watchImages(peek);
    $('.peek-date').textContent = li.dataset.label!;
    $('.peek-title').textContent = $('.card-title', li).textContent;
  }
  const left = Math.min(box.width - peek.offsetWidth, Math.max(0, x - peek.offsetWidth / 2));
  peek.style.transform = `translateX(${left}px)`;
}

const hidePeek = () => (peek.hidden = true);

bar.addEventListener('pointermove', (e) => {
  if (bar.hasPointerCapture(e.pointerId)) seek(e.clientX);
  showPeek(e);
});
bar.addEventListener('pointerleave', hidePeek);

const SECONDS_PER_EVENT = 1.8;
let playing = 0;

function setPlaying(on: boolean) {
  cancelAnimationFrame(playing);
  playing = 0;
  target = undefined;
  playButton.setAttribute('aria-pressed', String(on));
  $('.play-label').textContent = on ? playButton.dataset.pause! : playButton.dataset.play!;
  if (!on || reduced.matches || shown.length < 2) return;

  if (progress() > 0.999) scrollAlong(0);
  let position = offset();
  let last = performance.now();
  const tick = (now: number) => {
    const speed = maxScroll() / (shown.length - 1) / SECONDS_PER_EVENT;
    position += (speed * Math.max(0, now - last)) / 1000;
    last = now;
    scrollAlong(position);
    if (position >= maxScroll()) return setPlaying(false);
    playing = requestAnimationFrame(tick);
  };
  playing = requestAnimationFrame(tick);
}

const isPlaying = () => playButton.getAttribute('aria-pressed') === 'true';
playButton.addEventListener('click', () => setPlaying(!isPlaying()));
startButton.addEventListener('click', () => setPlaying(true));

for (const type of ['pointerdown', 'wheel', 'keydown']) {
  addEventListener(
    type,
    (e) => {
      if (!isPlaying() || (e.target as Element).closest?.('.play, .play-start')) return;
      if (e instanceof KeyboardEvent && e.code === 'Space') return;
      setPlaying(false);
    },
    { capture: true, passive: true },
  );
}

addEventListener('keydown', (e) => {
  if (filters.matches(':popover-open') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (dialog.open) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    return browse(e.key === 'ArrowLeft' ? -1 : 1);
  }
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
  const vertical: Record<string, string> = { ArrowUp: 'ArrowRight', ArrowDown: 'ArrowLeft' };
  const move = moves[(e.target === bar && vertical[e.key]) || e.key];
  if (!move) return;
  e.preventDefault();
  move();
});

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
  points = pointsOf(shown);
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
  marks = yearMarks(dates, Number(years.dataset.gap));
  years.replaceChildren(
    ...marks.map(({ year, x }) => {
      const span = document.createElement('span');
      span.textContent = year;
      span.style.setProperty('--x', String(x));
      return span;
    }),
  );
  const visible = shown.map((li) => ({ date: li.dataset.date!, branch: li.dataset.branch! }));
  $('.density path').setAttribute('d', densityPath(visible, allDates));
  for (const { branch, path } of densityLayers(visible, laneOrder(branches), allDates)) {
    $(`.layers path[data-branch="${branch}"]`).setAttribute('d', path);
  }
  for (const name of $$('.rail-name')) {
    const branch = branches.find((b) => b.id === name.dataset.branch)!;
    name.hidden = dates.length === 0;
    const { from, to } = railSpan(branch, dates);
    name.style.setProperty('--x', String(from));
    name.style.setProperty('--to', String(to));
    name.classList.toggle('off', byBranch.size > 0 && !byBranch.has(branch.id));
  }
  peeked = undefined;
  hidePeek();

  const active = byBranch.size + byType.size;
  const badge = $('.filters-on');
  badge.hidden = active === 0;
  badge.textContent = String(active);
  $('.filters-count').textContent = filters.dataset
    .count!.replace('{shown}', String(shown.length))
    .replace('{total}', String(all.length));
  empty.hidden = shown.length > 0;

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

let opened: HTMLLIElement | undefined;
let pushed = false;

function loadVideo(id: string) {
  const iframe = document.createElement('iframe');
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.title = $('#sheet-title').textContent!;
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  media.replaceChildren(iframe);
  markPlaying(id);
}

function markPlaying(id: string | undefined) {
  for (const link of $$<HTMLAnchorElement>('a[data-video]', side)) {
    link.closest('li')!.toggleAttribute('data-playing', link.dataset.video === id);
  }
}

function showCover(id: string) {
  const poster = document.createElement('button');
  poster.type = 'button';
  poster.className = 'poster';
  poster.setAttribute('aria-label', dialog.dataset.playLabel!);
  const img = document.createElement('img');
  img.alt = '';
  img.dataset.kind = 'thumbnail';
  img.dataset.fallbacks = JSON.stringify([
    { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, kind: 'thumbnail' },
  ]);
  img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  poster.append(img);
  poster.addEventListener('click', () => loadVideo(id));
  media.replaceChildren(poster);
  watchImages(media);
  markPlaying(id);
}

function fill(li: HTMLLIElement) {
  dialog.style.setProperty('--branch', li.style.getPropertyValue('--branch'));
  dialog.dataset.type = li.dataset.type!;
  $('.sheet-date').textContent = li.dataset.label!;
  $('#sheet-title').textContent = $('.card-title', li).textContent;

  const details = $('.details', li).cloneNode(true) as HTMLElement;
  const days = $('.moments', details)?.closest('section');
  side.replaceChildren(...(days ? [days] : []));
  dialog.classList.toggle('has-list', Boolean(days));
  $('.sheet-body').replaceChildren(...details.childNodes);
  for (const link of $$('a[data-video]', side)) link.textContent = dialog.dataset.showLabel!;
  for (const link of $$('a[data-video]', $('.sheet-body'))) link.textContent = dialog.dataset.playLabel!;
  markPlaying(li.dataset.video);

  const index = shown.indexOf(li);
  for (const button of $$('[data-browse]', dialog)) {
    const there = index !== -1 && shown[index + Number(button.dataset.browse)];
    button.setAttribute('aria-disabled', String(!there));
  }

  const video = li.dataset.video;
  if (video) {
    showCover(video);
  } else {
    const frame = $('.frame', li).cloneNode(true) as HTMLElement;
    $<HTMLImageElement>('img', frame)?.setAttribute('loading', 'eager');
    media.replaceChildren(frame);
    watchImages(media);
  }
  watchImages(side);
  watchImages($('.sheet-body'));
}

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

function browse(by: number) {
  const index = shown.indexOf(opened!);
  const li = index === -1 ? undefined : shown[index + by];
  if (!li) return;
  opened = li;
  history.replaceState(null, '', `#${li.id}`);
  fill(li);
  goTo(index + by, false);
  dialog.scrollTo({ top: 0 });
}
for (const button of $$('[data-browse]', dialog)) {
  button.addEventListener('click', () => browse(Number(button.dataset.browse)));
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
  if (side.contains(link)) showCover(link.dataset.video!);
  else loadVideo(link.dataset.video!);
  dialog.scrollTo({ top: 0 });
});
dialog.addEventListener('close', () => {
  media.replaceChildren();
  if (location.hash.slice(1) === opened?.id) {
    history.replaceState(null, '', location.pathname + location.search);
  }
});

playButton.hidden = startButton.hidden = reduced.matches;
reduced.addEventListener('change', () => {
  setPlaying(false);
  playButton.hidden = startButton.hidden = reduced.matches;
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
