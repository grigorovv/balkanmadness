// Artist slider: drifts slowly in an endless loop; drag, swipe or trackpad-scroll to move it.
// Pauses on hover, on keyboard focus, off-screen and while a pop-up is open.
window.BMSlider = function (viewport, isBlocked) {
  const track = viewport.querySelector('.crawl__track');
  const original = [...track.children];
  if (!original.length) return;

  const SPEED = 40;            // px per second
  const DRAG_THRESHOLD = 6;    // px before a press counts as a drag instead of a click
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let setWidth = 0, x = 0, velocity = 0;
  let hovering = false, focused = false, visible = true;
  let drag = null, wasDragged = false;

  // Repeat the artists until the row is always wider than the screen, so the loop has no gap.
  function layout() {
    while (track.children.length > original.length) track.lastElementChild.remove();
    const step = original[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    setWidth = step * original.length;
    if (!setWidth) return;
    const copies = Math.ceil(viewport.clientWidth / setWidth);
    for (let c = 0; c < copies; c++) {
      original.forEach((li) => {
        const clone = li.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelector('button').tabIndex = -1;
        track.appendChild(clone);
      });
    }
    draw();
  }
  function draw() {
    if (!setWidth) return;
    x = ((x % setWidth) + setWidth) % setWidth;
    track.style.transform = `translate3d(${-x}px,0,0)`;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (visible && !drag) {
      if (Math.abs(velocity) > 5) {          // glide on after a flick
        x += velocity * dt;
        velocity *= Math.exp(-3.5 * dt);
        draw();
      } else if (!hovering && !focused && !reduced.matches && !isBlocked()) {
        x += SPEED * dt;
        draw();
      }
    }
    requestAnimationFrame(frame);
  }

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    wasDragged = false;
    velocity = 0;
    drag = { id: e.pointerId, startX: e.clientX, lastX: e.clientX, lastT: performance.now(), moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.startX) < DRAG_THRESHOLD) return;
      drag.moved = wasDragged = true;
      drag.lastX = e.clientX;
      viewport.classList.add('is-dragging');
      return;
    }
    const now = performance.now(), dx = drag.lastX - e.clientX;
    velocity = 0.7 * (dx / Math.max(0.001, (now - drag.lastT) / 1000)) + 0.3 * velocity;
    x += dx;
    drag.lastX = e.clientX;
    drag.lastT = now;
    draw();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved || performance.now() - drag.lastT > 80) velocity = 0;   // held still before letting go
    velocity = Math.max(-2500, Math.min(2500, velocity));
    drag = null;
    viewport.classList.remove('is-dragging');
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  // Letting go after a drag must not open the artist under the pointer.
  viewport.addEventListener('click', (e) => {
    if (wasDragged) { e.preventDefault(); e.stopPropagation(); wasDragged = false; }
  }, true);
  viewport.addEventListener('dragstart', (e) => e.preventDefault());

  viewport.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;   // vertical scrolling belongs to the page
    e.preventDefault();
    velocity = 0;
    x += e.deltaX;
    draw();
  }, { passive: false });

  viewport.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  viewport.addEventListener('pointerleave', () => { hovering = false; });
  viewport.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    focused = true;
    velocity = 0;
    viewport.scrollLeft = 0;   // undo the browser's own scroll-to-focus; we move the track instead
    const li = e.target.closest('li');
    x = li.offsetLeft - (viewport.clientWidth - li.offsetWidth) / 2;
    draw();
  });
  viewport.addEventListener('focusout', () => { focused = false; });

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(viewport);
  let width = viewport.clientWidth;
  window.addEventListener('resize', () => {
    if (viewport.clientWidth !== width) { width = viewport.clientWidth; layout(); }
  });

  layout();
  requestAnimationFrame(frame);
};
