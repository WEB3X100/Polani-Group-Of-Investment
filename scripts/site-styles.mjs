import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sources = {
  theme: new URL('../polani-theme.css', import.meta.url),
  'development-cards': new URL('../assets/development-cards.css', import.meta.url),
  projects: new URL('../assets/projects.css', import.meta.url),
  'site-typography': new URL('../assets/site-typography.css', import.meta.url),
  'site-footer': new URL('../assets/site-footer.css', import.meta.url),
  'public-site': new URL('../assets/public-site.css', import.meta.url),
};

// Keep the original cascade for both the main site and the stand-alone plan/map.
function bundle(names) {
  const css = names.map(name => readFileSync(sources[name], 'utf8')).join('\n');
  const version = createHash('sha256').update(css).digest('hex').slice(0,16);
  return { names, css, path: '/__polani/styles-' + version + '.css' };
}
export const appStyles = bundle(['theme','development-cards','projects','site-typography','site-footer']);
export const standaloneStyles = bundle(['theme','site-typography','public-site','projects','site-footer']);
export const stylesheets = new Map([appStyles,standaloneStyles].map(sheet => [sheet.path,sheet.css]));

export function bundleHead(html, sheet) {
  const end = html.indexOf('</head>');
  if (end < 0) return html;
  let head = html.slice(0,end);
  const tags = sheet.names.map(name => '<link rel="stylesheet" href="/__polani/' + name + '.css">');
  // Future layouts with different ordering or additional attributes keep their links.
  const indices = tags.map(tag => head.indexOf(tag));
  if (!indices.every((index,i) => index >= 0 && (!i || index > indices[i-1]))) return html;
  for (const [i,tag] of tags.entries()) {
    head = head.replace(tag, i ? '' : '<link rel="stylesheet" href="' + sheet.path + '">');
  }
  return head + html.slice(end);
}
