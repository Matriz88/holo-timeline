import { available, filterEvents, isSensitive } from '../lib/filters';
import {
  barPoints,
  barToTrack,
  densityLayers,
  densityPath,
  isNear,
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
const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => [
  ...root.querySelectorAll<T>(selector),
];

const stage = $('.stage');
const viewport = $('.viewport');
const years = $('.years');
const empty = $('.empty');
const bar = $('.bar');
const playhead = $('.playhead');
const played = $('.played');
const layers = $('.layers');
const skips = $$<HTMLButtonElement>('.skip');
const peek = $('.peek');
const side = $('.sheet-side');
const dialog = $<HTMLDialogElement>('.sheet');
const media = $('.sheet-media');
const filters = $('#filters');
const talent = $<HTMLSelectElement>('select[name="talent"]', filters);
const sensitive = $<HTMLInputElement>('input[name="sensitive"]', filters);

const branches = JSON.parse(document.body.dataset.branches!) as Branch[];
const records = $$<HTMLLIElement>('.event').map((li) => ({
  li,
  id: li.id,
  branch: li.dataset.branch!,
  type: li.dataset.type!,
  talents: li.dataset.talents!.split(' '),
  highlight: li.dataset.highlight !== undefined,
  sensitive: li.dataset.sensitive !== undefined,
}));
const all = records.map((record) => record.li);
const dateOf = (li: HTMLLIElement) => li.dataset.date!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 700px)');

// Ignores the filters: the year labels on the bar are built ahead for this set, and its scale must match them.
let pool = available(records, false).map((record) => record.li);
let poolDates = pool.map(dateOf);
let poolPoints = barPoints(poolDates);
let shown = pool;
let dates = poolDates;
let points = poolPoints;
let marks = yearMarks(dates, Number(years.dataset.gap));
/** null forces the next render to refresh the readout, even with nothing on screen. */
let current: HTMLLIElement | null | undefined;
let target: number | undefined;

const offset = () => (narrow.matches ? viewport.scrollTop : viewport.scrollLeft);
const maxScroll = () =>
  narrow.matches ? viewport.scrollHeight - viewport.clientHeight : viewport.scrollWidth - viewport.clientWidth;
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
  const index = event ? shown.indexOf(event) : 0;
  shown.forEach((li, i) => li.toggleAttribute('data-far', !isNear(i, index)));
  bar.setAttribute('aria-valuemax', String(last));
  bar.setAttribute('aria-valuenow', String(index));
  bar.setAttribute('aria-valuetext', `${label}, ${title}`);
  for (const button of skips) {
    const there = shown[index + Number(button.dataset.step)];
    button.setAttribute('aria-disabled', String(!there));
  }
}

let frame = 0;
const schedule = () => {
  frame ||= requestAnimationFrame(() => {
    frame = 0;
    render();
  });
};
viewport.addEventListener('scroll', schedule, { passive: true });
const resized = new ResizeObserver(schedule);
resized.observe(viewport);
resized.observe(bar);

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
for (const button of skips) {
  button.addEventListener('click', () => step(Number(button.dataset.step)));
}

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

// Older browsers lack scrollend, so a gesture also cancels the pending arrow target.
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
// Read once: asking after a DOM change forces an extra style pass on every move.
let peekWidth = 0;

function showPeek(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || shown.length === 0) return;
  const box = bar.getBoundingClientRect();
  const x = Math.min(box.width, Math.max(0, e.clientX - box.left));
  const li = shown[Math.round(barToTrack(x / box.width, points) * (shown.length - 1))]!;
  peek.hidden = false;
  if (li !== peeked) {
    peeked = li;
    const thumb = $('.frame', li).cloneNode(true) as HTMLElement;
    for (const img of $$('img', thumb)) img.setAttribute('loading', 'eager');
    $('.peek-media').replaceChildren(thumb);
    watchImages(peek);
    $('.peek-date').textContent = li.dataset.label!;
    $('.peek-title').textContent = $('.card-title', li).textContent;
  }
  peekWidth ||= peek.offsetWidth;
  const left = Math.min(box.width - peekWidth, Math.max(0, x - peekWidth / 2));
  peek.style.transform = `translateX(${left}px)`;
}

const hidePeek = () => (peek.hidden = true);

bar.addEventListener('pointermove', (e) => {
  if (bar.hasPointerCapture(e.pointerId)) seek(e.clientX);
  showPeek(e);
});
bar.addEventListener('pointerleave', hidePeek);

addEventListener('keydown', (e) => {
  if (filters.matches(':popover-open') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target instanceof HTMLSelectElement) return;
  if (dialog.open) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    return browse(e.key === 'ArrowLeft' ? -1 : 1);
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

function showCount() {
  $('.filters-count').textContent = filters.dataset
    .count!.replace('{shown}', String(shown.length))
    .replace('{total}', String(pool.length));
}

function applyFilters(fromStart = false) {
  const checked = (name: string) =>
    new Set($$<HTMLInputElement>(`input[name="${name}"]:checked`, filters).map((i) => i.value));
  const byBranch = checked('branch');
  const byType = checked('type');
  const highlightsOnly = checked('highlight').size > 0;
  const anchor = current;

  const result = filterEvents(records, {
    branches: byBranch,
    types: byType,
    talent: talent.value,
    highlightsOnly,
    sensitive: sensitive.checked,
  });
  pool = result.pool.map((record) => record.li);
  poolDates = pool.map(dateOf);
  poolPoints = barPoints(poolDates);
  shown = result.shown.map((record) => record.li);
  const visibleItems = new Set(shown);
  for (const li of all) li.hidden = !visibleItems.has(li);
  for (const row of $$('[data-scale]')) row.hidden = (row.dataset.scale === 'sensitive') !== sensitive.checked;
  dates = shown.map(dateOf);
  points = shown.map((li) => poolPoints[pool.indexOf(li)]!);
  shown.forEach((li, i) => {
    li.style.setProperty('--i', String(i));
    li.classList.toggle('up', i % 2 === 0);
    li.classList.toggle('down', i % 2 === 1);
  });

  const active = byBranch.size + byType.size + (talent.value ? 1 : 0) + (highlightsOnly ? 1 : 0);
  const lanes = laneOrder(branches).filter((id) => active === 0 || shown.some((li) => li.dataset.branch === id));
  for (const li of shown) li.style.setProperty('--lane', String(lanes.indexOf(li.dataset.branch!)));

  stage.style.setProperty('--count', String(Math.max(1, shown.length)));
  stage.style.setProperty('--lanes', String(Math.max(1, lanes.length)));
  $<SVGSVGElement>('.rails').setAttribute(
    'viewBox',
    `0 0 ${Math.max(1, shown.length - 1)} ${Math.max(1, lanes.length)}`,
  );
  for (const path of $$<SVGPathElement>('.rails path')) {
    const branch = branches.find((b) => b.id === path.dataset.branch)!;
    const drawn = dates.length > 0 && lanes.includes(branch.id);
    path.setAttribute('d', drawn ? railPath(branch, branches, dates, lanes) : '');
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
  $('.density path').setAttribute('d', densityPath(visible, poolDates));
  for (const { branch, path } of densityLayers(visible, laneOrder(branches), poolDates)) {
    $(`.layers path[data-branch="${branch}"]`).setAttribute('d', path);
  }
  for (const name of $$('.rail-name')) {
    const branch = branches.find((b) => b.id === name.dataset.branch)!;
    name.hidden = dates.length === 0 || !lanes.includes(branch.id);
    const { from, to } = railSpan(branch, dates);
    name.style.setProperty('--x', String(from));
    name.style.setProperty('--to', String(to));
    name.style.setProperty('--lane', String(lanes.indexOf(branch.id)));
  }
  peeked = undefined;
  hidePeek();

  const badge = $('.filters-on');
  badge.hidden = active === 0;
  badge.textContent = String(active);
  showCount();
  empty.hidden = shown.length > 0;
  $('.no-matches', empty).hidden = result.withheld > 0;
  $('.only-sensitive', empty).hidden = result.withheld === 0;

  const from = fromStart ? '' : (anchor?.dataset.date ?? '');
  const next = shown.findIndex((li) => li.dataset.date! >= from);
  current?.classList.remove('is-current');
  current = null;
  goTo(next === -1 ? shown.length - 1 : next, false);
  schedule();
}

const talentInUrl = () => new URLSearchParams(location.search).get('talent') ?? '';

function saveTalent() {
  const url = new URL(location.href);
  if (talent.value) url.searchParams.set('talent', talent.value);
  else url.searchParams.delete('talent');
  history.replaceState(history.state, '', url);
}

function restoreTalent() {
  const before = talent.value;
  talent.value = talentInUrl();
  if (talent.selectedIndex === -1) talent.value = '';
  if (talent.value !== before) applyFilters(true);
}

function showSensitive() {
  sensitive.checked = true;
  applyFilters();
}

const linked = () => decodeURIComponent(location.hash.slice(1));

function reveal() {
  if (!sensitive.checked && isSensitive(records, linked())) showSensitive();
}

filters.addEventListener('change', (e) => {
  if (e.target === talent) saveTalent();
  applyFilters(e.target === talent);
});
for (const button of $$('[data-reset]')) {
  button.addEventListener('click', () => {
    // Sensitive events are opt-in, so even "Show all" leaves that choice to the visitor.
    for (const input of $$<HTMLInputElement>('input:checked', filters)) {
      if (input !== sensitive) input.checked = false;
    }
    talent.value = '';
    saveTalent();
    applyFilters();
  });
}
$('[data-reveal]').addEventListener('click', showSensitive);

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
  poster.className =
    'relative rounded-none border-0 bg-shade p-0 before:absolute before:bottom-[calc(1rem+18px)] before:left-[calc(1rem+21px)] before:z-1 before:h-5 before:w-[18px] before:bg-white before:[clip-path:polygon(0_0,100%_50%,0_100%)] after:absolute after:bottom-4 after:left-4 after:size-14 after:rounded-full after:bg-live';
  poster.setAttribute('aria-label', dialog.dataset.playLabel!);
  const img = document.createElement('img');
  img.alt = '';
  img.className = 'size-full object-cover';
  img.dataset.kind = 'thumbnail';
  img.dataset.fallbacks = JSON.stringify([{ src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, kind: 'thumbnail' }]);
  img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  poster.append(img);
  poster.addEventListener('click', () => loadVideo(id));
  media.replaceChildren(poster);
  watchImages(media);
  markPlaying(id);
}

function fill(li: HTMLLIElement) {
  dialog.style.setProperty('--branch', li.style.getPropertyValue('--branch'));
  dialog.toggleAttribute('data-farewell', li.hasAttribute('data-farewell'));
  $('.sheet-date').textContent = li.dataset.label!;
  $('#sheet-title').textContent = $('.card-title', li).textContent;

  const details = $('.details', li).cloneNode(true) as HTMLElement;
  const days = $('.moments', details)?.closest('section');
  side.replaceChildren(...(days ? [days] : []));
  dialog.classList.toggle('has-list', Boolean(days));
  $('.sheet-body').replaceChildren(...details.childNodes);
  for (const link of $$('a[data-video]', side)) link.textContent = dialog.dataset.showLabel!;
  for (const link of $$('a[data-video]', $('.sheet-body'))) link.closest('p')!.remove();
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
    for (const img of $$('img', frame)) img.setAttribute('loading', 'eager');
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
  const li = all.find((e) => e.id === linked());
  if (li) {
    if (dialog.open && opened === li) return;
    const open = () => {
      fill(li);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTo({ top: 0 });
    };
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
  const index = shown.findIndex((li) => li.id === linked());
  if (index === -1) return;
  goTo(index, false);
  // Now, so that the card is drawn before the dialog expands from it.
  render();
}

// popstate also covers an address edited by hand; listening to hashchange too would run twice.
addEventListener('popstate', () => {
  pushed = false;
  restoreTalent();
  reveal();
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
    const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    if (!inside) close();
    return;
  }
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[data-video]');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  showCover(link.dataset.video!);
  dialog.scrollTo({ top: 0 });
});
dialog.addEventListener('close', () => {
  media.replaceChildren();
  if (location.hash.slice(1) === opened?.id) {
    history.replaceState(null, '', location.pathname + location.search);
  }
});

reduced.addEventListener('change', schedule);

addEventListener('site:language', () => {
  current?.classList.remove('is-current');
  current = null;
  peeked = undefined;
  hidePeek();
  showCount();
  render();
  if (dialog.open && opened) fill(opened);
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
showCount();
restoreTalent();
reveal();
