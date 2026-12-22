// Photo and video slider at the top of the event pop-up. Swiping is native scrolling (scroll-snap);
// this adds the dots, arrows and video playback. Returns a function that stops it.
window.BMGallery = function (root) {
  const gallery = root.querySelector('[data-gallery]');
  if (!gallery) return () => {};
  const track = gallery.querySelector('.gallery__track'), slides = [...track.children];
  const dots = [...gallery.querySelectorAll('[data-slide]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const current = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = (i) => track.scrollTo({ left: Math.max(0, Math.min(i, slides.length - 1)) * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  const paint = () => {
    const now = current();
    dots.forEach((d, i) => d.setAttribute('aria-current', i === now));
    gallery.querySelector('[data-prev]').disabled = now === 0;
    gallery.querySelector('[data-next]').disabled = now === slides.length - 1;
  };
  track.addEventListener('scroll', paint, { passive: true });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(current() + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  gallery.querySelector('[data-prev]').addEventListener('click', () => go(current() - 1));
  gallery.querySelector('[data-next]').addEventListener('click', () => go(current() + 1));

  // Videos play without sound while they are on screen. Tap to pause, or turn the sound on.
  const videos = [...gallery.querySelectorAll('video')];
  const watch = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) target.pause();
    else if (!calm) target.play().catch(() => {});   // e.g. iPhone low power mode: the play button stays visible
  }), { threshold: 0.6 });
  videos.forEach((v) => {
    const slide = v.parentElement, sound = slide.querySelector('[data-sound]');
    v.muted = true;
    const state = () => slide.classList.toggle('is-paused', v.paused);
    v.addEventListener('play', state);
    v.addEventListener('pause', state);
    v.addEventListener('click', () => (v.paused ? v.play().catch(() => {}) : v.pause()));
    sound.addEventListener('click', () => { v.muted = !v.muted; sound.textContent = v.muted ? 'SOUND ON' : 'SOUND OFF'; });
    state();
    watch.observe(v);
  });
  paint();
  return () => { watch.disconnect(); videos.forEach((v) => v.pause()); };
};
