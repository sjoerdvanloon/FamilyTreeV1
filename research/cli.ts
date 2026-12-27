// Searching Open Archieven. npm run archive -- <command> …   (fields between | may be left out at the end)
//   search  "name|place|type|count"               the hits; name also takes "~Jansen", "Jansen & Bakker", "Jan Jansen 1700-1720"
//   deeds   "name|place|type|count"               the records behind the hits, everybody in them on one line
//   record  bhi:1234… …                           whole records
//   baptism "Jan|Jansen/Janssen|Peter|1700-1720|place"   baptisms by the father's first name (- for any)
//   couple  "Jansen|Bakker|1780-1850"             every record that names both surnames: children, their weddings and deaths
//   cards   "Jan Jansen"                          memorial cards, asked afresh every time
//   link    "Jan Jansen|Bakker|Peter Jansen|Smit|1743|place"   tests one parent link: child, partner's surname, father, mother's surname, year of birth
// With --tree <folder>, or FAMILYTREE_FOLDER set, a question with the name of somebody who may be alive is refused.
import { parseArgs } from 'node:util';
import { loadValid } from '../scripts/folder.ts';
import { assertNoNames, hiddenPeople, PrivacyError } from '../src/privacy.ts';
import { questions as linkQuestions, summary, weigh } from './link.ts';
import { firstName, likeSurname } from './names.ts';
import { type Deed, type Hit, record, search } from './openarchives.ts';

const MOST = 60;
const { values, positionals: [command, ...questions] } = parseArgs({ allowPositionals: true, options: { tree: { type: 'string' } } });
const guard = values.tree ?? process.env.FAMILYTREE_FOLDER;

try {
  if (!command || !questions.length) throw Error('Use: npm run archive -- search | deeds | record | baptism | couple | cards | link "…"');
  if (guard) refuseTheLiving(guard);
  const run = ({ search: hits, deeds, record: whole, baptism, couple, cards, link } as Record<string, (q: string) => Promise<void>>)[command];
  if (!run) throw Error(`There is no command "${command}".`);
  for (const q of questions) {
    console.log(`\n### ${q}`);
    // One question that fails is said out loud and does not stop the others.
    try { await run(q); } catch (error) { console.log(`  FAILED: ${error instanceof Error ? error.message : error}`); process.exitCode = 1; }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

function refuseTheLiving(folder: string) {
  const { tree } = loadValid(folder);
  try { assertNoNames({ ...tree, privacy: {} }, hiddenPeople(tree), questions.map(q => q.replaceAll('|', ' '))); }
  catch (error) { if (error instanceof PrivacyError) throw Error('Not sent: a question names somebody who may be alive. Ask the owner first.', { cause: error }); throw error; }
}

function fields(q: string) { return q.split('|').map(x => x.trim() || undefined); }
function show(h: Hit) { console.log(`  ${[h.ref, h.name, h.role, h.type, h.date, h.place, h.source].join(' | ')}`); }
function oneLine(d: Deed) { return `  ${d.date} ${d.place} ${d.type} ${d.ref} | ${d.people.filter(p => p.name).map(p => `${p.role}: ${p.name}${p.details ? ` (${p.details})` : ''}`).join('; ')}`; }

async function hits(q: string) {
  const [name = '', place, type, count] = fields(q), found = await search({ name, place, type, count: Number(count) || undefined });
  console.log(`  ${found.hits.length} of ${found.total}`);
  found.hits.forEach(show);
}

/** The records behind a list of hits, each once, oldest first. Says so when it leaves some out. */
async function open(list: Hit[], most = MOST): Promise<Deed[]> {
  const refs = [...new Set(list.map(h => h.ref))];
  if (refs.length > most) console.log(`  reads ${most} of ${refs.length} records: ask more precisely`);
  const read = await Promise.all(refs.slice(0, most).map(ref => record(ref).catch(error => { console.log(`  FAILED ${ref}: ${error instanceof Error ? error.message : error}`); process.exitCode = 1; return undefined; })));
  return read.filter(d => d !== undefined).sort((a, b) => a.year - b.year);
}
/** Several archives index the same record; the people and the date tell. */
function once(deeds: Deed[]): Deed[] {
  const seen = new Set<string>();
  return deeds.filter(d => { const key = d.date.replace(/\b0/g, '') + d.people.map(p => p.name).sort().join(); return !seen.has(key) && seen.add(key); });
}
function print(list: Deed[]) { console.log(`  ${list.length} records`); for (const d of list) console.log(oneLine(d)); }

async function deeds(q: string) {
  const [name = '', place, type, count] = fields(q), found = await search({ name, place, type, count: Number(count) || MOST });
  print(once(await open(found.hits)));
}

async function whole(q: string) {
  const d = await record(q);
  console.log(`  ${d.type} ${d.date} ${d.place}\n  ${d.url}`);
  for (const p of d.people) console.log(`    ${p.role}: ${p.name}${p.details ? ` (${p.details})` : ''}`);
  console.log(`  ${d.source}${d.remarks ? `\n  ${d.remarks}` : ''}`);
}

async function baptism(q: string) {
  const [first = '', surnames = '', father, years = '', place] = fields(q), list: Hit[] = [];
  for (const surname of surnames.split('/')) list.push(...(await search({ name: `${first} ~${surname} ${years}`.trim(), place, type: 'Doop', count: 100 })).hits);
  const children = list.filter(h => /^(kind|dopeling|gedoopte)/i.test(h.role));
  print(once(await open(children)).filter(d => !father || father === '-' || d.people.some(p => /^vader/i.test(p.role) && firstName(p.name) === firstName(father))));
}

async function couple(q: string) {
  const [one = '', two = '', years] = fields(q), [from, to] = (years ?? '').split('-').map(Number);
  const found = await search({ name: `~${one} & ~${two}`, count: 100 });
  if (found.total > found.hits.length) console.log(`  sees ${found.hits.length} of ${found.total} hits`);
  const inTime = found.hits.filter(h => { const y = Number(h.date.match(/\d{4}/)?.[0]); return !y || ((!from || y >= from) && (!to || y <= to)); });
  print(once(await open(inTime)).filter(d => d.people.some(p => likeSurname(p.name, one)) && d.people.some(p => likeSurname(p.name, two))));
}

async function link(q: string) {
  const [child, partner, father, mother, born, place] = fields(q);
  if (!child || !partner || !father || !mother || !Number(born)) throw Error('Use: link "child|partner\'s surname|father|mother\'s surname|year of birth|place"');
  const claim = { child, partner, father, mother, born: Number(born) }, list: Hit[] = [];
  for (const { name, type, keep } of linkQuestions(claim)) {
    const found = await search({ name, type, place, count: 100 });
    if (found.total > found.hits.length) console.log(`  sees ${found.hits.length} of ${found.total} hits for "${name}": somebody of that name can be missing`);
    list.push(...found.hits.filter(h => /doop|trouw|huwelijk/i.test(h.type) && keep(h)));
  }
  const found = weigh(claim, once(await open(list, 200)));
  console.log(`  ${summary(found)}`);
  const lists: [string, Deed[]][] = [
    ['Own wedding or children\'s baptisms name the father', found.named], ['They name ANOTHER father', found.contradicted],
    ['Witnesses from the family', [...new Set(found.witnesses.map(w => w.deed))]], ['Same name, other parents', found.rivals],
    ['Another couple, father of that name', found.otherCouples], ['Children of the couple', found.family],
  ];
  for (const [title, some] of lists) if (some.length) { console.log(`  ${title}:`); for (const d of some) console.log('  ' + oneLine(d)); }
}

async function cards(q: string) {
  const found = await search({ name: q, source: 'Bidprentjesverzameling', count: 100, fresh: true });
  console.log(`  ${found.hits.length} of ${found.total}`);
  found.hits.forEach(show);
}
