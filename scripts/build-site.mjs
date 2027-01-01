import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { footerIncludes, pages, publicFooter, publicOrigin, renderContactPage } from '../assets/public-pages.mjs';
import { contactPath, projectEmail } from '../assets/projects-page.mjs';
import { aboutIntro, aboutPortfolio } from '../assets/about-content.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'dist');
const source = process.argv[2] ? resolve(process.argv[2]) : join(root, 'index.html');
const home = await readFile(source, 'utf8');
if (!home.includes('id="contact-form"') || home.includes('belgradearbor.rs')) {
  throw new Error('The build needs the original Polani homepage from main.');
}
const originalContactForm = home.match(/<form class="contact-form" id="contact-form"[^>]*>[\s\S]*?<\/form>/)?.[0];
if (!originalContactForm) throw new Error('The homepage contact form is missing.');
const contactForm = originalContactForm
  .replace('method="post"', 'action="mailto:' + projectEmail + '" method="post" enctype="text/plain"')
  .replace('All fields are required. Preview only. Your details stay in this tab.', 'All fields are required. Opens an email draft for you to send.')
  .replace('class="button" type="submit" disabled>Preview inquiry', 'class="button public-cta" type="submit">Email Polani');
const builtPages = new Map([...pages, [contactPath, renderContactPage(contactForm)]]);

const siteAssets = {
  'theme.css': 'polani-theme.css',
  'site-typography.css': 'assets/site-typography.css',
  'public-site.css': 'assets/public-site.css',
  'projects.css': 'assets/projects.css',
  'project-investment.mjs': 'assets/project-investment.mjs',
  'project-display.woff2': 'assets/project-display.woff2',
  'project-display-OFL.txt': 'assets/project-display-OFL.txt',
  'favicon.png': 'assets/polani-favicon.png',
  'plaza.png': 'assets/polani-plaza.png',
  'projects-hero.webp': 'assets/projects-hero.webp',
  'projects-hero-mobile.webp': 'assets/projects-hero-mobile.webp',
  'tara-farms-site-plan.webp': 'assets/polani-tara-farms-site-plan.webp',
  'tara-farms-cutout.webp': 'assets/tara-farms-cutout.webp',
  'tara-farms-cutout-mobile.webp': 'assets/tara-farms-cutout-mobile.webp',
  'footer-background.webp': 'assets/polani-footer-background.webp',
  'site-footer.css': 'assets/site-footer.css',
  'footer-controls.js': 'assets/footer-controls.js',
  'contact-controls.js': 'assets/contact-controls.js',
};

await Promise.all(['__polani', 'assets'].map((path) => mkdir(join(output, path), { recursive: true })));
await Promise.all([
  ...Object.entries(siteAssets).map(([target, file]) => copyFile(join(root, file), join(output, '__polani', target))),
  ...['assets/imagery-v3', 'review'].map((path) => cp(join(root, path), join(output, path), { recursive: true })),
  cp(join(root, 'assets/polani-map'), join(output, '__polani/map'), { recursive: true }),
  cp(join(root, 'assets/project-views'), join(output, '__polani/project-views'), { recursive: true }),
  cp(join(root, 'assets/flagship'), join(output, '__polani/flagship'), { recursive: true }),
  copyFile(join(root, 'assets/flagship.mjs'), join(output, '__polani/flagship.mjs')),
  ...['portfolio-returns.css', 'portfolio-returns.js', 'portfolio-returns.json'].map((file) => copyFile(join(root, file), join(output, file))),
  ...['logo.svg', 'frontage.webp', 'polani-sculpted-white-gold.svg', 'polani-stacked.svg'].map((file) => copyFile(join(root, 'assets', file), join(output, 'assets', file))),
]);

const homepage = home
  .replace('</head>', footerIncludes + '<link rel="stylesheet" href="/__polani/site-typography.css"></head>')
  .replace('<body>', '<body class="polani-site">')
  .replaceAll(/(src|href|srcset)="(assets\/|portfolio-returns)/g, '$1="/$2')
  .replaceAll(/(,\s+)assets\//g, '$1/assets/')
  .replace('<a href="#portfolio">Portfolio</a>', '<a href="/en/residences">Projects</a>')
  .replace('<a href="#contact" class="nav-cta">', '<a href="/en/contact" class="nav-cta">')
  .replace('<a class="button" href="#portfolio">Explore the portfolio</a>', '<a class="button" href="/en/residences">Explore projects</a>')
  .replace(/(<section class="section light intro" id="about">[\s\S]*?<div><p>)[^<]+<\/p><small class="vision-status">[^<]+<\/small>/,
    (_, opening) => opening + aboutIntro + '</p><p>' + aboutPortfolio + '</p>')
  .replace(/<footer>[\s\S]*?<\/footer>/, publicFooter);

await writeFile(join(output, 'index.html'), homepage);
await writeFile(join(output, 'robots.txt'), 'User-agent: *\nDisallow:\nSitemap: ' + publicOrigin + '/sitemap.xml\n');
await writeFile(join(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n'
  + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + [...builtPages.keys()].filter((path) => path !== '/404').map((path) => '<url><loc>' + publicOrigin + path + '</loc></url>').join('\n')
  + '\n</urlset>\n');
await Promise.all([...builtPages].map(async ([path, html]) => {
  const target = join(output, path.slice(1) + '.html');
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, html);
}));
console.log('Built the Polani homepage and ' + builtPages.size + ' standalone pages.');
