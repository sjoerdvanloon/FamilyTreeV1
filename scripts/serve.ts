// npm run dev [-- --tree <folder>]   the whole tree on this computer (127.0.0.1 only)
// npm run dev:public                 the version without people who may be alive
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { build } from './build.ts';
import { folderOf } from './folder.ts';

const { values } = parseArgs({ options: { tree: { type: 'string' }, public: { type: 'boolean' }, port: { type: 'string' } } });
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const port = Number(values.port ?? process.env.PORT ?? 4190), root = await build(folderOf(values.tree), !values.public);

createServer((req, res) => {
  let file: string;
  try { file = resolve(root, '.' + decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)); } catch { res.writeHead(400).end(); return; }
  if (file === root) file = join(root, 'index.html');
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(file));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port} (${values.public ? 'public version' : 'everything'}) from ${root}`));
