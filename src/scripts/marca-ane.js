(() => {
  const lab = document.querySelector('.ab-lab');
  if (!lab) return;

  const toggle = lab.querySelector('.ab-toggle');
  const marks = [...toggle.querySelectorAll('[data-mark]')];
  const faces = [...lab.querySelector('.ab-face').children];
  const captions = [...lab.querySelector('[aria-live]').children];
  if (marks.length && marks.length === faces.length && marks.length === captions.length) {
    const choose = index => {
      marks.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
        faces[i].hidden = captions[i].hidden = i !== index;
      });
    };
    marks.forEach((button, index) => {
      button.addEventListener('click', () => choose(index));
      button.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const next = (index + (event.key === 'ArrowLeft' ? -1 : 1) + marks.length) % marks.length;
        choose(next);
        marks[next].focus();
      });
    });
    toggle.hidden = false;
  }

  const message = document.querySelector('.ab-copied');
  let lastRequest = 0;
  document.querySelectorAll('[data-tone]').forEach(button => {
    button.disabled = false;
    button.addEventListener('click', async () => {
      const value = button.dataset.tone;
      const request = ++lastRequest;
      const english = document.documentElement.lang.startsWith('en');
      try {
        await navigator.clipboard.writeText(value);
        if (request === lastRequest) message.textContent = `${english ? 'Color copied' : 'Cor copiada'} · ${value}`;
      } catch {
        if (request !== lastRequest) return;
        const input = document.createElement('input');
        input.readOnly = true;
        input.value = value;
        input.setAttribute('aria-label', english ? 'Copy the selected code' : 'Copie o código selecionado');
        message.replaceChildren(document.createTextNode(english ? 'Copy the selected code ' : 'Copie o código selecionado '), input);
        input.focus();
        input.select();
      }
    });
  });

  const title = document.querySelector('.ab-language-title');
  const installLanguages = () => {
    const original = document.querySelector('.top .languages');
    if (!title || !original || title.querySelector('.languages')) return false;
    const clone = original.cloneNode(true);
    const originalButtons = [...original.querySelectorAll('button')];
    const buttons = [...clone.querySelectorAll('button')];
    buttons.forEach((button, i) => button.addEventListener('click', () => originalButtons[i]?.click()));
    const sync = () => {
      clone.setAttribute('aria-label', original.getAttribute('aria-label'));
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', originalButtons[i].getAttribute('aria-pressed')));
    };
    new MutationObserver(sync).observe(original, {subtree:true, attributes:true, attributeFilter:['aria-pressed', 'aria-label']});
    sync();
    title.append(clone);
    return true;
  };
  if (title && !installLanguages()) {
    const header = document.querySelector('header.top');
    if (header) {
      const observer = new MutationObserver(() => {
        if (installLanguages()) observer.disconnect();
      });
      observer.observe(header, {childList:true, subtree:true});
    }
  }
})();
