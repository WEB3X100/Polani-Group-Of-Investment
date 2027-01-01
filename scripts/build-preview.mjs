import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localFiles, pagePhotos, explorerLighting } from './preview-reference.mjs';
import { stylesheets } from './site-styles.mjs';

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
await writeFile(new URL('robots.txt', output), 'User-agent: *\nAllow: /\nSitemap: https://polani-group-of-investments.vercel.app/sitemap.xml\n');
