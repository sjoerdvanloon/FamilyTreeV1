// The site: which page is open, and whose dossier. The address says both: #lijnen, #lijnen/2, #personen?q=… or #p12.
import '@sjoerdvanloon/ui';
import '@sjoerdvanloon/ui-viz';
import { themeStyles } from '@sjoerdvanloon/ui/themes';
import { full, model, tree } from './data.ts';
import { byId, detail, el } from './dom.ts';
import { dialog, showDossier } from './dossier.ts';
import { linesPage } from './lines.ts';
import { livesPage } from './lives.ts';
import { methodPage } from './method.ts';
import { peoplePage } from './people.ts';
import { researchPage } from './research.ts';
import { sourcesPage } from './sources.ts';
import { treePage } from './tree.ts';

/** `rest` is what follows the name in the address, without the / or the ?. */
const PAGES: { value: string; label: string; draw(page: HTMLElement, rest: string): void }[] = [
  { value: 'boom', label: 'Boom', draw: treePage }, { value: 'personen', label: 'Personen', draw: peoplePage }, { value: 'lijnen', label: 'Lange lijnen', draw: linesPage }, { value: 'levens', label: 'Levenslijnen', draw: livesPage },
  { value: 'onderzoek', label: 'Onderzoek', draw: researchPage }, { value: 'werkwijze', label: 'Werkwijze', draw: methodPage }, { value: 'bronnen', label: 'Bronnen', draw: sourcesPage },
];
document.head.append(el('style', {}, themeStyles));
document.title = tree.title;
byId('title').textContent = tree.title;
byId('view').textContent = full ? 'Volledige versie, alleen voor deze computer.' : 'Openbare versie: wie nog kan leven, staat er niet in.';

const tabs = byId<HTMLElementTagNameMap['sj-tabs']>('tabs'), main = byId('main');
main.append(...PAGES.map(({ value }) => { const page = el('section', { id: `view-${value}`, role: 'tabpanel', tabIndex: 0, hidden: true }); page.setAttribute('aria-labelledby', `view-tab-${value}`); return page; }));

const start = PAGES[0]?.value ?? '';
/** The page under the dossier, and what each page was last drawn for. */
let current = '';
const drawn = new Map<string, string>();
const hash = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };

function open(address: string) {
  const [, name = '', rest = ''] = /^([^/?]*)[/?]?(.*)$/s.exec(address) ?? [], page = PAGES.find(p => p.value === name);
  if (!page) return false;
  const other = current.split(/[/?]/)[0] !== name;
  current = address;
  tabs.value = name;
  for (const { value } of PAGES) byId(`view-${value}`).hidden = value !== name;
  // Another page begins at its top; closing a dossier or choosing another line stays where it was.
  if (other) scrollTo(0, 0);
  // Drawn when it opens, because a chart needs a width; and again only for another address.
  if (drawn.get(name) !== rest) { drawn.set(name, rest); page.draw(byId(`view-${name}`), rest); }
  return true;
}
function route() {
  const address = hash(), person = model.people.get(address);
  if (person) { if (!current) open(start); showDossier(person); return; }
  if (!open(address) && !current) open(start);
  if (dialog.isOpen) dialog.close();
}

tabs.label = 'Onderdelen';
tabs.idPrefix = 'view';
tabs.items = PAGES.map(({ value, label }) => ({ value, label }));
tabs.addEventListener('tab-change', e => { location.hash = detail<{ value: string }>(e).value; });
dialog.closeLabel = 'Sluiten';
dialog.addEventListener('dialog-close', () => { if (model.people.has(hash())) location.hash = current; });
addEventListener('hashchange', route);
route();
