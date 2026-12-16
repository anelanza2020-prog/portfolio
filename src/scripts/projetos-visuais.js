import visualProjects from '../data/visual-projects.json';
(() => {
  const root = document.getElementById('projetos-visuais');
  if (!root) return;
  const series = visualProjects;
  const buttons = [...root.querySelectorAll('.art-series')];
  buttons.forEach(button => { button.disabled = false; });
  const dialog = root.querySelector('.art-modal');
  const stage = root.querySelector('.art-stage');
  stage.disabled = false;
  const openImage = stage.querySelector('img');
  const fullImage = dialog.querySelector('img');
  const numbers = root.querySelectorAll('.art-position');
  const captions = root.querySelectorAll('.art-caption');
  const position = series.map(() => 0);
  const pad = n => String(n).padStart(2,'0');
  let selected = 0;
  function show() {
    const group = series[selected];
    const current = position[selected];
    const [src,alt] = group[current];
    const title = buttons[selected].querySelector('strong').textContent;
    root.querySelectorAll('.art-pager').forEach(pager => { pager.hidden = group.length === 1; });
    root.classList.toggle('has-landscape', group.length === 1);
    const caption = selected < 2 ? title : alt.replace(/^Arte comemorativa de /,'');
    const count = pad(current+1) + ' / ' + pad(group.length);
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(selected===i)));
    for (const img of dialog.open ? [openImage,fullImage] : [openImage]) {
      img.alt=alt;
      img.src=src;
    }
    stage.setAttribute('aria-label','Ampliar arte — '+alt);
    numbers.forEach(label => label.textContent=count);
    captions.forEach(label => {
      label.textContent=caption;
      label.setAttribute('aria-label',caption+', arte '+(current+1)+' de '+group.length);
    });
  }
  function move(delta) {
    const n=series[selected].length;
    position[selected]=(position[selected]+n+delta)%n;
    show();
  }
  function select(i) {
    selected=i;
    show();
  }
  buttons.forEach((button,i) => button.addEventListener('click',()=>select(i)));
  root.querySelectorAll('[data-step]').forEach(btn=>{
    btn.disabled = false;
    btn.addEventListener('click',()=>move(Number(btn.dataset.step)));
  });
  root.addEventListener('keydown',event=>{
    if(event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key==='ArrowRight'||event.key==='ArrowLeft') {
      event.preventDefault();
      move(event.key==='ArrowRight'?1:-1);
    }
  });
  for (const panel of [stage,fullImage]) {
    let start=null,blockUntil=0;
    panel.addEventListener('touchstart',event=>{
      start=event.touches.length===1 ? event.touches[0] : null;
    },{passive:true});
    panel.addEventListener('touchcancel',()=>{start=null},{passive:true});
    panel.addEventListener('touchend',event=>{
      if(!start || !event.changedTouches.length)return;
      const dx=event.changedTouches[0].clientX-start.clientX;
      const dy=event.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.5){
        blockUntil=performance.now()+380;
        move(dx<0?1:-1);
      }
    },{passive:true});
    panel.addEventListener('click',e=>{
      if(performance.now()<blockUntil){e.preventDefault();e.stopImmediatePropagation()}
    },true);
  }
  stage.addEventListener('click',()=>{
    fullImage.src=openImage.src;
    fullImage.alt=openImage.alt;
    dialog.showModal();
    document.body.classList.add('locked');
  });
  dialog.querySelector('.art-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{
    document.body.classList.remove('locked');
    stage.focus({preventScroll:true});
  });
  function fromHash() {
    const requested=buttons.findIndex(btn=>location.hash==='#'+btn.id);
    if(requested>=0) {
      select(requested);
      root.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  window.addEventListener('hashchange',fromHash);
  fromHash();
})();
