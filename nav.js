// Phone menu: the round button in the top bar opens the page links over the whole screen.
(function () {
  const nav = document.querySelector('.nav');
  const button = nav.querySelector('.nav__menu');
  const page = [...document.body.children].filter((el) => el !== nav && el.tagName !== 'SCRIPT');
  const isOpen = () => nav.classList.contains('is-open');
  function toggle(open) {
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);   // stops the page scrolling behind the menu
    page.forEach((el) => { el.inert = open; });
    button.setAttribute('aria-expanded', open);
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  button.addEventListener('click', () => toggle(!isOpen()));
  nav.addEventListener('click', (e) => { if (isOpen() && e.target.closest('a')) toggle(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { toggle(false); button.focus(); }
  });
  // Turning the phone or widening the window past the phone layout closes the menu.
  window.matchMedia('(max-width: 760px)').addEventListener('change', () => toggle(false));
})();
