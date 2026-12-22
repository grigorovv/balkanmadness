// Live previews in the admin: the right-hand pane renders the real site sections with the
// same builders the site uses (../render.js) and the site's own styles.css.
(function () {
  const BM = window.BM;
  const esc = BM.esc;

  CMS.registerPreviewStyle('/styles.css');
  CMS.registerPreviewStyle('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700&display=swap');
  CMS.registerPreviewStyle(`
    body { background-color: #0a0a0a; }
    .crawl { overflow-x: auto; cursor: default; -webkit-mask-image: none; mask-image: none; }
    .crawl__track { padding: 0 24px; }
    .artist-modal.pv-modal { margin: 0 auto 24px; }
    .pv-note { position: sticky; top: 0; z-index: 50; display: flex; gap: 10px; align-items: center; padding: 12px 24px;
      background: rgba(5,5,5,.94); border-bottom: 1px solid rgba(255,255,255,.08); backdrop-filter: blur(6px);
      font: 600 11px/1.4 Inter, sans-serif; letter-spacing: 2px; color: #9a9694; text-transform: uppercase; }
    .pv-note b { color: #f2f0ee; font-weight: 600; }
    .pv-dot { width: 8px; height: 8px; border-radius: 50%; background: #6b6866; flex: none; }
    .pv-dot--live { background: #e0333f; box-shadow: 0 0 0 4px rgba(224,51,63,.18); }
    .pv-label { margin: 56px 0 18px; }
    .pv-modal { margin: 0 auto; max-width: 1000px; }
    .pv-modal .modal__close { display: none; }
    .pv-modal .gallery__arrow { display: none; }
    .pv-modal [data-3d], .pv-modal .switch { display: none; }
    .pv-modal [data-map][hidden] { display: block; }
    .table-pop__card.pv-pop { position: static; width: auto; max-width: 440px; max-height: none; }
    .pv-modal .modal__poster { height: 60vh; }
    .pv-strip { display: flex; gap: 8px; justify-content: center; padding: 18px 24px 0; flex-wrap: wrap; }
    .pv-strip div { width: 72px; height: 48px; border-radius: 2px; background: #000 center/cover; opacity: .45; border: 1px solid transparent; }
    .pv-strip div.is-active { opacity: 1; border-color: #e0333f; }
    .pv-page { position: relative; transform: translateZ(0); overflow: hidden; }
    .pv-page a, .pv-page button, .pv-page input, .pv-page textarea { pointer-events: none; }
    .pv-empty { padding: 80px 24px; text-align: center; color: #6b6866; font: 14px Inter, sans-serif; }
  `, { raw: true });

  // Resolves image paths, including freshly uploaded (not yet published) files.
  const imgResolver = (getAsset) => (p) => (p ? String(getAsset(p)) : '');
  const html = (s) => h('div', { dangerouslySetInnerHTML: { __html: s } });
  const note = (live, text) => `<div class="pv-note"><span class="pv-dot${live ? ' pv-dot--live' : ''}"></span><span>${text}</span></div>`;

  // The rest of the site as last saved, so a preview can show the page around what is being edited.
  let clubs = [];
  const live = { site: null, home: '', tickets: '', events: [], artists: [], djs: [], faq: [] };
  const get = (url) => fetch(url, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(url); return r; });
  const json = (name) => get(`/content/${name}.json`).then((r) => r.json());
  const ready = Promise.all([
    json('venues').then((d) => { clubs = d.venues || []; }),
    json('site').then((d) => { live.site = d; }),
    json('events').then((d) => { live.events = BM.prepareEvents(d.events || []); }),
    ...['artists', 'djs', 'faq'].map((name) => json(name).then((d) => { live[name] = d[name] || []; })),
    get('/tickets.html').then((r) => r.text()).then((t) => { live.tickets = t; }),
  ].map((p) => p.catch(() => {}))).then(() => get('/index.html')).then((r) => r.text()).then((t) => { live.home = t; }).catch(() => {});

  // ---- Club: floor plan and directions ----
  CMS.registerPreviewTemplate('venues', createClass({
    render() {
      const club = this.props.entry.get('data').toJS();
      const n = BM.tablesOf(club).length, plan = BM.hasLayout(club);
      return html(`${note(plan, plan ? `<b>${n} table${n === 1 ? '' : 's'}</b> · the 3D view is built from this floor plan` : 'No floor plan yet · events here show the map and directions only')}
        <section class="section events"><div class="container"><div class="modal__card pv-modal"><div class="modal__body">
          <div class="modal__title">${esc(club.name)}</div>
          ${plan ? BM.floorPlanHTML(club) : ''}
          ${plan && n ? `<div class="eyebrow eyebrow--left pv-label">WHEN A TABLE IS TAPPED</div><div class="table-pop__card pv-pop">${BM.reserveHTML(club)}</div>` : ''}
          ${BM.directionsHTML(club)}
        </div></div></div></section>`);
    },
  }));

  // ---- Event: the card exactly as on the site + the pop-up visitors get when they click it ----
  CMS.registerPreviewTemplate('events', createClass({
    render() {
      const data = this.props.entry.get('data').toJS();
      const img = imgResolver(this.props.getAsset);
      if (!data.name && !data.date) return html('<div class="pv-empty">Fill in the event on the left — the preview appears here.</div>');
      const ev = BM.prepareEvent(data);
      const status = !ev.key
        ? note(false, 'Pick a date to see where this event appears')
        : ev.upcoming
          ? note(true, '<b>Current event</b> · shown as the big card, with the ticket button')
          : note(false, '<b>Previous event</b> · shown in the Previous events grid');
      const card = ev.upcoming ? BM.upcomingHTML(ev, 0, img) : `<div class="past-grid">${BM.cardHTML(ev, 0, img)}</div>`;
      return html(`${status}
        <section class="section events">
          <div class="container">
            <div class="eyebrow eyebrow--left">${ev.upcoming ? 'CURRENT EVENT' : 'PREVIOUS EVENTS'}</div>
            ${card}
            <div class="eyebrow eyebrow--left pv-label">POP-UP WHEN CLICKED</div>
            <div class="modal__card pv-modal">${BM.modalHTML(ev, img, clubs.find((c) => c.id === ev.club))}</div>
            ${ev.upcoming ? `<div class="eyebrow eyebrow--left pv-label">ON THE TICKETS PAGE</div>${BM.ticketHTML(ev, img)}` : ''}
          </div>
        </section>`);
    },
  }));

  // ---- Artists and DJs: the whole section + every info card ----
  const people = (key, kind, name) => createClass({
    render() {
      const list = this.props.entry.get('data').toJS()[key] || [];
      const img = imgResolver(this.props.getAsset);
      const missing = list.filter((a) => !a.img).length;
      const cards = list.map((a, i) => BM.artistCardHTML(a, i, img, kind)).join('');
      const text = (live.site || {})[key] || {};
      return html(`${note(list.length > 0, `<b>${name}</b> · ${list.length}${missing ? ` · ${missing} without a photo` : ''}${list.length ? '' : ' · the section is hidden on the site'}`)}
        <section class="section ${kind === 'dj' ? 'events' : 'artists'}">
          <div class="section-head"><div class="eyebrow">${esc(text.eyebrow)}</div><h2 class="h2">${esc(text.title || name)}</h2></div>
          ${kind === 'dj' ? `<ul class="dj-grid">${cards}</ul>` : `<div class="crawl"><ul class="crawl__track">${cards}</ul></div>`}
          <div class="eyebrow eyebrow--left pv-label">POP-UP WHEN CLICKED</div>
          ${list.map((a) => `<div class="modal__card artist-modal pv-modal">${BM.artistModalHTML(a, img, kind)}</div>`).join('')}
        </section>`);
    },
  });
  CMS.registerPreviewTemplate('artists', people('artists', 'artist', 'Artists'));
  CMS.registerPreviewTemplate('djs', people('djs', 'dj', 'DJs'));

  // ---- FAQ ----
  CMS.registerPreviewTemplate('faq', createClass({
    render() {
      const { faq = [] } = this.props.entry.get('data').toJS();
      const text = (live.site || {}).faq || {};
      return html(`${note(faq.length > 0, `<b>FAQ</b> · ${faq.length} question${faq.length === 1 ? '' : 's'}${faq.length ? ' · answers open when clicked' : ' · the section is hidden on the site'}`)}
        <section class="section faq"><div class="section-head"><div class="eyebrow">${esc(text.eyebrow)}</div><h2 class="h2">${esc(text.title || 'FAQ')}</h2></div>
        <div class="faq__list">${faq.map((f) => BM.faqHTML(f).replace('<details', '<details open')).join('')}</div></section>`);
    },
  }));

  // ---- Page text: the real home and Tickets pages (index.html, tickets.html), filled in with what is being typed ----
  CMS.registerPreviewTemplate('site', createClass({
    getInitialState() { return { slide: 0 }; },
    componentDidMount() {
      this.timer = setInterval(() => { if (this.photos > 1) this.setState((s) => ({ slide: s.slide + 1 })); }, 6000);
      ready.then(() => this.forceUpdate());
    },
    componentWillUnmount() { clearInterval(this.timer); },
    render() {
      if (!live.home) return html('<div class="pv-empty">Loading the page…</div>');
      const s = this.props.entry.get('data').toJS();
      const img = imgResolver(this.props.getAsset);
      const parse = (page) => {
        const doc = new DOMParser().parseFromString(page, 'text/html');
        BM.fillPage(doc, s, img);
        doc.querySelectorAll('[src^="assets/"]').forEach((el) => el.setAttribute('src', `/${el.getAttribute('src')}`));
        doc.querySelectorAll('input, textarea, button, a, summary').forEach((el) => el.setAttribute('tabindex', '-1'));
        return doc;
      };
      const images = (s.heroImages || []).map((x) => x && x.image).filter(Boolean);
      this.photos = images.length;
      const cur = images.length ? this.state.slide % images.length : 0;
      const absolute = (p) => (p ? `/${BM.siteImg(p)}` : '');   // pictures of the other sections, as saved
      const home = parse(live.home);
      BM.fillLists(home, s, live, absolute);
      home.getElementById('upcomingTicker').innerHTML = `<span>${esc((s.events || {}).ticker)}</span>`.repeat(10);
      home.getElementById('heroSlides').innerHTML = BM.heroSlidesHTML(images, img);
      home.getElementById('heroDots').innerHTML = BM.heroDotsHTML(images.length);
      ['heroSlides', 'heroDots'].forEach((id) => [...home.getElementById(id).children].forEach((el, i) => el.classList.toggle('is-active', i === cur)));
      const sections = [...home.querySelectorAll('body > .nav, body > section')].map((el) => el.outerHTML).join('');
      const tickets = parse(live.tickets), upcoming = live.events.filter((ev) => ev.upcoming);
      tickets.getElementById('ticketList').innerHTML = upcoming.map((ev) => BM.ticketHTML(ev, absolute)).join('');
      tickets.getElementById('ticketsEmpty').hidden = false;
      return html(`${note(true, `<b>Home page</b> · ${images.length > 1 ? `slideshow of ${images.length} photos, changes every 6 s` : images.length ? '1 landing photo (add another to start the slideshow)' : 'no landing photo yet'}`)}
        <div class="pv-page">${sections}</div>
        ${note(true, '<b>Tickets page</b> · the last text shows only when there are no events')}
        <div class="pv-page">${tickets.querySelector('main').outerHTML}</div>`);
    },
  }));
})();
