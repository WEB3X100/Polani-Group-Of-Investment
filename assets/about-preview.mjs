import { projects, detailPhoto } from './polani-map/projects.mjs';
import { aboutDescription, aboutIntro } from './about-content.mjs';

const featuredProperties = [
  ['mclendon-chisholm', 1, ['Our flagship development at SH 205 and FM 550 is planned around two retail shells and a shared parking court. This image is an illustrative rendering.']],
  ['mclain', 6, ['Our Sherman property is a 2,000-square-foot single-family home on West McLain Drive. It has been part of the portfolio since 2022.']],
  ['mesquite', 2, ['Mesquite Retail sits on Gus Thomasson Road. The 5,000-square-foot center houses three tenants.', 'The property has been part of our portfolio since 2025.']],
  ['jefferson', 4, ['The Jefferson Street properties in Van Alstyne are single-family homes of 2,200 square feet each.', 'The homes have been part of our portfolio since 2024.']],
  ['leonard', 3, ['Our Leonard holdings include multiple vacant lots of approximately 12,000 square feet each.', 'The City has approved the lots for homebuilding. They have been part of the portfolio since 2022.']],
  ['grand-prairie', 5, ['Grand Prairie Retail is a 4,000-square-foot retail property on Dolores Huerta Drive with four tenants.', 'The property has been part of our portfolio since 2019.']],
];

const slideImages = new Map(featuredProperties.map(([id, slide]) => {
  const project = projects.find(p => p.id === id);
  return ['/about-the-investor/slide' + slide + '.webp', project.href ? project.photo.src : detailPhoto(project).src];
}));

function replaceSlideImages(markup) {
  for (const [original, actual] of slideImages) {
    markup = markup.replaceAll(original, actual).replaceAll(encodeURIComponent(original), encodeURIComponent(actual));
  }
  return markup;
}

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
      image: slideImages.get('/about-the-investor/slide' + slide + '.webp'),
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
  return replaceSlideImages(payload.replace(aboutRecord(), () => '"AboutInvestor":' + JSON.stringify(englishAbout) + ',"RetailSpaces":'))
    .replace(/Learn about Perose Property Group[^"<]+/g, aboutDescription)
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

  return (html) => replaceSlideImages(html
    .replace(/Learn about Perose Property Group[^"<]+/g, aboutDescription)
    .replace(/<main\b[^>]*>[\s\S]*?<\/main>/, (main) => main.replace(pattern, (text) => replacements.get(text))
      .replace(/<img\b(?=[^>]*(?:\/|%2F)about-the-investor(?:\/|%2F)slide\d+\.webp)[^>]*>/gi,
        (image) => image.replace(/\balt="[^"]*"/, 'alt=""')))
    .replace(/Disclaimer: Upon completion of the project[^"<]*?Republic of Serbia\./g, 'Project renderings are illustrative. Contact our team for property details.'));
}
