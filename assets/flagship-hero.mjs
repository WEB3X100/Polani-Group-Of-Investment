export const heroDesktop = '/__polani/hero/mclendon-film-desktop.mp4';
export const heroMobile = '/__polani/hero/mclendon-film-mobile.mp4';
export const heroPoster = '/__polani/hero/mclendon-film-poster.webp';
export const heroMobilePoster = '/__polani/hero/mclendon-film-poster-mobile.webp';
export const portraitFraming = '(max-aspect-ratio: 1/1)';
export const heroHeading = 'Polani Group of Investments';
export const stillPreference = '(prefers-reduced-motion: reduce)';

// The uploaded shot reaches its final frame at 6 s. Leave that frame onscreen
// briefly before revealing the heading. Use the media clock so buffering cannot advance it.
export function playFlagshipFilm(video) {
  const section = video.parentElement;
  let timer;
  function cleanup() {
    clearTimeout(timer);
    video.removeEventListener('timeupdate', monitor);
    video.removeEventListener('playing', monitor);
    video.removeEventListener('pause', monitor);
    video.removeEventListener('error', finishOnPoster);
    video.removeEventListener('ended', cleanup);
    document.removeEventListener('visibilitychange', monitor);
  }
  function finishOnPoster() {
    cleanup();
    section.classList.add('flagship-intro-still');
    video.pause();
  }
  function monitor() {
    clearTimeout(timer);
    if (video.currentTime >= 6.45) section.classList.add('flagship-title-ready');
    if (document.hidden || video.ended || (video.paused && video.currentTime > 0)) return;
    // A temporary buffer stall should hold the current shot and its title position.
    timer = setTimeout(finishOnPoster, video.currentTime > 0 ? 12000 : 8000);
  }
  if (!video.getAttribute('src') || video.error) return finishOnPoster();
  video.addEventListener('timeupdate', monitor);
  video.addEventListener('playing', monitor);
  video.addEventListener('pause', monitor);
  video.addEventListener('error', finishOnPoster, { once: true });
  video.addEventListener('ended', cleanup, { once: true });
  document.addEventListener('visibilitychange', monitor);
  monitor();
  video.play().catch(finishOnPoster);
}
