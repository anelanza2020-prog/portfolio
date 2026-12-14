
(() => {
  const region = document.getElementById('mapa-campanha');
  if (!region) return;
  const select = region.querySelector('select');
  const status = region.querySelector('.town-value');
  const buttons = [...region.querySelectorAll('.town-list button')];
  const features = [...region.querySelectorAll('[data-town]')];
  select.selectedIndex = 0;
  const label = i => select.options[i + 1].textContent;
  let chosen = -1, current = -1;

  function show(i) {
    if (i === current) return;
    current = i;
    for (const el of features) el.classList.toggle('is-town', Number(el.dataset.town) === i);
    status.textContent = label(i);
  }
  function choose(i) {
    chosen = i;
    select.value = i < 0 ? '' : String(i);
    buttons.forEach((btn, idx) => btn.setAttribute('aria-pressed', String(idx === i)));
    show(i);
  }
  function step(delta) {
    choose(chosen === -1 ? (delta === 1 ? 0 : buttons.length - 1) :
      (chosen + delta + buttons.length) % buttons.length);
  }
  region.querySelectorAll('[data-move]').forEach(btn => {
    btn.addEventListener('click', () => step(Number(btn.dataset.move)));
  });
  select.addEventListener('change', () => choose(select.selectedIndex - 1));
  for (const el of features) {
    const i = Number(el.dataset.town);
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(i); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') show(chosen); });
    el.addEventListener('click', () => choose(chosen === i ? -1 : i));
  }
  buttons.forEach((btn,i) => {
    btn.addEventListener('focus', () => show(i));
    btn.addEventListener('blur', () => show(chosen));
    btn.addEventListener('keydown', e => {
      const dir = {ArrowUp:-1, ArrowLeft:-1, ArrowDown:1, ArrowRight:1}[e.key];
      if (!dir) return;
      e.preventDefault();
      buttons[(i + dir + buttons.length) % buttons.length].focus();
    });
  });
  region.addEventListener('keydown', e => { if (e.key === 'Escape') choose(-1); });
  region.classList.add('map-ready');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      region.classList.add('map-enter');
      observer.disconnect();
    });
    observer.observe(region.querySelector('.town-map'));
  }
})();
