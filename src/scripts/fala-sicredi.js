(() => {
  const audio = document.getElementById('fa-vinheta');
  if (!audio) return;
  audio.controls = false;
  audio.hidden = true;
  const controls = [...document.querySelectorAll('.fa-play')].map(button => {
    const area = button.closest('.fa-player, .fa-inline');
    const action = button.querySelector('.fa-action');
    return {button, area, action, label: action.textContent,
      time: button.querySelector('.fa-time'), status: area.querySelector('.fa-status'),
      bars: [...button.querySelectorAll('.fa-bars i')]};
  });
  let frame;
  function progress() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 5;
    const remaining = Math.max(0, Math.ceil(duration - audio.currentTime));
    const fraction = audio.currentTime / duration;
    for (const c of controls) {
      const label = '0:' + String(remaining).padStart(2,'0');
      if (c.time.textContent !== label) c.time.textContent = label;
      c.bars.forEach((bar, i) => bar.classList.toggle('heard', i < fraction*c.bars.length));
    }
    if (!audio.paused) frame = requestAnimationFrame(progress);
  }
  function setPlaying(playing) {
    cancelAnimationFrame(frame);
    for (const c of controls) {
      c.area.classList.toggle('is-playing', playing);
      c.action.textContent = playing ? 'Parar vinheta' : c.label;
      if (!playing) {
        c.bars.forEach(bar => bar.classList.remove('heard'));
        c.time.textContent = '0:05';
      }
    }
    if (playing) progress();
  }
  function stop() {
    audio.pause();
    audio.currentTime = 0;
    setPlaying(false);
  }
  for (const c of controls) {
    c.button.hidden = false;
    c.button.addEventListener('click', async () => {
      controls.forEach(item => item.status.textContent = '');
      if (!audio.paused) { stop(); return; }
      try {
        audio.currentTime = 0;
        await audio.play();
      } catch (error) {
        if (error.name === 'AbortError') return;
        setPlaying(false);
        c.status.textContent = 'Não foi possível reproduzir a vinheta neste navegador.';
      }
    });
  }
  audio.addEventListener('playing', () => setPlaying(true));
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('ended', () => setPlaying(false));
  window.addEventListener('pagehide', stop);
})();
(() => {
  const list = document.querySelector('.fa-tabs');
  if (!list) return;
  const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  if (!tabs.length || panels.some(panel => !panel)) return;

  function select(index, focus = false) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    if (focus) tabs[index].focus({preventScroll:true});
  }

  tabs.forEach((tab, i) => {
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowRight: (i + 1) % tabs.length,
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (typeof next !== 'number') return;
      event.preventDefault();
      select(next, true);
    });
  });
  select(0);
  list.hidden = false;
})();
