import { playHeroFilm } from './flagship-hero.mjs';

// SVG <image> downloads immediately, even inside the hidden desktop layout.
// Attach the source when its layout is visible and the hero has had a head start.
function loadIntroduction(id) {
  const section = document.getElementById(id);
  if (!section) return;
  const film = document.querySelector('main video');
  let observer;
  function cleanup() {
    observer?.disconnect();
    film?.removeEventListener('timeupdate', duringFilm);
  }
  function load() {
    for (const image of section.querySelectorAll('[data-intro-src]')) {
      image.setAttribute(image.localName === 'image' ? 'href' : 'src', image.dataset.introSrc);
    }
    cleanup();
  }
  function duringFilm() {
    if (film.currentTime >= 2 && section.getClientRects().length) load();
  }
  if (!window.IntersectionObserver) { load(); return; }
  observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) load();
  }, { rootMargin: '0px 0px -5%' });
  observer.observe(section);
  film?.addEventListener('timeupdate', duringFilm);
  if (film) duringFilm();
  return cleanup;
}

export function deferIntroRuntime(script) {
  if (!script.includes('introMobileClip1')) return script;
  const effect = id => 'l.useEffect(()=>(' + loadIntroduction.toString() + ')("' + id + '"),[]);';
  return script
    .replace('function K(){let e=(0,c.f)("Home.Introduction")', () => 'function K(){' + effect('IntroductionMobile') + 'let e=(0,c.f)("Home.Introduction")')
    .replace('function er(){let e=(0,o.f)', () => 'function er(){' + effect('Introduction') + 'let e=(0,o.f)')
    .replace('"image",{href:l,x:"0",y:"0"', '"image",{"data-intro-src":l,x:"0",y:"0"')
    .replace('"image",{className:e.className,href:e.href', '"image",{className:e.className,"data-intro-src":e.href')
    .replace('"img",{src:"/home/introduction/leafs.webp"', '"img",{"data-intro-src":"/home/introduction/leafs.webp"');
}

export function prepareHomeLoading(html) {
  return html
    .replace(/(<image\b[^>]*?) href="(\/home\/introduction\/image\d\.webp)"/g, '$1 data-intro-src="$2"')
    .replace('<img src="/home/introduction/leafs.webp"', '<img data-intro-src="/home/introduction/leafs.webp"')
    .replace(/(script\.previousElementSibling\.src=matchMedia\([^<]*?);script\.remove\(\)/,
      (_, source) => source + ';(' + startMobileIntro.toString() + ')(script.previousElementSibling,'
        + playHeroFilm.toString() + ');script.remove()');
}
// Run from the server-rendered hero so a phone can play while React downloads.
function startMobileIntro(video, play) {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const section = video.parentElement;
  section.dataset.mobileIntro = 'loading';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function start() {
    section.dataset.mobileIntro = 'playing';
    if (reduced) section.classList.add('tara-intro-still');
    else {
      video.addEventListener('ended', () => {
        if (!video.dataset.introReady) section.classList.add('tara-intro-still');
      }, { once: true });
      play(video);
    }
    setTimeout(() => section.dispatchEvent(new Event('polani-intro-started')), 240);
  }
  if (reduced) { start(); return; }
  const since = performance.now();
  function progress(now) {
    const fraction = Math.min(1, (now - since) / 800);
    const value = Math.round(100 * fraction) + '%';
    section.style.setProperty('--intro-width', value);
    section.style.setProperty('--intro-label', '"' + value + '"');
    if (fraction < 1) requestAnimationFrame(progress);
    else start();
  }
  requestAnimationFrame(progress);
}

