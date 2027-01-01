// Longitude, latitude. Point-address matches are preferred over street interpolation.
import { flagshipProject } from '../flagship.mjs';
export const projects = [
  flagshipProject,
  {
    id: 'tara-farms', name: 'Tara Farms Plaza', address: '2513 N Powell Pkwy Ste 400, Anna, TX 75409', point: [-96.554741, 33.376251],
    type: 'Neighborhood retail', area: '9,050 SF', since: 2009, tenants: 5, phase: 'completed',
    photo: { src: './tara-farms-frontage.webp', alt: 'Tara Farms Plaza storefronts at dusk' },
  },
  {
    id: 'mclain', name: 'McLain Drive', address: '208 W McLain Dr, Sherman, TX 75092', point: [-96.619005, 33.661982],
    type: 'Single-family home', area: '2,000 SF', since: 2022,
    photo: { src: './mclain-frontage.webp', alt: 'Brick house and front lawn on McLain Drive' },
  },
  {
    id: 'mesquite', name: 'Mesquite Retail', address: '2670 Gus Thomasson Rd, Mesquite, TX 75150', point: [-96.633226, 32.800913],
    type: 'Retail center', area: '5,000 SF', since: 2025, tenants: 3,
    photo: { src: './mesquite-frontage.webp', alt: 'Mesquite Retail storefronts from the roadside', retouched: true },
  },
  {
    id: 'jefferson', name: 'Jefferson Street', address: '901 E Jefferson St, Van Alstyne, TX 75495', point: [-96.571279, 33.423731],
    type: 'Single-family homes', area: '2,200 SF per home', since: 2024,
    photo: { src: './jefferson-frontage.webp', alt: 'Brick homes and driveways on East Jefferson Street' },
  },
  {
    id: 'leonard', name: 'Leonard', address: 'North Oak Street, Leonard, TX 75452', point: [-96.251614, 33.383999],
    type: 'Residential lots', area: 'Approx. 12,000 SF per lot', since: 2022, phase: 'planning',
    approval: 'City-approved for homebuilding', note: 'Multiple lots. The marker shows the North Oak Street area.',
    photo: { src: './leonard-frontage.webp', alt: 'Grassy roadside lot in Leonard, Texas', retouched: true },
  },
  { id: 'denison', name: 'Denison', address: '2101 FM 691, Denison, TX 75020', point: [-96.573305, 33.701297],
    type: 'Freestanding commercial building', area: 'Approx. 2,000 SF', since: 2021 },
  {
    id: 'grand-prairie', name: 'Grand Prairie Retail', address: '210 SW Dolores Huerta Dr, Grand Prairie, TX 75051', point: [-97.004445, 32.744002],
    type: 'Retail center', area: '4,000 SF', since: 2019, tenants: 4,
    photo: {
      src: '/__polani/map/grand-prairie-street-view.webp',
      alt: 'Google Street View of the Grand Prairie Retail storefronts',
    },
  },
  { id: 'lake-june', name: 'Lake June Retail', address: '11629 Lake June Rd, Balch Springs, TX 75180', point: [-96.626685, 32.734418],
    type: 'Retail center', area: '5,000 SF', since: 2020, tenants: 4,
    photo: { src: '/__polani/lake-june-storefront.webp', alt: 'Retail storefronts on Lake June Road' } },
  { id: 'plano', name: 'Plano Retail Center', address: '2357 Jupiter Road, Plano, TX 75074', point: [-96.682408, 33.030202],
    type: 'Retail center', area: '5,000 SF', acquired: 2026, tenants: 3 },
  { id: 'murdock', name: 'Murdock Road', address: '1016 Murdock Road, Dallas, TX 75217', point: [-96.682612, 32.699993],
    type: 'Freestanding convenience store', area: '1,500 SF', since: 2002 },
];

export const portfolioProjects = projects.filter(({ id }) => id !== 'tara-farms' && id !== flagshipProject.id);
export const tara = projects.find(({ id }) => id === 'tara-farms');
export function detailPath(project) {
  if (project.id === tara.id) return '/en/residences/a-1-01';
  return project.href ?? '/en/projects/' + project.id;
}

export function projectFacts(project) {
  if (project.id === flagshipProject.id) return [project.area + ' planned', '2 buildings', 'Est. Dec 2027'];
  const year = project.acquired ? 'Acquired ' + project.acquired : 'Since ' + project.since;
  return [project.area, project.tenants ? project.tenants + ' tenants' : project.approval ?? project.type, year];
}

export function aerialPath(project) {
  return '/__polani/project-views/' + project.id + '-aerial.webp';
}

export function detailPhoto(project) {
  return ['plano', 'murdock'].includes(project.id)
    ? { src: aerialPath(project), caption: 'Aerial photograph · USDA NAIP via USGS' }
    : { src: '/__polani/project-views/' + project.id + '-frontage.webp', caption: 'Property photograph · Polani Group of Investments' };
}

export function portfolioDescription(project) {
  const location = project.address.split(', ')[1];
  if (project.id === 'leonard') return 'The Leonard holdings include multiple vacant residential lots on North Oak Street. The City has approved them for homebuilding. Each lot measures approximately 12,000 square feet.';
  if (project.id === 'jefferson') return 'The Jefferson Street properties in Van Alstyne are single-family homes. Each home measures 2,200 square feet.';
  const size = project.area.replace('Approx. ', 'approximately ').replace(' SF', ' square feet');
  return 'This ' + project.type.toLowerCase() + ' in ' + location + ' measures ' + size
    + (project.tenants ? ' and houses ' + project.tenants + ' tenants' : '') + '.';
}
