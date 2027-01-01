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

  if (location.pathname === explore) {
    // These canvas events do not bubble. Capture them before the renderer starts.
    const showPlan = (event) => {
      if (location.pathname !== explore || (event && !event.target.closest?.('.polani-touch-scene'))) return;
      const url = new URL(location.href);
      url.searchParams.set('view', 'plan');
      location.replace(url);
    };
    if (!window.WebGL2RenderingContext) { showPlan(); return; }
    window.addEventListener('webglcontextcreationerror', showPlan, true);
    window.addEventListener('webglcontextlost', showPlan, true);
    return;
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.pathname !== explore) return;
    event.preventDefault();
    event.stopPropagation();
    location.assign(url.href);
  }, true);
})();
