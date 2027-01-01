import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { servePreview } from './preview-reference.mjs';

// Ship the already-transformed first-paint JS, CSS and fonts with the deployment.
// Other chunks and unavailable immutable assets still use the normal site adapter.
export async function buildPageRuntime(output, home) {
  const server = createServer((req,res) => servePreview(req,res,{publicSite:true}));
  await new Promise((resolve,reject) => {
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const assets = new Set();
  const fonts = new Set();
  const allowed = /^\/_next\/static\/immutable\/(?:chunks|media)\/[\w.-]+\.(?:css|js|woff2?|otf|ttf)$/;
  const built = new Set();
  function discover(html) {
    const head = html.split('</head>',1)[0];
    for (const match of head.matchAll(/(?:src|href)="(\/_next\/static\/immutable\/[^"?#]+)/g)) {
      if (allowed.test(match[1])) assets.add(match[1]);
    }
  }
  async function get(path) {
    const response = await fetch(origin+path,{signal:AbortSignal.timeout(20000)});
    if (response.status !== 200) throw Error('HTTP '+response.status);
    return response;
  }
  async function save(path) {
    const response = await get(path);
    const type = response.headers.get('content-type') || '';
    if ((path.endsWith('.js') && !type.includes('javascript')) ||
        (path.endsWith('.css') && !type.includes('text/css')) || type.includes('text/html')) {
      throw Error('unexpected asset type');
    }
    const data = Buffer.from(await response.arrayBuffer());
    if (!data.length) throw Error('empty asset');
    if (path.endsWith('.css')) {
      for (const [,value] of data.toString('utf8').matchAll(/url\(["']?([^)'"]+)["']?\)/g)) {
        const url = new URL(value,origin+path);
        if (url.origin===origin && allowed.test(url.pathname) && /\.(?:woff2?|otf|ttf)$/.test(url.pathname)) fonts.add(url.pathname);
      }
    }
    const target=join(fileURLToPath(output),'__polani/page-runtime',path.slice('/_next/static/immutable/'.length));
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,data);
    built.add(path);
  }
  async function batch(paths,work) {
    const queue=[...paths];
    await Promise.all(Array.from({length:Math.min(queue.length,8)},async()=>{
      while(queue.length) {
        const path=queue.shift();
        try { await work(path); }
        catch(error) { console.warn('Using runtime delivery for',path,error.message); }
      }
    }));
  }
  try {
    discover(home);
    // Contact has no per-visitor HTML. Build the same branded document used by
    // the adapter once, keeping Flight requests on the normal router.
    const contactResponse = await get('/en/contact');
    const contact = await contactResponse.text();
    if (!contactResponse.headers.get('content-type')?.includes('text/html') ||
        !contact.includes('name="firstName"') || !contact.includes('/__polani/contact-')) {
      throw Error('Expected the branded Contact form and responsive photo');
    }
    discover(contact);
    await writeFile(new URL('__polani/contact.html',output),contact);
    await batch(['/en/3d','/en/residences','/en/residences/a-1-01','/en/about-the-investor','/en/faq','/en/privacy-policy'],
      async path=>discover(await (await get(path)).text()));
    await batch(assets,save);
    await batch([...fonts].filter(path => !built.has(path)),save);
    console.log('Built',built.size,'first-paint assets for direct delivery.');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
}
