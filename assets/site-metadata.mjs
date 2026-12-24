import { flagshipPath, flagshipName, flagshipSummary } from './flagship.mjs';
import { aboutDescription, aboutPath } from './about-content.mjs';

export const publicOrigin = 'https://polani-group-of-investments.vercel.app';
export const socialImagePath = '/__polani/polani-group-share-v1.jpg';

const companyName = 'Polani Group of Investments';
const imageAlt = 'Tara Farms Plaza storefronts in Anna, Texas';
const pages = new Map([
  [flagshipPath, [flagshipName, flagshipSummary]],
  ['/en', ['', 'Explore Polani Group of Investments’ retail, residential and land developments across Dallas–Fort Worth and North Texas.']],
  ['/en/3d', ['3D Explorer', 'Explore the two planned retail buildings of McLendon-Chisholm Retail Center in 3D and locate Polani properties across North Texas.']],
  ['/en/residences', ['Projects', 'Explore our North Texas developments and build an illustrative investment scenario, one phase at a time.']],
  ['/en/residences/a-1-01', ['Tara Farms Plaza', 'Explore Tara Farms Plaza, a neighborhood retail center in Anna, Texas, with a site plan and illustrative aerial view.']],
  ['/en/contact', ['Contact', 'Contact Polani Group of Investments about projects, availability and real estate inquiries.']],
  [aboutPath, ['About Us', aboutDescription]],
  ['/en/faq', ['FAQ', 'Find answers about Polani’s North Texas properties, project tools and how to contact our team.']],
  ['/en/privacy-policy', ['Privacy Policy', 'Learn how Polani Group of Investments handles the information you share when you contact us.']],
]);

function metadata(path) {
  const page = pages.get(path);
  if (!page) return null;
  const [name, description] = page;
  const title = name ? name + ' | ' + companyName : companyName;
  const url = publicOrigin + path;
  const image = publicOrigin + (path === flagshipPath ? "/__polani/flagship/share.jpg" : socialImagePath);
  const tags = {
    description, 'og:site_name': companyName, 'og:type': 'website', 'og:locale': 'en_US',
    'og:title': title, 'og:description': description, 'og:url': url, 'og:image': image,
    'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': path === flagshipPath ? 'Illustrative aerial of McLendon-Chisholm Retail Center' : imageAlt,
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description,
    'twitter:image': image, 'twitter:image:alt': path === flagshipPath ? 'Illustrative aerial of McLendon-Chisholm Retail Center' : imageAlt,
  };
  return { title, url, tags };
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function pageMetadataMarkup(path) {
  const page = metadata(path);
  if (!page) return '<title>Page not found | Polani Group of Investments</title><meta name="robots" content="noindex">';
  return '<title>' + escapeHtml(page.title) + '</title><link rel="canonical" href="' + page.url + '">'
    + Object.entries(page.tags).map(([name, value]) => '<meta ' + (name.startsWith('og:') ? 'property' : 'name')
      + '="' + name + '" content="' + escapeHtml(value) + '">').join('');
}

export function updateDocumentMetadata(html, path) {
  if (!metadata(path)) return html;
  const withoutOldTags = html
    .replace(/<title\b[^>]*>[^<]*<\/title>/gi, '')
    .replace(/<link\b(?=[^>]*\brel="canonical")[^>]*>/gi, '')
    .replace(/<meta\b(?=[^>]*\b(?:name|property)="(?:description|og:[^"]+|twitter:[^"]+)")[^>]*>/gi, '');
  return withoutOldTags.replace(/<\/head>/i, () => pageMetadataMarkup(path) + '</head>');
}

export function updateFlightMetadata(payload, path) {
  const page = metadata(path);
  if (!page) return payload;
  return payload.replace(/(\["\$","(title|link|meta)","[^"]*",)(\{(?:[^"{}]|"(?:[^"\\]|\\.)*")*\})\]/g, (record, prefix, kind, json) => {
    const props = JSON.parse(json);
    if (kind === 'title') props.children = page.title;
    else if (kind === 'link' && props.rel === 'canonical') props.href = page.url;
    else if (kind === 'meta' && Object.hasOwn(page.tags, props.property ?? props.name)) props.content = page.tags[props.property ?? props.name];
    else return record;
    return prefix + JSON.stringify(props) + ']';
  });
}
