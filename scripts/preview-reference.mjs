import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { renderDevelopmentCards } from '../assets/development-cards.mjs';
import { pickerMarkup as projectPickerMarkup, portfolioDetails, taraMarkup as taraDetailMarkup, projectsHeroImage, projectsHeroMobileImage, projectsHeroCopy, taraStudioImage, taraStudioMobileImage } from '../assets/projects-page.mjs';
import { portfolioProjects, aerialPath, detailPhoto, detailPath, portfolioDescription } from '../assets/polani-map/projects.mjs';
import { aboutPath } from '../assets/about-content.mjs';
import { integrateFlagshipExplorer } from '../assets/flagship-explorer.mjs';
import { heroDesktop, heroHeading, heroMobile, heroPoster, playHeroFilm, stillPreference } from '../assets/flagship-hero.mjs';
import { deferIntroRuntime, prepareHomeLoading } from '../assets/mobile-loading.mjs';
import { appStyles, standaloneStyles, stylesheets, bundleHead } from './site-styles.mjs';
import { flagshipPath, flagshipInner, flagshipProject, flagshipSummary } from '../assets/flagship.mjs';
import { mapPage, explorerPlanPage, notFoundPage } from '../assets/public-pages.mjs';
import { publicOrigin, socialImagePath, updateDocumentMetadata, updateFlightMetadata, portfolioSchema } from '../assets/site-metadata.mjs';
import { aboutHtmlRewriter, replaceAboutFlightCopy } from '../assets/about-preview.mjs';

import { replaceReleaseMarkup, replaceReleasePayload, updateReleaseCopy } from '../assets/release-copy.mjs';

const projectDetails = new Map([[flagshipPath, flagshipInner], ...portfolioDetails]);
const publicPages = new Set([...projectDetails.keys(),'/en','/en/3d','/en/residences','/en/residences/a-1-01','/en/contact','/en/about-the-investor','/en/faq','/en/privacy-policy']);
const runtimeAsset = /^\/(?:_next\/static\/|_next\/image$|__preview-environment\/|(?:home|faq|about-the-investor|residences|single-appartment|contact|glb|fonts|icons|images|models|3d)\/)[^?]*$/;
const rootAsset = /^\/[a-z0-9_-]+\.(?:webp|png|jpg|jpeg|svg|woff2|mp4|glb|hdr)$/i;

const reference = new URL('https://belgradearbor.rs');
const port = Number(process.env.POLANI_PREVIEW_PORT || 4173);
const environmentPrefix = '/__preview-environment/';
export const explorerLighting = environmentPrefix + 'kiara_1_dawn_1k.hdr';
const environmentPath = '/pmndrs/drei-assets/456060a26bbeb8fdf79326f224b6d99b8bcce736/hdri/';
const heroVideoMarkup = '<video muted="" playsInline="" preload="auto" poster="' + heroPoster + '" class="block h-full w-full object-cover"></video>';
// Discover the selected file during HTML parsing. Hydration keeps the same source.
const heroVideoBootstrap = '<script>{const script=document.currentScript;if(!matchMedia(' + JSON.stringify(stillPreference) + ').matches)script.previousElementSibling.src='
  + 'matchMedia("(max-width: 600px)").matches?' + JSON.stringify(heroMobile) + ':' + JSON.stringify(heroDesktop)
  + ';script.remove()}</script>';
const faviconPath = '/__polani/favicon.png';
const locationArt = '/__polani/location-vision.webp';
const projectMapUrl = '/__polani/map/';
const explorerPath = '/en/3d';
const explorerRoutingScript = '/__polani/explorer-routing.js';
const projectMapTitle = 'Polani projects across Dallas–Fort Worth';
const installmentAerial = '/__polani/installment-aerial-4k.webp';
const installmentAerialMobile = '/__polani/installment-aerial-1600.webp';
const installmentAerialDesktop = '/__polani/installment-aerial-2560.webp';
const installmentAerialAlt = 'Aerial view of a waterfront residential neighborhood';
const trackRecordMetrics = [
  ['2005', 'Year Farhad started in real estate'],
  ['Over 10', 'Projects completed'],
  ['50,000+', 'Square feet delivered'],
];
const trackRecordMarkup = '<div class="installment-trigger trigger">'
  + '<div class="installment-reveal-image"><div class="reveal-image-zoom">'
  + '<picture><source media="(max-width: 767px)" srcset="' + installmentAerialMobile + '">'
  + '<source media="(max-height: 1120px) and (max-width: 2200px)" srcset="' + installmentAerialDesktop + '">'
  + '<img class="installment-parallax" src="' + installmentAerial + '" alt="' + installmentAerialAlt + '" loading="lazy" decoding="async">'
  + '</picture></div></div><div class="installment-reveal-content"><div class="track-record">'
  + '<h2 class="heading-2 text-cream-dark">Our Track Record</h2><dl class="track-record-metrics">'
  + trackRecordMetrics.map(([value, label]) => '<div><dt>' + label + '</dt><dd class="heading-2 text-accent italic">' + value + '</dd></div>').join('')
  + '</dl><a class="investment-explore" href="/en/residences#Picker">Explore your investment scenario '
  + '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7"/></svg>'
  + '</a></div></div></div>';
const retiredCommercialRoute = /^\/(?:(en|sr)\/)?(?:business|retail-spaces)(?:\/|$)/;
const serbianPrefix = /^\/sr(?=\/|$)/i;
const legacyUnprefixedPage = /^\/(?:3d|about-the-investor|contact|faq|privacy-policy|residences)(?:\/[a-z0-9-]+)*\/?$/i;
const privacyPolicyRoute = /^\/(?:(?:en|sr)\/)?privacy-policy\/?$/;
const privacyContactEmail = 'Info@polaniginvestments.com';
const taraDetailRoute = /^\/(?:(?:en|sr)\/)?residences\/a-1-01\/?$/;
const taraProjectMetaDescription = 'Explore Tara Farms Plaza, a neighborhood retail center in Anna, Texas, with an illustrative aerial view and project details.';
const locationQuoteStart = 'Great investments begin with the right location. Across Dallas–Fort Worth, we bring together commercial opportunity, community needs and a long-term ';
const locationQuoteEnd = ' to create spaces with enduring purpose';
const developmentsHeading = 'DEVELOPMENTS';
const developmentsCopy = 'From land acquisition to completed developments, we transform opportunities into purposeful residential and commercial spaces. Our approach combines strategic planning, thoughtful execution and a commitment to creating lasting value.';
const developmentsBackground = '/home/residences/residences-hero.webp';
const developmentsBackgroundClass = 'background absolute top-1/3 h-[calc(100%+20rem)] w-full -translate-y-1/2 object-cover object-top max-2xl:object-[50%_70%] max-lg:object-[70%_80%]';
const developmentsHeadingClass = 'hero text-golden uppercase';
const developmentsCopyClass = 'paragraph text-golden';
const developmentsCardsClass = 'polani-development-cards';
const developmentsCardsLabel = 'Polani properties';
const developmentsCardsMarkup = renderDevelopmentCards('/en/residences');
const originalHeroClass = 'heading huge text-sand text-center text-[10.5vw] font-normal uppercase max-md:text-[17vw]';
const polaniName = 'Polani Group Of Investments';
const rootsCopy = {
  tag: 'Built on trust. Built for generations.',
  heading: 'OUR LEGACY',
  description: 'Our legacy is measured not only by the properties we build, but by the relationships we nurture and the value we create for generations to come.',
  cta: 'ABOUT US',
};
const originalRootsCopy = {
  tag: 'The way of living',
  heading: 'Your roots',
  description: 'In Belgrade Arbor, each residence is crafted not merely for living, but as a space that evolves alongside you',
  cta: 'Explore residences',
};
const scrollCopy = [
  ['BELGRADE ARBOR DESIGN', 'THE POLANI PHILOSOPHY'],
  ['The visual identity of Belgrade Arbor is defined by an elegant facade inspired by the form of a tree canopy, a symbol of growth, balance, and longevity.', 'We see potential where others see property. Through thoughtful investment and a long-term perspective, we build value that endures.'],
  [/Belgrade Arbor isn(?:'|&#x27;|&#39;|&apos;)t just another addition to the skyline; it(?:'|&#x27;|&#39;|&apos;)s a curated urban ecosystem that evolves with the rhythm of the city\./g, 'More than real estate. A legacy built on relationships, shared vision and the trust that spans generations.'],
  ['A New Chapter in Prestigious Living', 'Building Value. Shaping Communities.'],
  ['A clear architectural vision, a carefully selected location, and thoughtfully curated amenities make Belgrade Arbor a residential destination where quality, comfort, and long-term value naturally converge.', 'From neighbourhood shopping centres to ground-up commercial developments, our portfolio reflects a considered approach to location, opportunity and long-term value.'],
];
export const pagePhotos = new Map([
  ['/faq/faqhero.jpg', ['../assets/page-heroes/faq.jpg', 'image/jpeg']],
  ['/faq/faqheromobile.webp', ['../assets/page-heroes/faq-mobile.webp', 'image/webp']],
  ['/privacy.webp', ['../assets/page-heroes/privacy.webp', 'image/webp']],
  ['/residences/hero-bg.webp', ['../assets/page-heroes/projects.webp', 'image/webp']],
  ['/about-the-investor/about-hero.webp', ['../assets/page-heroes/about.webp', 'image/webp']],
  ['/contact/contact.webp', ['../assets/page-heroes/contact.webp', 'image/webp']],
]);
export const localFiles = new Map([
  ...pagePhotos,
  [explorerLighting, ['../assets/flagship/kiara_1_dawn_1k.hdr', 'application/octet-stream']],
  ...[480, 768, 1080].map(width => ['/__polani/contact-' + width + '.webp', ['../assets/page-heroes/contact-' + width + '.webp', 'image/webp']]),
  [socialImagePath, ['../assets/polani-group-share-v1.jpg', 'image/jpeg']],
  [explorerRoutingScript, ['../assets/explorer-routing.js', 'text/javascript; charset=utf-8']],
  ['/__polani/preview-inquiry.js', ['../assets/preview-inquiry.js', 'text/javascript; charset=utf-8']],
  ['/__polani/theme.css', ['../polani-theme.css', 'text/css; charset=utf-8']],
  ['/__polani/footer-background.webp', ['../assets/polani-footer-background.webp', 'image/webp']],
  ['/__polani/tara-farms-site-plan.webp', ['../assets/polani-tara-farms-site-plan.webp', 'image/webp']],
  [taraStudioImage, ['../assets/tara-farms-cutout.webp', 'image/webp']],
  [taraStudioMobileImage, ['../assets/tara-farms-cutout-mobile.webp', 'image/webp']],
  [projectsHeroImage, ['../assets/flagship/arrival.webp', 'image/webp']],
  [projectsHeroMobileImage, ['../assets/flagship/arrival-mobile.webp', 'image/webp']],
  ['/__polani/site-footer.css', ['../assets/site-footer.css', 'text/css; charset=utf-8']],
  ['/__polani/site-typography.css', ['../assets/site-typography.css', 'text/css; charset=utf-8']],
  ['/__polani/footer-controls.js', ['../assets/footer-controls.js', 'text/javascript; charset=utf-8']],
  ['/__polani/projects.css', ['../assets/projects.css', 'text/css; charset=utf-8']],
  ['/__polani/public-site.css', ['../assets/public-site.css', 'text/css; charset=utf-8']],
  ['/__polani/project-display.woff2', ['../assets/project-display.woff2', 'font/woff2']],
  ['/__polani/project-investment.mjs', ['../assets/project-investment.mjs', 'text/javascript; charset=utf-8']],
  ['/__polani/development-cards.css', ['../assets/development-cards.css', 'text/css; charset=utf-8']],
  ['/__polani/development-card-controls.js', ['../assets/development-card-controls.js', 'text/javascript; charset=utf-8']],
  ['/__polani/lake-june-storefront.webp', ['../assets/imagery-v3/lake-june-storefront-800.webp', 'image/webp']],
  ['/__polani/plaza.png', ['../assets/polani-plaza.png', 'image/png']],
  ['/__polani/plaza.webp', ['../assets/polani-plaza.webp', 'image/webp']],
  ['/__polani/wordmark.png', ['../assets/polani-wordmark.png', 'image/png']],
  [faviconPath, ['../assets/polani-favicon.png', 'image/png']],
  [locationArt, ['../assets/polani-location-vision.webp', 'image/webp']],
  [installmentAerial, ['../assets/polani-installment-aerial-4k.webp', 'image/webp']],
  [installmentAerialMobile, ['../assets/polani-installment-aerial-1600.webp', 'image/webp']],
  [installmentAerialDesktop, ['../assets/polani-installment-aerial-2560.webp', 'image/webp']],
  ['/__polani/flagship.mjs', ['../assets/flagship.mjs','text/javascript; charset=utf-8']],
  ...['site.glb','model-viewer.min.js','orientation.svg','overhead.webp','arrival.webp','court.webp','plan.webp','center.glb','share.jpg'].map(name => [
    '/__polani/flagship/' + name, ['../assets/flagship/' + name, name.endsWith('.js') ? 'text/javascript; charset=utf-8' : name.endsWith('.svg') ? 'image/svg+xml' : name.endsWith('.glb') ? 'model/gltf-binary' : name.endsWith('.jpg') ? 'image/jpeg' : 'image/webp']]),
  [projectMapUrl, ['../assets/polani-map/index.html', 'text/html; charset=utf-8']],
  [projectMapUrl + 'map.css', ['../assets/polani-map/map.css', 'text/css; charset=utf-8']],
  [projectMapUrl + 'map.mjs', ['../assets/polani-map/map.mjs', 'text/javascript; charset=utf-8']],
  [projectMapUrl + 'projects.mjs', ['../assets/polani-map/projects.mjs', 'text/javascript; charset=utf-8']],
  [projectMapUrl + 'grand-prairie-street-view.webp', ['../assets/polani-map/grand-prairie-street-view.webp', 'image/webp']],
  ...['tara-farms', 'mclain', 'mesquite', 'jefferson', 'leonard'].map((id) => [
    projectMapUrl + id + '-frontage.webp', ['../assets/polani-map/' + id + '-frontage.webp', 'image/webp'],
  ]),
  ...[...new Set(portfolioProjects.flatMap(p => [aerialPath(p), detailPhoto(p).src]))].map(url =>
    [url, ['../assets' + url.slice('/__polani'.length), 'image/webp']]),
  ...portfolioProjects.flatMap(project => ['plan.webp', 'studio.webp', 'site.glb'].map(suffix => {
    const file = '/project-models/' + project.id + '-' + suffix;
    return ['/__polani' + file, ['../assets' + file, suffix.endsWith('.glb') ? 'model/gltf-binary' : 'image/webp']];
  })),
  [projectMapUrl + 'maplibre-gl.js', ['../assets/polani-map/vendor/maplibre-gl.js', 'text/javascript; charset=utf-8']],
  [projectMapUrl + 'maplibre-gl.css', ['../assets/polani-map/vendor/maplibre-gl.css', 'text/css; charset=utf-8']],
  ['/home/introduction/image1.webp', ['../assets/polani-scroll/tara-farms-aerial.webp', 'image/webp']],
  ['/home/introduction/image2.webp', ['../assets/polani-scroll/mclain-house.webp', 'image/webp']],
  ['/home/introduction/image3.webp', ['../assets/polani-scroll/jefferson-duplex.webp', 'image/webp']],
  ['/home/introduction/image4.webp', ['../assets/polani-scroll/tara-farms-blueprint.webp', 'image/webp']],
  [heroDesktop, ['../assets/farhad-plaza-hero-1080p.mp4', 'video/mp4']],
  [heroMobile, ['../assets/farhad-plaza-hero-mobile.mp4', 'video/mp4']],
  [heroPoster, ['../assets/farhad-plaza-hero-poster.webp', 'image/webp']],
  ['/__polani/hero/tara-farms-settled.webp', ['../assets/farhad-plaza-hero-settled.webp', 'image/webp']],
  ['/__polani/hero/tara-farms-settled-mobile.webp', ['../assets/farhad-plaza-hero-settled-mobile.webp', 'image/webp']],
  // Keep files available to already-open McLendon pages.
  ['/__polani/hero/mclendon-film-desktop.mp4', ['../assets/flagship/hero-desktop.mp4', 'video/mp4']],
  ['/__polani/hero/mclendon-film-mobile.mp4', ['../assets/flagship/hero-mobile.mp4', 'video/mp4']],
  ['/__polani/hero/mclendon-film-poster.webp', ['../assets/flagship/hero-poster.webp', 'image/webp']],
  ['/__polani/hero/mclendon-film-poster-mobile.webp', ['../assets/flagship/hero-poster-mobile.webp', 'image/webp']],
  ['/__polani/hero/mclendon-film-settled.webp', ['../assets/flagship/hero-settled.webp', 'image/webp']],
  ['/__polani/hero/mclendon-film-settled-mobile.webp', ['../assets/flagship/hero-settled-mobile.webp', 'image/webp']],
  ['/review-links', ['../review-links.html', 'text/html; charset=utf-8']],
  ['/farhad-plaza-hero-4k.png', ['../assets/farhad-plaza-hero-cinematic-v2-4k.png', 'image/png']],
  ['/scroll-world', ['../scroll-world.html', 'text/html; charset=utf-8']],
  ['/scroll-world-engine.js', ['../assets/scroll-world-engine.js', 'text/javascript; charset=utf-8']],
  ['/scroll-world-aerial.webp', ['../assets/imagery-v3/hero-aerial-1920.webp', 'image/webp']],
  ['/scroll-world-aerial.mp4', ['../assets/scroll-world-aerial.mp4', 'video/mp4']],
]);
const browserHeaders = [
  'accept', 'accept-language', 'range', 'if-range', 'user-agent', 'rsc',
  'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch', 'next-url',
];

function polaniPageTitle(title) {
  const brand = 'Polani Group of Investments';
  if (title.startsWith('Belgrade Arbor')) return brand;
  if (title === 'Residences | Belgrade Arbor') return 'Projects | ' + brand;
  return title.replace(/ \| Belgrade Arbor$/, ' | ' + brand);
}

function rebrandRouteMetadata(markup) {
  return markup
    .replace(/<title>([^<]*)<\/title>/g, (_, title) => '<title>' + polaniPageTitle(title) + '</title>')
    .replace(/<link rel="icon" href="\/favicon\.ico[^"]*"[^>]*>/g,
      '<link rel="icon" href="' + faviconPath + '" sizes="64x64" type="image/png">')
    // Next streams metadata as JSON, either directly or escaped inside the HTML.
    .replace(/((\\?")\$\2,\2title\2,\2[^"]*?\2,\{\2children\2:\2)([^"\\]+)(\2\})/g,
      (_, prefix, quote, title, suffix) => prefix + polaniPageTitle(title) + suffix)
    .replace(/(\\?")rel\1:\1icon\1,\1href\1:\1\/favicon\.ico[^"\\]*\1,\1sizes\1:\1[^"\\]+\1,\1type\1:\1image\/x-icon\1/g,
      (_, q) => [q + 'rel' + q + ':' + q + 'icon' + q, q + 'href' + q + ':' + q + faviconPath + q,
        q + 'sizes' + q + ':' + q + '64x64' + q, q + 'type' + q + ':' + q + 'image/png' + q].join(','));
}

function replaceContactNumber(text) {
  return text.replaceAll('tel:+38169684444', 'tel:+12144058566')
    .replaceAll('+381 69 68 44 44', '+1 (214) 405-8566');
}

function pairMobileScrollImages(html) {
  // Mobile uses different companion slots. Keep the same subject pairs as desktop.
  return html
    .replace(/(<image href="\/home\/introduction\/)image3(\.webp"[^>]*clip-path="url\(#introMobileClip2\)")/, '$1image4$2')
    .replace(/(<image href="\/home\/introduction\/)image4(\.webp"[^>]*clip-path="url\(#introMobileClip4\)")/, '$1image3$2');
}

function pairMobileScrollImagesInScript(script) {
  return script
    .replace(/(clipId:"introMobileClip2",clipPath:"[^"]+",href:"\/home\/introduction\/)image3(\.webp")/, '$1image4$2')
    .replace(/(clipId:"introMobileClip4",clipPath:"[^"]+",href:"\/home\/introduction\/)image4(\.webp")/, '$1image3$2');
}

function removeResidenceOptions(html) {
  return html
    .replace(/<section id="ResidenceOptions"[^>]*><\/section>/, '')
    .replace(/<div class="button2Wrap[^"]*"><a href="\/(?:en|sr)?\/3d"><button\b[\s\S]*?<\/button><\/a><\/div>/, '')
    .replace(/<a class="(?:mobile-link )?link text-accent mt-10 inline-block(?: uppercase)?" href="\/(?:en|sr)?\/residences">[^<]*<\/a>/g, '');
}

function removeResidenceOptionsInScript(script) {
  if (!script.includes('id:"ResidenceOptions"')) return script;
  return script
    .replace(',(0,r.jsx)(eI,{})', '')
    .replace(/,\(0,r\.jsx\)\("div",\{className:"button2Wrap[^"]*",children:\(0,r\.jsx\)\(H\.f,\{href:"\/3d",children:\(0,r\.jsxs\)\(S\.f,\{variant:"darkOutline",children:\[e\("cta"\)," ",\(0,r\.jsx\)\(A\.f,\{name:"cube",className:"h-8 w-8"\}\)\]\}\)\}\)\}\)/, '')
    .replace(/,\(0,r\.jsx\)\(H\.f,\{href:"\/residences",className:"(?:mobile-link )?link text-accent mt-10 inline-block(?: uppercase)?",children:e\("(?:Screen3\.)?cta"\)\}\)/g, '')
    .replace(',".button2Wrap",".link"', '')
    .replace('.to(".button2Wrap",{...j,duration:.7},0)', '')
    .replace('.to(".link",{...j,duration:.9},0)', '')
    .replace('q(p.f.create({trigger:U,start:Y(.8,n),end:"bottom bottom"',
      'p.f.create({trigger:U,start:Y(.4,n),end:Y(.8,n),toggleClass:{targets:F,className:"polani-second-panel"}}),q(p.f.create({trigger:U,start:Y(.8,n),end:"bottom bottom"');
}

function removeRetiredHomeSections(html) {
  return html
    .replace(/<section id="(?:BusinessSpaces|Amenities)(?:Options)?"[^>]*>[\s\S]*?<\/section>/g, '')
    .replace(/<li\b[^>]*>(?=<a\b[^>]*\bhref="(?:\/(?:(?:en|sr)\/)?(?:business|retail-spaces)|(?:\/(?:en|sr)?)?#Amenities)"[^>]*>)[\s\S]*?<\/li>/g, '')
    .replace(/<a\b[^>]*\bhref="(?:\/(?:(?:en|sr)\/)?(?:business|retail-spaces)|(?:\/(?:en|sr)?)?#Amenities)"[^>]*>[\s\S]*?<\/a>/g, '');
}

function removeRetiredHomeSectionsInScript(script) {
  const navigation = script
    .replace(/,\{href:\x60\$\{s\}\/(?:business|retail-spaces)\x60,label:i\.(?:business|retailSpaces)\}/g, '')
    .replace(',{key:"amenities",sectionId:g.n.amenities}', '');
  if (!navigation.includes('id:"AmenitiesOptions"')) return navigation;
  return navigation
    .replace(',(0,r.jsx)(d,{}),(0,r.jsx)(eD,{})', '')
    .replace(',(0,r.jsx)(e1,{}),(0,r.jsx)(e4,{})', '');
}

function orderClosingHomeSections(html) {
  return html.replace(
    /(<section id="Roots"[^>]*>[\s\S]*?<\/section>\s*<section id="RootsMobile"[^>]*>[\s\S]*?<\/section>)\s*<section id="Horizontal"[^>]*>[\s\S]*?<\/section>\s*(<section id="Installment"[^>]*>[\s\S]*?<\/section>)/,
    '$2$1');
}

function orderClosingHomeSectionsInScript(script) {
  if (!script.includes('id:"RootsMobile"') || !script.includes('id:"Installment"')) return script;
  return script.replace(
    '(0,r.jsx)(e0,{}),(0,r.jsx)(w,{}),(0,r.jsx)(tt,{})',
    '(0,r.jsx)(tt,{}),(0,r.jsx)(e0,{})');
}

function updateInstallmentSection(html) {
  return html.replace(/<section id="Installment"[^>]*>[\s\S]*?<\/section>/,
    () => '<section id="Installment">' + trackRecordMarkup + '</section>');
}

function updateInstallmentSectionInScript(script) {
  return script.replace(/(function tt\(\)\{let e=\(0,o\.f\)[\s\S]*?;)return\(0,r\.jsx\)\("section",\{ref:e,id:"Installment"[\s\S]*?(?=v\.U\.registerPlugin\(e6\.f\))/,
    (_, animation) => animation + 'return(0,r.jsx)("section",{ref:e,id:"Installment",dangerouslySetInnerHTML:{__html:'
      + JSON.stringify(trackRecordMarkup) + '}})}');
}

function replaceProjectPicker(html) {
  return html.replace(/<section id="Picker" class="relative z-1 max-lg:pb-18 max-md:pb-26">[\s\S]*?<\/section>(?=<\/main>)/,
    () => '<section id="Picker" class="polani-project-picker">' + projectPickerMarkup + '</section>');
}

function replaceTaraDetail(html, content = taraDetailMarkup) {
  return html.replace(/<section id="Hero"[^>]*>[\s\S]*?(?=<\/main>)/,
    () => '<section id="Hero" class="tara-detail">' + content + '</section>');
}

function updateTaraDetailInScript(script) {
  if (!script.includes('"SingleResidence.Hero"')) return script;
  return script.replace(/function\(\{residence:\w+,slug:(\w+)\}\)\{(?=let \w+=\(0,\w+\.f\)\("SingleResidence\.Hero"\))/,
    (opening, slug) => opening + 'if(' + slug + '==="a-1-01")return(0,a.jsx)("section",{id:"Hero",className:"tara-detail",dangerouslySetInnerHTML:{__html:'
      + '(' + JSON.stringify(Object.fromEntries(projectDetails)) + ')[location.pathname.replace(/\\/$/,"")]??' + JSON.stringify(taraDetailMarkup) + '}});');
}

function updateProjectPickerInScript(script) {
  if (!script.includes('id:"Picker"') || !script.includes('"FiltersResidence"')) return script;
  const scrollToBlueprints = [
    '(0,l.useEffect)(()=>{if(window.location.hash!=="#Picker")return;',
    'let e=setTimeout(()=>{let e=document.querySelector("main#Residences > section#Picker");if(!e)return;',
    'p?.current?p.current.scrollTo(e,{immediate:!0,force:!0}):e.scrollIntoView({behavior:"instant"})},250);',
    'return()=>clearTimeout(e)},[p]);',
  ].join('');
  return script.replace(/function\((?:\{page:\w+=1\})?\)\{let [^;{}]*?\("FiltersResidence"\)[\s\S]*?(?=\}\]\)\},37410,e=>)/,
    () => 'function(){let p=(0,i.x)();' + scrollToBlueprints
      + 'return(0,s.jsx)("section",{id:"Picker",className:"polani-project-picker",dangerouslySetInnerHTML:{__html:'
      + JSON.stringify(projectPickerMarkup) + '}})');
}

function updateRootsSection(html) {
  return html.replace(/<section id="Roots(?:Mobile)?"[^>]*>[\s\S]*?<\/section>/g, (section) => {
    for (const [key, original] of Object.entries(originalRootsCopy)) {
      section = section.replaceAll('>' + original, '>' + rootsCopy[key]);
    }
    return section.replace(/(\bhref="\/(?:(?:en|sr)\/)?)residences"/g, '$1about-the-investor"');
  });
}

function updateRootsSectionInScript(script) {
  return script.replace(/function eJ\(\)\{let e=\(0,c\.f\)\("Home\.Roots"\)[\s\S]*?(?=function e1\()/,
    (roots) => roots.replaceAll('href:"/residences"', 'href:"/about-the-investor"')
      .replace('s=e.timeline({paused:!0}).to(l.paragraph.words,',
        's=e.timeline({paused:!0}).set(`${eV} .roots-huge`,{visibility:"hidden",immediateRender:!1},0).to(l.paragraph.words,'));
}

function rebrandAboutUs(text) {
  return text.replace(/About the investor/gi, (label) => label === label.toUpperCase() ? 'ABOUT US' : 'About Us');
}

function renameProjectsMarkup(html) {
  return html
    .replace(/<a\b(?=[^>]*\bhrefLang="sr")[^>]*>SRB<\/a>/gi, '')
    .replace('Look farther with a fuller palette of possibilities. A bold architectural expression, with a facade inspired by tree canopies.', projectsHeroCopy)
    .replace('src="/residences/hero-bg.webp" alt="Business Spaces"', 'src="' + projectsHeroImage + '" srcSet="' + projectsHeroMobileImage + ' 850w, ' + projectsHeroImage + ' 1672w" sizes="100vw" alt=""')
    .replace(/(<h1 class="text-cream-dark hero uppercase">)Residences(<\/h1>)/, '$1Projects$2')
    .replace(/<a\b[^>]*href="\/(?:(?:en|sr)\/)?residences"[^>]*>[\s\S]*?<\/a>/g,
      (link) => link.replaceAll('>Residences<', '>Projects<'))
    .replaceAll('content="Residences"', 'content="Projects"');
}

function removeSerbianMetadata(markup) {
  return markup
    .replace(/<link\b(?=[^>]*\bhrefLang="(?:sr|x-default)")[^>]*>/gi, '')
    .replace(/<meta\b(?=[^>]*\bproperty="og:locale:alternate")[^>]*>/gi, '')
    .replace(/,\["\$","link","[^"]+",\{"rel":"alternate","hrefLang":"(?:sr|x-default)","href":"[^"]*"\}\]/g, '')
    .replace(/,\["\$","meta","[^"]+",\{"property":"og:locale:alternate","content":"[^"]*"\}\]/g, '');
}

function renameProjectsMessages(text) {
  return text
    .replace('Look farther with a fuller palette of possibilities. A bold architectural expression, with a facade inspired by tree canopies.', projectsHeroCopy)
    .replace(/(\\?")Residences\1:\{\1Hero\1:\{\1heading\1:\1Residences\1/g,
      (_, q) => q + 'Residences' + q + ':{' + q + 'Hero' + q + ':{' + q + 'heading' + q + ':' + q + 'Projects' + q)
    .replace(/((\\?")residences\2:\2)Residences(\2,\2business\2:)/g, '$1Projects$3')
    .replaceAll('"content":"Residences"', '"content":"Projects"');
}

function updateSharedFooter(html) {
  return html
    .replace(/<link\b(?=[^>]*%2Fhome%2Ffooter%2Ffront\.webp)[^>]*>/gi, '')
    .replace(/<footer class="to-vanilla relative bg-linear-to-t from-\[#8AB6D2\]">[\s\S]*?<\/footer>/g,
      (footer) => footer
        .replace('class="to-vanilla relative bg-linear-to-t from-[#8AB6D2]"', 'class="polani-footer relative"')
        .replace('<div class="scroller pointer-events-none absolute h-full w-full"></div>', '')
        .replace(/<div class="pointer-events-none -mt-200[^"]*">[\s\S]*?(?=<div class="absolute bottom-15 left-0 z-10 w-full max-md:bottom-10">)/, '')
        .replace('class="absolute bottom-15 left-0 z-10 w-full max-md:bottom-10"', 'class="polani-footer-signoff"')
        .replace(/<a\b[^>]*href="https:\/\/www\.(?:instagram\.com|linkedin\.com|facebook\.com)\/[^"]+"[^>]*>(Instagram|Linkedin|Facebook)<\/a>/g,
          '<span class="text-golden paragraph font-normal">$1</span>'));
}

function updateSharedFooterInScript(script) {
  if (!script.includes('/home/footer/front.webp')) return script;
  return script
    // A cached document can span New Year's Day. Hydrate with its printed year.
    .replace('["©",new Date().getFullYear()', '["©",(document.querySelector(".polani-footer-signoff .small")?.textContent?.match(/©\\s*(\\d{4})/)?.[1]??new Date().getFullYear())')
    .replace('className:"to-vanilla relative bg-linear-to-t from-[#8AB6D2]"', 'className:"polani-footer relative"')
    .replace(',e.to(".front",{y:"10rem",scrollTrigger:{trigger:".scroller",start:"top bottom",end:"bottom bottom",scrub:!0}})', '')
    .replace('(0,t.jsx)("div",{className:"scroller pointer-events-none absolute h-full w-full"}),', '')
    .replace(/,\(0,t\.jsxs\)\("div",\{className:"pointer-events-none -mt-200[^"]*"[\s\S]*?(?=,\(0,t\.jsx\)\("div",\{className:"absolute bottom-15 left-0 z-10 w-full max-md:bottom-10")/, '')
    .replace('className:"absolute bottom-15 left-0 z-10 w-full max-md:bottom-10"', 'className:"polani-footer-signoff"')
    .replace('(0,t.jsx)("a",{target:"_blank",rel:"noopener noreferrer",className:"hover:text-green text-golden paragraph font-normal transition",href:e.href,children:e.label})',
      '(0,t.jsx)("span",{className:"text-golden paragraph font-normal",children:e.label})');
}

function updateRootsMessages(text) {
  // The homepage translations can appear either as JSON or as escaped JSON within Flight.
  return text.replace(/(\\?")Roots\1:\{[^{}]*\}/g, (messages, quote) => {
    return Object.entries(rootsCopy).reduce((updated, [key, value]) => {
      const field = quote + key + quote + ':' + quote;
      const start = updated.indexOf(field) + field.length;
      if (start < field.length) return updated;
      const end = updated.indexOf(quote, start);
      if (end < 0) return updated;
      return updated.slice(0, start) + value + updated.slice(end);
    }, messages);
  });
}

function updateDevelopmentsSection(html) {
  return html.replace(/<section id="Residences"[^>]*>[\s\S]*?<\/section>/,
    '<section id="Residences" class="relative z-1"><div class="trigger polani-developments-stage">'
      + '<img src="' + developmentsBackground + '" alt="" class="' + developmentsBackgroundClass + '" loading="lazy" decoding="async">'
      + '<div class="polani-developments-copy"><h2 class="' + developmentsHeadingClass + '">' + developmentsHeading + '</h2>'
      + '<ul class="' + developmentsCardsClass + '" aria-label="' + developmentsCardsLabel + '">' + developmentsCardsMarkup + '</ul>'
      + '<p class="' + developmentsCopyClass + '">' + developmentsCopy + '</p></div></div></section>');
}

function updateDevelopmentsSectionInScript(script) {
  const replacement = [
    'function e_(){let t=(0,o.f)(e=>{',
    'e.timeline({scrollTrigger:{trigger:".trigger",scrub:!0}}).to(".background",{top:"+=20rem",ease:"power1.inOut"}),',
    'e.timeline({scrollTrigger:{trigger:".trigger",start:"top 70%"}}).fromTo(".trigger",{clipPath:"inset(0% 100% 0% 0%)"},{clipPath:"inset(0% 0% 0% 0%)",duration:1.7,ease:"power2.inOut"},0).fromTo(".background",{scale:1.1},{scale:1,duration:1.7,ease:"power2.inOut"},0)',
    '});return(0,r.jsx)("section",{ref:t,id:"Residences",className:"relative z-1",children:(0,r.jsxs)("div",{className:"trigger polani-developments-stage",children:[',
    '(0,r.jsx)("img",{src:' + JSON.stringify(developmentsBackground) + ',alt:"",className:' + JSON.stringify(developmentsBackgroundClass) + ',loading:"lazy",decoding:"async"}),',
    '(0,r.jsxs)("div",{className:"polani-developments-copy",children:[',
    '(0,r.jsx)(s.f,{as:"h2",className:' + JSON.stringify(developmentsHeadingClass) + ',children:' + JSON.stringify(developmentsHeading) + '}),',
    '(0,r.jsx)("ul",{className:' + JSON.stringify(developmentsCardsClass) + ',"aria-label":' + JSON.stringify(developmentsCardsLabel)
      + ',dangerouslySetInnerHTML:{__html:' + JSON.stringify(developmentsCardsMarkup) + '}}),',
    '(0,r.jsx)(s.f,{as:"p",type:"paragraph",className:' + JSON.stringify(developmentsCopyClass) + ',children:' + JSON.stringify(developmentsCopy) + '})]})]})})}',
  ].join('');
  return script.replace(/function e_\(\)\{let e=\(0,c\.f\)\("Home\.Residence"\)[\s\S]*?(?=let eF=)/, () => replacement);
}

export function renderHomePortfolio(html) {
  return bundleHead(prepareHomeLoading(updateInstallmentSection(updateDevelopmentsSection(html))), appStyles);
}

function updateLocationSection(html) {
  return html.replace(/<section id="Location"[^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>[\s\S]*?<\/section>/,
    (_, title) => '<section id="Location" class="relative z-1"><div class="trigger polani-location-stage">'
      + '<img class="background polani-location-art" src="' + locationArt + '" alt="" loading="lazy">'
      + '<div class="polani-location-shade" aria-hidden="true"></div><div class="polani-location-content">'
      + '<p class="paragraph polani-location-quote">' + locationQuoteStart
      + '<strong>vision</strong>' + locationQuoteEnd + '</p>'
      + '<h2 class="hero polani-location-title">' + title + '</h2></div></div></section>');
}

function updateLocationSectionInScript(script) {
  const original = /function es\(\)\{let e=\(0,c\.f\)\("Home\.Location"\)[\s\S]*?(?=var el=e\.i\()/;
  const replacement = [
    'function es(){let e=(0,c.f)("Home.Location"),t=(0,o.f)(e=>{',
    'e.timeline({scrollTrigger:{trigger:".trigger",scrub:!0}}).fromTo(".background",{yPercent:-3},{yPercent:3,ease:"none"}),',
    'e.timeline({scrollTrigger:{trigger:".trigger",start:"top 70%"}}).fromTo(".trigger",{clipPath:"inset(0% 100% 0% 0%)"},{clipPath:"inset(0% 0% 0% 0%)",duration:1.7,ease:"power2.inOut"},0).fromTo(".background",{scale:1.1},{scale:1,duration:1.7,ease:"power2.inOut"},0)',
    '});return(0,r.jsx)("section",{ref:t,id:"Location",className:"relative z-1",children:(0,r.jsxs)("div",{className:"trigger polani-location-stage",children:[',
    '(0,r.jsx)("img",{className:"background polani-location-art",src:' + JSON.stringify(locationArt) + ',alt:"",loading:"lazy"}),',
    '(0,r.jsx)("div",{className:"polani-location-shade","aria-hidden":"true"}),',
    '(0,r.jsxs)("div",{className:"polani-location-content",children:[',
    '(0,r.jsxs)("p",{className:"paragraph polani-location-quote",children:[' + JSON.stringify(locationQuoteStart) + ',(0,r.jsx)("strong",{children:"vision"}),' + JSON.stringify(locationQuoteEnd) + ']}),',
    '(0,r.jsx)("h2",{className:"hero polani-location-title",children:e("heading")})]})]})})}'
  ].join('');
  return script.replace(original, () => replacement);
}

function updateProjectMap(html) {
  return html.replace(/<section id="Around"[^>]*>[\s\S]*?<\/section>/,
    '<section id="Around"><iframe class="polani-project-map" title="' + projectMapTitle + '"></iframe></section>');
}

function updateProjectMapInScript(script) {
  const replacement = [
    'function eW(){const frame=(0,l.useRef)(null);',
    '(0,l.useEffect)(()=>{const element=frame.current;if(!element||element.hasAttribute("src"))return;',
    'const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)return;',
    'observer.disconnect();element.src=' + JSON.stringify(projectMapUrl) + '},{rootMargin:"1000px 0px"});',
    'observer.observe(element);return()=>observer.disconnect()},[]);',
    'return(0,r.jsx)("section",{id:"Around",children:(0,r.jsx)("iframe",{ref:frame,className:"polani-project-map",',
    'title:' + JSON.stringify(projectMapTitle) + '})})}',
  ].join('');
  return script.replace(/function eW\(\)\{let e=\(0,c\.f\)\("Home\.Around"\)[\s\S]*?(?=let eC=)/, () => replacement);
}

function optimizeHomepageMotion(script) {
  return deferIntroRuntime(script)
    // Match the existing ease and timing using two DOM updates instead of re-rendering the loader.
    .replace('[m,d]=(0,l.useState)(0),p=(0,e8.x)()', 'bar=(0,l.useRef)(null),percent=(0,l.useRef)(null),p=(0,e8.x)()')
    .replace('p.current?.stop(),r.src=window.matchMedia("(max-width: 600px)").matches&&t?t:e,r.load();let s={value:0};',
      'const section=r.parentElement;r.dataset.introReady="1";if(section.dataset.mobileIntro){const dismiss=()=>c(!1);if(section.dataset.mobileIntro==="playing")dismiss();else section.addEventListener("polani-intro-started",dismiss,{once:true});return ()=>section.removeEventListener("polani-intro-started",dismiss)}'
      + 'if(matchMedia(' + JSON.stringify(stillPreference) + ').matches){c(!1);section.classList.add("tara-intro-still");return}p.current?.stop();const src=matchMedia("(max-width: 600px)").matches&&t?t:e;if(r.getAttribute("src")!==src)r.src=src;'
      + 'let s={value:0};const update=()=>{if(bar.current)bar.current.style.width=s.value+"%";'
      + 'const label=percent.current?.firstChild,value=String(Math.round(s.value));if(label&&label.nodeValue!==value)label.nodeValue=value};')
    .replace('onUpdate:()=>{d(s.value)},onComplete:()=>{d(100),v.U.to(".loader"',
      'onUpdate:update,onComplete:()=>{update(),v.U.to(".loader"')
    .replace('style:{width:`${m}%`}', 'ref:bar,style:{width:"0%"}')
    .replace('className:"heading-3 mt-4",children:[Math.round(m),"%"]', 'ref:percent,className:"heading-3 mt-4",children:[0,"%"]')
    .replace('c(!1),r.play(),p.current?.start()', () => 'c(!1),p.current?.start(),(' + playHeroFilm.toString() + ')(r)')
    // Keep the same start margin and loop, and suspend decoding after the video scrolls away.
    .replace('let r=new IntersectionObserver(([t])=>{t.isIntersecting&&(r.disconnect(),a.muted=!0,a.getAttribute("src")||(a.src=e,a.load()),a.play().catch(()=>{}))},{rootMargin:t});',
      'let r=new IntersectionObserver(([t])=>{if(t.isIntersecting){a.muted=!0;if(!a.hasAttribute("src"))a.src=e;a.play().catch(()=>{})}else a.pause()},{rootMargin:t});')
    .replace('return r.observe(a),()=>r.disconnect()},[e,t])', 'return r.observe(a),()=>{r.disconnect();a.pause()}},[e,t])')
    // Avoid driving the desktop Legacy mouse effects while the section is away from the viewport.
    .replace('return window.addEventListener("mousemove",r),()=>{window.removeEventListener("mousemove",r)}},[]),(0,r.jsxs)(r.Fragment,',
      'const section=t.current?.closest("#Roots");if(!section)return;'
      + 'const observer=new IntersectionObserver(([entry])=>{'
      + 'if(entry.isIntersecting)window.addEventListener("mousemove",r,{passive:!0});else window.removeEventListener("mousemove",r)'
      + '},{rootMargin:"100px"});observer.observe(section);return()=>{observer.disconnect();window.removeEventListener("mousemove",r)}},[]),(0,r.jsxs)(r.Fragment,')
    .replace('return n.current=e,e.on("scroll",v.f.update),p.U.ticker.add(t=>{e.raf(1e3*t)}),()=>{e.destroy(),n.current=null}',
      'const tick=t=>e.raf(1e3*t);return n.current=e,e.on("scroll",v.f.update),p.U.ticker.add(tick),()=>{p.U.ticker.remove(tick),e.destroy(),n.current=null}');
}

function replaceSiteCopy(text) {
  for (const [original, replacement] of scrollCopy) {
    text = text.replaceAll(original, replacement);
  }
  return rebrandAboutUs(replaceContactNumber(updateReleaseCopy(text))).replace(/(\\n|(?<![\p{L}]))(Belgrade Arbor(?:a|u|om)?)\b/giu,
    (_, prefix, name) => prefix + (name === name.toUpperCase() ? polaniName.toUpperCase() : polaniName));
}

function replacePrivacyPolicyCopy(text) {
  return text
    .replaceAll(reference.origin + '/', '/')
    .replace(/\bHSK(?:\s|&nbsp;)+DEVELOPMENT(?:\s|&nbsp;)+D\.?O\.?O\b/gi, polaniName)
    .replace(/[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}/gi, privacyContactEmail)
    .replace(/ href="https:\/\/www\.awwwards\.com\/sites\/belgrade-arbor\/?"/gi, '')
    .replace(/"href":"https:\/\/www\.awwwards\.com\/sites\/belgrade-arbor\/?",/gi, '');
}

function replaceRouteCopy(text, pathname) {
  if (privacyPolicyRoute.test(pathname)) return replacePrivacyPolicyCopy(text);
  if (!projectDetails.has(pathname) && !taraDetailRoute.test(pathname)) return text;
  const project = pathname === flagshipPath ? flagshipProject : portfolioProjects.find(p => detailPath(p) === pathname);
  const description = project === flagshipProject ? flagshipSummary : project ? portfolioDescription(project) : taraProjectMetaDescription;
  const image = project === flagshipProject ? '/__polani/flagship/share.jpg' : project ? detailPhoto(project).src : taraStudioImage;
  return text
    .replace(/"residence":\{[^\r\n]*?\},"slug":"a-1-01"\}\](?:,\["\$","\$L[0-9a-f]+",null,\{\}\]){3}/,
      '"slug":"a-1-01"}]')
    .replace(/(?:Apartment|Stan) A 1\.01 (?:at|u) [^"<]+/gi, description)
    .replace(/(?:Apartment|Stan) A 1\.01/g, project?.name ?? 'Tara Farms Plaza')
    .replace(/Disclaimer: Upon completion of the project[^"<]*?Republic of Serbia\./g, 'Contact Polani Group of Investments for current project information.')
    .replaceAll('/residences/[slug]', '/residences/a-1-01')
    .replace(/(?:https:\/\/belgradearbor\.rs)?\/(?:opengraph|twitter)-image\.jpg/g, image);
}

function stripReferenceTracking(payload) {
  // These containers belong to the reference site, including the pixels they load.
  const tagFrame = /(^|\n)([\da-f]+):\["\$","iframe",null,\{"src":"https:\/\/www\.googletagmanager\.com\/ns\.html\?id=GTM-[A-Z0-9]+"[^\r\n]*\]/i;
  const iframe = tagFrame.exec(payload);
  if (iframe) {
    payload = payload.replace(tagFrame, '$1$2:null');
    payload = payload.replace('["$","noscript",null,{"children":"$' + iframe[2] + '"}],', '["$","noscript",null,{}],');
  }
  return payload
    .replace(/\["\$","\$L[\da-f]+",null,\{"id":"gtm-script","strategy":"(?:beforeInteractive|afterInteractive)","dangerouslySetInnerHTML":\{"__html":"(?:[^"\\]|\\.)*?GTM-[A-Z0-9]+(?:[^"\\]|\\.)*"\}\}\],/gi, '')
    .replace(/\["\$","\$L[\da-f]+",null,\{"id":"hs-script-loader","strategy":"afterInteractive","src":"https:\/\/js-eu1\.hs-scripts\.com\/148338609\.js"\}\],/gi, '');
}

function replaceFlightCopy(payload, pathname) {
  // Flight text records use UTF-8 byte lengths, including when the next record
  // starts immediately after the text. Recalculate lengths when copy changes.
  const bytes = Buffer.from(payload);
  const wire = bytes.toString('latin1');
  const textRecord = /(^|\n)([0-9a-f]+):T([0-9a-f]+),/g;
  const adjacentRecord = /()([0-9a-f]+):T([0-9a-f]+),/y;
  const output = [];
  const rewrite = (text) => {
    // Next embeds smaller graphs inline and puts larger ones in length-prefixed text records.
    text = text.replace(/("type":"application\/ld\+json","dangerouslySetInnerHTML":\{"__html":)("(?:[^"\\]|\\.)*")/g,
      (_, prefix, raw) => prefix + JSON.stringify(portfolioSchema(JSON.parse(raw), pathname)));
    text = stripReferenceTracking(text).replaceAll(reference.origin + '/', '/');
    if (pathname.replace(/\/$/, '') === aboutPath) text = replaceAboutFlightCopy(text);
    const updated = renameProjectsMessages(updateRootsMessages(replaceSiteCopy(removeSerbianMetadata(rebrandRouteMetadata(text)))));
    return updateFlightMetadata(replaceRouteCopy(replaceReleasePayload(updated), pathname), pathname);
  };
  let offset = 0;
  while (offset < bytes.length) {
    textRecord.lastIndex = offset;
    adjacentRecord.lastIndex = offset;
    const record = adjacentRecord.exec(wire) ?? textRecord.exec(wire);
    if (!record) break;
    const start = record.index + record[0].length;
    const end = start + Number.parseInt(record[3], 16);
    if (end > bytes.length) break;
    output.push(rewrite(bytes.toString('utf8', offset, record.index)));
    const rawValue = bytes.toString('utf8', start, end);
    const value = /Official Gazette of the RS|Sl(?:užbeni|uzbeni) glasnik RS/i.test(rawValue) ? '' : rewrite(portfolioSchema(rawValue, pathname));
    output.push(record[1] + record[2] + ':T' + Buffer.byteLength(value).toString(16) + ',' + value);
    offset = end;
  }
  output.push(rewrite(bytes.toString('utf8', offset)));
  return output.join('');
}

function replaceHtmlCopy(html, pathname, rewriteMarkup) {
  // Assemble inline Flight chunks before rewriting because a text record can
  // span multiple script tags. The surrounding HTML and scripts stay in place.
  const inlineFlight = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;
  const chunks = [...html.matchAll(inlineFlight)];
  const payload = chunks.map((chunk) => JSON.parse(chunk[1])).join('');
  const flight = replaceFlightCopy(payload, pathname);
  const aboutCopy = pathname.replace(/\/$/, '') === aboutPath ? aboutHtmlRewriter(payload) : (text) => text;
  // Isolate the original wire bytes before *any* HTML substitutions. A metadata
  // URL inside an inline script may also match a plain HTML replacement.
  const placeholder = '/*polani-flight:' + randomUUID() + '*/';
  const markup = rewriteMarkup(html.replace(inlineFlight, () => placeholder));
  const branded = replaceRouteCopy(replaceSiteCopy(aboutCopy(replaceReleaseMarkup(markup, payload, pathname))), pathname);
  let emitted = false;
  const withSchema = branded.replace(/(<script\b[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g,
    (_, opening, json, closing) => opening + portfolioSchema(json, pathname) + closing);
  const optimized = optimizePageImages(withSchema, pathname);
  return updateDocumentMetadata(optimized, pathname).replaceAll(placeholder, () => {
    const value = emitted ? '' : flight;
    emitted = true;
    return 'self.__next_f.push([1,' + JSON.stringify(value).replaceAll('<', '\\u003c') + '])';
  });
}

// Shared by server markup and the Next Image loader during client navigation.
function contactPhoto({ width }) {
  const size = [480, 768, 1080].find(candidate => candidate >= width);
  return size ? '/__polani/contact-' + size + '.webp' : '/contact/contact.webp';
}

function optimizePageImages(html, pathname) {
  if (pathname.replace(/\/$/, '') === '/en/contact') {
    return html
      .replace(/\/_next\/image\?url=%2Fcontact%2Fcontact\.webp&(?:amp;)?w=(\d+)(?:&(?:amp;)?(?:q|dpl)=[\w.-]+)*/gi,
        (_, width) => contactPhoto({ width: Number(width) }))
      // Keep delegated controls for later in-site navigation without delaying
      // DOMContentLoaded for a calculator or development card on another page.
      .replace('src="/__polani/development-card-controls.js" defer', 'src="/__polani/development-card-controls.js" async fetchpriority="low"')
      .replace('type="module" src="/__polani/project-investment.mjs"', 'type="module" async fetchpriority="low" src="/__polani/project-investment.mjs"');
  }
  if (projectDetails.has(pathname) || taraDetailRoute.test(pathname)) {
    // The new project detail has its own high-priority image/model. The inherited
    // apartment preload would download a second image that never reaches the page.
    return html.replace(/<link\b(?=[^>]*rel="preload")(?=[^>]*single-appartment%2Fhero%2F)[^>]*>/gi, '');
  }
  if (pathname === '/en/faq') {
    return html
      .replace('as="image" href="/faq/faqhero.jpg"', 'as="image" media="(min-width: 48rem)" href="/faq/faqhero.jpg"')
      .replace('as="image" href="/faq/faqheromobile.webp"', 'as="image" media="(width < 48rem)" href="/faq/faqheromobile.webp"')
      .replace(/<img\b[^>]*src="\/faq\/faqhero[^"]*"[^>]*>/g, tag => tag.replace('loading="eager"', 'loading="lazy"'));
  }
  if (pathname === aboutPath) {
    // Next's URL for a Polani slide redirects every candidate to the same file.
    return html.replace(/<img\b[^>]*>/g, tag => {
      const source = tag.match(/ src="\/_next\/image\?url=(%2F__polani%2F[^&"]+)/i);
      if (!source) return tag;
      return tag.replace(/ (?:srcset|sizes)="[^"]*"/gi, '')
        .replace(/ src="[^"]*"/, ' src="' + decodeURIComponent(source[1]) + '"');
    });
  }
  return html;
}

let homepageMarkup;

export async function servePreview(req, res, { publicSite = false } = {}) {
  if (!publicSite) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!['GET', 'HEAD'].includes(req.method)) {
    return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  }

  const localURL = new URL(req.url, publicSite ? publicOrigin : 'http://127.0.0.1:' + port);
  const rewrittenPath = publicSite && localURL.searchParams.get('__polani_path');
  if (rewrittenPath && rewrittenPath.startsWith('/')) localURL.pathname = rewrittenPath;
  if (rewrittenPath) localURL.searchParams.delete('__polani_path');
  if (publicSite) localURL.searchParams.delete('dpl');
  const redirect = (path, status = 308) => res.writeHead(status, { Location: path + localURL.search }).end();
  const path = localURL.pathname;
  if (stylesheets.has(path)) return res.writeHead(200, {
    'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable',
  }).end(req.method === 'HEAD' ? '' : stylesheets.get(path));
  if (path === '/') return redirect('/en', 302);
  // Serve the approved homepage with its matching immutable animation bundles.
  // A document response also makes Next reload across upstream build versions.
  if (path === '/en') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (publicSite) res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=3600');
    res.setHeader('Content-Security-Policy', "form-action 'none'; connect-src 'self' blob: https://www.gstatic.com/draco/ https://raw.githack.com/pmndrs/drei-assets/; base-uri 'self'");
    if (req.method === 'HEAD') return res.end();
    homepageMarkup ??= renderHomePortfolio(await readFile(new URL('../assets/homepage.html', import.meta.url), 'utf8'));
    return res.end(homepageMarkup);
  }
  if (path === '/opengraph-image.jpg' || path === '/twitter-image.jpg') return redirect(socialImagePath, 307);
  if (path === '/home/hero.mp4' || /^\/__polani\/hero\/tara-farms-desktop(?:-v2)?\.mp4$/.test(path)) return redirect(heroDesktop, 307);
  if (path === '/home/hero-m.webm' || /^\/__polani\/hero\/tara-farms-mobile(?:-v2)?\.mp4$/.test(path)) return redirect(heroMobile, 307);
  const archivedFilm = /^\/__polani\/hero\/mclendon-(?:(?:court|aerial|glide)-)?(desktop\.mp4|mobile\.mp4|poster(?:-mobile)?\.webp|settled(?:-mobile)?\.webp)$/.exec(path);
  if (archivedFilm) return redirect('/__polani/hero/mclendon-film-' + archivedFilm[1], 307);
  if (serbianPrefix.test(path) || legacyUnprefixedPage.test(path)) {
    const englishPath = '/en' + path.replace(serbianPrefix, '').replace(/\/$/, '');
    return redirect(englishPath);
  }
  if (path.length > 1 && path.endsWith('/') && publicPages.has(path.slice(0, -1))) return redirect(path.slice(0, -1));
  if (retiredCommercialRoute.test(path)) return redirect('/en', 307);
  if (/^\/en\/residences\/(?!a-1-01$)/.test(path)) return redirect('/en/residences', 307);
  if (/^\/(?:en\/)?(?:enquiry|enquire|inquiry|submit-an-enquiry|submit-an-inquiry)\/?$/.test(path)) return redirect('/en/contact');
  if (path === '/en/projects' || path === '/projects') return redirect('/en/residences');
  if (path === '/about' || path === '/en/about' || path === '/en/about-us') return redirect('/en/about-the-investor');
  if (path === explorerPath) {
    const view = localURL.searchParams.get('view');
    if (view === 'map' || view === 'plan') {
      // Next's Link navigation falls back to the document on a non-Flight response.
      return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        .end(req.method === 'HEAD' ? '' : bundleHead(view === 'map' ? mapPage : explorerPlanPage, standaloneStyles));
    }
  }
  if (path === '/sitemap.xml') {
    const sitemap = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
      + [...publicPages].map((route) => '<url><loc>' + localURL.origin + route + '</loc></url>').join('') + '</urlset>';
    return res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' }).end(req.method === 'HEAD' ? '' : sitemap);
  }
  if (publicSite && !publicPages.has(path) && !runtimeAsset.test(path) && !rootAsset.test(path)
    && !localFiles.has(path)) return res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      .end(req.method === 'HEAD' ? '' : notFoundPage);
  if (path === '/_next/image') {
    const image = localURL.searchParams.get('url');
    if (image?.startsWith('/__polani/') && localFiles.has(image)) return res.writeHead(307, { Location: image }).end();
  }
  if (publicSite && path === '/_next/image') {
    const image = localURL.searchParams.get('url');
    if (!image || !/^\/(?!\/)/.test(image) || image.includes('\\') || !/\.(?:webp|png|jpe?g|svg|avif)$/i.test(image)) {
      return res.writeHead(404).end();
    }
  }

  let assetPath = path;
  if (path === '/_next/image' && localURL.searchParams.get('url') === '/contact/contact.webp') {
    const width = Number(localURL.searchParams.get('w'));
    if (Number.isInteger(width) && width > 0) {
      assetPath = contactPhoto({ width });
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=86400');
    }
  }
  const localFile = localFiles.get(assetPath);
  if (localFile) {
    const [path, type] = localFile;
    const file = new URL(path, import.meta.url);
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return res.writeHead(404).end();

    const size = info.size;
    const headers = { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' };
    let range;
    if (req.method === 'GET' && req.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (!match || (!match[1] && !match[2])) {
        return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
      }
      const [, first, last] = match;
      const start = first ? Number(first) : Math.max(0, size - Number(last));
      const end = first && last ? Math.min(size - 1, Number(last)) : size - 1;
      if (start > end || start >= size) {
        return res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
      }
      range = { start, end };
      headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
      headers['Content-Length'] = end - start + 1;
    }
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') return res.end();
    await pipeline(createReadStream(file, range), res).catch(() => res.destroy());
    return;
  }
  const isEnvironment = localURL.pathname.startsWith(environmentPrefix);
  const environmentAsset = localURL.pathname.slice(environmentPrefix.length);
  if (isEnvironment && !/^[a-z0-9_]+\.hdr$/i.test(environmentAsset)) {
    res.writeHead(404).end();
    return;
  }
  const upstreamURL = new URL(isEnvironment ? 'https://raw.githubusercontent.com' : reference);
  upstreamURL.pathname = isEnvironment ? environmentPath + environmentAsset : projectDetails.has(path) ? "/en/residences/a-1-01" : localURL.pathname;
  upstreamURL.search = localURL.search;
  const headers = new Headers();
  for (const key of browserHeaders) {
    if (req.headers[key]) headers.set(key, req.headers[key]);
  }

  try {
    const response = await fetch(upstreamURL, {
      headers,
      method: req.method,
      redirect: 'manual',
      signal: AbortSignal.timeout(45000),
    });
    const location = response.headers.get('location');
    if (publicSite && location && new URL(location, upstreamURL).origin !== reference.origin) {
      return res.writeHead(404).end();
    }
    if (location) {
      const target = new URL(location, upstreamURL);
      res.setHeader('Location', target.origin === reference.origin
        ? `${target.pathname}${target.search}${target.hash}` : target.href);
    }
    for (const key of ['content-type', 'content-range', 'accept-ranges', 'vary']) {
      if (!response.headers.has(key)) continue;
      const value = response.headers.get(key);
      res.setHeader(key, value);
    }
    res.statusCode = response.status;
    const type = response.headers.get('content-type') ?? '';
    if (publicSite && response.status === 200 && !headers.has('range')
        && !response.headers.has('set-cookie') && (type.startsWith('image/') || isEnvironment)) {
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=86400');
      res.setHeader('Cache-Control', 'public, max-age=3600');
    }
    if (publicSite && response.status === 200 && !localURL.search && !headers.has('range')
      && path.startsWith('/_next/static/immutable/')) {
      if (type.includes('javascript')) {
        // Patched chunks can change on deploy even if the upstream URL remains the same.
        res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=3600');
      } else if (type.includes('text/css') || /\.(?:woff2?|otf|ttf)$/.test(path)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }
    if (!response.body) return res.end();
    if (type.includes('text/html') && !publicPages.has(path) && publicSite) return res.writeHead(404).end();
    if (type.includes('text/html')) {
      // All portfolio documents are public. Preserve the origin's router Vary values
      // so an HTML navigation and a Flight request cannot share a cache entry.
      if (publicSite && response.status === 200 && !localURL.search && !req.headers.rsc
          && !response.headers.has('set-cookie') && !req.headers.authorization && req.method === 'GET') {
        res.setHeader('Vary', [...new Set(['rsc', 'next-url', ...(response.headers.get('vary') || '').toLowerCase().split(',').map(v => v.trim()).filter(Boolean)])].join(', '));
        res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300');
      }
      res.setHeader('Content-Security-Policy', "form-action 'none'; connect-src 'self' blob: https://www.gstatic.com/draco/ https://raw.githack.com/pmndrs/drei-assets/; base-uri 'self'");
      const document = replaceHtmlCopy(await response.text(), path, (rawMarkup) => {
        const html = rawMarkup
          .replace(/<script>\(self\.__next_s=self\.__next_s\|\|\[\]\)\.push\(\[0,\{"children":"(?:[^"\\]|\\.)*?GTM-[A-Z0-9]+(?:[^"\\]|\\.)*","id":"gtm-script"\}\]\)<\/script>/gi, '')
          .replace(/<link\b(?=[^>]*\bhref="https:\/\/js-eu1\.hs-scripts\.com\/148338609\.js")[^>]*>/gi, '')
          .replace(/<noscript><iframe src="https:\/\/www\.googletagmanager\.com\/ns\.html\?id=GTM-[A-Z0-9]+"[^>]*><\/iframe><\/noscript>/gi, '<noscript></noscript>')
          .replace('<video muted="" playsInline="" preload="none" class="block h-full w-full object-cover"></video>',
            heroVideoMarkup + (path === '/en' ? heroVideoBootstrap : ''));
        const routed = path === explorerPath
          ? html.replace('<head>', '<head><link rel="preload" as="fetch" crossorigin="anonymous" href="/__polani/flagship/center.glb">'
            + '<link rel="preload" as="fetch" crossorigin="anonymous" fetchpriority="low" media="(pointer: fine) and (width > 700px)" href="' + explorerLighting + '"><script src="' + explorerRoutingScript + '"></script>')
          : html.replace('</head>', '<script src="' + explorerRoutingScript + '" defer></script></head>');
        const themedHtml = removeSerbianMetadata(rebrandRouteMetadata(routed)).replaceAll(`${reference.origin}/`, '/')
          .replace(`class="${originalHeroClass}">Belgrade Arbor</h1>`, `class="${originalHeroClass}">${heroHeading}</h1>`)
          .replace('</head>', '<link rel="stylesheet" href="/__polani/theme.css">'
            + '<link rel="stylesheet" href="/__polani/development-cards.css"><script src="/__polani/development-card-controls.js" defer></script>'
            + '<link rel="stylesheet" href="/__polani/projects.css"><link rel="stylesheet" href="/__polani/site-typography.css"><link rel="stylesheet" href="/__polani/site-footer.css">'
            + '<script src="/__polani/preview-inquiry.js" defer></script><script type="module" src="/__polani/project-investment.mjs"></script></head>');
        const updated = updateLocationSection(removeResidenceOptions(pairMobileScrollImages(themedHtml)));
        const sections = updateDevelopmentsSection(removeRetiredHomeSections(updateProjectMap(updated)));
        const home = updateInstallmentSection(updateRootsSection(orderClosingHomeSections(sections)));
        let page = projectDetails.has(path) || taraDetailRoute.test(path) ? replaceTaraDetail(home, projectDetails.get(path)) : home;
        if (path === flagshipPath) page = page.replace('</head>', '<script type="module" src="/__polani/flagship/model-viewer.min.js"></script></head>');
        const branded = renameProjectsMarkup(updateSharedFooter(replaceProjectPicker(page)))
          .replace(/<a class="(relative z-10|flex-1 max-md:hidden)" href="\/en">/g,
            '<a class="$1" href="/en" aria-label="Polani Group of Investments home">');
        return branded;
      });
      res.end(bundleHead(document, appStyles));
    } else if (type.includes('text/x-component')) {
      res.end(replaceFlightCopy(await response.text(), localURL.pathname));
    } else if (localURL.pathname.endsWith('.js') && type.includes('javascript') && !headers.has('range')) {
      const updated = removeResidenceOptionsInScript(pairMobileScrollImagesInScript(integrateFlagshipExplorer(await response.text())));
      const script = updateDevelopmentsSectionInScript(removeRetiredHomeSectionsInScript(updateProjectMapInScript(updateLocationSectionInScript(updated))));
      const ordered = updateInstallmentSectionInScript(updateRootsSectionInScript(orderClosingHomeSectionsInScript(script)));
      const hero = optimizeHomepageMotion(ordered).replace('src:"/home/hero.mp4",mobileSrc:"/home/hero-m.webm"',
        'src:' + JSON.stringify(heroDesktop) + ',mobileSrc:' + JSON.stringify(heroMobile))
        .replace('muted:!0,playsInline:!0,preload:"none",onEnded:',
          'muted:!0,playsInline:!0,preload:"auto",suppressHydrationWarning:!0,poster:' + JSON.stringify(heroPoster) + ',onEnded:')
        .replace(/(onEnded:\(\)=>\{let e=new [^{}]+\{type:"chars"\}\);[^}]+\}\),[^;]*?)\.timeline\(\)(?=\.to\(s\.current,\{opacity:1,duration:\.8)/,
          '$1.timeline().timeScale(2)');
      const about = hero.includes('"AboutInvestor.Projects"')
        ? hero.replaceAll('src:e.image,alt:e.name,fill:!0', 'src:e.image,alt:"",fill:!0,unoptimized:e.image.startsWith("/__polani/")')
        : hero;
      const faq = about.replace(/(src:"\/faq\/faqhero(?:mobile\.webp|\.jpg)",alt:[^{}]+?,loading:)"eager"/g, '$1"lazy"');
      const contact = faq.replace('src:"/contact/contact.webp",alt:', 'src:"/contact/contact.webp",loader:' + contactPhoto.toString() + ',alt:');
      const namedLinks = contact.replace(/(href:"\/",onClick:e=>[bL]\(e,"\/"\),className:"(?:relative z-10|flex-1 max-md:hidden)")/g,
        '$1,"aria-label":"Polani Group of Investments home"');
      res.end(updateReleaseCopy(replaceContactNumber(updateSharedFooterInScript(updateProjectPickerInScript(updateTaraDetailInScript(namedLinks)))).replaceAll(`https://raw.githack.com${environmentPath}`, environmentPrefix)
        .replace('{label:"ENG",value:"en"},{label:"SRB",value:"sr"}', '{label:"ENG",value:"en"}')
        .replace('src:"/residences/hero-bg.webp",alt:"Business Spaces"', 'src:' + JSON.stringify(projectsHeroImage) + ',srcSet:' + JSON.stringify(projectsHeroMobileImage + ' 850w, ' + projectsHeroImage + ' 1672w') + ',sizes:"100vw",alt:""')
        .replace(`className:"${originalHeroClass}",children:"Belgrade Arbor"`, `className:"${originalHeroClass}",children:"${heroHeading}"`)));
    } else {
      await pipeline(Readable.fromWeb(response.body), res);
    }
  } catch (error) {
    if (res.headersSent) return res.destroy();
    res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`The reference origin could not be reached. ${error.cause?.code ?? error.name}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createServer((req, res) => servePreview(req, res, { publicSite: process.argv.includes('--production') }))
    .listen(port, '127.0.0.1', () => console.log('Polani preview at http://127.0.0.1:' + port + '/en'));
}
