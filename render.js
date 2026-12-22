// Shared HTML builders. Used by the live site (main.js) AND the admin previews (admin/preview.js),
// so what owners see while editing is exactly what visitors get.
window.BM = (function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // CMS stores root-relative paths ("/assets/..."); the site makes them relative so it also works from a subfolder.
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
    return { ...ev, key, date, dateLong, upcoming, tag: upcoming ? 'UPCOMING' : ev.tag, pos: ev.pos || 'center' };
  }
  // Upcoming soonest first, then past newest first.
  function prepareEvents(list) {
    return (list || []).map(prepareEvent).sort((a, b) =>
      a.upcoming !== b.upcoming ? (a.upcoming ? -1 : 1) : a.upcoming ? a.key.localeCompare(b.key) : b.key.localeCompare(a.key));
  }

  const bg = (src, img) => `background-image:url('${esc(img(src))}')`;

  function heroSlidesHTML(images, img = siteImg) {
    return images.map((src, i) =>
      `<div class="hero__slide${i === 0 ? ' is-active' : ''}"><div class="hero__img" style="${bg(src, img)}"></div><div class="hero__tint"></div><div class="hero__vignette"></div></div>`).join('');
  }
  const heroDotsHTML = (n) => (n > 1 ? Array.from({ length: n }, (_, i) => `<span class="${i === 0 ? 'is-active' : ''}"></span>`).join('') : '');

  const artistPhotoHTML = (a, img) => (a.img
    ? `<span class="artist-card__img${a.cutout ? ' artist-card__img--cutout' : ''}" style="${bg(a.img, img)}"></span>`
    : '<span class="artist-card__img artist-card__img--empty"></span>');

  // One card in the artist slider. Clicking it grows it into artistModalHTML (artist-modal.js).
  function artistCardHTML(a, i, img = siteImg) {
    return `<li class="crawl__item"><button type="button" class="artist-card" data-artist="${i}" aria-haspopup="dialog">${artistPhotoHTML(a, img)}<span class="artist-card__name">${esc(a.name)}</span></button></li>`;
  }

  // Contents of .modal__card.artist-modal. The photo has the same 4:5 crop as the slider card.
  function artistModalHTML(a, img = siteImg) {
    return `<button class="modal__close" data-close aria-label="Close">&times;</button>
      <div class="artist-modal__photo">${artistPhotoHTML(a, img)}</div>
      <div class="modal__body">
        <div class="tag">ARTIST</div>
        <div class="modal__title">${esc(a.name)}</div>
        <p class="body">${esc(a.bio)}</p>
      </div>`;
  }

  function upcomingHTML(ev, idx, img = siteImg) {
    return `<div class="upcoming" data-idx="${idx}">
          <div class="upcoming__poster" role="img" aria-label="${esc(ev.name)}" style="${bg(ev.image, img)};background-position:${esc(ev.pos)}"></div>
          <div class="upcoming__body">
            <div class="upcoming__date">${esc(ev.dateLong)}</div>
            <div class="upcoming__title">${esc(ev.name)}</div>
            <div class="upcoming__venue">${esc(ev.venue)}</div>
            ${ev.lineup ? `<div class="upcoming__lineup">Line-up: ${esc(ev.lineup)}</div>` : ''}
            <p class="body">${esc(ev.description)}</p>
            <div class="upcoming__actions">
              ${ev.tickets ? `<a class="btn btn--red" href="${esc(ev.tickets)}" target="_blank" rel="noopener" data-stop>GET TICKETS</a>` : ''}
              <span class="btn btn--outline">DETAILS</span>
            </div>
          </div>
        </div>`;
  }

  function cardHTML(ev, idx, img = siteImg) {
    return `<div class="card" data-idx="${idx}">
          <div class="card__poster" role="img" aria-label="${esc(ev.name)}" style="${bg(ev.image, img)};background-position:${esc(ev.pos)}"><div class="tag">${esc(ev.tag)}</div></div>
          <div class="card__body"><div class="card__date">${esc(ev.date)}</div><div class="card__title">${esc(ev.name)}</div><div class="card__venue">${esc(ev.venueShort)}</div></div>
        </div>`;
  }

  // One event on the Tickets page.
  function ticketHTML(ev, img = siteImg) {
    return `<article class="upcoming ticket">
          <div class="upcoming__poster" role="img" aria-label="${esc(ev.name)}" style="${bg(ev.image, img)};background-position:${esc(ev.pos)}"></div>
          <div class="upcoming__body">
            <div class="upcoming__date">${esc(ev.dateLong)}</div>
            <h2 class="upcoming__title">${esc(ev.name)}</h2>
            <div class="upcoming__venue">${esc(ev.venue)}</div>
            ${ev.lineup ? `<div class="upcoming__lineup">Line-up: ${esc(ev.lineup)}</div>` : ''}
            <div class="upcoming__actions">${ev.tickets
              ? `<a class="btn btn--red" href="${esc(ev.tickets)}" target="_blank" rel="noopener" aria-label="Buy tickets for ${esc(ev.name)}">BUY TICKETS</a>`
              : '<span class="ticket__soon">TICKETS COMING SOON</span>'}</div>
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
    return `<svg class="plan" viewBox="-.1 -.1 ${W + 0.2} ${D + 0.2}" role="img" aria-label="Floor plan of ${esc(club.name)}. Tables can also be chosen from the list below.">
      <rect class="plan__room" x="0" y="0" width="${W}" height="${D}" rx=".3"/>${items}${tables}</svg>`;
  }

  function club3dHTML(club) {
    return `<section class="club club-3d" data-3d>
        <h3 class="club__title">See the club in 3D</h3>
        <div class="club-3d__view"><button type="button" class="btn btn--outline btn--sm" data-3d-start>VIEW IN 3D</button></div>
        <p class="club__hint">Drag to turn the room, pinch to zoom.${tablesOf(club).length ? ' Tap a table to select it.' : ''}</p>
      </section>`;
  }

  function reserveHTML(club) {
    const tables = tablesOf(club), bundles = (club.bundles || []).filter((b) => b && b.name);
    const option = (t) => `<option value="${esc(t.label)}">${esc(t.label)}${t.seats ? ` · up to ${esc(t.seats)} people` : ''}${t.minSpend ? ` · min. spend ${euro(t.minSpend)}` : ''}</option>`;
    const bundle = (name, includes, price, checked) => `<label class="bundle"><input type="radio" name="bundle" value="${esc(name)}"${checked ? ' checked' : ''}><span class="bundle__box"><b>${esc(name || 'No bundle')}</b><small>${esc(includes)}</small>${price ? `<em>${euro(price)}</em>` : ''}</span></label>`;
    return `<section class="club" data-reserve>
        <h3 class="club__title">Reserve a table</h3>
        <div class="plan-wrap">${floorPlanHTML(club)}</div>
        <div class="plan-legend"><span class="is-free">Available</span><span class="is-picked">Your table</span><span class="is-taken">Taken</span></div>
        <form class="reserve" novalidate>
          <label class="field field--wide">Table<select name="table" required><option value="">Choose on the map or here</option>${tables.map(option).join('')}</select></label>
          ${bundles.length ? `<fieldset class="field--wide"><legend>Drinks bundle</legend><div class="bundles">${bundle('', 'Order at the table', 0, true)}${bundles.map((b) => bundle(b.name, b.includes, b.price)).join('')}</div></fieldset>` : ''}
          <label class="field">Name<input name="name" autocomplete="name" maxlength="80" required></label>
          <label class="field">Phone<input name="phone" type="tel" autocomplete="tel" maxlength="30" required></label>
          <label class="field">Email<input name="email" type="email" autocomplete="email" maxlength="120" required></label>
          <label class="field">Number of people<input name="guests" type="number" inputmode="numeric" min="1" max="99" required></label>
          <label class="field field--wide">Anything we should know? (optional)<input name="notes" maxlength="300"></label>
          <label class="reserve__trap" aria-hidden="true">Leave empty<input name="website" tabindex="-1" autocomplete="off"></label>
          <label class="check field--wide" data-adult hidden><input type="checkbox" name="adult"> <span>Everyone drinking alcohol at our table is 18 or older.</span></label>
          <p class="club__hint field--wide">This is a request. We contact you to confirm it, and you pay nothing here. We use your details only for this reservation.</p>
          <button class="btn btn--red btn--solid btn--sm" type="submit">REQUEST RESERVATION</button>
          <p class="reserve__msg field--wide" role="status"></p>
        </form>
      </section>`;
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

  // Contents of .modal__card (the event pop-up). `club` is the event's entry from content/venues, if one is chosen.
  // The 3D view, reservations and directions only show for upcoming events; event-modal.js makes them work.
  function modalHTML(ev, img = siteImg, club = null) {
    const meta = (label, v) => (v ? `<div><div class="meta-label">${label}</div><div>${esc(v)}</div></div>` : '');
    const where = club ? meta('VENUE', club.name) + meta('LOCATION', club.address) : meta('WHERE', ev.venue);
    const layout = ev.upcoming && hasLayout(club);
    const reserve = layout && ev.reservations && tablesOf(club).length > 0;
    return `<button class="modal__close" data-close aria-label="Close">&times;</button>
      <div class="modal__poster" style="${bg(ev.image, img)}"></div>
      <div class="modal__body">
        <div class="tag">${esc(ev.tag)}</div>
        <div class="modal__title">${esc(ev.name)}</div>
        <div class="modal__meta">${meta('DATE', ev.dateLong)}${where}${meta('LINE-UP', ev.lineup)}${meta('HOSTED BY', ev.hosts)}</div>
        <p class="body">${esc(ev.description)}</p>
        <div class="modal__actions">
          ${ev.tickets ? `<a class="btn btn--red btn--solid btn--sm" href="${esc(ev.tickets)}" target="_blank" rel="noopener">GET TICKETS</a>` : ''}
          ${reserve ? '<button type="button" class="btn btn--outline btn--sm" data-goto-reserve>RESERVE A TABLE</button>' : ''}
          ${ev.fb ? `<a class="btn btn--outline-red btn--sm" href="${esc(ev.fb)}" target="_blank" rel="noopener">VIEW ON FACEBOOK</a>` : ''}
        </div>
        ${layout ? club3dHTML(club) : ''}
        ${reserve ? reserveHTML(club) : ''}
        ${ev.upcoming && club ? directionsHTML(club) : ''}
      </div>`;
  }

  return { esc, siteImg, prepareEvent, prepareEvents, heroSlidesHTML, heroDotsHTML, artistCardHTML, artistModalHTML, upcomingHTML, cardHTML, ticketHTML, modalHTML, floorPlanHTML, directionsHTML, hasLayout, tablesOf, itemsOf };
})();
