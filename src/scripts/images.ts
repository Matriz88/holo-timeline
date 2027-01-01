import type { ImageCandidate } from '../lib/timeline';

function next(img: HTMLImageElement) {
  const [candidate, ...rest] = JSON.parse(img.dataset.fallbacks ?? '[]') as ImageCandidate[];
  if (!candidate) return img.remove();
  img.dataset.fallbacks = JSON.stringify(rest);
  img.dataset.kind = candidate.kind;
  img.src = candidate.src;
}

// YouTube answers a missing maxresdefault with a 120x90 grey placeholder.
const isPlaceholder = (img: HTMLImageElement) => img.dataset.kind === 'thumbnail' && img.naturalWidth <= 120;

const check = (img: HTMLImageElement) => {
  if (img.naturalWidth === 0 || isPlaceholder(img)) return next(img);
  // A tall poster is cut from the top, where the face is.
  if (img.naturalHeight > img.naturalWidth) img.dataset.kind = 'portrait';
};

export function watchImages(root: ParentNode) {
  for (const img of root.querySelectorAll<HTMLImageElement>('img[data-fallbacks]')) {
    img.addEventListener('load', () => check(img));
    img.addEventListener('error', () => next(img));
    // It may have finished, or failed, before this script ran.
    if (img.complete && img.getAttribute('src')) check(img);
  }
}
