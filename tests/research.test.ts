import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patronyms, questions, summary, weigh } from '../research/link.ts';
import { firstName, isFatherName, likeSurname } from '../research/names.ts';
import { type Deed, readDeed } from '../research/openarchives.ts';

test('first names in Dutch, Latin and French come together, men and women apart', () => {
  const same = (...names: string[]) => assert.equal(new Set(names.map(firstName)).size, 1, names.map(n => `${n}=${firstName(n)}`).join(' '));
  same('Jan', 'Joannes', 'Johannes', 'Jean');
  same('Johanna', 'Joanna', 'Jenneke');
  same('Cornelis', 'Cornelius', 'Kees');
  same('Wilhelmina', 'Willemina', 'Guilielma');
  same('Adriaan', 'Adrianus', 'Arie');
  same('Dirk', 'Theodorus', 'Derk');
  same('Geertruij', 'Gertrudis', 'Geertruida');
  same('Petronella', 'Pieternella');
  for (const [a, b] of [['Johannes', 'Johanna'], ['Adrianus', 'Adriana'], ['Cornelius', 'Cornelia'], ['Petrus', 'Petronella'], ['Maria', 'Marinus']] as const) assert.notEqual(firstName(a), firstName(b));
});

test('a father\'s name gives his first name', () => {
  assert.ok(!isFatherName('Pietersse', 'Jan') && !isFatherName('Gerardus', 'Franciscus'));
  for (const [word, name] of [['Joannes', 'Jan'], ['Claes', 'Nicolaus'], ['Janse', 'Jan'], ['Jansen', 'Jan'], ['Janz', 'Joannes'], ['Joannis', 'Jan'], ['Pietersse', 'Petrus'], ['Hendricx', 'Henricus'], ['Aerts', 'Arnoldus'], ['Leenderts', 'Leonardus'], ['Willemsen', 'Wilhelmus']] as const) assert.ok(isFatherName(word, name), word);
  assert.deepEqual(patronyms('Willem Pietersse van den Voorbeeld'), ['Pietersse']);
});

const claim = { child: 'Willem Voorbeeld', partner: 'Bakker', father: 'Pieter Voorbeeld', mother: 'Smit', born: 1700 };
const deed = (type: string, year: number, ...people: [string, string][]): Deed => ({ ref: `x:${year}${people[0]?.[1]}`, type, date: `1-1-${year}`, year, place: 'Voorbeelddorp', source: '', url: '', remarks: '', people: people.map(([role, name]) => ({ role, name, details: '' })) });
const own = deed('Doop', 1700, ['Kind', 'Wilhelmus Voorbeeld'], ['Vader', 'Petrus Voorbeeld'], ['Moeder', 'Anna Smit']);
const sister = deed('Doop', 1703, ['Kind', 'Maria Voorbeeld'], ['Vader', 'Petrus Voorbeeld'], ['Moeder', 'Anna Smidt']);
const wedding = (name: string) => deed('Trouwen', 1726, ['Bruidegom', name], ['Bruid', 'Eva Bakker']);
const grandchild = deed('Doop', 1728, ['Kind', 'Petrus Voorbeeld'], ['Vader', 'Willem Voorbeeld'], ['Moeder', 'Eva Bakker'], ['Getuige', 'Maria Voorbeeld'], ['Getuige', 'Jan Smit']);
const rival = (father: string) => deed('Doop', 1705, ['Kind', 'Willem Voorbeeld'], ['Vader', father], ['Moeder', 'Eva Mulder']);

test('a link passes the three tests', () => {
  const found = weigh(claim, [own, sister, wedding('Willem Pietersse Voorbeeld'), grandchild]);
  assert.deepEqual([found.named.length, found.contradicted.length, found.rivals.length, found.otherCouples.length, found.family.length], [1, 0, 0, 0, 2]);
  assert.deepEqual(found.witnesses.map(w => [w.person.name, w.why]), [['Maria Voorbeeld', 'sibling'], ['Jan Smit', 'mother']]);
  assert.equal(summary(found), 'own records name the father: yes | only couple that fits: yes, in this index | family as witnesses: sibling and mother');
});

test('a link does not pass on a name alone', () => {
  assert.match(summary(weigh(claim, [own, wedding('Willem Voorbeeld')])), /father: not found .* witnesses: not found/);
  assert.match(summary(weigh(claim, [own, wedding('Willem Jansen Voorbeeld')])), /father: AGAINST/);
  assert.match(summary(weigh(claim, [own, wedding('Willem Jansen Voorbeeld'), wedding('Willem Pieters Voorbeeld')])), /DISAGREE/);
  assert.match(summary(weigh(claim, [])), /the couple was not found/);
});

test('a namesake counts until the own records rule him out', () => {
  assert.equal(weigh(claim, [own, rival('Klaas Voorbeeld')]).rivals.length, 1);
  assert.equal(weigh(claim, [own, rival('Klaas Voorbeeld'), wedding('Willem Pieters Voorbeeld')]).rivals.length, 0);
  assert.equal(weigh(claim, [own, rival('Pieter Voorbeeld'), wedding('Willem Pieters Voorbeeld')]).rivals.length, 1);
});

test('the questions stay within the hundred hits of one answer', () => {
  const all = questions(claim);
  assert.equal(all.filter(q => q.type === 'Doop').length, 6);
  assert.ok(all.at(-1)?.name.endsWith('1708-1712') || all.at(-1)?.name.endsWith('-1712'));
  assert.ok(all.at(-1)?.keep({ name: 'Wilhelmus Voorbeeld', role: 'Kind' }) && !all.at(-1)?.keep({ name: 'Klaas Voorbeeld', role: 'Getuige' }));
});

test('surnames may differ by a letter', () => {
  assert.ok(likeSurname('Jan van Dijck', 'van Dyk') && likeSurname('Bakker', 'Backer'));
  assert.ok(!likeSurname('Jansen', 'Pietersen') && !likeSurname('', 'Bakker'));
});

test('reads a record of Open Archieven', () => {
  const deed = readDeed('abc:1', [{
    a2a_Person: [{ pid: 'P1', a2a_PersonName: { a2a_PersonNameFirstName: { a2a_PersonNameFirstName: 'Jan' }, a2a_PersonNameLastName: { a2a_PersonNameLastName: 'Voorbeeld' } }, a2a_Age: { a2a_PersonAgeLiteral: '30 jaar' } }],
    a2a_Event: { a2a_EventType: { a2a_EventType: 'Overlijden' }, a2a_EventDate: { a2a_Year: { a2a_Year: '1850' }, a2a_Month: { a2a_Month: '5' }, a2a_Day: { a2a_Day: '3' } }, a2a_EventPlace: { a2a_Place: { a2a_Place: 'Voorbeelddorp' } } },
    a2a_RelationEP: { a2a_PersonKeyRef: { a2a_PersonKeyRef: 'P1' }, a2a_RelationType: { a2a_RelationType: 'Overledene' } },
    a2a_Source: { a2a_SourceType: { a2a_SourceType: 'BS Overlijden' }, a2a_SourceReference: { a2a_DocumentNumber: { a2a_DocumentNumber: '12' } } },
  }]);
  assert.deepEqual([deed.type, deed.date, deed.year, deed.place, deed.source], ['Overlijden', '3-5-1850', 1850, 'Voorbeelddorp', 'BS Overlijden | DocumentNumber 12']);
  assert.deepEqual(deed.people, [{ name: 'Jan Voorbeeld', role: 'Overledene', details: 'oud 30 jaar' }]);
});
