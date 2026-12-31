// Questions about a tree that both the scripts and the site ask. The places in the pedigree are worked out here from the
// parent links and never stored, so a corrected link moves everybody behind it by itself.
import { type Fact, type Grade, isBirthParent, type Link, type Person, type Tree } from './contract.ts';
import { shortYear } from './dates.ts';

/** A stop for a loop in the links; below 31, because a place is worked with as a 32-bit number. */
export const MAX_GENERATIONS = 30;
export interface Ancestor {
  person: Person;
  /** 1 is the root, 2n the father of n and 2n + 1 the mother. */
  place: number;
  generation: number;
  /** The link to the child; none for the root. */
  link?: Link;
}

export class Model {
  readonly tree: Tree;
  readonly people: Map<string, Person>;
  readonly factsOf = new Map<string, Fact[]>();
  readonly #parents = new Map<string, Link[]>();
  readonly #children = new Map<string, Link[]>();

  constructor(tree: Tree) {
    this.tree = tree;
    this.people = new Map(tree.people.map(p => [p.id, p]));
    const add = <T>(map: Map<string, T[]>, key: string, value: T) => void (map.get(key)?.push(value) ?? map.set(key, [value]));
    for (const fact of tree.facts) for (const id of new Set(fact.people.map(p => p.person))) add(this.factsOf, id, fact);
    for (const link of tree.links) if (isBirthParent(link)) { add(this.#parents, link.to, link); add(this.#children, link.from, link); }
  }

  parents(id: string): Link[] { return this.#parents.get(id) ?? []; }
  children(id: string): Link[] { return this.#children.get(id) ?? []; }

  partners(id: string): Link[] { return this.tree.links.filter(l => l.type === 'partner' && l.status === 'accepted' && (l.from === id || l.to === id)); }

  /** Other children of the same accepted parents, with how many parents they share. */
  siblings(id: string): { person: Person; shared: number }[] {
    const count = new Map<string, number>();
    for (const up of this.parents(id)) for (const down of this.children(up.from)) if (down.to !== id) count.set(down.to, (count.get(down.to) ?? 0) + 1);
    return [...count].flatMap(([sibling, shared]) => { const person = this.people.get(sibling); return person ? [{ person, shared }] : []; });
  }

  /** Facts in which this person is the one it is about. */
  own(id: string, ...types: Fact['type'][]): Fact[] {
    return (this.factsOf.get(id) ?? []).filter(f => types.includes(f.type) && f.people.some(p => p.person === id && (p.role === 'subject' || p.role === 'partner')));
  }

  /** The first dated birth or baptism, and the first dated death or burial. */
  ends(id: string): { born: Fact | undefined; died: Fact | undefined } {
    const dated = (...types: Fact['type'][]) => types.flatMap(t => this.own(id, t)).find(f => f.date);
    return { born: dated('birth', 'baptism'), died: dated('death', 'burial') };
  }

  /** "1802 – 1870", with a question mark for the side that is not known. */
  years(id: string): string {
    const { born, died } = this.ends(id), from = born?.date ? shortYear(born.date) : '', to = died?.date ? shortYear(died.date) : '';
    if (from && !to && this.people.get(id)?.living) return from;
    return from || to ? `${from || '?'} – ${to || '?'}` : '';
  }

  /** The root and every accepted ancestor, nearest first. Someone who is an ancestor twice comes twice. */
  ancestors(root = this.tree.root): Ancestor[] {
    const start = this.people.get(root);
    if (!start) return [];
    const out: Ancestor[] = [{ person: start, place: 1, generation: 1 }];
    for (const child of out) {
      if (child.generation >= MAX_GENERATIONS) continue;
      const taken = new Set<number>(), links = this.parents(child.person.id);
      // Those whose sex is known first, so the other one gets the place that is left.
      for (const link of [...links].sort((a, b) => Number(this.people.get(a.from)?.sex === 'unknown') - Number(this.people.get(b.from)?.sex === 'unknown'))) {
        const person = this.people.get(link.from);
        if (!person) continue;
        let side = person.sex === 'f' ? 1 : 0;
        if (taken.has(side)) side = 1 - side;
        if (taken.has(side)) continue;
        taken.add(side);
        out.push({ person, place: child.place * 2 + side, generation: child.generation + 1, link });
      }
    }
    return out.sort((a, b) => a.place - b.place);
  }
}

export const GRADE_WORDS: Record<Grade, string> = { A: 'Onderbouwd', F: 'Familieopgave', B: 'Waarschijnlijk', C: 'Voorlopig' };
