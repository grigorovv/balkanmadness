// Makes the club section of an open event pop-up work: the 3D room (club3d.js), the map,
// and the reservation form that grows out of the table someone taps.
// BMEvent(card, ev, club, site) returns a function that cleans up when the pop-up closes.
window.BMEvent = function (card, ev, club, site) {
  const section = card.querySelector('[data-club]');
  if (!section) return () => {};
  const url = String(site.reservationsUrl || '').trim();
  // Without a sheet, the form only shows on localhost or with ?test in the address. It then sends nothing.
  const test = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || new URLSearchParams(location.search).has('test');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const goto = card.querySelector('[data-goto-reserve]');   // only there when reservations are open for this event
  const plan = section.querySelector('.plan'), spots = [...plan.querySelectorAll('[data-table]')];
  const box3d = section.querySelector('[data-3d]'), boxMap = section.querySelector('[data-map]');
  const taken = new Set();
  let closed = false, view3d = null, pop = null;

  const paint = (picked) => {
    spots.forEach((g) => {
      const gone = taken.has(g.dataset.table);
      g.classList.toggle('is-picked', g.dataset.table === picked);
      g.classList.toggle('is-taken', gone);
      if (goto) g.setAttribute('aria-disabled', gone);
    });
    if (view3d) { view3d.setTaken(taken); view3d.select(picked); }
  };

  // ---- 3D or map ----
  function show(view) {
    box3d.hidden = view !== '3d';
    boxMap.hidden = view !== 'map';
    section.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
  }
  section.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));

  // three.js is only fetched once the section comes near the screen
  const near = new IntersectionObserver(async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    near.disconnect();
    box3d.textContent = 'Loading the club…';
    try {
      const { createClubView } = await import('./club3d.js');
      if (closed) return;
      box3d.textContent = '';
      view3d = createClubView(box3d, club, { onPick: goto ? open : null });
      paint('');
    } catch (err) {
      console.warn('3D view:', err);
      box3d.textContent = 'The 3D view does not work on this device.';
      show('map');
    }
  }, { rootMargin: '300px' });
  near.observe(box3d);

  // ---- The form that grows out of a table ----
  if (goto) {
    goto.addEventListener('click', () => section.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }));
    plan.classList.add('plan--live');
    spots.forEach((g) => {
      g.setAttribute('role', 'button');
      g.setAttribute('tabindex', '0');
      g.setAttribute('aria-label', `Reserve table ${g.dataset.table}`);
      g.addEventListener('click', () => open(g.dataset.table, g));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(g.dataset.table, g); } });
    });
    if (url) fetch(`${url}?event=${encodeURIComponent(ev.id)}`).then((r) => r.json())
      .then((d) => { (d.taken || []).forEach((l) => taken.add(String(l))); if (!pop || pop.hidden) paint(''); }).catch(() => {});
  }

  let source = null, table = '', anim = null;
  const $ = (sel) => pop.querySelector(sel);
  const say = (text, error) => { const m = $('.reserve__msg'); m.textContent = text; m.classList.toggle('is-error', !!error); };

  function build() {
    const tel = String(site.phone || '').replace(/[^+\d]/g, '');
    const contact = url || test ? '' : `<p class="body">To reserve this table, email <a href="mailto:${BM.esc(site.email)}">${BM.esc(site.email)}</a> or call <a href="tel:${BM.esc(tel)}">${BM.esc(site.phone)}</a>.</p>`;
    pop = document.createElement('div');
    pop.className = 'table-pop';
    pop.hidden = true;
    pop.innerHTML = `<div class="table-pop__shade"></div><div class="table-pop__card" role="dialog" aria-modal="true" tabindex="-1">${BM.reserveHTML(club, contact)}</div>`;
    document.body.append(pop);
    $('.table-pop__shade').addEventListener('click', shut);
    $('[data-pop-close]').addEventListener('click', shut);
    const form = $('form');
    if (!form) return;
    form.addEventListener('change', (e) => {
      if (e.target.name !== 'bundle') return;
      $('[data-adult]').hidden = !e.target.value;
      form.elements.adult.required = !!e.target.value;
    });
    form.addEventListener('submit', submit);
  }

  // Beside the table on large screens, across the screen on phones (left/right come from the CSS there).
  function place() {
    const c = $('.table-pop__card'), r = source.getBoundingClientRect(), gap = 16;
    const right = r.right + gap, fits = right + c.offsetWidth + gap <= innerWidth;
    c.style.left = `${Math.max(gap, fits ? right : r.left - gap - c.offsetWidth)}px`;
    c.style.top = `${Math.max(gap, Math.min(r.top + r.height / 2 - c.offsetHeight / 2, innerHeight - c.offsetHeight - gap))}px`;
  }

  // Keeps the form inside the part of the screen that is really visible: on phones the keyboard
  // and the browser's bars cover the rest, and buttons under them cannot be tapped.
  function follow() {
    const v = window.visualViewport;
    if (!pop || pop.hidden) return;
    if (v && v.scale < 1.05) { pop.style.top = `${v.offsetTop}px`; pop.style.height = `${v.height}px`; }
    if (innerWidth > 760) place();
  }

  // Runs the card from (or back to) a dot on the table.
  function grow(back) {
    if (anim) anim.cancel();
    const c = $('.table-pop__card'), r = source.getBoundingClientRect(), to = c.getBoundingClientRect();
    const x = r.left + r.width / 2 - to.left, y = r.top + r.height / 2 - to.top;
    c.style.transformOrigin = `${x}px ${y}px`;
    const frames = [{ transform: 'scale(.04)', opacity: 0.2 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }];
    const timing = { duration: calm ? 1 : back ? 260 : 460, easing: back ? 'cubic-bezier(.4,0,.8,.4)' : 'cubic-bezier(.2,.9,.25,1)', fill: 'both' };
    const shade = $('.table-pop__shade').animate([{ opacity: back ? 1 : 0 }, { opacity: back ? 0 : 1 }], { ...timing, easing: 'linear' });
    anim = c.animate(back ? [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.65 }, { transform: 'scale(.04)', opacity: 0 }] : frames, timing);
    // Leave nothing of the animation behind: a leftover transform can confuse taps in Safari.
    if (!back) { const a = anim; a.finished.then(() => { a.cancel(); shade.cancel(); }, () => {}); }
    return anim;
  }

  function open(label, el) {
    if (taken.has(label) || (pop && !pop.hidden)) return;
    if (!pop) build();
    source = el; table = label;
    const t = BM.tablesOf(club).find((x) => x.label === label) || {};
    $('[data-pop-title]').textContent = `Table ${label}`;
    $('[data-pop-info]').textContent = [t.seats && `Up to ${t.seats} people`, t.minSpend && `Minimum spend €${Number(t.minSpend).toLocaleString('en-GB')}`].filter(Boolean).join(' · ');
    $('.table-pop__card').setAttribute('aria-label', `Reserve table ${label}`);
    const form = $('form');
    if (form) {
      form.elements.guests.max = t.seats || 99;
      form.classList.remove('is-checked');
      $('[type=submit]').disabled = false;
      say('');
    }
    paint(label);
    pop.hidden = false;
    $('.table-pop__card').scrollTop = 0;
    place();
    follow();
    grow(false);
    $('.table-pop__card').focus({ preventScroll: true });
    document.getElementById('modal').inert = true;
  }

  function shut() {
    if (!pop || pop.hidden || pop.dataset.closing) return;
    pop.dataset.closing = '1';
    document.getElementById('modal').inert = false;
    const end = () => {
      delete pop.dataset.closing;
      pop.hidden = true;
      if (pop.dataset.done) { pop.remove(); pop = null; }   // the next table starts with a fresh form
      if (closed) return;
      paint('');
      if (source.focus) source.focus({ preventScroll: true });
    };
    grow(true).finished.then(end, end);
  }

  async function submit(e) {
    e.preventDefault();
    const form = e.target, f = form.elements, button = $('[type=submit]');
    form.classList.add('is-checked');
    const bad = [...f].find((el) => el.willValidate && !el.checkValidity());
    if (bad) {
      say({
        guests: `Enter the number of people${f.guests.max < 99 ? ` (up to ${f.guests.max} at this table)` : ''}.`,
        email: 'Enter a valid email address.',
        adult: 'Please confirm that everyone drinking alcohol is 18 or older.',
      }[bad.name] || 'Please fill in your name and phone number.', true);
      bad.focus();
      return;
    }
    const data = { ...Object.fromEntries(new FormData(form)), table, eventId: ev.id, event: ev.name, date: ev.key, club: club.name };
    button.disabled = true;
    say('Sending…');
    try {
      let result = { ok: true };
      if (url) {
        // text/plain keeps this a "simple" request, which Google Apps Script needs.
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
        result = await res.json();
      }
      if (result.ok) {
        taken.add(table);
        if (!pop) return;
        const done = document.createElement('div');
        done.innerHTML = '<p class="body" role="status"></p><button type="button" class="btn btn--red btn--solid btn--sm">DONE</button>';
        done.firstChild.textContent = `Thanks, ${data.name}! We received your request and will contact you to confirm it.${url ? '' : ' (Test mode: nothing was sent, because no Google Sheet is connected yet.)'}`;
        done.lastChild.addEventListener('click', shut);
        form.replaceWith(done);
        pop.dataset.done = '1';
        place();
        done.lastChild.focus({ preventScroll: true });
      } else if (result.error === 'taken') {
        taken.add(table);
        say('Someone just reserved this table. Close this and choose another one, your details stay filled in.', true);
      } else throw new Error(result.error);
    } catch (err) {
      say(`Your request could not be sent. Please try again, or call us on ${site.phone}.`, true);
      button.disabled = false;
    }
  }

  const onKey = (e) => {
    if (e.key === 'Escape' && pop && !pop.hidden) { e.stopImmediatePropagation(); shut(); }   // closes the form, not the event
  };
  document.addEventListener('keydown', onKey, true);
  const view = window.visualViewport || window;
  view.addEventListener('resize', follow);
  view.addEventListener('scroll', follow);

  return () => {
    closed = true;
    near.disconnect();
    document.removeEventListener('keydown', onKey, true);
    view.removeEventListener('resize', follow);
    view.removeEventListener('scroll', follow);
    if (view3d) view3d.dispose();
    if (pop) pop.remove();
    document.getElementById('modal').inert = false;
  };
};
