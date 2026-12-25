/* Copies a Unity WebGL build into the site, with its big files Brotli-compressed.
   Usage: node scripts/add-game-build.mjs <build folder> <game slug>
   vercel.json (and vite.config.ts locally) send the matching Content-Encoding. */
import { cp, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import zlib from 'node:zlib';

const brotli = promisify(zlib.brotliCompress);
const [from, slug] = process.argv.slice(2);
if (!from || !/^[a-z0-9-]+$/.test(slug ?? '')) {
  console.error('Usage: node scripts/add-game-build.mjs <build folder> <game slug>');
  process.exit(1);
}

const builds = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'game-builds');
const to = path.join(builds, slug);
const temp = path.join(builds, `.${slug}.new`);
const SKIP = new Set(['listen', 'Build', '.DS_Store']);
const COMPRESS = /\.(data|wasm|framework\.js)$/;

const html = await readFile(path.join(from, 'index.html'), 'utf8');
if (!html.includes("EXT = ''") || html.includes('__VERSION__')) throw new Error('index.html is not a finished Mango build');

await rm(temp, { recursive: true, force: true });
await mkdir(path.join(temp, 'Build'), { recursive: true });
for (const name of await readdir(from)) {
  if (!SKIP.has(name)) await cp(path.join(from, name), path.join(temp, name), { recursive: true });
}
await writeFile(path.join(temp, 'index.html'), html.replace("EXT = ''", "EXT = '.br'"));

await Promise.all(
  (await readdir(path.join(from, 'Build'))).map(async (name) => {
    const source = path.join(from, 'Build', name);
    const target = path.join(temp, 'Build', name);
    if (!COMPRESS.test(name)) return cp(source, target);
    const raw = await readFile(source);
    const small = await brotli(raw, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
        [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: (await stat(source)).size,
      },
    });
    await writeFile(`${target}.br`, small);
    console.log(`${name}: ${(raw.length / 1e6).toFixed(1)} MB -> ${(small.length / 1e6).toFixed(1)} MB`);
  }),
);

/* Swapped in only once everything is there. */
await rm(to, { recursive: true, force: true });
await rename(temp, to);
console.log(`Ready: public/game-builds/${slug}`);
