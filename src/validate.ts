// Checks a tree: first its shape against contract/family-tree.schema.json, then the rules a schema cannot hold.
import { fullName, isBirthParent, type Link, type Source, type Tree } from './contract.ts';
import { isRealDate, yearRange } from './dates.ts';
import { Model } from './model.ts';

export interface Problem { level: 'error' | 'warning'; rule: string; where: string; message: string }
interface Schema {
  $ref?: string; type?: string; const?: unknown; enum?: unknown[]; pattern?: string; minLength?: number; minItems?: number;
  required?: string[]; properties?: Record<string, Schema>; additionalProperties?: boolean; items?: Schema; $defs?: Record<string, Schema>;
}

/** The part of JSON Schema that the contract uses; a keyword it does not know is an error, not a silent pass. */
const KNOWN = new Set(['$schema', '$id', '$ref', '$defs', 'title', 'description', 'type', 'const', 'enum', 'pattern', 'minLength', 'minItems', 'required', 'properties', 'additionalProperties', 'items']);
export function checkShape(value: unknown, schema: Schema, root: Schema = schema, path = ''): string[] {
  for (const key of Object.keys(schema)) if (!KNOWN.has(key)) throw Error(`The schema uses "${key}", which src/validate.ts does not check.`);
  const at = path || 'tree';
  if (schema.$ref) {
    const target = root.$defs?.[schema.$ref.replace('#/$defs/', '')];
    if (!target) throw Error(`Unknown ${schema.$ref}`);
    return checkShape(value, target, root, path);
  }
  if ('const' in schema && value !== schema.const) return [`${at}: must be ${JSON.stringify(schema.const)}`];
  if (schema.enum && !schema.enum.includes(value)) return [`${at}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`];
  const type = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
  if (schema.type && type !== schema.type) return [`${at}: must be ${schema.type}, is ${type}`];
  const out: string[] = [];
  if (typeof value === 'string') {
    if (value.length < (schema.minLength ?? 0)) out.push(`${at}: is empty`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) out.push(`${at}: ${JSON.stringify(value)} has the wrong form`);
  } else if (Array.isArray(value)) {
    if (value.length < (schema.minItems ?? 0)) out.push(`${at}: needs at least ${schema.minItems}`);
    if (schema.items) for (const [i, item] of value.entries()) out.push(...checkShape(item, schema.items, root, `${path}[${i}]`));
  } else if (type === 'object') {
    const object = value as Record<string, unknown>;
    for (const key of schema.required ?? []) if (!Object.hasOwn(object, key)) out.push(`${at}: "${key}" is missing`);
    for (const [key, item] of Object.entries(object)) {
      const property = schema.properties && Object.hasOwn(schema.properties, key) ? schema.properties[key] : undefined;
      if (property) out.push(...checkShape(item, property, root, path ? `${path}.${key}` : key));
      else if (schema.additionalProperties === false) out.push(`${at}: "${key}" is not in the contract`);
    }
  }
  return out;
}

/** Kinds that repeat what somebody else found or remembers. They never prove anything alone. */
const HEARSAY = new Set<Source['kind']>(['family', 'genealogy']);
const YOUNGEST_PARENT = 12, OLDEST_MOTHER = 55, OLDEST_FATHER = 90;

export function checkRules(tree: Tree): Problem[] {
  const out: Problem[] = [];
  const error = (rule: string, where: string, message: string) => out.push({ level: 'error', rule, where, message });
  const warn = (rule: string, where: string, message: string) => out.push({ level: 'warning', rule, where, message });
  const model = new Model(tree), sources = new Map(tree.sources.map(s => [s.id, s]));

  for (const list of [tree.people, tree.facts, tree.links, tree.sources, tree.media]) {
    const seen = new Set<string>();
    for (const { id } of list) { if (seen.has(id)) error('unique-id', id, 'this id is used twice'); seen.add(id); }
  }
  const person = (id: string, where: string) => { if (!model.people.has(id)) error('reference', where, `there is no person ${id}`); };
  const known = (ids: string[], where: string) => ids.flatMap(id => { const s = sources.get(id); if (!s) error('reference', where, `there is no source ${id}`); return s ? [s] : []; });
  person(tree.root, 'root');

  /** What a grade asks of its sources. */
  const proof = (grade: string, found: Source[], where: string) => {
    if (grade === 'A' && !found.some(s => !HEARSAY.has(s.kind))) error('grade-a', where, 'grade A needs a source that is not a family statement or somebody else\'s genealogy');
    if (grade === 'F' && !found.some(s => s.kind === 'family')) error('grade-f', where, 'grade F needs a source of kind family');
    if (grade === 'B' && !found.length) error('grade-b', where, 'grade B needs a source');
  };
  for (const f of tree.facts) {
    for (const p of f.people) person(p.person, f.id);
    if (f.date && !isRealDate(f.date)) error('date', f.id, `${f.date} is not a date`);
    proof(f.grade, known(f.sources, f.id), f.id);
  }
  for (const m of tree.media) { for (const id of m.people) person(id, m.id); known(m.sources, m.id); }
  for (const s of tree.searches) {
    const where = `search ${s.person} ${s.step}`, found = known(s.sources ?? [], where);
    person(s.person, where);
    if (!isRealDate(s.date)) error('date', where, `${s.date} is not a date`);
    if (s.result === 'found' && !found.length) error('search-found', where, 'names what it found in "sources"');
  }

  const line = new Set(model.ancestors().flatMap(a => a.link ? [a.link.id] : []));
  const pairs = new Set<string>();
  for (const l of tree.links) {
    person(l.from, l.id); person(l.to, l.id);
    if (l.from === l.to) error('self-link', l.id, 'links someone to themselves');
    if (l.kind && l.type !== 'parent') error('kind', l.id, '"kind" is only for a parent link');
    const pair = l.type + ':' + (l.type === 'partner' ? [l.from, l.to].sort() : [l.from, l.to]).join('>') + ':' + (l.kind ?? 'birth');
    if (pairs.has(pair)) error('double-link', l.id, 'the same link is there twice');
    pairs.add(pair);
    const found = l.reasons.flatMap(r => known(r.sources, l.id));
    if (l.status === 'refuted') { if (!found.length) error('refuted', l.id, 'a refuted link says with a source why'); continue; }
    proof(l.grade, found, l.id);
    if (l.type !== 'parent') continue;
    if (l.grade === 'B' && (l.reasons.filter(r => r.sources.length).length < 2 || new Set(found.map(s => s.id)).size < 2)) error('two-reasons', l.id, 'a likely parent needs two reasons from two sources; the same name alone is no reason');
    if (l.grade === 'A' && line.has(l.id) && !found.some(s => s.seen === 'original' && !HEARSAY.has(s.kind))) warn('scan', l.id, 'in the direct line, and the original or its scan has not been read');
    if (l.status === 'accepted') ages(l);
  }

  for (const p of tree.people) {
    const up = model.parents(p.id);
    if (up.length > 2) error('two-parents', p.id, `has ${up.length} accepted birth parents`);
    // The rule that keeps a branch honest: nothing is built on a link that is only a guess.
    if (up.length && model.children(p.id).length && model.children(p.id).every(l => l.grade === 'C')) error('built-on-guess', p.id, 'has parents, while the only link to a child is grade C; prove that link first or make it a candidate');
  }
  cycles();
  return out;

  function ages(l: Link) {
    if (!isBirthParent(l)) return;
    const range = (id: string, ...types: Parameters<Model['own']>[1][]) => { const f = types.flatMap(t => model.own(id, t)).find(x => x.date && x.grade !== 'C'); return f?.date ? yearRange(f.date) : undefined; };
    const child = range(l.to, 'birth', 'baptism'), born = range(l.from, 'birth', 'baptism'), died = range(l.from, 'death', 'burial'), mother = model.people.get(l.from)?.sex === 'f';
    if (!child) return;
    const name = (id: string) => { const p = model.people.get(id); return p ? fullName(p) : id; };
    if (born && child[1] - born[0] < YOUNGEST_PARENT) error('parent-age', l.id, `${name(l.from)} is younger than ${YOUNGEST_PARENT} when ${name(l.to)} is born`);
    if (born && child[0] - born[1] > (mother ? OLDEST_MOTHER : OLDEST_FATHER)) error('parent-age', l.id, `${name(l.from)} is too old when ${name(l.to)} is born`);
    if (died && child[0] - died[1] > (mother ? 0 : 1)) error('parent-dead', l.id, `${name(l.from)} died before ${name(l.to)} was born`);
  }

  function cycles() {
    const state = new Map<string, 'busy' | 'done'>();
    const visit = (id: string): boolean => {
      if (state.get(id) === 'done') return false;
      if (state.get(id) === 'busy') return true;
      state.set(id, 'busy');
      const loop = model.parents(id).some(l => visit(l.from));
      state.set(id, 'done');
      return loop;
    };
    for (const p of tree.people) if (visit(p.id)) { error('own-ancestor', p.id, 'is an ancestor of themselves'); return; }
  }
}

/** Shape first; the rules only make sense on a tree with the right shape. */
export function validate(value: unknown, schema: object): Problem[] {
  const shape = checkShape(value, schema as Schema).map(message => ({ level: 'error' as const, rule: 'shape', where: 'tree.json', message }));
  return shape.length ? shape : checkRules(value as Tree);
}
