// Makes the artist info card grow out of the slider card that was clicked, and shrink back into it on close.
// The photo has the same 4:5 crop in both, so the info card starts scaled down with only its photo
// showing, exactly on top of the slider card, then scales up while the rest is uncovered.
window.BMGrow = function (modal, card) {
  const DURATION = 620;
  const EASE = 'cubic-bezier(.32,.72,0,1)';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let source = null, running = [], closing = false;

  const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight;
  };

  // Runs the grow animation, or the same one backwards when `shrink` is true.
  function animate(shrink) {
    card.querySelector('.artist-modal__ghost')?.remove();
    const photo = card.querySelector('.artist-modal__photo');
    const from = source.getBoundingClientRect(), full = card.getBoundingClientRect(), p = photo.getBoundingClientRect();
    const scale = from.width / p.width;
    const move = `translate(${from.left - full.left - (p.left - full.left) * scale}px, ${from.top - full.top - (p.top - full.top) * scale}px) scale(${scale})`;
    const clip = `inset(${p.top - full.top}px ${full.right - p.right}px ${full.bottom - p.bottom}px ${p.left - full.left}px round ${4 / scale}px)`;

    // A copy of the slider card (name and shading) on top of the photo, fading out as it grows.
    const ghost = document.createElement('div');
    ghost.className = 'artist-card artist-modal__ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = source.innerHTML;
    Object.assign(ghost.style, { width: `${from.width}px`, height: `${from.height}px`, transform: `scale(${1 / scale})` });
    photo.appendChild(ghost);

    const backdrop = getComputedStyle(modal);
    const zoom = getComputedStyle(source.querySelector('.artist-card__img')).transform;   // hover zoom on the slider card
    const run = (el, frames) => {
      const list = shrink ? frames.map((f) => ({ ...f, offset: f.offset === undefined ? undefined : 1 - f.offset })).reverse() : frames;
      return el.animate(list, { duration: shrink ? DURATION * 0.8 : DURATION, easing: EASE, fill: 'both' });
    };
    running = [
      run(modal, [{ backgroundColor: 'rgba(0,0,0,0)', backdropFilter: 'blur(0px)' }, { backgroundColor: backdrop.backgroundColor, backdropFilter: 'blur(6px)' }]),
      run(card, [{ transform: move, clipPath: clip }, { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 4px)' }]),
      run(ghost, [{ opacity: 1, offset: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 0, offset: 1 }]),
      run(card.querySelector('.modal__body'), [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 1 }]),
      ...[...photo.querySelectorAll('.artist-card__img')].map((el) => run(el, [{ transform: zoom }, { transform: 'none' }])),
    ];
    return Promise.all(running.map((a) => a.finished));
  }

  function clear() {
    running.forEach((a) => a.cancel());
    running = [];
    card.querySelector('.artist-modal__ghost')?.remove();
  }

  return {
    // Call after the pop-up is filled and visible.
    open(el) {
      source = el;
      closing = false;
      if (reduced.matches) return;
      const done = animate(false);
      source.style.visibility = 'hidden';   // the card has left the slider
      done.then(() => { if (!closing) clear(); }, () => {});
    },
    // Calls `finish` once the card is back in the slider.
    close(finish) {
      if (closing) return;
      closing = true;
      const end = () => {
        finish(() => {
          clear();
          source.style.visibility = '';
        });
        closing = false;
      };
      if (running.length) {                 // closed while still growing: turn around from where it is
        const all = running;
        all.forEach((a) => a.reverse());
        Promise.all(all.map((a) => a.finished)).then(end, end);
      } else if (!reduced.matches && source.isConnected && onScreen(source)) {
        animate(true).then(end, end);
      } else end();
    },
  };
};
