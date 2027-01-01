const NOTICE_KEY = 'holo-timeline:mobile-notice';
const notice = document.querySelector<HTMLDialogElement>('.mobile-notice')!;

function seen() {
  try {
    return localStorage.getItem(NOTICE_KEY) !== null;
  } catch {
    return false;
  }
}

notice.addEventListener('close', () => {
  try {
    localStorage.setItem(NOTICE_KEY, 'seen');
  } catch {}
});

if (matchMedia('(max-width: 700px)').matches && !seen()) notice.showModal();
