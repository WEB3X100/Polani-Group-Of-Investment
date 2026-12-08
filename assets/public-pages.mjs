import { footerMarkup, pickerMarkup, projectEmail, projectsDescription, projectsHeroImage, projectsHeroMarkup, projectsPath, taraMarkup, taraPath, taraStudioImage } from './projects-page.mjs';

export const publicOrigin = 'https://polani-group-of-investments.vercel.app';
export const publicFooter = '<footer class="polani-signature">' + footerMarkup + '</footer>';

const header = `
<a class="public-skip" href="#page-content">Skip to content</a>
<header class="public-nav">
  <details><summary>Menu</summary>
    <nav aria-label="Main navigation">
      <a href="/">Home</a><a href="/#about">About Us</a><a href="${projectsPath}">Projects</a><a href="/en/3d">3D Map</a><a href="/#faq">FAQ</a><a href="/en/privacy-policy">Privacy policy</a>
    </nav>
  </details>
  <a class="public-home" href="/" aria-label="Polani Group of Investments home"><img src="/__polani/plaza.png" alt="" width="85" height="35"></a>
  <a class="public-inquire" href="/en/contact">Inquire</a>
</header>`;

function page({ path, title, description, main, socialImage = projectsHeroImage }) {
  const metadata = title + ' | Polani Group of Investments';
  return `<!doctype html><html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="description" content="${description}">
  ${path ? '<link rel="canonical" href="' + publicOrigin + path + '">' : '<meta name="robots" content="noindex">'}
  <meta property="og:title" content="${metadata}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${publicOrigin + socialImage}">
  <meta name="twitter:card" content="summary_large_image">
  <title>${metadata}</title>
  <link rel="icon" href="/__polani/favicon.png" type="image/png">
  <link rel="stylesheet" href="/__polani/theme.css">
  <link rel="stylesheet" href="/__polani/public-site.css">
  <link rel="stylesheet" href="/__polani/projects.css">
  <script type="module" src="/__polani/project-investment.mjs"></script>
  </head><body class="public-site">${header}${main}${publicFooter}</body></html>\n`;
}

export const projectsPage = page({
  path: projectsPath, title: 'Projects', description: projectsDescription,
  main: `<main id="page-content"><section class="projects-hero">${projectsHeroMarkup}</section><section id="Picker" class="polani-project-picker" aria-label="Projects and investment calculator">${pickerMarkup}</section></main>`,
});

export const taraPage = page({
  path: taraPath, title: 'Tara Farms Plaza', socialImage: taraStudioImage,
  description: 'Explore Tara Farms Plaza, a neighborhood retail center in Anna, Texas, with a site plan, illustrative aerial view and project details.',
  main: '<main id="page-content"><section class="tara-detail">' + taraMarkup + '</section></main>',
});

export const contactPage = page({
  path: '/en/contact', title: 'Submit an inquiry', description: 'Contact Polani Group of Investments about project details and availability.',
  main: `<main class="public-text" id="page-content">
    <h1 class="heading-1">Submit an inquiry</h1>
    <p>For project details, availability, or an introduction, email our team. The button opens your email app so you can review and send your message.</p>
    <a class="public-cta" href="mailto:${projectEmail}?subject=Polani%20project%20inquiry" data-project-email>Email Polani</a>
    <p><a class="public-text-link" href="mailto:${projectEmail}">${projectEmail}</a></p>
    <p><a class="public-text-link" href="${projectsPath}#Picker">Back to projects</a></p>
  </main>`,
});

export const mapPage = page({
  path: '/en/3d', title: '3D Project Map', description: 'Explore Polani project locations across Dallas–Fort Worth on an interactive map.',
  main: '<main class="public-map" id="page-content"><h1 class="heading-1">Project map</h1><p>Explore Polani properties across Dallas–Fort Worth. Select a property by name or choose a pin to view its address, available photos and a Google Satellite link.</p><iframe src="/__polani/map/" title="Interactive Dallas–Fort Worth project map"></iframe></main>',
});

export const privacyPage = page({
  path: '/en/privacy-policy', title: 'Privacy policy', description: 'Website privacy and contact information for Polani Group of Investments.',
  main: `<main class="public-text" id="page-content">
    <h1 class="heading-1">Privacy policy</h1>
    <p>The investment calculator runs in your browser. It does not send your inputs to Polani Group Of Investments.</p>
    <p>If you email Polani Group Of Investments, the information you choose to provide is included in your message. The interactive map loads map data from OpenFreeMap. Google Satellite links open Google Maps.</p>
    <p>For privacy questions, email <a class="public-text-link" href="mailto:${projectEmail}">${projectEmail}</a>.</p>
  </main>`,
});

export const notFoundPage = page({
  title: 'Page not found', description: 'Find your way back to Polani Group of Investments.',
  main: `<main class="public-text" id="page-content"><h1 class="heading-1">Page not found</h1><p>The page may have moved.</p><a class="public-cta" href="${projectsPath}">Browse projects</a></main>`,
});

export const pages = new Map([
  [projectsPath, projectsPage], [taraPath, taraPage], ['/en/contact', contactPage],
  ['/en/3d', mapPage], ['/en/privacy-policy', privacyPage], ['/404', notFoundPage],
]);
