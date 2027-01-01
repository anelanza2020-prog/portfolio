(() => {
  const root = document.querySelector('.pj-explore');
  if (!root) return;
  const map = root.querySelector('.pj-map');
  const zones = [...map.querySelectorAll('.pj-zone')];
  const questions = [...root.querySelectorAll('.pj-question')];
  const answers = [...root.querySelectorAll('.pj-answer')];
  let current = 0;

  function select(index) {
    current = (index + questions.length) % questions.length;
    questions.forEach((question, i) => {
      const active = i === current;
      question.setAttribute('aria-pressed', String(active));
      zones[i].setAttribute('aria-pressed', String(active));
      answers[i].setAttribute('aria-hidden', String(!active));
    });
  }

  for (const group of [questions, zones]) {
    group.forEach((button, i) => {
      button.addEventListener('click', () => select(i));
      button.addEventListener('keydown', event => {
        const to = {ArrowRight:i+1, ArrowDown:i+1, ArrowLeft:i-1, ArrowUp:i-1,
          Home:0, End:group.length-1}[event.key];
        if (to === undefined) return;
        event.preventDefault();
        select(to);
        group[current].focus();
      });
    });
  }

  if (questions.length && zones.length === questions.length && answers.length === questions.length) {
    select(0);
    root.classList.add("is-ready");
  }

  // Só um gesto horizontal deliberado muda o assunto. A rolagem vertical é nativa.
  let start;
  map.addEventListener('pointerdown', e => {
    start = e.isPrimary && e.pointerType !== 'mouse' ?
      {id:e.pointerId, x:e.clientX, y:e.clientY} : null;
  });
  map.addEventListener('pointercancel', () => { start = null; });
  map.addEventListener('pointerup', e => {
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    select(current + (dx < 0 ? 1 : -1));
    const preventTap = event => { if (event.detail) event.stopPropagation(); };
    map.addEventListener('click', preventTap, {capture:true, once:true});
    setTimeout(() => map.removeEventListener('click', preventTap, true), 300);
  });
})();
