// The distribution test (ArchitectureV1 rule 7): every shared module comes from a vendored archive that matches its receipt.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
const json = (path: string) => JSON.parse(read(path).toString('utf8'));

test('every vendored module matches its receipt, package.json, the lockfile and what is installed', () => {
  const receipt: { packages: { name: string; version: string; commit: string; archive: string; integrity: string }[] } = json('vendor/shared-modules-source.json');
  const pkg = json('package.json'), lock = json('package-lock.json');
  const own = Object.entries<string>({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([name]) => name.startsWith('@sjoerdvanloon/'));
  assert.deepEqual(receipt.packages.map(p => p.name).sort(), own.map(([name]) => name).sort());
  for (const p of receipt.packages) {
    assert.match(p.commit, /^[0-9a-f]{40}$/, p.name);
    assert.equal(`sha512-${createHash('sha512').update(read(p.archive)).digest('base64')}`, p.integrity, `${p.name}: archive`);
    assert.equal(pkg.devDependencies[p.name], `file:${p.archive}`, `${p.name}: package.json`);
    assert.equal(lock.packages[`node_modules/${p.name}`]?.integrity, p.integrity, `${p.name}: lockfile`);
    assert.equal(json(`node_modules/${p.name}/package.json`).version, p.version, `${p.name}: installed`);
  }
});

test('every setting the code reads is in settings.json and .env.example, without a value', () => {
  const names = json('settings.json').settings.map((s: { name: string }) => s.name).sort();
  const code = ['scripts/folder.ts', 'scripts/serve.ts', 'scripts/build.ts', 'scripts/tree.ts', 'research/cli.ts', 'research/openarchives.ts'].map(f => read(f).toString('utf8')).join('\n');
  assert.deepEqual([...new Set([...code.matchAll(/process\.env\.([A-Z_]+)/g)].map(m => m[1]))].sort(), names);
  assert.deepEqual([...read('.env.example').toString('utf8').matchAll(/^([A-Z_]+)=(.*)$/gm)].map(m => [m[1], m[2]]).sort(), names.map((n: string) => [n, '']));
});
