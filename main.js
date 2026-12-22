(async function () {
  const $ = (id) => document.getElementById(id);

  // ---- Content (edited by the owners in /admin) ----
  // content/events.json is generated from content/events/*.json by scripts/build-content.js (runs on every Netlify deploy).
  const load = (name) => fetch(`content/${name}.json`, { cache: 'no-cache' }).then((r) => r.json());
  const [SITE, { artists: ARTISTS = [] }, { djs: DJS = [] }, { faq: FAQ = [] }, { events: ALL_EVENTS = [] }, { venues: CLUBS = [] }] = await Promise.all(['site', 'artists', 'djs', 'faq', 'events', 'venues'].map(load));
  const EVENTS = BM.prepareEvents(ALL_EVENTS);
  const HERO_IMAGES = (SITE.heroImages || []).map((h) => h.image).filter(Boolean);

  // ---- Texts, events, artists, DJs and FAQ ----
  BM.fillPage(document, SITE);
  BM.fillLists(document, SITE, { events: EVENTS, artists: ARTISTS, djs: DJS, faq: FAQ });
  BMSlider($('artistSlider'), () => !$('modal').hidden);
  BMTicker($('upcomingTicker'), BM.esc((SITE.events || {}).ticker || 'UPCOMING'));

  // A link to a section (tickets.html → ./#contact) was followed before the content above it existed: go there now,
  // and once more when the photos have their size, unless the visitor is already scrolling.
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (target) {
    let moved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => window.addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
    const go = () => { if (!moved) target.scrollIntoView({ behavior: 'instant' }); };
    go();
    Promise.all([...document.querySelectorAll('.photo img')].map((im) => im.decode().catch(() => {}))).then(go);
  }

  // ---- Hero crossfade ----
  const slides = $('heroSlides'), dots = $('heroDots');
  slides.innerHTML = BM.heroSlidesHTML(HERO_IMAGES);
  dots.innerHTML = BM.heroDotsHTML(HERO_IMAGES.length);
  if (HERO_IMAGES.length > 1) {
    let cur = 0;
    setInterval(() => {
      const s = slides.children, d = dots.children;
      s[cur].classList.remove('is-active'); d[cur].classList.remove('is-active');
      cur = (cur + 1) % s.length;
      s[cur].classList.add('is-active'); d[cur].classList.add('is-active');
    }, 6000);
  }

  // ---- Modal ----
  const modal = $('modal');
  let opener = null;
  const grow = BMGrow(modal, $('modalCard'));
  let stopGallery = null;
  let stopEvent = null;   // switches off the 3D view of an open event
  // `source` is the clicked card, which the pop-up grows out of. `ready` runs once it has arrived.
  function openModal(html, label, source, ready) {
    opener = document.activeElement;
    $('modalCard').classList.toggle('artist-modal', source.matches('.artist-card'));
    $('modalCard').innerHTML = html;
    $('modalCard').setAttribute('aria-label', label);
    modal.hidden = false;
    modal.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    modal.querySelector('[data-close]').focus({ preventScroll: true });
    grow.open(source, ready);
  }
  function closeModal() {
    const hide = (cleanUp) => {
      modal.hidden = true;
      if (stopGallery) { stopGallery(); stopGallery = null; }
      if (stopEvent) { stopEvent(); stopEvent = null; }
      document.body.style.overflow = '';
      if (cleanUp) cleanUp();
      if (opener) opener.focus({ preventScroll: true });
    };
    grow.close(hide);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeModal();
    if (e.target.closest('[data-stop]')) return;
    const card = e.target.closest('[data-idx]');
    if (card) {
      const ev = EVENTS[card.dataset.idx], club = CLUBS.find((c) => c.id === ev.club);
      // The map and the 3D view start after the card has arrived, so loading them cannot disturb the motion.
      let map = null, mapSrc = '', arrived = false;
      openModal(BM.modalHTML(ev, BM.siteImg, club), ev.name, card, () => {
        arrived = true;
        if (map) map.src = mapSrc;
        if (ev.upcoming && club) stopEvent = BMEvent($('modalCard'), ev, club, SITE);
      });
      map = $('modalCard').querySelector('.club-map');
      if (map && !arrived) { mapSrc = map.src; map.removeAttribute('src'); }
      stopGallery = BMGallery($('modalCard'));
      return;
    }
    const person = e.target.closest('[data-artist], [data-dj]');
    if (person) {
      const kind = 'dj' in person.dataset ? 'dj' : 'artist', a = (kind === 'dj' ? DJS : ARTISTS)[person.dataset[kind]];
      openModal(BM.artistModalHTML(a, BM.siteImg, kind), a.name, person);
    }
  });
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  // ---- Contact form ----
  // Netlify removes data-netlify from the page once it receives the form. While it is still there (form detection
  // off, or running locally) nobody would get the message, so the visitor's own email app opens with it instead.
  const form = $('contactForm'), status = $('contactStatus');
  const CONTACT = SITE.contact || {};
  const viaEmail = (data) => {
    const body = `${data.get('message')}\n\n${data.get('name')}\n${data.get('email')}`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(`Website message from ${data.get('name')}`)}&body=${encodeURIComponent(body)}`;
  };
  const say = (text) => { status.textContent = text; status.hidden = false; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form), btn = form.querySelector('button');
    if (form.hasAttribute('data-netlify')) {
      viaEmail(data);
      say(`Your email app should open with your message: press send there. Nothing opened? Email us at ${SITE.email}.`);
      return;
    }
    btn.disabled = true;
    try {
      const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString() });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      say(CONTACT.thanks || 'Thanks! We got your message.');
    } catch (err) {
      say(`That did not work. Please try again, or email us at ${SITE.email}.`);
    }
    btn.disabled = false;
  });
})();
