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

  // iPhone Safari can leave the page slightly shifted after the keyboard closes, so buttons in fixed
  // bars and pop-ups are drawn in one place but tapped in another. A tiny scroll puts it right.
  document.addEventListener('focusout', () => setTimeout(() => {
    const el = document.activeElement;
    if (!window.visualViewport || window.visualViewport.offsetTop < 1 || (el && el.matches('input, textarea, select'))) return;
    window.scrollBy({ top: 1, behavior: 'instant' });
    window.scrollBy({ top: -1, behavior: 'instant' });
  }, 150));
})();
