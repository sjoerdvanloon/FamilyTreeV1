import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstName, likeSurname } from '../research/names.ts';
import { readDeed } from '../research/openarchives.ts';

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
