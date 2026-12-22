// Phone menu: the round button in the top bar opens and closes the page links.
(function () {
  const nav = document.querySelector('.nav');
  const button = nav.querySelector('.nav__menu');
  function toggle(open) {
    nav.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open);
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  button.addEventListener('click', () => toggle(!nav.classList.contains('is-open')));
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target) || e.target.closest('.nav__links a')) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { toggle(false); button.focus(); }
  });
})();
