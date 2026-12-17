(() => {
  const menu = document.querySelector('.section-drawer');
  if (!menu) return;
  const narrow = matchMedia('(max-width: 700px)');
  const apply = () => { menu.open = !narrow.matches; };
  apply();
  narrow.addEventListener('change', apply);
})();
