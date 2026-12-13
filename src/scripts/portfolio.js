(() => {
  'use strict'
  const one=(s,root=document)=>root.querySelector(s)
  const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
  const menu=one('#menu')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const two=n=>String(n).padStart(2,'0')

  // A visible play button keeps the native controls usable when the browser
  // has not loaded video metadata yet. Without JS, native controls remain.
  const playButtons=new WeakMap()
  all('.monitor video,.portfolio-video-frame video').forEach(video=>{
    let frame=video.parentElement
    if(!frame.classList.contains('portfolio-video-frame')){
      frame=document.createElement('div')
      frame.className='video-controls-frame'
      video.before(frame)
      frame.append(video)
    }
    const button=document.createElement('button')
    button.type='button'
    button.className='video-start'
    button.setAttribute('aria-label','Reproduzir: '+(video.getAttribute('aria-label')||'vídeo'))
    button.innerHTML='<span aria-hidden="true"></span>'
    frame.append(button)
    playButtons.set(video,button)
    let error=one('.video-error',video.closest('figure'))
    if(!error){
      error=document.createElement('p')
      error.className='video-error'
      error.hidden=true
      error.setAttribute('role','status')
      error.append('Não foi possível reproduzir. ')
      const link=document.createElement('a')
      link.textContent='Abrir vídeo'
      error.append(link)
      video.closest('figure').append(error)
    }
    const link=one('a',error)
    const updateLink=()=>{link.href=video.currentSrc||video.src||one('source',video)?.src||''}
    updateLink()
    button.addEventListener('click',()=>{
      button.disabled=true
      error.hidden=true
      video.removeAttribute('loading')
      if(video.error)video.load()
      Promise.resolve(video.play()).then(()=>{
        button.hidden=true
        button.disabled=false
        video.focus()
      }).catch(()=>{
        button.disabled=false
        updateLink()
        error.hidden=false
      })
    })
    video.addEventListener('play',()=>{button.hidden=true})
    video.addEventListener('pause',()=>{button.hidden=false})
    video.addEventListener('error',()=>{updateLink();error.hidden=false})
  })
  if(menu){
    const nav=one('#primary')
    const toggle=open=>{
      nav.classList.toggle('opened',open)
      menu.setAttribute('aria-expanded',String(open))
      menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu')
    }
    menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true')
    document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)})
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}})
    one('.top').addEventListener('focusout',e=>{if(!one('.top').contains(e.relatedTarget))toggle(false)})
  }

  const name=one('.name')
  if(name){
    const ribbon=one('.loop')
    let queued=false
    const slide=()=>{
      queued=false
      const distance=motion.matches?0:Math.min(window.scrollY,innerHeight*1.4)*.24
      ribbon.style.transform='translateX('+(-distance-24)+'px)'
    }
    window.addEventListener('scroll',()=>{
      if(!queued){queued=true;requestAnimationFrame(slide)}
    },{passive:true})
    motion.addEventListener('change',slide)
    slide()
    const word=one('.last',name)
    const size=()=>{
      const width=name.clientWidth
      if(!width||!word.offsetWidth)return
      const px=parseFloat(getComputedStyle(name).fontSize)
      const limit=innerWidth>760?Math.max(innerHeight*.26,width*.29):width*.38
      const sizePx=Math.min(width*.99*px/word.offsetWidth,limit,width*.375)
      if(Math.abs(sizePx-px)>.4)name.style.setProperty('--type',sizePx+'px')
    }
    document.fonts.ready.then(size)
    if('ResizeObserver' in window)new ResizeObserver(size).observe(name.parentElement)
    window.addEventListener('resize',size,{passive:true})
  }

  const viewer=one('#viewer')
  if(viewer){
    let trigger
    const close=()=>viewer.close()
    one('button',viewer).onclick=close
    viewer.onclick=e=>{if(e.target===viewer)close()}
    viewer.onclose=()=>{document.body.classList.remove('locked');trigger?.focus({preventScroll:true})}
    all('.shots img,.city-slide img,.sketches img,.brand-shift img').forEach(img=>{
      const btn=document.createElement('button')
      btn.type='button';btn.className='zoom'
      btn.setAttribute('aria-label','Ampliar imagem — '+img.alt)
      img.replaceWith(btn);btn.append(img)
      btn.onclick=()=>{
        trigger=btn
        const large=one('img',viewer)
        large.src=img.dataset.full||img.src;large.alt=img.alt
        one('figcaption',viewer).textContent=img.alt
        viewer.showModal();document.body.classList.add('locked')
      }
    })
  }
  const slides=all('.city-slide')
  if(slides.length){
    let n=0
    const go=step=>{
      n=(n+step+slides.length)%slides.length
      slides.forEach((s,i)=>s.hidden=i!==n)
      one('[data-city-status]').textContent=(n+1)+' / '+slides.length
    }
    one('[data-city-prev]').onclick=()=>go(-1)
    one('[data-city-next]').onclick=()=>go(1)
    one('.city-carousel').addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowLeft'?-1:1)}
    })
    go(0)
  }
  const tools=one('.tools')
  if(tools&&!motion.matches&&'IntersectionObserver' in window){
    const rise=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return
      tools.classList.add('enter')
      rise.disconnect()
    },{threshold:.18})
    rise.observe(tools)
  }
  const resume=one('.resume')
  if(resume){
    const wide=matchMedia('(min-width:851px)')
    const rows=all('details',resume)
    const strip=one('.resume-tabs',resume)
    let active=Math.max(0,rows.findIndex(r=>'#'+r.id===location.hash))
    const tabs=rows.map((row,i)=>{
      const b=document.createElement('button')
      b.type='button'
      b.id='aba-'+row.id
      b.textContent=one('summary',row).textContent
      b.setAttribute('role','tab')
      b.setAttribute('aria-controls','painel-'+row.id)
      b.addEventListener('click',()=>choose(i))
      b.addEventListener('keydown',e=>{
        const target={ArrowRight:(i+1)%rows.length,ArrowLeft:(i+rows.length-1)%rows.length,Home:0,End:rows.length-1}[e.key]
        if(target===undefined)return
        e.preventDefault()
        choose(target)
        tabs[target].focus()
      })
      strip.appendChild(b)
      row.addEventListener('toggle',()=>{if(!wide.matches&&row.open)active=i})
      return b
    })
    function choose(i){
      active=i
      rows.forEach((row,j)=>{
        const current=i===j,tab=tabs[j],panel=one('.resume-panel',row)
        row.hidden=wide.matches&&!current
        row.open=current
        one('summary',row).hidden=wide.matches
        tab.setAttribute('aria-selected',String(current))
        tab.tabIndex=current?0:-1
        if(wide.matches){
          panel.setAttribute('role','tabpanel')
          panel.setAttribute('aria-labelledby',tab.id)
          panel.tabIndex=0
        }else{
          panel.removeAttribute('role')
          panel.removeAttribute('aria-labelledby')
          panel.removeAttribute('tabindex')
        }
      })
      strip.hidden=!wide.matches
    }
    function goToPanel(){
      const index=rows.findIndex(r=>'#'+r.id===location.hash)
      if(index<0)return
      choose(index)
      ;(wide.matches?resume:rows[index]).scrollIntoView({block:'start'})
    }
    wide.addEventListener('change',()=>choose(active))
    window.addEventListener('hashchange',goToPanel)
    choose(active)
    goToPanel()
  }
  const video=one('.monitor video')
  if(video){
    const playlist=one('.playlist'),clips=all('[data-file]'),filters=all('[data-filter]'),error=one('.video-error')
    let set=clips,current=clips[0]
    const select=(btn,play,scrollList=true)=>{
      current=btn
      clips.forEach(c=>c.setAttribute('aria-pressed',String(c===current)))
      error.hidden=true
      const title=one('.clipname',btn).textContent
      video.pause()
      video.poster=one('img',btn).src
      video.src=btn.dataset.file
      video.setAttribute('aria-label',title)
      const playButton=playButtons.get(video)
      if(playButton){playButton.hidden=false;playButton.setAttribute('aria-label','Reproduzir: '+title)}
      one('.monitor figcaption').textContent=title
      one('a',error).href=btn.dataset.file
      one('#position').textContent=two(set.indexOf(btn)+1)+' / '+two(set.length)
      if(scrollList){
        const rel=btn.getBoundingClientRect().top-playlist.getBoundingClientRect().top
        if(rel<0||rel+btn.offsetHeight>playlist.clientHeight)playlist.scrollTop+=rel
      }
      if(play){
        if(innerWidth<=760)one('.monitor').scrollIntoView({block:'nearest',behavior:motion.matches?'instant':'smooth'})
        video.play().catch(err=>{if(current===btn&&err.name!=='AbortError')error.hidden=false})
        if(!motion.matches)video.animate([{opacity:.25},{opacity:1}],{duration:250,easing:'ease-out'})
      }
    }
    clips.forEach(c=>c.onclick=()=>select(c,true,false))
    filters.forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.filter
      filters.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)))
      set=clips.filter(c=>{
        const visible=id==='-1'||c.parentElement.dataset.group===id
        c.parentElement.hidden=!visible
        return visible
      })
      playlist.scrollTop=0
      if(set.length)select(set[0],false)
    })
    all('[data-step]').forEach(b=>b.onclick=()=>select(set[(set.indexOf(current)+Number(b.dataset.step)+set.length)%set.length],true))
    video.onerror=()=>error.hidden=false
    video.onplaying=()=>error.hidden=true
    if('IntersectionObserver' in window){
      new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)video.pause()}).observe(one('.studio'))
    }
  }
  document.addEventListener('play',e=>all('video').forEach(v=>{if(e.target!==v)v.pause()}),true)
  if(!motion.matches&&'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return
      target.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],
        {duration:380,easing:'cubic-bezier(.18,.76,.24,1)'})
      observer.unobserve(target)
    }),{threshold:.04})
    all('.featured,.project-pick,.index-row,.section h2,.story .shots,.profile').forEach(el=>observer.observe(el))
  }
})()
