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

(()=>{
const motion=matchMedia('(prefers-reduced-motion: reduce)');
if('IntersectionObserver' in window&&!motion.matches){
const items=[...document.querySelectorAll('.chapter>header,.photo,.case-facts>div,.delivery-steps li')].filter(item=>!item.closest('[hidden]')&&item.getBoundingClientRect().top>innerHeight);
const left=new Set(items);
const arrive=el=>{if(!left.delete(el))return;el.classList.add('arrived');observer.unobserve(el)};
const observer=new IntersectionObserver(rows=>rows.forEach(entry=>{if(entry.isIntersecting)arrive(entry.target)}),{threshold:0,rootMargin:'0px 0px 24px 0px'});
items.forEach(item=>observer.observe(item));
let queued=false;
const flush=()=>{
  queued=false;
  for(const el of [...left]){
    if(el.getBoundingClientRect().top<=innerHeight+24)arrive(el);
  }
};
window.addEventListener('scroll',()=>{if(!queued&&left.size){queued=true;requestAnimationFrame(flush)}},{passive:true});
window.addEventListener('resize',flush);
window.addEventListener('hashchange',flush);
}
})();

(()=>{
 const sceneRoot=document.querySelector('.scene')
 if(!sceneRoot)return
 const carousel=sceneRoot.querySelector('.carousel')
 const appear=()=>sceneRoot.classList.add('ready')
 if(carousel&&'IntersectionObserver' in window){
  const stop=()=>{
   io.disconnect()
   window.removeEventListener('scroll',checkScene)
   window.removeEventListener('resize',checkScene)
   window.removeEventListener('hashchange',checkScene)
  }
  const checkScene=()=>{
   if(carousel.getBoundingClientRect().top<=innerHeight){appear();stop()}
  }
  const io=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){appear();stop()}
  },{threshold:.05})
  io.observe(carousel)
  window.addEventListener('scroll',checkScene,{passive:true})
  window.addEventListener('resize',checkScene)
  window.addEventListener('hashchange',checkScene)
  checkScene()
 }else appear()
 const group=sceneRoot.querySelector('.scene-steps')
 const tabs=[...group.querySelectorAll('button')]
 const narrow=matchMedia('(max-width:920px)')
 let current=0
 function update(index){
  current=index
  group.setAttribute('role',narrow.matches?'tablist':'group')
  group.setAttribute('aria-labelledby','etapa-05')
  tabs.forEach((btn,i)=>{
   const open=i===index
   const text=document.getElementById('step'+i)
   const slide=document.getElementById('scene'+i)
   text.hidden=slide.hidden=!open
   btn.id='moment-'+i
   btn.setAttribute('aria-expanded',String(open))
   if(narrow.matches){
    btn.setAttribute('role','tab')
    btn.setAttribute('aria-selected',String(open))
    btn.removeAttribute('aria-disabled')
    btn.tabIndex=open?0:-1
    text.setAttribute('role','tabpanel')
    text.setAttribute('aria-labelledby',btn.id)
   }else{
    btn.removeAttribute('role')
    btn.removeAttribute('aria-selected')
    btn.setAttribute('aria-disabled',String(open))
    btn.tabIndex=0
    text.removeAttribute('role')
    text.removeAttribute('aria-labelledby')
   }
  })
 }
 tabs.forEach((btn,i)=>{
  btn.addEventListener('click',()=>{if(current!==i)update(i)})
  btn.addEventListener('keydown',e=>{
   const next={ArrowDown:i+1,ArrowRight:i+1,ArrowUp:i-1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key]
   if(next===undefined)return
   e.preventDefault()
   update((next+tabs.length)%tabs.length)
   tabs[current].focus({preventScroll:true})
  })
 })
 narrow.addEventListener('change',()=>update(current))
 update(0)
})();
