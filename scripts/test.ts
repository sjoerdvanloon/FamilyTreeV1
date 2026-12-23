// Runs the tests and fails on a skipped or todo test too (ArchitectureV1, rule 33).
import { globSync } from 'node:fs';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';

let bad = 0, passed = 0;
const stream = run({ files: globSync('tests/*.test.ts'), concurrency: true });
stream.on('test:fail', () => { bad++; });
stream.on('test:pass', event => { if (event.skip !== undefined || event.todo !== undefined) bad++; else passed++; });
stream.on('end', () => {
  if (!bad && passed) return;
  console.error(`${bad} failed, skipped or todo; ${passed} passed.`);
  process.exitCode = 1;
});
stream.compose(new spec()).pipe(process.stdout);
