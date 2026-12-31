// Bronnen: every deed, card and statement, to search and per kind.
import { defineList } from '@sjoerdvanloon/ui/lists';
import type { Source } from '../src/contract.ts';
import { SEEN_WORDS, SOURCE_WORDS, tree } from './data.ts';
import { detail, el, inSteps } from './dom.ts';

const sources = defineList<Source>({
  search: { label: 'Zoek in de bronnen', placeholder: 'Zoek op titel, archief of nummer', text: s => [s.title, s.archive ?? '', s.reference ?? ''] },
  filters: [
    { key: 'soort', label: 'Soort', type: 'multi', value: s => s.kind, name: v => SOURCE_WORDS[v as Source['kind']] },
    { key: 'gelezen', label: 'Wat is gelezen', type: 'multi', value: s => s.seen, name: v => SEEN_WORDS[v as Source['seen']] },
  ],
  sorts: [{ key: 'titel', label: 'Titel', value: s => s.title }, { key: 'soort', label: 'Soort', value: s => SOURCE_WORDS[s.kind] }],
});

export function sourcesPage(page: HTMLElement, query: string) {
  const found = el('div'), count = el('p', { className: 'quiet', role: 'status' }), bar = el('sj-list-bar', { locale: 'nl', list: sources, items: tree.sources, state: sources.read(query), compact: true });
  const draw = () => {
    const { items, total } = sources.apply(tree.sources, bar.state);
    count.textContent = `${total} van ${tree.sources.length} bronnen`;
    found.replaceChildren(inSteps(items, s => el('li', {}, s.url ? el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title) : el('strong', {}, s.title), el('p', { className: 'quiet' }, [SOURCE_WORDS[s.kind], s.archive, s.reference, SEEN_WORDS[s.seen]].filter(Boolean).join(' · ')))));
  };
  bar.addEventListener('list-change', e => {
    bar.state = detail<{ state: typeof bar.state }>(e).state;
    const next = String(sources.write(bar.state));
    history.replaceState(null, '', `#bronnen${next ? `?${next}` : ''}`);
    draw();
  });
  page.replaceChildren(el('h2', {}, 'Bronnen'), bar, count, found);
  draw();
}
