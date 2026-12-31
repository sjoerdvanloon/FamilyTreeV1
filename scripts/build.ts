// npm run build [-- --tree <folder>]          the public version in <folder>/out/public, plus /version.json
// npm run build -- --full [--tree <folder>]   everything, in <folder>/out/full: for this computer only
import { cpSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { writeVersionFile } from '@sjoerdvanloon/healthkit/version-file';
import type { Tree, View } from '../src/contract.ts';
import { publicTimeline, publicTree, storyIds } from '../src/privacy.ts';
import { folderOf, loadValid, ROOT } from './folder.ts';

const require = createRequire(import.meta.url);
/** The package's own src folder, found through its main entry. */
const sourceOf = (name: string) => dirname(require.resolve(name));

/** The files of src/ that the site uses. */
const SHARED = ['contract', 'dates', 'depth', 'know', 'lines', 'method', 'model', 'pedigree', 'worklist'];

export async function build(folder: string, full: boolean): Promise<string> {
  const { tree, timeline } = loadValid(folder);
  // Work out the public tree before touching the output: when it refuses, nothing half-made stays behind.
  const shown: Tree = full ? tree : publicTree(tree);
  const view: View = { view: full ? 'full' : 'public', timeline: full ? timeline.rounds : publicTimeline(timeline.rounds, tree, shown), stories: storyIds(tree, shown) };
  const out = join(folder, 'out', full ? 'full' : 'public');
  rmSync(out, { recursive: true, force: true });
  for (const part of ['data', 'site', 'src', 'media', 'mermaid']) mkdirSync(join(out, part), { recursive: true });

  cpSync(join(ROOT, 'site', 'index.html'), join(out, 'index.html'));
  cpSync(join(ROOT, 'site', 'style.css'), join(out, 'site', 'style.css'));
  // privacy.ts stays behind: the browser only gets what may be shown, so it has nothing to hide.
  for (const file of [...globSync('site/*.ts', { cwd: ROOT }), ...SHARED.map(name => `src/${name}.ts`)]) {
    const js = stripTypeScriptTypes(readFileSync(join(ROOT, file), 'utf8')).replace(/(from\s+'\.[^']*)\.ts'/g, "$1.js'");
    writeFileSync(join(out, file.replace(/\.ts$/, '.js')), js);
  }
  cpSync(sourceOf('@sjoerdvanloon/ui'), join(out, 'ui'), { recursive: true });
  cpSync(sourceOf('@sjoerdvanloon/ui-viz'), join(out, 'ui-viz'), { recursive: true });
  for (const part of ['ui', 'ui-viz']) cpSync(join(ROOT, 'vendor', 'LICENSE'), join(out, part, 'LICENSE'));

  // Mermaid draws the flowcharts of Werkwijze; it is a plain script, loaded only there. Its licences go with it.
  const mermaid = sourceOf('@mermaid-js/tiny');
  cpSync(join(mermaid, 'mermaid.tiny.js'), join(out, 'mermaid', 'mermaid.tiny.js'));
  for (const file of globSync('{LICENSE*,THIRD*}', { cwd: dirname(mermaid) })) cpSync(join(dirname(mermaid), file), join(out, 'mermaid', file));

  writeFileSync(join(out, 'data', 'tree.json'), JSON.stringify(shown));
  writeFileSync(join(out, 'data', 'view.json'), JSON.stringify(view));
  // Only the files of media records that are in this version.
  for (const m of shown.media) cpSync(join(folder, 'media', m.file), join(out, 'media', m.file));
  await writeVersionFile({ app: 'FamilyTree', out: join(out, 'version.json'), version: (JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string }).version });
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values } = parseArgs({ options: { tree: { type: 'string' }, full: { type: 'boolean' } } });
  try {
    const out = await build(folderOf(values.tree), values.full === true);
    console.log(`${values.full ? 'Everything, not for publishing' : 'Public version'}: ${out}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
