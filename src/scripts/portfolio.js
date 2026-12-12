(function(){
  var cards=document.querySelectorAll('#grid .card');
  var dlg=document.getElementById('dlg');

  /* CAPAS DOS VÍDEOS — edição manual
     Para trocar uma capa, informe o caminho da imagem entre as aspas da chave correspondente.
     Se a imagem estiver na mesma pasta do HTML: 'mini-bike':'capa-mini-bike.jpg'
     Se estiver em uma subpasta: 'mini-bike':'capas/capa-mini-bike.jpg'
     Também pode usar uma URL pública completa. Um nome que exista apenas no seu computador não funciona para quem abrir o site.
     Se o valor ficar vazio, a capa embutida atual será mantida. */
  var VIDEO_CAPAS={
    'mini-bike':'',
    'participar':'',
    'poupanca-programada':'',
    'depoimentos':'',
    'depoimentos-novo':'',
    'video-adicional':'',
    'joinville-volei':'',
    'night-run-joinville':'',
    'night-run-lote':'',
    'night-run-2-edicao':''
  };
  Object.keys(VIDEO_CAPAS).forEach(function(key){
    if(VIDEO_CAPAS[key]) document.querySelectorAll('[data-cover-key="'+key+'"]').forEach(function(el){el.style.setProperty('--thumb','url("'+VIDEO_CAPAS[key]+'")')});
  });
  var dbody=document.getElementById('dbody');var def=dbody.innerHTML;var cityCleanups=[];
  document.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click',function(e){e.stopPropagation()});
  });
  function stopCityCarousels(){cityCleanups.forEach(function(clean){clean()});cityCleanups=[]}
  function initCityCarousels(root){
    stopCityCarousels();
    root.querySelectorAll('[data-city-carousel]').forEach(function(carousel){
      var track=carousel.querySelector('.city-carousel-track');var slides=carousel.querySelectorAll('.city-slide');
      var status=carousel.querySelector('[data-city-status]');var prev=carousel.querySelector('[data-city-prev]');var next=carousel.querySelector('[data-city-next]');
      var index=0;var timer=null;var paused=false;
      function visible(){return parseInt(getComputedStyle(carousel).getPropertyValue('--city-columns'))||4}
      function maxIndex(){return Math.max(0,slides.length-visible())}
      function render(){index=index>maxIndex()?0:index<0?maxIndex():index;carousel.style.setProperty('--city-index',index);track.style.transform='translate3d(-'+(index*(carousel.clientWidth/visible()))+'px,0,0)';if(status)status.textContent=(index+1)+' / '+slides.length}
      function advance(){if(!paused){index=index>=maxIndex()?0:index+1;render()}}
      function start(){if(!timer && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(advance,3600)}
      function stop(){if(timer){clearInterval(timer);timer=null}}
      function pause(){paused=true;stop()}
      function resume(){paused=false;start()}
      if(prev)prev.addEventListener('click',function(){index--;render();resume()});
      if(next)next.addEventListener('click',function(){index++;render();resume()});
      carousel.addEventListener('mouseenter',pause);carousel.addEventListener('mouseleave',resume);carousel.addEventListener('focusin',pause);carousel.addEventListener('focusout',resume);carousel.addEventListener('touchstart',pause,{passive:true});carousel.addEventListener('touchend',resume,{passive:true});
      render();start();
      function resize(){render()}window.addEventListener('resize',resize);cityCleanups.push(function(){stop();window.removeEventListener('resize',resize);carousel.removeEventListener('mouseenter',pause);carousel.removeEventListener('mouseleave',resume);carousel.removeEventListener('focusin',pause);carousel.removeEventListener('focusout',resume);carousel.removeEventListener('touchend',resume)})
    });
  }
  function renderCase(c,open){
    stopCityCarousels();
    document.getElementById('dtitle').textContent=c.getAttribute('data-title');
    var tp=c.getAttribute('data-tpl');var t=tp&&document.getElementById(tp);dbody.innerHTML=t?t.innerHTML:def;
    document.getElementById('dcat').textContent=c.getAttribute('data-label');
    var currentIndex=Array.prototype.indexOf.call(cards,c);var nextCard=cards[(currentIndex+1)%cards.length];
    if(nextCard){var nav=document.createElement('div');nav.className='next-case';nav.innerHTML='<span>Próximo projeto</span><button type="button">'+nextCard.getAttribute('data-title')+'</button>';nav.querySelector('button').addEventListener('click',function(){renderCase(nextCard,false);dlg.scrollTop=0});dbody.appendChild(nav)}
    initCityCarousels(dbody);
    if(open){if(dlg.showModal){dlg.showModal()}else{dlg.setAttribute('open','')}}
    dlg.scrollTop=0;
  }
  cards.forEach(function(c){
    c.addEventListener('click',function(e){if(e.target.closest && e.target.closest('a')) return;renderCase(c,true)});
  });
  document.getElementById('dclose').addEventListener('click',function(){stopCityCarousels();dlg.close?dlg.close():dlg.removeAttribute('open')});
  dlg.addEventListener('click',function(e){if(e.target===dlg){stopCityCarousels();dlg.close()}});
  dlg.addEventListener('close',stopCityCarousels);
  cards.forEach(function(c){c.classList.add('reveal')});
  var animated=document.querySelectorAll('.tool,.reveal,.sec,.topic,.illus,.about,.courses-sec,.tools-sec,.contact');
  document.querySelectorAll('.tools .tool').forEach(function(t,i){t.style.setProperty('--tool-i',i)});
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!('IntersectionObserver' in window)||reduce){animated.forEach(function(t){t.classList.add('in')})}
  else{
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15});
    animated.forEach(function(t,i){t.style.setProperty('--i',i%8);io.observe(t)});
  }
})();
