// npm run tree -- <command> [--tree <folder>]
//   check                      the contract and its rules, and whether the last round is recorded
//   worklist [p12]             what to do next, or what is open for one person
//   lines                      the longest lines, how far each is proven, and the weak links that carry most
//   round "Title" [--report "What was found"]   record what changed since the last round
//   new <folder> --title "Familie Jansen" [--given Jan --surname Jansen --sex m]
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fullName, type Tree } from '../src/contract.ts';
import { lines } from '../src/lines.ts';
import { difference, EMPTY, isEmpty, record, snapshot } from '../src/timeline.ts';
import { currentGeneration, STEP_WORDS, worklist } from '../src/worklist.ts';
import { folderOf, line, load, loadValid, ROOT, saveTimeline } from './folder.ts';

const text = { type: 'string' } as const;
const { values, positionals: [command, argument] } = parseArgs({ allowPositionals: true, options: { tree: text, report: text, title: text, given: text, surname: text, sex: text } });

try {
  if (command === 'check') check();
  else if (command === 'worklist') work();
  else if (command === 'lines') longLines();
  else if (command === 'round') round();
  else if (command === 'new') make();
  else throw Error('Use: npm run tree -- check | worklist [p12] | lines | round "Title" | new <folder> --title "…"');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

function check() {
  const { folder, tree, timeline, problems } = load(folderOf(values.tree));
  if (!problems.some(p => p.level === 'error') && !isEmpty(difference(timeline.state, snapshot(tree)))) problems.push({ level: 'error', rule: 'round', where: 'timeline.json', message: 'changes are not recorded yet: npm run tree -- round "Title"' });
  for (const p of problems) console.log(line(p));
  const errors = problems.filter(p => p.level === 'error').length;
  console.log(`${folder}: ${errors} errors, ${problems.length - errors} warnings.`);
  if (errors) process.exitCode = 1;
}

function work() {
  const { tree } = loadValid(folderOf(values.tree)), tasks = worklist(tree), now = currentGeneration(tasks);
  if (argument) {
    const task = tasks.find(t => t.ancestor.person.id === argument);
    if (!task) throw Error(`${argument} is not an ancestor in this tree.`);
    print(task);
    return;
  }
  for (const generation of new Set(tasks.map(t => t.ancestor.generation))) {
    const here = tasks.filter(t => t.ancestor.generation === generation), places = 2 ** (generation - 1);
    const proven = here.filter(t => t.ancestor.link?.grade === 'A').length;
    console.log(`Generation ${generation}: ${here.length} of ${places} known${generation > 1 ? `, ${proven} documented` : ''}, ${here.filter(t => t.passed).length} done${generation === now ? '   <- work here' : ''}`);
  }
  if (now === undefined) { console.log('\nEvery known ancestor is done: a generation further.'); return; }
  console.log(`\nOpen in generation ${now}, in this order:`);
  for (const task of tasks) if (task.ancestor.generation === now && !task.passed) print(task);
}

function print({ ancestor, born, open }: ReturnType<typeof worklist>[number]) {
  console.log(`\n${ancestor.person.id} ${fullName(ancestor.person)}${born === undefined ? '' : `, born about ${born}`}`);
  for (const step of open) console.log(`  [ ] ${step.padEnd(23)} ${STEP_WORDS[step]}`);
  if (!open.length) console.log('  Every step is done.');
}

function longLines() {
  const { longest, weak } = lines(loadValid(folderOf(values.tree)).tree), most = 25;
  console.log('The longest line behind every great-grandparent:');
  for (const { end, safe } of longest) console.log(`  ${end.generation} generations to ${end.person.id} ${fullName(end.person)}, proven up to generation ${safe}`);
  if (!weak.length) { console.log('\nNo weak links: every line holds to its end.'); return; }
  console.log('\nThe first weak link of a line, the one that carries most ancestors first:');
  for (const { ancestor: a, behind } of weak.slice(0, most)) console.log(`  ${a.link?.id} (${a.link?.grade}) generation ${a.generation}, carries ${behind}: ${a.person.id} ${fullName(a.person)} as parent of ${a.link?.to}`);
  if (weak.length > most) console.log(`  and ${weak.length - most} more`);
}

function round() {
  if (!argument) throw Error('Give the round a title.');
  const { folder, tree, timeline } = loadValid(folderOf(values.tree));
  const next = record(timeline, tree, argument, new Date().toISOString().slice(0, 16) + 'Z', values.report), added = next.rounds[0];
  saveTimeline(folder, next);
  console.log(`${argument}: ${added?.people.length} people, ${added?.facts.length} facts, ${added?.sources.length} sources, ${added?.raised.length} links better proven.`);
}

function make() {
  if (!argument || !values.title) throw Error('Use: npm run tree -- new <folder> --title "Familie Jansen"');
  const folder = resolve(argument), sex = values.sex ?? 'unknown';
  if (existsSync(folder) && readdirSync(folder).some(name => name !== '.git')) throw Error(`${folder} is not empty.`);
  if (folder.startsWith(ROOT)) throw Error('Put the tree outside this repository, so family data never gets into it.');
  if (sex !== 'm' && sex !== 'f' && sex !== 'unknown') throw Error('--sex is m, f or unknown.');
  const tree: Tree = { schema: 1, title: values.title, root: 'p1', people: [{ id: 'p1', given: values.given ?? '', surname: values.surname ?? '', sex }], facts: [], links: [], sources: [], media: [], searches: [] };
  mkdirSync(join(folder, 'media'), { recursive: true });
  writeFileSync(join(folder, 'tree.json'), JSON.stringify(tree, null, 2) + '\n');
  saveTimeline(folder, record(EMPTY, tree, 'Start', new Date().toISOString().slice(0, 16) + 'Z'));
  writeFileSync(join(folder, 'media', '.gitkeep'), '');
  writeFileSync(join(folder, '.gitignore'), '# The built sites; out/full holds people who are alive\nout/\n.env*\n');
  writeFileSync(join(folder, 'AGENTS.md'), `# ${values.title}

Private family data, in the contract of https://github.com/sjoerdvanloon/FamilyTreeV1 (read its contract/README.md and the skill
stamboom-onderzoek there before changing anything). Keep this repository private.

Run from the FamilyTreeV1 folder, with \`--tree ${folder.replaceAll('\\', '/')}\` behind each:

- \`npm run tree -- worklist\`: what to do next. Follow its order.
- \`npm run tree -- lines\`: the longest lines and their weak links.
- \`npm run tree -- check\`: before every commit.
- \`npm run tree -- round "Title" --report "What was found"\`: after every round.
- \`npm run dev\` shows everything on this computer; \`npm run build\` writes the public version to out/public.
`);
  console.log(`${folder} is ready. Next: npm run tree -- worklist --tree "${folder}"`);
}
