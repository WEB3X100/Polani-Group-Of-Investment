import { projects, projectFacts, aerialPath } from './polani-map/projects.mjs';

const photoRoot = new URL('/__polani/map/', 'http://preview.local');
const icons = {
  pin: '<path d="M20 10c0 5-8 10-8 10s-8-5-8-10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M9 7h.01M15 7h.01M9 12h.01M15 12h.01"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
  zip: '<path d="M4 4h16v16H4zM4 8h16M8 12h8m-8 4h5"/>',
};

function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function renderCard(project, href) {
  const [, city] = project.address.split(', ');
  const name = escapeHtml(project.name);
  const address = escapeHtml(project.address);
  const photo = project.photo ?? { src: aerialPath(project), alt: 'Aerial photograph of ' + project.name };
  const media = '<img src="' + escapeHtml(new URL(photo.src, photoRoot).pathname) + '" alt="' + escapeHtml(photo.alt) + '" loading="lazy" decoding="async">';
  const detailsId = 'development-details-' + project.id;
  const symbols = ['map', 'building', 'zip'];
  const facts = projectFacts(project).map((value, index) =>
    '<div>' + icon(symbols[index]) + '<span>' + escapeHtml(value) + '</span></div>').join('');

  return '<li class="polani-property-card"><div class="polani-card-rotor">'
    + '<div class="polani-card-face polani-card-front">'
    + '<div class="polani-card-media">' + media + '<span class="polani-card-badge">' + icon('pin') + escapeHtml(city) + ', TX</span></div>'
    + '<div class="polani-card-overview"><span class="polani-card-type">' + icon('building') + escapeHtml(project.type) + '</span>'
    + '<h3>' + name + '</h3><p class="polani-card-address">' + icon('pin') + address + '</p></div>'
    + '<button type="button" class="polani-card-flip" aria-expanded="false" aria-controls="' + detailsId + '" aria-label="Show details for ' + name + '">'
    + '<span>View details</span>' + icon('arrow') + '</button></div>'
    + '<div class="polani-card-face polani-card-back" id="' + detailsId + '" inert>'
    + '<button type="button" class="polani-card-return" aria-label="Return to ' + name + ' overview">Back</button>'
    + '<div class="polani-card-facts" aria-label="Property facts">' + facts + '</div>'
    + '<div class="polani-card-details"><h3>' + name + '</h3><p>' + address + '</p></div>'
    + '<a class="polani-card-link" href="' + href + '" aria-label="View Projects from ' + name + '">' + icon('building') + 'View Projects' + icon('arrow') + '</a>'
    + '</div></div></li>';
}

export function renderDevelopmentCards(href) {
  return projects.map((project) => renderCard(project, project.href ?? href)).join('');
}
