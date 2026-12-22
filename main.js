(async function () {
  const $ = (id) => document.getElementById(id);

  // ---- Content (edited by the owners in /admin) ----
  // content/events.json is generated from content/events/*.json by scripts/build-content.js (runs on every Netlify deploy).
  const load = (name) => fetch(`content/${name}.json`, { cache: 'no-cache' }).then((r) => r.json());
  const [SITE, { artists: ARTISTS = [] }, { events: ALL_EVENTS = [] }, { venues: CLUBS = [] }] = await Promise.all([load('site'), load('artists'), load('events'), load('venues')]);
  const EVENTS = BM.prepareEvents(ALL_EVENTS);
  const HERO_IMAGES = (SITE.heroImages || []).map((h) => h.image).filter(Boolean);

  // ---- Page text ----
  const setText = (id, v) => { if (v) $(id).textContent = v; };
  setText('heroTagline', SITE.tagline);
  setText('whoHeading', SITE.whoHeading);
  setText('whoText', SITE.whoText);
  setText('contactText', SITE.contactText);
  if (SITE.email) { setText('contactEmail', SITE.email); $('contactEmail').href = `mailto:${SITE.email}`; }
  if (SITE.phone) { setText('contactPhone', SITE.phone); $('contactPhone').href = `tel:${SITE.phone.replace(/[^+\d]/g, '')}`; }
  setText('contactAddress', SITE.address);
  if (SITE.instagram) $('socialInstagram').href = SITE.instagram;
  if (SITE.facebook) $('socialFacebook').href = SITE.facebook;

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

  // ---- Artists ----
  $('artistList').innerHTML = ARTISTS.map((a, i) => BM.artistCardHTML(a, i)).join('');
  BMSlider($('artistSlider'), () => !$('modal').hidden);

  // ---- Events ----
  // The sliding UPCOMING band: two identical halves, so the loop has no visible seam (styles.css moves it).
  $('upcomingTicker').innerHTML = '<span>UPCOMING</span>'.repeat(20);
  $('upcomingList').innerHTML = EVENTS.map((ev, i) => (ev.upcoming ? BM.upcomingHTML(ev, i) : '')).join('')
    || '<p class="body">New dates coming soon — follow us on Instagram and Facebook.</p>';
  $('pastList').innerHTML = EVENTS.map((ev, i) => (ev.upcoming ? '' : BM.cardHTML(ev, i))).join('');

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
    const artist = e.target.closest('[data-artist]');
    if (artist) { const a = ARTISTS[artist.dataset.artist]; openModal(BM.artistModalHTML(a), a.name, artist); }
  });
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  // ---- Contact form (placeholder — not connected to a backend) ----
  $('contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.textContent = 'SENT!';
    setTimeout(() => { btn.textContent = 'SEND MESSAGE'; e.target.reset(); }, 2000);
  });
})();
