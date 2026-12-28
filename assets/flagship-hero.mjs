export const heroDesktop = '/__polani/hero/mclendon-aerial-desktop.mp4';
export const heroMobile = '/__polani/hero/mclendon-aerial-mobile.mp4';
export const heroPoster = '/__polani/hero/mclendon-aerial-poster.webp';
export const portraitFraming = '(max-aspect-ratio: 7/5)';
export const heroHeading = 'Polani Group of Investments';
export const stillPreference = '(prefers-reduced-motion: reduce)';

// Embedded into the homepage player. Keep the native ended event as the clock
// for the HTML title and show the final composition if playback cannot finish.
export function playFlagshipFilm(video) {
  const section = video.parentElement;
  let timer;
  function cleanup() {
    clearTimeout(timer);
    video.removeEventListener('timeupdate', monitor);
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
    if (!document.hidden && !video.ended) timer = setTimeout(finishOnPoster, 4000);
  }
  if (!video.getAttribute('src') || video.error) return finishOnPoster();
  video.addEventListener('timeupdate', monitor);
  video.addEventListener('error', finishOnPoster, { once: true });
  video.addEventListener('ended', cleanup, { once: true });
  document.addEventListener('visibilitychange', monitor);
  monitor();
  video.play().catch(finishOnPoster);
}
