import { contactPath, pickerMarkup, projectEmail, projectsDescription, projectsHeroImage, projectsHeroMarkup, projectsPath, taraMarkup, taraPath, taraStudioImage } from './projects-page.mjs';

export const publicOrigin = 'https://polani-group-of-investments.vercel.app';
export const footerIncludes = '<link rel="stylesheet" href="/__polani/site-footer.css"><script src="/__polani/footer-controls.js" defer></script>';
export const publicFooter = `
<footer class="polani-footer polani-footer-native">
  <div class="polani-footer-content">
    <section aria-labelledby="footer-heading">
      <h2 id="footer-heading">Join the world of Polani Group of Investments</h2>
      <p>Subscribe to join our community and stay up to date.</p>
      <form class="polani-footer-form" action="mailto:${projectEmail}" method="post" enctype="text/plain" aria-describedby="footer-form-note">
        <div class="polani-footer-names">
          <label>First name<input name="First name" autocomplete="given-name" required></label>
          <label>Last name<input name="Last name" autocomplete="family-name" required></label>
        </div>
        <label>Email<input name="Email" type="email" autocomplete="email" required></label>
        <div class="polani-footer-consent">
          <input id="footer-consent" type="checkbox" required>
          <div><label for="footer-consent">I consent to my information being collected in accordance with the Polani Group of Investments</label> <a href="/en/privacy-policy">Privacy policy</a>.</div>
        </div>
        <button type="submit">Let’s begin</button>
        <small id="footer-form-note">Opens an email draft for you to send.</small>
      </form>
    </section>
    <nav aria-label="Footer navigation">
      <ul>
        <li><a href="/">Home</a></li>
        <li><a href="/en/3d">3D Experience</a></li>
        <li><a href="${projectsPath}">Projects</a></li>
        <li><a href="/en#Around">Location</a></li>
        <li><a href="/en/contact">Contact</a></li>
        <li><a href="/en/about-the-investor">About Us</a></li>
      </ul>
      <ul class="polani-footer-resources">
        <li><a href="/en/faq">FAQ</a></li>
        <li><a href="/en/privacy-policy">Privacy policy</a></li>
      </ul>
    </nav>
    <ul class="polani-footer-social" aria-label="Social media"><li>Instagram</li><li>Linkedin</li><li>Facebook</li></ul>
    <div class="polani-footer-contact">
      <p>Project renderings are illustrative. For details about a property, contact our team.</p>
      <p>For direct inquiries, our team is available at <a href="tel:+12144058566">+1 (214) 405-8566</a></p>
    </div>
  </div>
  <div class="polani-footer-signoff">
    <small>©${new Date().getFullYear()}. All Rights Reserved.</small>
    <p>Polani Group of Investments</p>
  </div>
</footer>`;

const header = `
<a class="public-skip" href="#page-content">Skip to content</a>
<header class="public-nav">
  <details><summary>Menu</summary>
    <nav aria-label="Main navigation">
      <a href="/">Home</a><a href="/en/about-the-investor">About Us</a><a href="${projectsPath}">Projects</a><a href="/en/3d">3D Map</a><a href="/en/faq">FAQ</a><a href="/en/privacy-policy">Privacy policy</a>
    </nav>
  </details>
  <a class="public-home" href="/" aria-label="Polani Group of Investments home"><img src="/__polani/plaza.png" alt="" width="85" height="35"></a>
  <a class="public-inquire" href="/en/contact">Inquire</a>
</header>`;

function page({ path, title, description, main, script, socialImage = projectsHeroImage }) {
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
  <link rel="stylesheet" href="/__polani/site-typography.css">
  <link rel="stylesheet" href="/__polani/public-site.css">
  <link rel="stylesheet" href="/__polani/projects.css">
  ${footerIncludes}
  <script type="module" src="/__polani/project-investment.mjs"></script>
  ${script ? '<script src="' + script + '" defer></script>' : ''}
  </head><body class="public-site polani-site">${header}${main}${publicFooter}</body></html>\n`;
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

export function renderContactPage(contactForm) {
  return page({
    path: contactPath, title: 'Contact', description: 'Contact Polani Group of Investments to discuss real estate projects and availability.',
    script: '/__polani/contact-controls.js',
    main: `<main class="public-text public-contact" id="page-content">
      <div>
        <h1 class="heading-1">Contact</h1>
        <p>Tell us what type of property you’re interested in and when you’re looking to move forward.</p>
        <p><a class="public-text-link" href="mailto:${projectEmail}">${projectEmail}</a></p>
        <p><a class="public-text-link" href="tel:+12144058566">+1 (214) 405-8566</a></p>
      </div>
      ${contactForm}
    </main>`,
  });
}

export const mapPage = page({
  path: '/en/3d', title: '3D Explorer', description: 'Explore Polani project locations across Dallas–Fort Worth on an interactive map.',
  main: '<main class="public-map" id="page-content"><h1 class="heading-1">3D Explorer</h1><p>Explore Polani properties across Dallas–Fort Worth. Select a property by name or choose a pin to view its address, available photos and a Google Satellite link.</p><iframe src="/__polani/map/" title="Interactive Dallas–Fort Worth project map"></iframe></main>',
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
  [projectsPath, projectsPage], [taraPath, taraPage],
  ['/en/3d', mapPage], ['/en/privacy-policy', privacyPage], ['/404', notFoundPage],
]);
