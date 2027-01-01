import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localFiles, pagePhotos, explorerLighting, renderHomePortfolio } from './preview-reference.mjs';
import { stylesheets } from './site-styles.mjs';
import { buildPageRuntime } from './build-page-runtime.mjs';

const output = new URL('../dist/', import.meta.url);
await rm(output, { force: true, recursive: true });
await mkdir(output);

await Promise.all([...localFiles].filter(([route]) => route.startsWith('/__polani/') || route.startsWith('/home/') || pagePhotos.has(route) || route === explorerLighting)
  .map(async ([route, [file]]) => {
    const name = route.endsWith('/') ? route.slice(1) + 'index.html' : route.slice(1);
    const target = join(fileURLToPath(output), name);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(new URL(file, new URL('./preview-reference.mjs', import.meta.url)), target);
  }));
for (const [route, css] of stylesheets) await writeFile(new URL(route.slice(1), output), css);
const home = renderHomePortfolio(await readFile(new URL('../assets/homepage.html',import.meta.url),'utf8'));
await writeFile(new URL('__polani/home.html',output),home);
await buildPageRuntime(output,home);
await writeFile(new URL('robots.txt', output), 'User-agent: *\nAllow: /\nSitemap: https://polani-group-of-investments.vercel.app/sitemap.xml\n');
