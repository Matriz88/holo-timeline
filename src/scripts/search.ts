import { available } from '../lib/filters';
import { cleanQuery, matchesQuery } from '../lib/search';
import { $, $$ } from './dom';
import { watchImages } from './images';
import { linked, setupSheet } from './sheet';

const results = $('.results');
const sensitive = $<HTMLInputElement>('input[name="sensitive"]');
const count = $('.result-count');
const onlySensitive = $('.only-sensitive');
const query = cleanQuery(new URLSearchParams(location.search).get('q') ?? '');
const records = $$<HTMLLIElement>('.event', results).map((li) => ({
  li,
  sensitive: li.dataset.sensitive !== undefined,
}));
let shown: HTMLLIElement[] = [];

const textOf = (li: HTMLLIElement) =>
  $$('.card-title, .summary, .moment-title, [data-talent]', li)
    .map((el) => el.textContent)
    .join(' ');

function search() {
  const found = records.filter(({ li }) => matchesQuery(textOf(li), query));
  shown = available(found, sensitive.checked).map((record) => record.li);
  const visible = new Set(shown);
  for (const { li } of records) li.hidden = !visible.has(li);
  count.textContent = query ? count.dataset.count!.replace('{count}', String(shown.length)) : '';
  onlySensitive.hidden = shown.length > 0 || found.length === 0;
}

function reveal() {
  if (sensitive.checked || !records.some((record) => record.sensitive && record.li.id === linked())) return;
  sensitive.checked = true;
  search();
}

sensitive.addEventListener('change', search);
addEventListener('site:language', search);

const sheet = setupSheet({
  list: results,
  shown: () => shown,
  onBrowse: (index) => shown[index]!.scrollIntoView({ block: 'nearest' }),
  onPopState: reveal,
});

// textContent and value only: the query is never read as HTML.
$<HTMLInputElement>('input[name="q"]').value = query;
watchImages(results);
search();
reveal();
sheet.sync(false);
