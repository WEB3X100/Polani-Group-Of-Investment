import { projects } from './polani-map/projects.mjs';
import { aboutDescription, aboutIntro } from './about-content.mjs';

const featuredProperties = [
  ['mclendon-chisholm', 1, ['Our flagship development at SH 205 and FM 550 is planned around two retail shells and a shared parking court. This image is an illustrative rendering.']],
  ['mclain', 6, ['McLain Drive is a residential property in Sherman. The brick home, front lawn, and street frontage are part of an established residential block.']],
  ['mesquite', 2, ['Mesquite Retail sits on Gus Thomasson Road. The property represents the commercial side of our portfolio in eastern Dallas County.', 'The site’s roadside frontage and pedestrian access help shape how customers reach the storefronts.']],
  ['jefferson', 4, ['Our Jefferson Street property is a duplex in Van Alstyne. The brick homes have separate entries and garages facing a shared drive.', 'It is one of the residential properties that extends our work into smaller North Texas communities.']],
  ['sheilah', 3, ['Sheilah Drive is a land property in Balch Springs. It sits in an established area near Lake June Road.', 'We look at access and surrounding uses when evaluating what a site can support.']],
  ['grand-prairie', 5, ['Grand Prairie Retail is a neighborhood commercial property on Dolores Huerta Drive. Several storefronts share one building.', 'The property sits on the western side of our Dallas–Fort Worth portfolio.']],
];

const otherProperties = projects.filter(({ id }) => !featuredProperties.some(([featuredId]) => featuredId === id));
const englishAbout = {
  Hero: { heading: 'ABOUT US', tag: 'Polani Group of Investments', paragraph: aboutIntro, cta: 'Contact us' },
  Static1: {
    heading: 'We look closely at how people live, work, and shop around each property.',
    paragraph: 'That guides the sites we choose, what we plan for them, and how we look after them over time. The architectural imagery is illustrative.',
  },
  Projects: {
    projects: featuredProperties.map(([id, slide, descriptions]) => ({
      name: projects.find((project) => project.id === id).name,
      location: 'NORTH TEXAS',
      image: id === 'mclendon-chisholm' ? '/__polani/flagship/arrival.webp' : '/about-the-investor/slide' + slide + '.webp',
      descriptions,
    })),
  },
  Static2: {
    heading: 'A portfolio built around North Texas communities.',
    description: 'Our work also includes ' + new Intl.ListFormat('en-US').format(otherProperties.map(({ name }) => name)) + '.',
    description2: 'From acquiring land to caring for completed properties, our approach is shaped by the needs of the people and businesses that use each site.',
  },
};

const aboutRecord = () => /"AboutInvestor":(\{[^\r\n]*?\}),"RetailSpaces":/g;

export function replaceAboutFlightCopy(payload) {
  return payload.replace(aboutRecord(), () => '"AboutInvestor":' + JSON.stringify(englishAbout) + ',"RetailSpaces":')
    .replace(/Learn about Perose Property Group[^"<]+/g, aboutDescription)
    .replaceAll('/about-the-investor/slide1.webp', '/__polani/flagship/arrival.webp')
    .replaceAll('%2Fabout-the-investor%2Fslide1.webp', '%2F__polani%2Fflagship%2Farrival.webp')
    .replace(/Disclaimer: Upon completion of the project[^"<]*?Republic of Serbia\./g, 'Project renderings are illustrative. Contact our team for property details.')
    .replaceAll('Perose Property Group', 'Polani Group of Investments');
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
}

export function aboutHtmlRewriter(payload) {
  const original = [...payload.matchAll(aboutRecord())].map(([, value]) => JSON.parse(value))
    .find(({ Hero }) => Hero.cta === 'Contact us');
  if (!original) return (html) => html;

  const pairs = [];
  for (const key of ['Hero', 'Static1', 'Static2']) {
    for (const [field, value] of Object.entries(original[key])) pairs.push([value, englishAbout[key][field]]);
  }
  original.Projects.projects.forEach(({ name, location, descriptions }, index) => {
    const project = englishAbout.Projects.projects[index];
    pairs.push([name, project.name], [location, project.location]);
    descriptions.forEach((description, i) => pairs.push([description, project.descriptions[i]]));
  });
  const replacements = new Map(pairs
    .filter(([before, after]) => before !== after && after)
    .map(([before, after]) => [escapeHtml(before), escapeHtml(after)]));
  const pattern = new RegExp([...replacements.keys()].sort((a, b) => b.length - a.length)
    .map((key) => key.replace(/[.*+?^$\x7B\x7D()|[\]\\]/g, '\\$&')).join('|'), 'g');

  return (html) => html
    .replace(/Learn about Perose Property Group[^"<]+/g, aboutDescription)
    .replace(/<main\b[^>]*>[\s\S]*?<\/main>/, (main) => main.replace(pattern, (text) => replacements.get(text))
      .replace(/<img\b(?=[^>]*(?:\/|%2F)about-the-investor(?:\/|%2F)slide\d+\.webp)[^>]*>/gi,
        (image) => image.replace(/\balt="[^"]*"/, 'alt=""')))
    .replaceAll('/about-the-investor/slide1.webp', '/__polani/flagship/arrival.webp')
    .replaceAll('%2Fabout-the-investor%2Fslide1.webp', '%2F__polani%2Fflagship%2Farrival.webp')
    .replace(/Disclaimer: Upon completion of the project[^"<]*?Republic of Serbia\./g, 'Project renderings are illustrative. Contact our team for property details.');
}
