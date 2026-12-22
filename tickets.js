// Tickets page: every upcoming event, soonest first, with a link to its ticket seller.
(async function () {
  const list = document.getElementById('ticketList');
  const load = (name) => fetch(`content/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
  try { BM.fillPage(document, await load('site')); } catch (e) { /* keep the texts that are already in the page */ }
  try {
    const events = BM.prepareEvents((await load('events')).events || []);
    const upcoming = events.filter((ev) => ev.upcoming);
    list.innerHTML = upcoming.map((ev) => BM.ticketHTML(ev)).join('');
    document.getElementById('ticketsEmpty').hidden = upcoming.length > 0;
    BM.hideEmpty(document, { previous: events.filter((ev) => !ev.upcoming) });
  } catch (e) {
    document.getElementById('ticketsError').hidden = false;
  }
  // Menu links to sections that are still empty on the home page
  ['artists', 'djs', 'faq'].forEach((name) => load(name).then((d) => BM.hideEmpty(document, { [name]: d[name] || [] })).catch(() => {}));
})();
