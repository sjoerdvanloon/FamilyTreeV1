// The public version of a tree: without anyone who is or may be alive.
//
// Someone is hidden unless the tree shows that they died, or that they lived 110 years ago. Unknown is hidden: this fails
// closed. A hidden ancestor between the root and someone who is shown stays as an empty place, because the tree needs it.
import { fullName, isBirthParent, type Round, type Tree } from './contract.ts';
import { yearRange } from './dates.ts';
import { Model } from './model.ts';

export const YEARS = 110;
export const HIDDEN_NAME = 'Privé';

export class PrivacyError extends Error {}

/** Ids of everyone the public version must not show. */
export function hiddenPeople(tree: Tree, now = new Date().getFullYear()): Set<string> {
  const model = new Model(tree), safe = new Set<string>(), limit = now - YEARS;
  for (const f of tree.facts) {
    if (f.grade === 'C') continue;
    const old = f.date !== undefined && yearRange(f.date)[1] <= limit;
    for (const p of f.people) if (old || ((f.type === 'death' || f.type === 'burial') && p.role === 'subject')) safe.add(p.person);
  }
  // Whoever has a child that was born that long ago lived then too. A child that merely died is no such evidence.
  const old = new Set(tree.facts.filter(f => f.grade !== 'C' && f.date && yearRange(f.date)[1] <= limit).flatMap(f => f.people.map(p => p.person)));
  for (const id of old) for (const l of model.parents(id)) if (l.grade !== 'C') { old.add(l.from); safe.add(l.from); }
  return new Set(tree.people.filter(p => p.living === true || p.private === true || !safe.has(p.id)).map(p => p.id));
}

const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function publicTree(tree: Tree, now?: number): Tree {
  const hidden = hiddenPeople(tree, now), model = new Model(tree);
  const shown = (id: string) => !hidden.has(id);

  // The hidden ones on the way from the root to an ancestor who is shown, and the root itself.
  const places = new Set([tree.root].filter(id => hidden.has(id)));
  const onTheWay = new Set<string>();
  const leads = (id: string, trail: string[]): boolean => {
    let any = shown(id);
    if (!trail.includes(id)) for (const l of model.parents(id)) if (leads(l.from, [...trail, id])) any = true;
    if (any && hidden.has(id)) onTheWay.add(id);
    return any;
  };
  leads(tree.root, []);
  for (const id of onTheWay) places.add(id);
  const kept = (id: string) => shown(id) || places.has(id);

  const facts = tree.facts.filter(f => !f.private && f.people.every(p => shown(p.person))).map(({ privateNote: _, ...f }) => ({ ...f, sources: open(f.sources) }));
  const links = tree.links.filter(l => shown(l.from) && shown(l.to) || (isBirthParent(l) && kept(l.from) && kept(l.to))).map(({ privateNote: _, ...l }) =>
    shown(l.from) && shown(l.to) ? { ...l, reasons: l.reasons.map(r => ({ ...r, sources: open(r.sources) })) } : { ...l, reasons: [{ text: 'Niet in de openbare versie.', sources: [] }] });
  const media = tree.media.filter(m => !m.private && m.people.every(shown)).map(m => ({ ...m, sources: open(m.sources) }));
  const used = new Set([...facts.flatMap(f => f.sources), ...links.flatMap(l => l.reasons.flatMap(r => r.sources)), ...media.flatMap(m => m.sources)]);
  const result: Tree = {
    schema: 1, title: tree.title, root: tree.root,
    people: tree.people.filter(p => kept(p.id)).map(({ privateNote: _, privateStory: _s, private: _p, living: _l, ...p }) => shown(p.id) ? p : { id: p.id, given: HIDDEN_NAME, surname: '', sex: p.sex }),
    facts, links, media, sources: tree.sources.filter(s => used.has(s.id)), searches: [],
  };
  assertNoNames(tree, hidden, result);
  return result;

  function open(ids: string[]) { return ids.filter(id => !tree.sources.find(s => s.id === id)?.private); }
}

/** Free text can still name someone who is hidden. That stops the build, with the place to look, instead of slipping through. */
export function assertNoNames(tree: Tree, hidden: Set<string>, published: unknown): void {
  const allowed = new Set((tree.privacy?.allowedNames ?? []).map(flat));
  const names = tree.people.filter(p => hidden.has(p.id)).flatMap(p => {
    const first = p.given.split(/\s+/)[0] ?? '';
    const full = p.surname && p.given ? [fullName(p), `${first} ${p.surname}`] : [];
    return [...full, ...(p.alsoKnownAs ?? [])].map(flat).filter(n => n && !allowed.has(n)).map(n => [n, p.id] as const);
  });
  const found: string[] = [];
  const walk = (value: unknown, path: string): void => {
    if (typeof value === 'string') { const text = ` ${flat(value)} `; for (const [n, id] of names) if (text.includes(` ${n} `)) found.push(`${path} names ${id}`); }
    else if (value && typeof value === 'object') {
      const id = (value as { id?: unknown }).id;
      for (const [key, item] of Object.entries(value)) walk(item, `${typeof id === 'string' ? id : path}.${key}`);
    }
  };
  walk(published, 'tree');
  if (found.length) throw new PrivacyError(`The public version would name someone who may be alive:\n  ${[...new Set(found)].join('\n  ')}\nMove that text to privateNote, mark the record private, or add the name to privacy.allowedNames when it is somebody else who died long ago.`);
}

/** Who has a story that only the full version tells. Nobody who is hidden: that there is one already says something. */
export function storyIds(tree: Tree, published: Tree): string[] {
  const shown = new Set(published.people.filter(p => p.given !== HIDDEN_NAME).map(p => p.id));
  return tree.people.filter(p => p.privateStory && shown.has(p.id)).map(p => p.id);
}

export function publicTimeline(rounds: Round[], tree: Tree, published: Tree): Round[] {
  const hidden = new Set(tree.people.map(p => p.id));
  for (const p of published.people) if (p.given !== HIDDEN_NAME) hidden.delete(p.id);
  const ids = (list: { id: string }[]) => { const set = new Set(list.map(x => x.id)); return (id: string) => set.has(id); };
  const [facts, sources, media, links] = [ids(published.facts), ids(published.sources), ids(published.media), ids(published.links)];
  const out = rounds.map(r => ({
    ...r, people: r.people.filter(id => !hidden.has(id) && published.people.some(p => p.id === id)), facts: r.facts.filter(facts), sources: r.sources.filter(sources), media: r.media.filter(media),
    links: r.links.filter(links), raised: r.raised.filter(([id]) => links(id)), lowered: r.lowered.filter(([id]) => links(id)), refuted: r.refuted.filter(links), removed: [], searches: 0,
  }));
  assertNoNames(tree, hidden, out);
  return out;
}
