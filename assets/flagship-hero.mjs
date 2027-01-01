export const heroDesktop = '/__polani/hero/tara-farms-desktop-v3.mp4';
export const heroMobile = '/__polani/hero/tara-farms-mobile-v3.mp4';
export const heroPoster = '/__polani/hero/tara-farms-first-frame.webp';
export const heroHeading = 'Polani G Investments';
export const stillPreference = '(prefers-reduced-motion: reduce)';

// The native ended handler runs the original letter reveal. Use the still only
// when the browser cannot play the film.
export function playHeroFilm(video) {
  const section = video.parentElement;
  let timer;
  function cleanup() {
    clearTimeout(timer);
    video.removeEventListener('timeupdate', monitor);
    video.removeEventListener('playing', monitor);
    video.removeEventListener('pause', monitor);
    video.removeEventListener('error', finishOnPoster);
    video.removeEventListener('ended', cleanup);
    document.removeEventListener('visibilitychange', resume);
  }
  function finishOnPoster() {
    cleanup();
    section.classList.add('tara-intro-still');
    video.pause();
  }
  function monitor() {
    clearTimeout(timer);
    if (document.hidden || video.ended) return;
    // A temporary buffer stall should hold the current shot and its title position.
    timer = setTimeout(finishOnPoster, video.currentTime > 0 ? 12000 : 8000);
  }
  function resume() {
    monitor();
    if (!document.hidden && video.paused && !video.ended) start();
  }
  function start() {
    video.play().catch(() => { if (!document.hidden) finishOnPoster(); });
  }
  if (!video.getAttribute('src') || video.error) return finishOnPoster();
  video.addEventListener('timeupdate', monitor);
  video.addEventListener('playing', monitor);
  video.addEventListener('pause', monitor);
  video.addEventListener('error', finishOnPoster, { once: true });
  video.addEventListener('ended', cleanup, { once: true });
  document.addEventListener('visibilitychange', resume);
  monitor();
  start();
}
