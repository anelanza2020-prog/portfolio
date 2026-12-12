(function(){
  var cards=document.querySelectorAll('#grid .card');
  var dlg=document.getElementById('dlg');

  var dbody=document.getElementById('dbody');var def=dbody.innerHTML;var cityCleanups=[];
  var imageViewer=document.getElementById('image-viewer');
  var enlargedImage=imageViewer.querySelector('img');
  var imageCaption=imageViewer.querySelector('figcaption');

  function pauseVideos(root){root.querySelectorAll('video').forEach(function(video){video.pause()})}
  function enableVideoStarts(root){
    root.querySelectorAll('.portfolio-video-start').forEach(function(button){button.hidden=false});
  }
  enableVideoStarts(document);
  document.addEventListener('click',function(event){
    var button=event.target.closest('.portfolio-video-start');if(!button)return;
    var figure=button.closest('.portfolio-video');var video=figure.querySelector('video');
    var label=button.querySelector('.portfolio-video-start-label');var error=figure.querySelector('.portfolio-video-error');
    button.disabled=true;label.textContent='Carregando…';error.hidden=true;
    video.removeAttribute('loading');
    if(video.error)video.load();
    function failed(){button.disabled=false;label.textContent='Tentar novamente';error.hidden=false}
    try{
      Promise.resolve(video.play()).then(function(){
        button.hidden=true;button.disabled=false;label.textContent='Assistir vídeo';
        video.focus();
      }).catch(failed);
    }catch(e){failed()}
  });
  document.addEventListener('play',function(event){
    if(event.target.tagName!=='VIDEO') return;
    document.querySelectorAll('video').forEach(function(video){if(video!==event.target)video.pause()});
  },true);
  function enableImageZoom(root){
    var gallery=root.querySelector('.shots, .city-carousel');
    if(gallery){
      var hint=document.createElement('p');hint.className='media-hint';
      hint.textContent='Toque nas imagens para ampliar e ver os detalhes.';gallery.before(hint);
    }
    root.querySelectorAll('.shots img, .city-slide img').forEach(function(img){
      if(!img.alt)return;
      var button=document.createElement('button');
      button.type='button';button.className='image-zoom';button.setAttribute('aria-label','Ampliar imagem: '+img.alt);
      img.parentNode.insertBefore(button,img);button.appendChild(img);
    });
  }
  dbody.addEventListener('click',function(event){
    var button=event.target.closest('.image-zoom');if(!button)return;
    var img=button.querySelector('img');
    enlargedImage.src=img.dataset.full||img.currentSrc||img.src;
    enlargedImage.alt=img.alt;imageCaption.textContent=img.alt;
    if(imageViewer.showModal)imageViewer.showModal();else imageViewer.setAttribute('open','');
  });
  imageViewer.querySelector('.image-viewer-close').addEventListener('click',function(){
    if(imageViewer.close)imageViewer.close();else imageViewer.removeAttribute('open');
  });
  imageViewer.addEventListener('click',function(event){if(event.target===imageViewer)imageViewer.close()});
  imageViewer.addEventListener('close',function(){enlargedImage.removeAttribute('src')});
  document.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click',function(e){e.stopPropagation()});
  });
  function stopCityCarousels(){cityCleanups.forEach(function(clean){clean()});cityCleanups=[]}
  function initCityCarousels(root){
    stopCityCarousels();
    root.querySelectorAll('[data-city-carousel]').forEach(function(carousel){
      var track=carousel.querySelector('.city-carousel-track');var slides=carousel.querySelectorAll('.city-slide');
      var status=carousel.querySelector('[data-city-status]');var prev=carousel.querySelector('[data-city-prev]');var next=carousel.querySelector('[data-city-next]');
      var index=0;
      function visible(){return parseInt(getComputedStyle(carousel).getPropertyValue('--city-columns'))||4}
      function maxIndex(){return Math.max(0,slides.length-visible())}
      function render(){
        index=Math.max(0,Math.min(index,maxIndex()));
        track.style.transform='translate3d(-'+(index*(carousel.clientWidth/visible()))+'px,0,0)';
        if(status)status.textContent=(index+1)+'–'+Math.min(index+visible(),slides.length)+' / '+slides.length;
        if(prev)prev.disabled=index===0;if(next)next.disabled=index===maxIndex();
        slides.forEach(function(slide,i){slide.inert=i<index||i>=index+visible()});
      }
      if(prev)prev.addEventListener('click',function(){index--;render()});
      if(next)next.addEventListener('click',function(){index++;render()});
      render();
      function resize(){render()}window.addEventListener('resize',resize);cityCleanups.push(function(){window.removeEventListener('resize',resize)})
    });
  }
  function renderCase(c,open){
    stopCityCarousels();pauseVideos(dbody);
    document.getElementById('dtitle').textContent=c.getAttribute('data-title');
    var tp=c.getAttribute('data-tpl');var t=tp&&document.getElementById(tp);dbody.innerHTML=t?t.innerHTML:def;
    document.getElementById('dcat').textContent=c.getAttribute('data-label');
    var currentIndex=Array.prototype.indexOf.call(cards,c);var nextCard=cards[(currentIndex+1)%cards.length];
    if(nextCard){var nav=document.createElement('div');nav.className='next-case';nav.innerHTML='<span>Próximo projeto</span><button type="button">'+nextCard.getAttribute('data-title')+'</button>';nav.querySelector('button').addEventListener('click',function(){renderCase(nextCard,false);dlg.scrollTop=0});dbody.appendChild(nav)}
    enableImageZoom(dbody);
    enableVideoStarts(dbody);
    if(open){if(dlg.showModal){dlg.showModal()}else{dlg.setAttribute('open','')}}
    initCityCarousels(dbody);
    dlg.scrollTop=0;
  }
  cards.forEach(function(c){
    c.addEventListener('click',function(e){if(e.target.closest && e.target.closest('a')) return;renderCase(c,true)});
  });
  document.getElementById('dclose').addEventListener('click',function(){stopCityCarousels();dlg.close?dlg.close():dlg.removeAttribute('open')});
  dlg.addEventListener('click',function(e){if(e.target===dlg){stopCityCarousels();dlg.close()}});
  dlg.addEventListener('close',function(){stopCityCarousels();pauseVideos(dbody)});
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
