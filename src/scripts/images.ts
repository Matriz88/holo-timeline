import { hiddenCount, type ImageCandidate } from '../lib/timeline';

function next(img: HTMLImageElement) {
  const [candidate, ...rest] = JSON.parse(img.dataset.fallbacks ?? '[]') as ImageCandidate[];
  if (!candidate) return giveUp(img);
  img.dataset.fallbacks = JSON.stringify(rest);
  img.dataset.kind = candidate.kind;
  img.src = candidate.src;
}

function giveUp(img: HTMLImageElement) {
  const frame = img.parentElement;
  img.remove();
  const group = frame?.querySelector<HTMLTemplateElement>(':scope > template');
  if (!frame || !group) return;
  group.replaceWith(group.content.cloneNode(true));
  watchImages(frame);
}

function drop(img: HTMLImageElement) {
  const column = img.parentElement;
  const row = column?.parentElement;
  const group = row?.parentElement;
  if (!column || !row || !group) return;
  column.remove();
  const left = row.children.length;
  if (left === 0 || group.dataset.whole !== undefined) return group.remove();
  for (const label of group.querySelectorAll<HTMLElement>('[data-size]')) {
    const count = hiddenCount(Number(group.dataset.total), left, Number(label.dataset.size));
    label.textContent = `+${count}`;
    label.hidden = count === 0;
  }
}

// YouTube answers a missing maxresdefault with a 120x90 grey placeholder.
const isPlaceholder = (img: HTMLImageElement) => img.dataset.kind === 'thumbnail' && img.naturalWidth <= 120;

const check = (img: HTMLImageElement) => {
  if (img.naturalWidth === 0 || isPlaceholder(img)) return next(img);
  // A tall poster is cut from the top, where the face is.
  if (img.naturalHeight > img.naturalWidth) img.dataset.kind = 'portrait';
};

const checkPortrait = (img: HTMLImageElement) => {
  if (img.naturalWidth === 0) drop(img);
};

function watch(
  root: ParentNode,
  selector: string,
  loaded: (img: HTMLImageElement) => void,
  failed: (img: HTMLImageElement) => void,
) {
  for (const img of root.querySelectorAll<HTMLImageElement>(selector)) {
    img.addEventListener('load', () => loaded(img));
    img.addEventListener('error', () => failed(img));
    // It may have finished, or failed, before this script ran.
    if (img.complete && img.getAttribute('src')) loaded(img);
  }
}

export function watchImages(root: ParentNode) {
  watch(root, 'img[data-fallbacks]', check, next);
  watch(root, 'img[data-portrait]', checkPortrait, drop);
}
