// Tickets page: every upcoming event, soonest first, with a link to its ticket seller.
(async function () {
  const list = document.getElementById('ticketList');
  const load = (name) => fetch(`content/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
  try {
    const { events = [] } = await load('events');
    const upcoming = BM.prepareEvents(events).filter((ev) => ev.upcoming);
    list.innerHTML = upcoming.map((ev) => BM.ticketHTML(ev)).join('');
    document.getElementById('ticketsEmpty').hidden = upcoming.length > 0;
  } catch (e) {
    document.getElementById('ticketsError').hidden = false;
  }
  try {
    const site = await load('site');
    if (site.instagram) document.querySelectorAll('[data-instagram]').forEach((a) => { a.href = site.instagram; });
  } catch (e) { /* keep the link that is already in the page */ }
})();
