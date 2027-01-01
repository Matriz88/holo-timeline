import { $, $$ } from './dom';
import { watchImages } from './images';

interface Options {
  /** Holds one `.event` item for each event, with its `.card` link, `.frame` and `.details`. */
  list: HTMLElement;
  /** The items that previous and next go through. */
  shown: () => HTMLLIElement[];
  onBrowse: (index: number) => void;
  onPopState: (open: boolean) => void;
}

export const linked = () => decodeURIComponent(location.hash.slice(1));

export function setupSheet({ list, shown, onBrowse, onPopState }: Options) {
  const items = $$<HTMLLIElement>('.event', list);
  const dialog = $<HTMLDialogElement>('.sheet');
  const media = $('.sheet-media');
  const side = $('.sheet-side');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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

    const index = shown().indexOf(li);
    for (const button of $$('[data-browse]', dialog)) {
      const there = index !== -1 && shown()[index + Number(button.dataset.browse)];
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
    const li = items.find((item) => item.id === linked());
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
    const index = shown().indexOf(opened!);
    const li = index === -1 ? undefined : shown()[index + by];
    if (!li) return;
    opened = li;
    history.replaceState(null, '', `#${li.id}`);
    fill(li);
    onBrowse(index + by);
    dialog.scrollTo({ top: 0 });
  }
  for (const button of $$('[data-browse]', dialog)) {
    button.addEventListener('click', () => browse(Number(button.dataset.browse)));
  }

  addEventListener('keydown', (e) => {
    if (!dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    browse(e.key === 'ArrowLeft' ? -1 : 1);
  });

  function close() {
    if (pushed) {
      pushed = false;
      return history.back();
    }
    history.replaceState(null, '', location.pathname + location.search);
    sync();
  }

  list.addEventListener('click', (e) => {
    const card = (e.target as Element).closest<HTMLAnchorElement>('.card');
    if (!card || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState(null, '', card.hash);
    pushed = true;
    sync();
  });

  // popstate also covers an address edited by hand; listening to hashchange too would run twice.
  addEventListener('popstate', () => {
    pushed = false;
    onPopState(dialog.open);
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

  addEventListener('site:language', () => {
    if (dialog.open && opened) fill(opened);
  });

  return { sync };
}
