// The sliding band: one word repeated, switching colour every other time, moving left in an endless loop.
// It holds only as many words as the screen needs and never moves further than one pair of words. A long
// strip moved by a CSS animation takes so much graphics memory that iPhones may freeze or drop it.
window.BMTicker = function (track, word) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pair = 0;   // width of two words, after which the row looks the same again

  function layout() {
    const words = track.children;
    while (words.length < 3) track.insertAdjacentHTML('beforeend', `<span>${word}</span>`);
    pair = words[2].getBoundingClientRect().left - words[0].getBoundingClientRect().left;
    if (!pair) return;
    const need = 2 * Math.ceil(track.parentElement.clientWidth / pair) + 2;
    while (words.length < need) track.insertAdjacentHTML('beforeend', `<span>${word}</span>`);
    while (words.length > need) track.lastElementChild.remove();
  }

  // The position follows from the clock alone, so after any pause the band simply carries on.
  // It moves for everyone (the owner's choice), but slower with Reduce Motion on.
  function frame(now) {
    if (pair) track.style.transform = `translate3d(${-((now / 1000 * (calm.matches ? 48 : 90)) % pair)}px,0,0)`;
    requestAnimationFrame(frame);
  }

  layout();
  // Word widths change when the font arrives and when the screen is turned or resized.
  const watch = new ResizeObserver(layout);
  watch.observe(track.parentElement);
  watch.observe(track.firstElementChild);
  requestAnimationFrame(frame);
};
