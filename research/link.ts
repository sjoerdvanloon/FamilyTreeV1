// Testing one parent link that rests on a fitting baptism: is this adult the child of these parents? It lines up what the
// index holds for and against. The verdict stays with whoever reads the records (references/bewijs.md, "The three tests").
import { firstName, isFatherName, lastWord, likeSurname } from './names.ts';
import type { Deed, Entry } from './openarchives.ts';

export interface Claim { child: string; partner: string; father: string; mother: string; born: number }
export interface Findings {
  /** Records of the child as an adult, the wedding or their own children's baptisms, in which the name itself holds the father's first name: "Willem Pietersse Voorbeeld". */
  named: Deed[];
  /** The same records when they give another father's name. */
  contradicted: Deed[];
  /** Witnesses at the baptisms of the child's own children who are a brother, a sister or somebody of the mother's family. */
  witnesses: { deed: Deed; person: Entry; why: 'sibling' | 'mother' }[];
  /** Baptisms of the couple. */
  family: Deed[];
  /** Baptisms of the same name, with other parents, that also fit the years and the father's name in the child's own records. */
  rivals: Deed[];
  /** Other couples whose husband has the father's name. */
  otherCouples: Deed[];
}

const role = (d: Deed, form: RegExp) => d.people.find(p => form.test(p.role) && p.name);
const CHILD = /^(kind|dopeling|gedoopte)/i, FATHER = /^vader$/i, MOTHER = /^moeder$/i, WITNESS = /getuige/i, SPOUSE = /^(bruid|bruidegom)$/i;
const same = (a: string, b: string) => firstName(a) === firstName(b) && likeSurname(a, b);
/** The words between the first name and the surname that can be a father's name; van, de and den are not. */
export const patronyms = (name: string): string[] => name.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(1, -1).filter(w => /^[A-Z]/.test(w) && w.length > 2 && !/^(van|von|der|den|ten|ter)$/i.test(w));

/** How far the year of a rival's baptism may be off: ages in old records are not exact. */
const YEARS = 12;

export function weigh(claim: Claim, deeds: Deed[]): Findings {
  const out: Findings = { named: [], contradicted: [], witnesses: [], family: [], rivals: [], otherCouples: [] };
  const father = firstName(claim.father);
  const baptisms = deeds.filter(d => role(d, CHILD) && role(d, FATHER));
  const ofCouple = (d: Deed) => same(role(d, FATHER)?.name ?? '', claim.father) && likeSurname(role(d, MOTHER)?.name ?? '', claim.mother);
  out.family = baptisms.filter(ofCouple);
  const siblings = new Set(out.family.map(d => firstName(role(d, CHILD)?.name ?? '')).filter(n => n !== firstName(claim.child)));

  for (const d of deeds) {
    const couple = d.people.filter(p => SPOUSE.test(p.role) || FATHER.test(p.role) || MOTHER.test(p.role)), me = couple.find(p => same(p.name, claim.child));
    if (me && couple.some(p => p !== me && likeSurname(p.name, claim.partner))) {
      const words = patronyms(me.name);
      if (words.some(w => isFatherName(w, claim.father))) out.named.push(d);
      else if (words.length === 1) out.contradicted.push(d);
    }
  }
  const sure = out.named.length > 0 && !out.contradicted.length;
  for (const d of baptisms) {
    const parents = [role(d, FATHER), role(d, MOTHER)].filter(p => p !== undefined);
    if (parents.some(p => same(p.name, claim.child)) && parents.some(p => likeSurname(p.name, claim.partner))) {
      for (const person of d.people.filter(p => WITNESS.test(p.role))) {
        // Baptised in this family, or with the same father's name inside the name.
        if (likeSurname(person.name, claim.child) && (siblings.has(firstName(person.name)) || patronyms(person.name).some(w => isFatherName(w, claim.father)))) out.witnesses.push({ deed: d, person, why: 'sibling' });
        else if (likeSurname(person.name, claim.mother) && !likeSurname(claim.mother, claim.partner)) out.witnesses.push({ deed: d, person, why: 'mother' });
      }
      continue;
    }
    if (ofCouple(d)) continue;
    const child = role(d, CHILD)?.name ?? '', dad = role(d, FATHER)?.name ?? '';
    if (firstName(child) === firstName(claim.child) && likeSurname(child, claim.child) && Math.abs(d.year - claim.born) <= YEARS) { if (!sure || firstName(dad) === father) out.rivals.push(d); }
    else if (same(dad, claim.father)) out.otherCouples.push(d);
  }
  return out;
}

/** The three questions, with the word for each answer. */
export function summary(f: Findings): string {
  const named = f.contradicted.length ? (f.named.length ? 'THE RECORDS DISAGREE' : 'AGAINST') : f.named.length ? 'yes' : 'not found';
  const alone = f.rivals.length ? `NO, ${f.rivals.length} other` : f.otherCouples.length ? `no other child, but ${f.otherCouples.length} baptisms of a father with that name` : f.family.length ? 'yes, in this index' : 'the couple was not found';
  const kin = new Set(f.witnesses.map(w => w.why));
  return `own records name the father: ${named} | only couple that fits: ${alone} | family as witnesses: ${kin.size ? [...kin].join(' and ') : 'not found'}`;
}

export interface Ask { name: string; type?: string; keep: (hit: { name: string; role: string }) => boolean }
/** An answer holds a hundred hits at most, so the baptisms of everybody with the surname are asked a few years at a time. */
const SLICE = 5;

/** The searches that together show these records, and which of their hits are worth opening. */
export function questions(claim: Claim): Ask[] {
  const child = lastWord(claim.child), { born } = claim, all = () => true;
  const out: Ask[] = [
    { name: `~${child} & ~${lastWord(claim.partner)} ${born + 15}-${born + 55}`, keep: all },
    { name: `~${lastWord(claim.father)} & ~${lastWord(claim.mother)} ${born - 28}-${born + 28}`, type: 'Doop', keep: all },
  ];
  const keep: Ask['keep'] = hit => (CHILD.test(hit.role) && firstName(hit.name) === firstName(claim.child)) || (FATHER.test(hit.role) && firstName(hit.name) === firstName(claim.father));
  for (let from = born - YEARS; from <= born + YEARS; from += SLICE) out.push({ name: `~${child} ${from}-${Math.min(from + SLICE - 1, born + YEARS)}`, type: 'Doop', keep });
  return out;
}
