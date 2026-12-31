// The scripts as they are used: a new tree outside the repository, its rounds, and both builds.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { build } from '../scripts/build.ts';
import { ROOT } from '../scripts/folder.ts';

const temp = mkdtempSync(join(tmpdir(), 'familytree-'));
after(() => rmSync(temp, { recursive: true, force: true }));
const run = (...args: string[]) => new Promise<{ code: number; out: string }>(done => execFile(process.execPath, [join(ROOT, 'scripts', 'tree.ts'), ...args], (error, stdout, stderr) => done({ code: error ? 1 : 0, out: stdout + stderr })));
const copy = (name: string) => { const to = join(temp, name); cpSync(join(ROOT, 'example'), to, { recursive: true, filter: f => !/[\\/]out$/.test(f) }); return to; };
const everything = (folder: string) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name));

test('the public build holds no trace of the living, in any file', async () => {
  const out = await build(copy('public'), false), files = everything(out);
  for (const file of ['index.html', 'site/app.js', 'site/method.js', 'src/model.js', 'src/method.js', 'ui/lists.mjs', 'mermaid/mermaid.tiny.js', 'mermaid/LICENSE', 'ui/LICENSE', 'ui-viz/LICENSE', 'ui/elements.mjs', 'ui-viz/index.mjs', 'data/tree.json', 'media/prentje-voorbeeld.svg', 'version.json']) assert.ok(existsSync(join(out, file)), file);
  for (const file of files) for (const name of ['Noor', 'Daan', 'telefoonnummer', 'aambeeld']) assert.doesNotMatch(readFileSync(file, 'utf8'), new RegExp(`\\b${name}\\b`), `${file}: ${name}`);
  assert.ok(!readFileSync(join(out, 'site', 'app.js'), 'utf8').includes(".ts'"), 'the browser gets .js imports');
  assert.equal(JSON.parse(readFileSync(join(out, 'version.json'), 'utf8')).schema, 1);
});

test('the full build holds everybody, and stays apart from the public one', async () => {
  const folder = copy('full'), out = await build(folder, true);
  assert.equal(out, join(folder, 'out', 'full'));
  assert.ok(readFileSync(join(out, 'data', 'tree.json'), 'utf8').includes('Noor'));
});

test('a refused build leaves the last good one alone', async () => {
  const folder = copy('refused'), file = join(folder, 'tree.json'), out = await build(folder, false), before = readFileSync(join(out, 'data', 'tree.json'), 'utf8');
  writeFileSync(file, readFileSync(file, 'utf8').replace('Bakker in Voorbeelddorp.', 'Vader van Daan Voorbeeld.'));
  await assert.rejects(build(folder, false), /may be alive/);
  assert.equal(readFileSync(join(out, 'data', 'tree.json'), 'utf8'), before);
});

test('a new tree starts valid, asks for a round after a change, and never lands in this repository', async () => {
  const folder = join(temp, 'nieuw'), made = await run('new', folder, '--title', 'Familie Proef', '--given', 'Kim', '--surname', 'Proef', '--sex', 'f');
  assert.equal(made.code, 0, made.out);
  assert.equal((await run('check', '--tree', folder)).code, 0);
  assert.match((await run('worklist', '--tree', folder)).out, /Generation 1: 1 of 1 known.*<- work here[\s\S]*family-papers/);
  const file = join(folder, 'tree.json'), tree = JSON.parse(readFileSync(file, 'utf8'));
  tree.people.push({ id: 'p2', given: 'Sam', surname: 'Proef', sex: 'm' });
  writeFileSync(file, JSON.stringify(tree));
  assert.match((await run('check', '--tree', folder)).out, /\[round\]/);
  assert.equal((await run('round', 'Vader gevonden', '--tree', folder)).code, 0);
  assert.equal((await run('check', '--tree', folder)).code, 0);
  assert.match((await run('new', folder, '--title', 'X')).out, /not empty/);
  assert.match((await run('new', join(ROOT, 'familie'), '--title', 'X')).out, /outside this repository/);
  assert.ok(!existsSync(join(ROOT, 'familie')));
});
