(() => {
  if (location.pathname === '/en') {
    const legacyAnchors = new Map([['#about', '/en/about-the-investor'], ['#faq', '/en/faq']]);
    const page = legacyAnchors.get(location.hash);
    if (page) { location.replace(page + location.search); return; }
  }

  const explore = '/en/3d';
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!touch) return;

  const mapURL = (url) => {
    url.searchParams.set('view', 'map');
    return url.href;
  };
  if (location.pathname === explore) {
    const url = new URL(location.href);
    if (!['retail','map'].includes(url.searchParams.get('view'))) location.replace(mapURL(url));
    return;
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.pathname !== explore || url.searchParams.get('view') === 'retail') return;
    event.preventDefault();
    event.stopPropagation();
    location.assign(mapURL(url));
  }, true);
})();
