// A tree is a folder of its own, outside this repository: tree.json, timeline.json and media/. The code never holds family data.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Tree } from '../src/contract.ts';
import { EMPTY, type Timeline } from '../src/timeline.ts';
import { type Problem, validate } from '../src/validate.ts';

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const SCHEMA = JSON.parse(readFileSync(join(ROOT, 'contract', 'family-tree.schema.json'), 'utf8')) as object;

/** The folder given with --tree, or in FAMILYTREE_FOLDER, or the fictional example. */
export const folderOf = (given: string | undefined): string => resolve(given ?? process.env.FAMILYTREE_FOLDER ?? join(ROOT, 'example'));

export interface Loaded { folder: string; tree: Tree; timeline: Timeline; problems: Problem[] }
export function load(folder: string): Loaded {
  const file = join(folder, 'tree.json');
  if (!existsSync(file)) throw Error(`There is no tree.json in ${folder}. Make one with: npm run tree -- new <folder>`);
  const value: unknown = JSON.parse(readFileSync(file, 'utf8'));
  const problems = validate(value, SCHEMA), tree = value as Tree, times = join(folder, 'timeline.json');
  if (!problems.some(p => p.rule === 'shape')) for (const m of tree.media) if (!existsSync(join(folder, 'media', m.file))) problems.push({ level: 'error', rule: 'media-file', where: m.id, message: `media/${m.file} does not exist` });
  return { folder, tree, problems, timeline: existsSync(times) ? JSON.parse(readFileSync(times, 'utf8')) as Timeline : EMPTY };
}

/** The tree, or an error that lists what is wrong with it. */
export function loadValid(folder: string): Loaded {
  const loaded = load(folder), errors = loaded.problems.filter(p => p.level === 'error');
  if (errors.length) throw Error(`${errors.length} errors in ${folder}:\n${errors.map(line).join('\n')}`);
  return loaded;
}
export const line = (p: Problem): string => `  ${p.level === 'error' ? 'ERROR  ' : 'warning'} ${p.where} [${p.rule}] ${p.message}`;
export const saveTimeline = (folder: string, timeline: Timeline): void => writeFileSync(join(folder, 'timeline.json'), JSON.stringify(timeline, null, 1) + '\n');
