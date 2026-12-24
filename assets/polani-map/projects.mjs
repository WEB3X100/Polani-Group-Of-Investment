// Longitude, latitude. Point-address matches are preferred over street interpolation.
import { flagshipProject } from '../flagship.mjs';
export const projects = [
  flagshipProject,
  {
    id: 'tara-farms', name: 'Tara Farms Plaza', address: '2513 N Powell Pkwy Ste 400, Anna, TX 75409', point: [-96.554741, 33.376251],
    photo: { src: './tara-farms-frontage.webp', alt: 'Tara Farms Plaza storefronts at dusk' },
  },
  {
    id: 'mclain', name: 'McLain Drive', address: '208 W McLain Dr, Sherman, TX 75092', point: [-96.619005, 33.661982],
    photo: { src: './mclain-frontage.webp', alt: 'Brick house and front lawn on McLain Drive' },
  },
  {
    id: 'mesquite', name: 'Mesquite Retail', address: '2670 Gus Thomasson Rd, Mesquite, TX 75150', point: [-96.633226, 32.800913],
    photo: { src: './mesquite-frontage.webp', alt: 'Mesquite Retail storefronts from the roadside', retouched: true },
  },
  {
    id: 'jefferson', name: 'Jefferson Street', address: '901 E Jefferson St, Van Alstyne, TX 75495', point: [-96.571279, 33.423731],
    photo: { src: './jefferson-frontage.webp', alt: 'Brick duplex and driveway on East Jefferson Street' },
  },
  {
    id: 'sheilah', name: 'Sheilah Drive', address: '2531 Sheilah Dr, Balch Springs, TX 75180', point: [-96.626488, 32.735171],
    note: 'Approximate street-address position.',
    photo: { src: './sheilah-frontage.webp', alt: 'Vacant lot on Sheilah Drive viewed from the road', retouched: true },
  },
  {
    id: 'leonard', name: 'Leonard', address: '301 N Oak St, Leonard, TX 75452', point: [-96.251614, 33.383999],
    photo: { src: './leonard-frontage.webp', alt: 'Grassy roadside lot in Leonard, Texas', retouched: true },
  },
  { id: 'arlington', name: 'Arlington', address: '402 N Oak St, Arlington, TX 76011', point: [-97.109544, 32.740872] },
  { id: 'denison', name: 'Denison', address: '2101 FM 691, Denison, TX 75020', point: [-96.573305, 33.701297] },
  {
    id: 'grand-prairie', name: 'Grand Prairie Retail', address: '210 SW Dolores Huerta Dr, Grand Prairie, TX 75051', point: [-97.004445, 32.744002],
    photo: {
      src: '/__polani/map/grand-prairie-street-view.webp',
      alt: 'Google Street View of the Grand Prairie Retail storefronts',
    },
  },
  { id: 'lake-june', name: 'Lake June Retail', address: '11629 Lake June Rd, Balch Springs, TX 75180', point: [-96.626685, 32.734418] },
];
