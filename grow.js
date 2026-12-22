// Makes an info card grow out of the card that was clicked, and shrink back into it on close.
// The picture is the anchor: the info card starts scaled and moved so that its picture lies exactly on
// the picture of the clicked card, showing only that card's area. Then everything moves in one go.
// `ghost` is a copy of the clicked card on top, which fades out so its text turns into the info text.
window.BMGrow = function (modal, card) {
  const EASE = { artist: 'cubic-bezier(.32,.72,0,1)', event: 'cubic-bezier(.4,0,.1,1)' };
  const DURATION = { artist: 620, event: 680 };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let source = null, running = [], closing = false;

  const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight;
  };

  // Where the whole picture lies on screen: it is always fitted inside its box, never cropped.
  function pictureRect(el, size) {
    const r = el.getBoundingClientRect();
    const k = Math.min(r.width / size.w, r.height / size.h);
    return { left: r.left + (r.width - size.w * k) / 2, top: r.top + (r.height - size.h * k) / 2, width: size.w * k };
  }

  // Artist cards: the photo has the same 4:5 crop in both cards.
  function artistParts() {
    const photo = card.querySelector('.artist-modal__photo');
    const from = source.getBoundingClientRect(), full = card.getBoundingClientRect(), p = photo.getBoundingClientRect();
    const scale = from.width / p.width;
    const ghost = document.createElement('div');
    ghost.className = 'artist-card artist-modal__ghost';
    ghost.innerHTML = source.innerHTML;
    Object.assign(ghost.style, { width: `${from.width}px`, height: `${from.height}px`, transform: `scale(${1 / scale})` });
    photo.appendChild(ghost);
    return {
      ghost,
      move: `translate(${from.left - full.left - (p.left - full.left) * scale}px, ${from.top - full.top - (p.top - full.top) * scale}px) scale(${scale})`,
      start: `inset(${p.top - full.top}px ${full.right - p.right}px ${full.bottom - p.bottom}px ${p.left - full.left}px round ${4 / scale}px)`,
      end: 'inset(0px 0px 0px 0px round 4px)',
      photos: [...photo.querySelectorAll('.artist-card__img')],
    };
  }

  // Event cards: the poster is shown whole in both.
  function eventParts() {
    const small = source.querySelector('.photo img'), big = card.querySelector('.modal__poster img');
    const size = small && big && small.naturalWidth ? { w: small.naturalWidth, h: small.naturalHeight } : null;
    if (size) big.style.aspectRatio = `${size.w}/${size.h}`;   // right height at once, even if it is still loading
    const from = source.getBoundingClientRect(), full = card.getBoundingClientRect(), b = (big || card).getBoundingClientRect();
    const seenTop = Math.max(0, -full.top), seenBottom = Math.max(0, full.bottom - window.innerHeight);
    let a = { left: full.left, top: full.top + seenTop, width: full.width }, to = from;
    // Scrolled past the poster, or slid to another photo: shrink the part that is on screen instead
    if (size && b.bottom > 80 && Math.abs(b.left - full.left) < 8) { a = pictureRect(big, size); to = pictureRect(small, size); }
    const scale = to.width / a.width, radius = parseFloat(getComputedStyle(source).borderTopLeftRadius) || 0;
    const x = to.left - full.left - (a.left - full.left) * scale, y = to.top - full.top - (a.top - full.top) * scale;
    // The clicked card's area, in the info card's own coordinates
    const left = (from.left - full.left - x) / scale, top = (from.top - full.top - y) / scale;
    const ghost = source.cloneNode(true);
    ghost.removeAttribute('data-idx');
    ghost.classList.add('event-ghost');
    ghost.inert = true;
    Object.assign(ghost.style, {
      visibility: 'visible', width: `${from.width}px`, height: `${from.height}px`,
      transform: `translate(${left - card.clientLeft}px, ${top - card.clientTop}px) scale(${1 / scale})`,
    });
    card.appendChild(ghost);
    card.style.overflow = 'visible';   // the clicked card can reach outside the info card at first
    card.style.transformOrigin = '0 0';
    return {
      ghost,
      move: `translate(${x}px, ${y}px) scale(${scale})`,
      start: `inset(${top}px ${full.width - left - from.width / scale}px ${full.height - top - from.height / scale}px ${left}px round ${radius / scale}px)`,
      // Only as far as the screen reaches: the rest of a long card would make the edge race away
      end: `inset(${seenTop}px 0px ${seenBottom}px 0px round 4px)`,
      photos: [],
    };
  }

  // Runs the grow animation, or the same one backwards when `shrink` is true.
  function animate(shrink) {
    clear();
    const kind = source.matches('.artist-card') ? 'artist' : 'event';
    const parts = kind === 'artist' ? artistParts() : eventParts();
    parts.ghost.setAttribute('aria-hidden', 'true');
    const zoom = parts.photos.length ? getComputedStyle(source.querySelector('.artist-card__img')).transform : '';   // hover zoom on the slider card
    const run = (el, frames) => {
      const list = shrink ? frames.map((f) => ({ ...f, offset: f.offset === undefined ? undefined : 1 - f.offset })).reverse() : frames;
      return el.animate(list, { duration: shrink ? DURATION[kind] * 0.8 : DURATION[kind], easing: EASE[kind], fill: 'both' });
    };
    const late = [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.3 }, { offset: 1 }];   // ends at the element's own opacity
    running = [
      run(modal, [{ backgroundColor: 'rgba(0,0,0,0)' }, { backgroundColor: getComputedStyle(modal).backgroundColor }]),
      run(card, [{ transform: parts.move, clipPath: parts.start }, { transform: 'none', clipPath: parts.end }]),
      run(parts.ghost, [{ opacity: 1, offset: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 0, offset: 1 }]),
      ...[...card.querySelectorAll('.modal__body, .modal__close, .gallery__arrow, .gallery__dots')].map((el) => run(el, late)),
      ...parts.photos.map((el) => run(el, [{ transform: zoom }, { transform: 'none' }])),
    ];
    return Promise.all(running.map((a) => a.finished));
  }

  function clear() {
    running.forEach((a) => a.cancel());
    running = [];
    card.querySelectorAll('.artist-modal__ghost, .event-ghost').forEach((g) => g.remove());
    card.style.overflow = card.style.transformOrigin = '';
  }

  return {
    // Call after the pop-up is filled and visible. `ready` runs when the card has arrived.
    open(el, ready = () => {}) {
      source = el;
      closing = false;
      if (reduced.matches) { ready(); return; }
      const done = animate(false);
      source.style.visibility = 'hidden';   // the card has left its place
      done.then(() => { if (!closing) { clear(); ready(); } }, () => {});
    },
    // Calls `finish` once the card is back in its place.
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
