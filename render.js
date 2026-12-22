// Shared HTML builders. Used by the live site (main.js) AND the admin previews (admin/preview.js),
// so what owners see while editing is exactly what visitors get.
window.BM = (function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // CMS stores root-relative paths ("/assets/..."); the site makes them relative so it also works from a subfolder.
  // Only real web addresses become links.
  const webLink = (url) => (/^https?:\/\//i.test(String(url || '').trim()) ? String(url).trim() : '');
  // Button texts, replaced by the owners' own from content/site.json (see fillPage).
  const LABELS = { buy: 'BUY TICKETS', details: 'DETAILS', soon: 'TICKETS COMING SOON' };
  const siteImg = (src) => String(src || '').replace(/^\//, '');

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pad = (n) => String(n).padStart(2, '0');
  const todayKey = () => { const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; };

  // Adds display dates and upcoming/past status. Upcoming = event date is today or later.
  function prepareEvent(ev) {
    const m = String(ev.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    const key = m ? `${m[1]}-${m[2]}-${m[3]}` : '';
    let date = '', dateLong = '';
    if (m) {
      const d = new Date(+m[1], +m[2] - 1, +m[3]);
      date = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toUpperCase()} ${d.getFullYear()}`;
      dateLong = `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}${ev.time ? ', ' + ev.time : ''}`;
    }
    const upcoming = !!key && key >= todayKey();
    return { ...ev, key, date, dateLong, upcoming, tag: upcoming ? 'UPCOMING' : ev.tag };
  }
  // Upcoming soonest first, then past newest first.
  function prepareEvents(list) {
    return (list || []).map(prepareEvent).sort((a, b) =>
      a.upcoming !== b.upcoming ? (a.upcoming ? -1 : 1) : a.upcoming ? a.key.localeCompare(b.key) : b.key.localeCompare(a.key));
  }

  const bg = (src, img) => `background-image:url('${esc(img(src))}')`;
  // An event photo, always shown whole whatever its shape (3:4, square, wide). styles.css fills any space
  // left around it with a blurred copy, which it takes from the background image set here.
  const photoHTML = (cls, src, alt, img, inner = '') =>
    `<div class="${cls} photo"${src ? ` style="${bg(src, img)}"` : ''}>${src ? `<img src="${esc(img(src))}" alt="${esc(alt)}" decoding="sync">` : ''}${inner}</div>`;

  function heroSlidesHTML(images, img = siteImg) {
    return images.map((src, i) =>
      `<div class="hero__slide${i === 0 ? ' is-active' : ''}"><div class="hero__img" style="${bg(src, img)}"></div><div class="hero__tint"></div><div class="hero__vignette"></div></div>`).join('');
  }
  const heroDotsHTML = (n) => (n > 1 ? Array.from({ length: n }, (_, i) => `<span class="${i === 0 ? 'is-active' : ''}"></span>`).join('') : '');

  const artistPhotoHTML = (a, img) => (a.img
    ? `<span class="artist-card__img${a.cutout ? ' artist-card__img--cutout' : ''}" style="${bg(a.img, img)}"></span>`
    : '<span class="artist-card__img artist-card__img--empty"></span>');

  // One card in the artist slider. Clicking it grows it into artistModalHTML (grow.js).
  // `kind` is the list it belongs to: "artist" or "dj".
  function artistCardHTML(a, i, img = siteImg, kind = 'artist') {
    return `<li class="${kind === 'dj' ? 'dj-grid__item' : 'crawl__item'}"><button type="button" class="artist-card" data-${kind}="${i}" aria-haspopup="dialog">${artistPhotoHTML(a, img)}<span class="artist-card__name">${esc(a.name)}</span></button></li>`;
  }

  // Contents of .modal__card.artist-modal. The photo has the same 4:5 crop as the slider card.
  function artistModalHTML(a, img = siteImg, kind = 'artist') {
    return `<button class="modal__close" data-close aria-label="Close">&times;</button>
      <div class="artist-modal__photo">${artistPhotoHTML(a, img)}</div>
      <div class="modal__body">
        <div class="tag">${kind.toUpperCase()}</div>
        <div class="modal__title">${esc(a.name)}</div>
        ${a.bio ? `<p class="body">${esc(a.bio)}</p>` : ''}
        ${webLink(a.link) ? `<div class="modal__actions"><a class="btn btn--red" href="${esc(webLink(a.link))}" target="_blank" rel="noopener">LISTEN / FOLLOW</a></div>` : ''}
      </div>`;
  }

  function upcomingHTML(ev, idx, img = siteImg) {
    return `<div class="upcoming" data-idx="${idx}">
          ${photoHTML('upcoming__poster', ev.image, ev.name, img)}
          <div class="upcoming__body">
            <div class="upcoming__date">${esc(ev.dateLong)}</div>
            <div class="upcoming__title">${esc(ev.name)}</div>
            <div class="upcoming__venue">${esc(ev.venue)}</div>
            ${ev.lineup ? `<div class="upcoming__lineup">Line-up: ${esc(ev.lineup)}</div>` : ''}
            <p class="body">${esc(ev.description)}</p>
            <div class="upcoming__actions">
              ${ev.tickets ? `<a class="btn btn--red" href="${esc(ev.tickets)}" target="_blank" rel="noopener" data-stop>${esc(LABELS.buy)}</a>` : ''}
              <span class="btn btn--outline">${esc(LABELS.details)}</span>
            </div>
          </div>
        </div>`;
  }

  function cardHTML(ev, idx, img = siteImg) {
    return `<div class="card" data-idx="${idx}">
          ${photoHTML('card__poster', ev.image, ev.name, img, `<div class="tag">${esc(ev.tag)}</div>`)}
          <div class="card__body"><div class="card__date">${esc(ev.date)}</div><div class="card__title">${esc(ev.name)}</div><div class="card__venue">${esc(ev.venueShort)}</div></div>
        </div>`;
  }

  // One event on the Tickets page.
  function ticketHTML(ev, img = siteImg) {
    return `<article class="upcoming ticket">
          ${photoHTML('upcoming__poster', ev.image, ev.name, img)}
          <div class="upcoming__body">
            <div class="upcoming__date">${esc(ev.dateLong)}</div>
            <h2 class="upcoming__title">${esc(ev.name)}</h2>
            <div class="upcoming__venue">${esc(ev.venue)}</div>
            ${ev.lineup ? `<div class="upcoming__lineup">Line-up: ${esc(ev.lineup)}</div>` : ''}
            <div class="upcoming__actions">${ev.tickets
              ? `<a class="btn btn--red" href="${esc(ev.tickets)}" target="_blank" rel="noopener" aria-label="Buy tickets for ${esc(ev.name)}">${esc(LABELS.buy)}</a>`
              : `<span class="ticket__soon">${esc(LABELS.soon)}</span>`}</div>
          </div>
        </article>`;
  }

  // ---- Clubs (content/venues) ----
  // "51.44, 5.48" (as copied from Google Maps) → [51.44, 5.48], or null.
  function coordsOf(club) {
    const m = String((club && club.coords) || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
    return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? [+m[1], +m[2]] : null;
  }
  const tablesOf = (club) => ((club && club.tables) || []).filter((t) => t && t.label && Number.isFinite(+t.x) && Number.isFinite(+t.y));
  const itemsOf = (club) => ((club && club.items) || []).filter((i) => i && +i.w > 0 && +i.d > 0);
  const hasLayout = (club) => !!club && +club.width > 0 && +club.depth > 0 && (tablesOf(club).length > 0 || itemsOf(club).length > 0);
  const euro = (n) => `€${Number(n).toLocaleString('en-GB')}`;

  // Floor plan seen from above. All positions are in metres from the top left corner of the room.
  function floorPlanHTML(club) {
    const W = +club.width, D = +club.depth;
    const items = itemsOf(club).map((i) => `<g class="plan__item plan__item--${esc(i.type)}">
        <rect x="${i.x - i.w / 2}" y="${i.y - i.d / 2}" width="${+i.w}" height="${+i.d}" rx=".15"/>
        <text x="${+i.x}" y="${+i.y}">${esc(i.label)}</text></g>`).join('');
    const tables = tablesOf(club).map((t) => `<g class="plan__table" data-table="${esc(t.label)}">
        <rect class="plan__hit" x="${t.x - 1.4}" y="${t.y - 1.4}" width="2.8" height="2.8"/>
        ${t.shape === 'square' ? `<rect class="plan__shape" x="${t.x - 1}" y="${t.y - 0.8}" width="2" height="1.6" rx=".2"/>` : `<circle class="plan__shape" cx="${+t.x}" cy="${+t.y}" r=".95"/>`}
        <text x="${+t.x}" y="${+t.y}">${esc(t.label)}</text></g>`).join('');
    return `<svg class="plan" viewBox="-.1 -.1 ${W + 0.2} ${D + 0.2}" role="group" aria-label="Floor plan of ${esc(club.name)}">
      <rect class="plan__room" x="0" y="0" width="${W}" height="${D}" rx=".3"/>${items}${tables}</svg>`;
  }

  // The club as a 3D room or a floor plan. With reservations open, every table opens reserveHTML (event-modal.js).
  function clubViewHTML(club, reserve) {
    return `<section class="club" data-club>
        <h3 class="club__title">${reserve ? 'Reserve a table' : 'See the club'}</h3>
        <div class="club__bar">
          <p class="club__hint">${reserve ? 'Tap a table to book it.' : 'Drag to look around the room.'}</p>
          <div class="switch"><button type="button" data-view="3d" aria-pressed="true">3D</button><button type="button" data-view="map" aria-pressed="false">MAP</button></div>
        </div>
        <div class="club-3d" data-3d></div>
        <div class="plan-wrap" data-map hidden>${floorPlanHTML(club)}</div>
      </section>`;
  }

  // What grows out of a tapped table. `contact` replaces the form while no Google Sheet is connected.
  function reserveHTML(club, contact = '') {
    const bundles = (club.bundles || []).filter((b) => b && b.name);
    const bundle = (name, includes, price, checked) => `<label class="bundle"><input type="radio" name="bundle" value="${esc(name)}"${checked ? ' checked' : ''}><span class="bundle__box"><span><b>${esc(name || 'No bundle')}</b><small>${esc(includes)}</small></span>${price ? `<em>${euro(price)}</em>` : ''}</span></label>`;
    return `<div class="table-pop__head">
        <button type="button" class="modal__close" data-pop-close aria-label="Close">&times;</button>
        <div class="table-pop__title" data-pop-title></div>
        <p class="table-pop__info" data-pop-info></p>
      </div>
      ${contact || `<form class="reserve" novalidate>
        ${bundles.length ? `<fieldset class="field--wide"><legend>Drinks bundle</legend><div class="bundles">${bundle('', 'Order at the table', 0, true)}${bundles.map((b) => bundle(b.name, b.includes, b.price)).join('')}</div></fieldset>` : ''}
        <label class="field">Name<input name="name" autocomplete="name" maxlength="80" required></label>
        <label class="field">Number of people<input name="guests" type="number" inputmode="numeric" min="1" max="99" required></label>
        <label class="field">Phone<input name="phone" type="tel" autocomplete="tel" maxlength="30" required></label>
        <label class="field">Email<input name="email" type="email" autocomplete="email" maxlength="120" required></label>
        <label class="field field--wide">Anything we should know? (optional)<input name="notes" maxlength="300"></label>
        <label class="reserve__trap" aria-hidden="true">Leave empty<input name="website" tabindex="-1" autocomplete="off"></label>
        <label class="check field--wide" data-adult hidden><input type="checkbox" name="adult"> <span>Everyone drinking alcohol at our table is 18 or older.</span></label>
        <p class="reserve__msg field--wide" role="status"></p>
        <button class="btn btn--red btn--solid btn--sm" type="submit">REQUEST RESERVATION</button>
        <p class="club__hint field--wide">This is a request. We contact you to confirm it, and you pay nothing here. We use your details only for this reservation.</p>
      </form>`}`;
  }

  function directionsHTML(club) {
    const c = coordsOf(club), place = encodeURIComponent(`${club.name}, ${club.address || ''}`);
    const link = (label, href) => `<a class="btn btn--outline btn--sm" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
    const map = c ? `<iframe class="club-map" title="Map showing ${esc(club.name)}" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${c[1] - 0.005}%2C${c[0] - 0.0025}%2C${c[1] + 0.005}%2C${c[0] + 0.0025}&amp;layer=mapnik&amp;marker=${c[0]}%2C${c[1]}"></iframe>` : '';
    return `<section class="club">
        <h3 class="club__title">How to get there</h3>
        <p class="club__address"><b>${esc(club.name)}</b><br>${esc(club.address)}</p>
        ${map}
        <div class="modal__actions">
          ${link('GOOGLE MAPS', `https://www.google.com/maps/dir/?api=1&destination=${place}`)}
          ${link('APPLE MAPS', `https://maps.apple.com/?daddr=${place}`)}
          ${link('WAZE', c ? `https://waze.com/ul?ll=${c[0]}%2C${c[1]}&navigate=yes` : `https://waze.com/ul?q=${place}&navigate=yes`)}
        </div>
      </section>`;
  }

  // Poster plus the event's extra photos and videos. One picture stays a plain poster, more become a slider (gallery.js).
  const isVideo = (path) => /\.(mp4|m4v|mov|webm)$/i.test(path);
  function galleryHTML(ev, img) {
    const files = [ev.image, ...(ev.media || []).map((m) => m && m.file)].filter(Boolean);
    if (files.length < 2) return photoHTML('modal__poster', ev.image, ev.name, img);
    const slide = (f, i) => (isVideo(f)
      ? `<div class="gallery__slide is-paused"><video src="${esc(img(f))}" muted loop playsinline preload="metadata" aria-label="${esc(ev.name)}, video ${i + 1}"></video><button type="button" class="gallery__sound" data-sound>SOUND ON</button></div>`
      : photoHTML('gallery__slide', f, `${ev.name}, photo ${i + 1}`, img));
    return `<div class="gallery" data-gallery>
        <div class="gallery__track modal__poster" tabindex="0" role="group" aria-label="Photos and videos">${files.map(slide).join('')}</div>
        <button type="button" class="gallery__arrow" data-prev aria-label="Previous">&#8249;</button>
        <button type="button" class="gallery__arrow gallery__arrow--next" data-next aria-label="Next">&#8250;</button>
        <div class="gallery__dots">${files.map((_, i) => `<button type="button" data-slide aria-label="Show ${i + 1} of ${files.length}"${i ? '' : ' aria-current="true"'}></button>`).join('')}</div>
      </div>`;
  }

  // Contents of .modal__card (the event pop-up). `club` is the event's entry from content/venues, if one is chosen.
  // The club view, reservations and directions only show for upcoming events; event-modal.js makes them work.
  function modalHTML(ev, img = siteImg, club = null) {
    const meta = (label, v) => (v ? `<div><div class="meta-label">${label}</div><div>${esc(v)}</div></div>` : '');
    const where = club ? meta('VENUE', club.name) + meta('LOCATION', club.address) : meta('WHERE', ev.venue);
    const layout = ev.upcoming && hasLayout(club);
    const reserve = layout && ev.reservations && tablesOf(club).length > 0;
    return `<button class="modal__close" data-close aria-label="Close">&times;</button>
      ${galleryHTML(ev, img)}
      <div class="modal__body">
        <div class="tag">${esc(ev.tag)}</div>
        <div class="modal__title">${esc(ev.name)}</div>
        <div class="modal__meta">${meta('DATE', ev.dateLong)}${where}${meta('LINE-UP', ev.lineup)}${meta('HOSTED BY', ev.hosts)}</div>
        <p class="body">${esc(ev.description)}</p>
        <div class="modal__actions">
          ${ev.tickets ? `<a class="btn btn--red btn--solid btn--sm" href="${esc(ev.tickets)}" target="_blank" rel="noopener">BUY TICKETS</a>` : ''}
          ${reserve ? '<button type="button" class="btn btn--outline btn--sm" data-goto-reserve>RESERVE A TABLE</button>' : ''}
          ${ev.fb ? `<a class="btn btn--outline-red btn--sm" href="${esc(ev.fb)}" target="_blank" rel="noopener">VIEW ON FACEBOOK</a>` : ''}
        </div>
        ${layout ? clubViewHTML(club, reserve) : ''}
        ${ev.upcoming && club ? directionsHTML(club) : ''}
      </div>`;
  }

  const faqHTML = (f) => `<details class="faq__item"><summary>${esc(f.question)}</summary><p class="body">${esc(f.answer)}</p></details>`;

  // ---- Whole page, shared by the site and the admin preview ----
  // Puts the owners' texts and links (content/site.json) into the page. In the HTML, data-text="events.title"
  // names the text an element shows; a text left empty in the admin hides that element.
  function fillPage(root, site, img = siteImg) {
    const get = (path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), site);
    const each = (attr, fn) => root.querySelectorAll(`[${attr}]`).forEach((el) => fn(el, get(el.getAttribute(attr)), el.getAttribute(attr)));
    each('data-text', (el, v) => { el.textContent = v || ''; el.hidden = !v; });
    each('data-placeholder', (el, v) => { if (v) { el.placeholder = v; el.setAttribute('aria-label', v); } });
    each('data-src', (el, v) => { if (v) el.setAttribute('src', img(v)); });
    each('data-show', (el, v) => { el.hidden = !v; });
    each('data-href', (el, v, key) => {
      if (!v) { el.hidden = true; return; }
      el.setAttribute('href', key === 'email' ? `mailto:${v}` : key === 'phone' ? `tel:${v.replace(/[^+\d]/g, '')}` : webLink(v) || '#');
    });
    const { events = {}, ticketsPage = {} } = site;
    if (events.buyButton) LABELS.buy = events.buyButton;
    if (events.detailsButton) LABELS.details = events.detailsButton;
    if (ticketsPage.soon) LABELS.soon = ticketsPage.soon;
  }

  // Hides sections that have nothing in them yet, together with their menu links.
  function hideEmpty(root, lists) {
    Object.entries(lists).forEach(([id, items]) => {
      if (items.length) return;
      root.querySelectorAll(`section#${id}, .nav__links a[href$="#${id}"]`).forEach((el) => { el.hidden = true; });
    });
  }

  // Fills the lists of the home page. `events` must come from prepareEvents.
  function fillLists(root, site, { events, artists, djs, faq }, img = siteImg) {
    const put = (id, html) => { root.querySelector(`#${id}`).innerHTML = html; };
    put('upcomingList', events.map((ev, i) => (ev.upcoming ? upcomingHTML(ev, i, img) : '')).join('') || `<p class="body current__empty">${esc((site.events || {}).empty)}</p>`);
    put('pastList', events.map((ev, i) => (ev.upcoming ? '' : cardHTML(ev, i, img))).join(''));
    put('artistList', artists.map((a, i) => artistCardHTML(a, i, img)).join(''));
    put('djList', djs.map((a, i) => artistCardHTML(a, i, img, 'dj')).join(''));
    put('faqList', faq.map(faqHTML).join(''));
    hideEmpty(root, { previous: events.filter((ev) => !ev.upcoming), artists, djs, faq });
  }

  return { faqHTML, fillPage, fillLists, hideEmpty, esc, siteImg, prepareEvent, prepareEvents, heroSlidesHTML, heroDotsHTML, artistCardHTML, artistModalHTML, upcomingHTML, cardHTML, ticketHTML, modalHTML, floorPlanHTML, reserveHTML, directionsHTML, hasLayout, tablesOf, itemsOf };
})();
