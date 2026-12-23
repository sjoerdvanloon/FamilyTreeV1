// A polite client for the public API of Open Archieven (api.openarchieven.nl): under four requests a second, and every answer
// is kept on this computer so the same question is asked once. The cache lies outside every repository.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const CACHE = process.env.FAMILYTREE_CACHE ?? join(homedir(), '.familytree', 'cache');
const PAUSE = 270, TRIES = 4, TIMEOUT = 20_000;
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
let last = 0;

type Json = Record<string, unknown>;
const list = <T>(x: T | T[] | null | undefined): T[] => x === null || x === undefined ? [] : Array.isArray(x) ? x : [x];
const text = (x: unknown): string => x === null || x === undefined ? '' : typeof x === 'object' ? Object.values(x).map(text).filter(Boolean).join(' ') : String(x);
const object = (x: unknown): Json => x && typeof x === 'object' && !Array.isArray(x) ? x as Json : {};

async function get(url: string, fresh: boolean): Promise<unknown> {
  const file = join(CACHE, createHash('md5').update(url).digest('hex') + '.json');
  if (!fresh) try { return JSON.parse(readFileSync(file, 'utf8')); } catch { /* not asked before, or a broken file: ask */ }
  let why = '';
  for (let i = 0; i < TRIES; i++) {
    const at = Math.max(Date.now(), last + PAUSE);
    last = at;
    await sleep(at - Date.now());
    let answer: Response, body: string;
    try { answer = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) }); body = await answer.text(); }
    catch (error) { why = String(error); await sleep(3000 * (i + 1)); continue; }
    if (answer.status === 429 || answer.status >= 500) { why = String(answer.status); await sleep(3000 * (i + 1)); continue; }
    if (!answer.ok) throw Error(`${answer.status} for ${url}`);
    const json: unknown = JSON.parse(body);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(`${file}.${process.pid}`, body);
    renameSync(`${file}.${process.pid}`, file);
    return json;
  }
  throw Error(`No answer from Open Archieven after ${TRIES} tries (${why}).`);
}

export interface Hit { ref: string; name: string; role: string; type: string; date: string; place: string; source: string }
export interface Question { name: string; place?: string | undefined; type?: string | undefined; source?: string | undefined; count?: number | undefined; fresh?: boolean }
/** `name` is the search text of Open Archieven: "Jan Jansen", "~Jansen" (alike), "Jansen & Bakker" (in one record), "… 1700-1720". */
export async function search(q: Question): Promise<{ total: number; hits: Hit[] }> {
  const url = new URL('https://api.openarchieven.nl/1.1/records/search.json');
  for (const [key, value] of Object.entries({ name: q.name, lang: 'nl', number_show: String(q.count ?? 40), sort: '4', eventplace: q.place, eventtype: q.type, sourcetype: q.source })) if (value) url.searchParams.set(key, value);
  const response = object(object(await get(url.href, q.fresh === true)).response);
  const hits = list(response.docs as Json | Json[]).map(d => {
    const day = object(d.eventdate);
    return { ref: `${text(d.archive_code)}:${text(d.identifier)}`, name: text(d.personname), role: text(d.relationtype), type: text(d.eventtype), date: [day.day, day.month, day.year].map(text).filter(Boolean).join('-'), place: list(d.eventplace).map(text).join('/'), source: text(d.sourcetype) };
  });
  return { total: Number(response.number_found ?? 0), hits };
}

export interface Entry { name: string; role: string; details: string }
export interface Deed { ref: string; url: string; type: string; date: string; year: number; place: string; people: Entry[]; source: string; remarks: string }

/** Takes the "a2a_" and "a2a:" off the field names. */
function bare(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(bare);
  return x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k.replace(/^a2a[_:]/, ''), bare(v)])) : x;
}
const day = (x: unknown): string => { const d = object(x); return [d.Day, d.Month, d.Year].map(text).filter(Boolean).join('-') || text(x); };

export function readDeed(ref: string, answer: unknown): Deed {
  let deed = object(list(bare(answer))[0]);
  if (deed.A2A) deed = object(list(deed.A2A)[0]);
  const event = object(list(deed.Event)[0]), source = object(deed.Source), reference = object(source.SourceReference), relations = list(deed.RelationEP).map(object);
  const people = list(deed.Person).map(object).map(p => {
    const pid = text(p.pid ?? p['@pid'] ?? object(p['@attributes']).pid);
    const known: [string, string][] = [['oud', text(p.Age)], ['geboren', [day(p.BirthDate), text(p.BirthPlace)].filter(Boolean).join(' te ')], ['beroep', text(p.Profession)], ['woont', text(p.Residence)], ['uit', text(p.Origin)], ['opmerking', text(p.PersonRemark)]];
    return { name: text(list(p.PersonName)[0]), role: relations.filter(r => text(r.PersonKeyRef) === pid).map(r => text(r.RelationType)).join('/'), details: known.filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ') };
  });
  return {
    ref, url: `https://www.openarchieven.nl/${ref}`, type: text(event.EventType), date: day(event.EventDate), year: Number(text(object(event.EventDate).Year)) || 0, place: text(event.EventPlace), people,
    source: [text(source.SourceType), text(source.SourcePlace), ...['InstitutionName', 'Archive', 'RegistryNumber', 'Folio', 'DocumentNumber', 'Book'].map(k => reference[k] ? `${k} ${text(reference[k])}` : '')].filter(Boolean).join(' | '),
    remarks: list(source.SourceRemark).map(text).join('; '),
  };
}

export async function record(ref: string): Promise<Deed> {
  const [archive, ...id] = ref.split(':');
  if (!archive || !id.length) throw Error(`"${ref}" is not archive:identifier.`);
  return readDeed(ref, await get(`https://api.openarchieven.nl/1.0/records/show.json?archive=${archive}&identifier=${encodeURIComponent(id.join(':'))}&lang=nl`, false));
}
