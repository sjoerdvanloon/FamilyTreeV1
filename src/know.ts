// The seven things to know of everybody, and how sure each is. The site shows them as one row of icons, and can list who misses what.
import { type Fact, fullName, type Grade, GRADES, type Link } from './contract.ts';
import { formatDate } from './dates.ts';
import type { Model } from './model.ts';

export const KNOW_WORDS = { born: 'Geboren', died: 'Overleden', parents: 'Ouders', partner: 'Partner', children: 'Kinderen', work: 'Werk', place: 'Plaats' };
export type KnowKey = keyof typeof KNOW_WORDS;
export interface Known { key: KnowKey; label: string; value: string; /** Left out when nothing is known. */ grade?: Grade }

const SURE: readonly Grade[] = GRADES;
/** The least sure of some grades. */
const weakest = (list: { grade: Grade }[]): Grade | undefined => SURE.findLast(g => list.some(x => x.grade === g));
/** An estimated date is no better than likely, however good its source is. */
const dated = (f: Fact): Grade => f.grade === 'A' && /^[~<>]|\//.test(f.date ?? '') ? 'B' : f.grade;
const unique = (list: (string | undefined)[]) => [...new Set(list.filter(x => x !== undefined && x !== ''))].join(', ');

export function know(model: Model, id: string): Known[] {
  const known = (key: KnowKey, value: string, grade: Grade | undefined): Known => ({ key, label: KNOW_WORDS[key], value, ...(value && grade ? { grade } : {}) });
  const names = (links: Link[], side: 'from' | 'to' | 'other') => unique(links.map(l => { const p = model.people.get(side === 'other' ? (l.from === id ? l.to : l.from) : l[side]); return p && fullName(p); }));
  const moment = (key: 'born' | 'died') => { const f = model.ends(id)[key]; return known(key, f?.date ? [formatDate(f.date), f.place].filter(Boolean).join(' · ') : '', f && dated(f)); };
  const parents = model.parents(id), children = model.children(id), partners = model.partners(id), facts = model.factsOf.get(id) ?? [];
  const work = facts.filter(f => (f.type === 'occupation' || f.type === 'military') && f.value && f.people.some(p => p.person === id && p.role === 'subject'));
  const lived = facts.filter(f => f.place && f.people.some(p => p.person === id && p.role !== 'witness' && p.role !== 'declarant'));
  return [
    moment('born'), moment('died'), known('parents', names(parents, 'from'), weakest(parents)), known('partner', names(partners, 'other'), weakest(partners)),
    known('children', children.length ? String(children.length) : '', weakest(children)), known('work', unique(work.map(f => f.value)), weakest(work)), known('place', unique(lived.map(f => f.place)), weakest(lived)),
  ];
}
