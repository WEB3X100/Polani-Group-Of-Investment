export const heroDesktop = '/__polani/hero/mclendon-glide-desktop.mp4';
export const heroMobile = '/__polani/hero/mclendon-glide-mobile.mp4';
export const heroPoster = '/__polani/hero/mclendon-glide-poster.webp';
export const heroMobilePoster = '/__polani/hero/mclendon-glide-poster-mobile.webp';
export const portraitFraming = '(max-aspect-ratio: 7/5)';
export const heroHeading = 'Polani Group of Investments';
export const stillPreference = '(prefers-reduced-motion: reduce)';

// These functions are embedded into the homepage player.
export function syncFlagshipTitle(video, heading, overlay, gsap, SplitText) {
  if (video.dataset.titleSynced) return;
  video.dataset.titleSynced = 'true';
  const revealSeconds = 1.08;
  let timeline;
  let frame;
  function draw(mediaTime) {
    const remaining = video.duration - mediaTime;
    if (!Number.isFinite(remaining) || remaining >= revealSeconds) return;
    if (!timeline) {
      const { chars } = new SplitText(heading, { type: 'words,chars' });
      gsap.set(chars, { opacity: 0, y: '2rem' });
      timeline = gsap.timeline({ paused: true })
        .to(overlay, { opacity: 1, duration: .8, ease: 'power2.out' }, 0)
        .to(chars, { opacity: 1, y: 0, duration: .9, stagger: .05, ease: 'power2.out' }, 0);
    }
    timeline.progress(Math.min(1, 1 - remaining / revealSeconds));
  }
  function tick() {
    frame = undefined;
    if (!video.isConnected || video.ended || video.paused) return;
    draw(video.currentTime);
    frame = requestAnimationFrame(tick);
  }
  function approach() {
    if (frame === undefined && video.duration - video.currentTime <= revealSeconds + .35) tick();
  }
  function finish() {
    cancelAnimationFrame(frame);
    draw(video.duration);
    video.removeEventListener('timeupdate', approach);
    video.removeEventListener('playing', approach);
    video.removeEventListener('ended', finish);
    video.removeEventListener('flagshipstill', finish);
  }
  video.addEventListener('timeupdate', approach);
  video.addEventListener('playing', approach);
  video.addEventListener('ended', finish);
  video.addEventListener('flagshipstill', finish);
  approach();
}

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
    video.dispatchEvent(new Event('flagshipstill'));
    video.pause();
  }
  function monitor() {
    clearTimeout(timer);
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
