import { projects, detailPath, detailPhoto, projectFacts } from './projects.mjs';

const list = document.querySelector('.project-list');
const summary = document.querySelector('.selected-address');
const note = document.querySelector('.project-note');
const satellite = document.querySelector('.satellite');
const overview = document.querySelector('.overview');
const mapStatus = document.querySelector('.map-status');
const pitchControl = document.querySelector('.pitch-control');
const photoCard = document.querySelector('.property-photo');
const photoImage = photoCard.querySelector('img');
const photoCaption = photoCard.querySelector('figcaption');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compactMap = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
const buttons = new Map();
const pins = new Map();
const plotted = projects.filter(({ point }) => point);
const selectedFootprint = 'polani-selected-footprint';
const emptyFootprint = { type: 'FeatureCollection', features: [] };
let selected;
let map;
let mapReady = false;
let pitch = compactMap ? 0 : 52;
let visibleFootprint = '';

function satelliteUrl(project) {
  const url = new URL('https://www.google.com/maps/@');
  const [longitude, latitude] = project.point;
  url.search = new URLSearchParams({ api: 1, map_action: 'map', center: latitude + ',' + longitude, zoom: 19, basemap: 'satellite' });
  return url.href;
}

function updateSelection() {
  overview.setAttribute('aria-pressed', String(!selected));
  for (const [id, button] of [...buttons, ...pins]) button.setAttribute('aria-pressed', String(id === selected?.id));
  summary.textContent = selected?.address ?? plotted.length + ' mapped properties across North Texas';
  const description = selected ? [projectFacts(selected).join(' · '), selected.note].filter(Boolean).join('. ')
    : plotted.length < projects.length ? 'Select a property to see its location.' : '';
  note.textContent = description || '';
  note.hidden = !description;
  satellite.hidden = !selected?.point;
  if (selected?.point) satellite.href = satelliteUrl(selected);
  else satellite.removeAttribute('href');

  const detail = document.querySelector('.property-detail');
  detail.hidden = !selected;
  if (selected) {
    detail.href = detailPath(selected);
    detail.textContent = selected.href ? 'View flagship project →' : 'View project →';
  }
  else detail.removeAttribute('href');
  const photo = selected && (selected.photo ?? detailPhoto(selected));
  photoCard.hidden = !photo;
  if (photo) {
    photoImage.alt = photo.alt ?? selected.name;
    photoImage.src = photo.src;
    photoCaption.textContent = photo.caption ?? (photo.retouched ? selected.name + ' · Retouched Street View' : selected.href ? selected.name + ' · Illustrative rendering' : selected.name);
  } else {
    photoImage.removeAttribute('src');
    photoImage.alt = '';
    photoCaption.textContent = '';
  }
}

function containsPoint(ring, [longitude, latitude]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if ((y1 > latitude) !== (y2 > latitude)
      && longitude < (x2 - x1) * (latitude - y1) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

function updateBuilding() {
  const source = map?.getSource(selectedFootprint);
  if (!source) return;
  const project = selected;
  const footprints = project?.point && !project.note && map.getZoom() >= 15 && map.getLayer('building')
    ? map.queryRenderedFeatures(map.project(project.point), { layers: ['building'] })
    : [];
  let match;
  for (const feature of footprints) {
    const { type, coordinates } = feature.geometry;
    const polygons = type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : [];
    const footprint = polygons.find(([boundary, ...holes]) => containsPoint(boundary, project.point)
      && !holes.some((ring) => containsPoint(ring, project.point)));
    if (footprint) {
      match = { type: 'Feature', geometry: { type: 'Polygon', coordinates: footprint }, properties: feature.properties };
      break;
    }
  }
  const key = match ? project.id + JSON.stringify(match.geometry) : '';
  if (key === visibleFootprint) return;
  visibleFootprint = key;
  source.setData(match ?? emptyFootprint);
}

function moveCamera() {
  if (!mapReady) return;
  if (selected && !selected.point) {
    updateBuilding();
    return;
  }
  if (selected) {
    const camera = { center: selected.point, zoom: 17.15, bearing: -24, pitch };
    if (reducedMotion.matches) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: 1200 });
    return;
  }
  const bounds = new maplibregl.LngLatBounds();
  for (const { point } of plotted) bounds.extend(point);
  map.fitBounds(bounds, { padding: 54, bearing: -15, pitch, duration: reducedMotion.matches ? 0 : 650 });
}

function select(project) {
  if (selected?.id !== project?.id && visibleFootprint) {
    visibleFootprint = '';
    map.getSource(selectedFootprint)?.setData(emptyFootprint);
  }
  selected = project;
  updateSelection();
  moveCamera();
}

function bindPreview(control, id) {
  const update = () => {
    const row = buttons.get(id);
    const pin = pins.get(id);
    const previewed = [row, pin].some((element) => element?.matches(':hover, :focus-visible'));
    row?.classList.toggle('is-previewed', previewed);
    pin?.classList.toggle('is-previewed', previewed);
  };
  for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
    control.addEventListener(event, update);
  }
  update();
}

for (const project of projects) {
  const row = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'project-button';
  button.setAttribute('aria-label', project.name);
  const label = document.createElement('span');
  label.className = 'project-label';
  label.setAttribute('aria-hidden', 'true');
  for (const state of ['default', 'active']) {
    const line = document.createElement('span');
    line.className = 'project-label-' + state;
    line.textContent = project.name;
    label.append(line);
  }
  button.append(label);
  button.addEventListener('click', () => select(project));
  row.append(button);
  list.append(row);
  buttons.set(project.id, button);
  bindPreview(button, project.id);
}
function setPitch(value) {
  pitch = value;
  for (const control of pitchControl.querySelectorAll('button[data-pitch]')) {
    control.setAttribute('aria-pressed', String(Number(control.dataset.pitch) === pitch));
  }
}

function showMapUnavailable() {
  mapReady = false;
  mapStatus.hidden = false;
  mapStatus.textContent = 'Map unavailable. You can still select a project and open Google Satellite.';
  pitchControl.hidden = true;
}

overview.addEventListener('click', () => select(undefined));
pitchControl.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-pitch]');
  if (!button) return;
  setPitch(Number(button.dataset.pitch));
  if (mapReady) map.easeTo({ pitch, duration: reducedMotion.matches ? 0 : 450 });
});
setPitch(pitch);
updateSelection();

async function startMap() {
  const response = await fetch('https://tiles.openfreemap.org/styles/positron');
  if (!response.ok) throw new Error('Base style could not be loaded');
  const style = await response.json();
  for (const layer of style.layers) {
    if (layer.id === 'background') layer.paint['background-color'] = '#f9f7f1';
    if (layer.id === 'water') layer.paint['fill-color'] = '#dce4e8';
    if (layer.id === 'building') layer.paint['fill-color'] = '#d9d0bf';
    if (layer.type === 'symbol' && ['poi', 'housenumber'].includes(layer['source-layer'])) {
      layer.layout = { ...layer.layout, visibility: 'none' };
    }
  }
  const extrusion = {
    type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14.5,
    paint: {
      'fill-extrusion-color': '#dfd7c9',
      'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 0],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.85,
    },
  };
  const firstLabel = style.layers.findIndex((layer) => layer.type === 'symbol');
  style.sources[selectedFootprint] = { type: 'geojson', data: emptyFootprint };
  style.layers.splice(firstLabel < 0 ? style.layers.length : firstLabel, 0,
    { ...extrusion, id: 'polani-context-buildings' },
    {
      id: 'polani-project-building', type: 'fill-extrusion', source: selectedFootprint, minzoom: 15,
      paint: {
        ...extrusion.paint,
        'fill-extrusion-color': '#c6a467',
        'fill-extrusion-height': ['+', 0.15, extrusion.paint['fill-extrusion-height']],
        'fill-extrusion-base': extrusion.paint['fill-extrusion-height'],
      },
    });

  map = new maplibregl.Map({
    container: 'map', style, center: [-96.7, 33.18], zoom: 7.8, pitch,
    scrollZoom: true, cooperativeGestures: matchMedia('(pointer: coarse)').matches, maxPitch: 60,
    ...(compactMap ? { pixelRatio: 1, maxTileCacheSize: 40 } : {}),
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');
  map.once('load', () => {
    mapReady = true;
    for (const project of plotted) {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'map-pin';
      pin.dataset.label = project.name;
      pin.setAttribute('aria-label', project.name);
      pin.setAttribute('aria-pressed', 'false');
      pin.addEventListener('click', () => select(project));
      new maplibregl.Marker({ element: pin }).setLngLat(project.point).addTo(map);
      pins.set(project.id, pin);
      bindPreview(pin, project.id);
    }
    mapStatus.hidden = true;
    updateSelection();
    moveCamera();
  });
  map.on('webglcontextlost', showMapUnavailable);
  map.on('webglcontextrestored', () => {
    map.once('idle', () => {
      mapReady = true;
      mapStatus.hidden = true;
      pitchControl.hidden = false;
      moveCamera();
    });
  });
  map.on('moveend', updateBuilding);
  map.on('idle', updateBuilding);
}

const initialId = new URLSearchParams(location.search).get('selected');
const initialProject = projects.find(project => project.id === initialId);
if (initialProject) select(initialProject);
startMap().catch(showMapUnavailable);
