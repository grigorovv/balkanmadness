// Makes the club sections of an open event pop-up work: 3D view (club3d.js) and table reservations.
// BMEvent(card, ev, club, site) returns a function that cleans up when the pop-up closes.
window.BMEvent = function (card, ev, club, site) {
  let closed = false, view3d = null;
  const url = String(site.reservationsUrl || '').trim();
  // Without a sheet, the form only shows on localhost or with ?test in the address. It then sends nothing.
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || new URLSearchParams(location.search).has('test');
  const section = card.querySelector('[data-reserve]');
  const form = section && section.querySelector('form');
  const taken = new Set();

  // ---- Table reservations ----
  let pick = () => {};
  if (form) {
    const plan = section.querySelector('.plan'), groups = [...plan.querySelectorAll('[data-table]')];
    const msg = form.querySelector('.reserve__msg'), button = form.querySelector('[type=submit]');
    const adult = form.querySelector('[data-adult]');
    const say = (text, error) => { msg.textContent = text; msg.classList.toggle('is-error', !!error); };
    const isOpen = url || local;

    pick = (label) => {
      if (!isOpen || taken.has(label)) return;
      form.table.value = label;
      const t = BM.tablesOf(club).find((x) => x.label === label);
      if (t && t.seats) form.guests.max = t.seats; else form.guests.max = 99;
      groups.forEach((g) => g.classList.toggle('is-picked', g.dataset.table === label));
      if (view3d) view3d.select(label);
    };
    const markTaken = (labels) => {
      labels.forEach((l) => taken.add(String(l)));
      groups.forEach((g) => { if (taken.has(g.dataset.table)) { g.classList.add('is-taken'); g.classList.remove('is-picked'); } });
      [...form.table.options].forEach((o) => { if (taken.has(o.value) && !o.disabled) { o.disabled = true; o.textContent += ' · taken'; } });
      if (taken.has(form.table.value)) pick('');
      if (view3d) view3d.setTaken(taken);
    };

    if (isOpen) {
      plan.classList.add('plan--live');
      plan.addEventListener('click', (e) => { const g = e.target.closest('[data-table]'); if (g) pick(g.dataset.table); });
      form.table.addEventListener('change', () => pick(form.table.value));
      form.addEventListener('change', (e) => {
        if (e.target.name !== 'bundle') return;
        adult.hidden = !e.target.value;
        form.adult.required = !!e.target.value;
      });
      if (url) fetch(`${url}?event=${encodeURIComponent(ev.id)}`).then((r) => r.json()).then((d) => markTaken(d.taken || [])).catch(() => {});
    } else {
      // No sheet connected yet: show the map, but send people to email or phone.
      form.hidden = true;
      section.querySelector('.plan-legend').hidden = true;
      const p = document.createElement('p');
      p.className = 'body';
      p.innerHTML = `To reserve a table, email <a href="mailto:${BM.esc(site.email)}">${BM.esc(site.email)}</a> or call <a href="tel:${BM.esc(String(site.phone || '').replace(/[^+\d]/g, ''))}">${BM.esc(site.phone)}</a>.`;
      form.after(p);
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      form.classList.add('is-checked');
      const bad = [...form.elements].find((el) => el.willValidate && !el.checkValidity());
      if (bad) {
        const label = { table: 'Choose a table on the map first.', guests: `Enter the number of people${form.guests.max < 99 ? ` (up to ${form.guests.max} at this table)` : ''}.`, email: 'Enter a valid email address.', adult: 'Please confirm that everyone drinking alcohol is 18 or older.' }[bad.name];
        say(label || 'Please fill in your name and phone number.', true);
        bad.focus();
        return;
      }
      const data = Object.fromEntries(new FormData(form));
      Object.assign(data, { eventId: ev.id, event: ev.name, date: ev.key, club: club.name });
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
          const done = document.createElement('p');
          done.className = 'reserve__msg';
          done.setAttribute('role', 'status');
          done.textContent = `Thanks, ${data.name}! We received your request for table ${data.table} and will contact you to confirm it.${url ? '' : ' (Test mode: nothing was sent, because no Google Sheet is connected yet.)'}`;
          form.replaceWith(done);
          taken.add(data.table);
        } else if (result.error === 'taken') {
          markTaken([data.table]);
          say('Someone just reserved that table. Please choose another one.', true);
        } else throw new Error(result.error);
      } catch (err) {
        say(`Your request could not be sent. Please try again, or call us on ${site.phone}.`, true);
      }
      button.disabled = false;
    });
    card.querySelector('[data-goto-reserve]').addEventListener('click', () => {
      section.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  // ---- 3D view: only loaded when asked for (three.js is about 700 KB) ----
  const start = card.querySelector('[data-3d-start]');
  if (start) start.addEventListener('click', async () => {
    const box = start.parentElement;
    box.textContent = 'Loading the club…';
    try {
      const { createClubView } = await import('./club3d.js');
      if (closed) return;
      box.textContent = '';
      view3d = createClubView(box, club, { onPick: (label) => pick(label) });
      view3d.setTaken(taken);
      if (form && form.isConnected && form.table.value) view3d.select(form.table.value);
    } catch (err) {
      console.warn('3D view:', err);
      box.textContent = 'The 3D view could not be loaded on this device.';
    }
  });

  return () => { closed = true; if (view3d) view3d.dispose(); };
};
