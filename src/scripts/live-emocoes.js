(() => {
  for(const root of document.querySelectorAll('.live-channels,[data-switch]')) {

  const list = root.querySelector('.live-tabs,.yt-tabs');
  const tabs = Array.from(list.querySelectorAll('button'));
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  function choose(active) {
    tabs.forEach((tab, i) => {
      const selected = active === i;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected',String(selected));
      panels[i].hidden = !selected;
      if(!selected) panels[i].querySelector('.live-screen iframe')?.remove();
    });
  }
  tabs.forEach((tab, i) => {
    panels[i].setAttribute('role','tabpanel');
    panels[i].setAttribute('aria-labelledby',tab.id);
    panels[i].tabIndex=0;
    tab.addEventListener('click',()=>choose(i));
    tab.addEventListener('keydown',e=>{
      const next={Home:0,End:tabs.length-1,ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length}[e.key];
      if(next===undefined) return;
      e.preventDefault();
      choose(next);
      tabs[next].focus();
    });
  });
  choose(0);
  list.hidden=false;
  }
})();

;(() => {
  const inbox=document.querySelector('.lm-inbox');
  if(!inbox) return;
  const letters=Array.from(inbox.querySelectorAll('.lm-letter'));
  const controls=inbox.querySelector('.lm-controls');
  const foot=inbox.querySelector('.lm-foot');
  const [back,next]=controls.querySelectorAll('button');
  const names=letters.map(item=>item.getAttribute('aria-label'));
  let current=0, start;
  function show(index){
    current=(index+letters.length)%letters.length;
    letters.forEach((item,i)=>item.hidden=i!==current);
    const pos=(current+1)+' de '+letters.length;
    controls.querySelector('span').textContent=pos;
    foot.querySelector('[role=status]').textContent=names[current]+' · '+pos;
    foot.querySelectorAll('i').forEach((dot,i)=>dot.classList.toggle('active',i===current));
  }
  back.onclick=()=>show(current-1);
  next.onclick=()=>show(current+1);
  controls.hidden=foot.hidden=false;
  show(0);
  inbox.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    const fwd=e.key==='ArrowRight';
    (fwd?next:back).focus({preventScroll:true});
    show(current+(fwd?1:-1));
  });
  inbox.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true});
  inbox.addEventListener('touchcancel',()=>start=null,{passive:true});
  inbox.addEventListener('touchend',e=>{
    if(!start||!e.changedTouches.length)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.7)show(current+(dx<0?1:-1));
  },{passive:true});
})();

;(() => {
  const screen=document.querySelector('.live-screen');
  if(!screen)return;
  const play=screen.querySelector('button');
  play.addEventListener('click',()=>{
    const link=document.querySelector('.live-byline a');
    if(location.protocol==='file:'){
      link.click();
      return;
    }
    if(screen.querySelector('iframe'))return;
    const player=document.createElement('iframe');
    player.title='Suas emoções ajudam ou atrapalham seu bolso?';
    player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen=true;
    player.referrerPolicy='strict-origin-when-cross-origin';
    player.src='https://www.youtube-nocookie.com/embed/QEl3JGMINtY?autoplay=1&playsinline=1&rel=0';
    document.querySelectorAll('video').forEach(video=>video.pause());
    screen.append(player);
    player.focus({preventScroll:true});
  });
  document.addEventListener('play',event=>{
    if(!event.target.matches('video'))return;
    screen.querySelector('iframe')?.remove();
    document.querySelectorAll('.live-film video').forEach(v=>{if(v!==event.target)v.pause()});
  },true);
})();
