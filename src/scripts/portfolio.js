import clipReports from '../data/video-results.json';
(() => {
  'use strict'
  const one=(s,root=document)=>root.querySelector(s)
  const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
  // Os links continuam sendo âncoras nativas mesmo sem o realce da seção atual.
  const jump=one('.detail .case-jump')
  if(jump){
    const trigger=one('summary',jump)
    const panel=one('.case-jump-list',jump)
    const header=jump.closest('header')
    const entries=all('a',panel).map(link=>({link,section:document.getElementById(link.hash.slice(1))})).filter(item=>item.section)
    function markCurrent(reveal=false){
      const line=header.getBoundingClientRect().bottom+Math.min(innerHeight*.18,128)
      const current=entries.filter(({section})=>section.getBoundingClientRect().top<=line).pop()||entries[0]
      for(const item of entries){
        if(item===current)item.link.setAttribute('aria-current','location')
        else item.link.removeAttribute('aria-current')
      }
      if(reveal && current && panel.scrollHeight>panel.clientHeight){
        const box=current.link.getBoundingClientRect()
        panel.scrollTop+=box.top-panel.getBoundingClientRect().top-(panel.clientHeight-box.height)/2
      }
    }
    function update(){markCurrent()}
    jump.addEventListener('toggle',()=>{
      if(jump.open){
        markCurrent(true)
        window.addEventListener('scroll',update,{passive:true})
        window.addEventListener('resize',update)
      }else{
        window.removeEventListener('scroll',update)
        window.removeEventListener('resize',update)
      }
    })
    document.addEventListener('click',e=>{
      if(jump.open && !jump.contains(e.target))jump.open=false
    })
    document.addEventListener('focusin',e=>{
      if(jump.open && !jump.contains(e.target))jump.open=false
    })
    document.addEventListener('keydown',e=>{
      if(jump.open && e.key==='Escape'){
        e.preventDefault()
        jump.open=false
        trigger.focus({preventScroll:true})
      }
    })
    panel.addEventListener('click',e=>{
      const link=e.target.closest('a')
      if(!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return
      const dest=document.getElementById(link.hash.slice(1))
      if(!dest)return
      jump.open=false
      const heading=one('h1,h2',dest)
      if(heading)requestAnimationFrame(()=>{
        heading.setAttribute('tabindex','-1')
        heading.focus({preventScroll:true})
        heading.addEventListener('blur',()=>heading.removeAttribute('tabindex'),{once:true})
      })
    })
  }
  const menu=one('#menu')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const compact=matchMedia('(max-width:760px)')
  const two=n=>String(n).padStart(2,'0')
  // A visible play button keeps the native controls usable when the browser
  // has not loaded video metadata yet. Without JS, native controls remain.
  const playButtons=new WeakMap()
  all('.monitor video,.portfolio-video-frame video,.jec-film video,.live-film video').forEach(video=>{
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
    const container=video.closest('figure')||video.closest('.live-film')
    if(!container)return
    let error=one('.video-error',container)
    if(!error){
      error=document.createElement('p')
      error.className='video-error'
      error.hidden=true
      error.setAttribute('role','status')
      error.append('Não foi possível reproduzir. ')
      const link=document.createElement('a')
      link.textContent='Abrir vídeo'
      error.append(link)
      ;(container.matches('.live-film')?frame:container).append(error)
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
    menu.onclick=e=>{
      const open=menu.getAttribute('aria-expanded')!=='true'
      toggle(open)
      if(open&&e.detail===0)one('a',nav).focus({preventScroll:true})
    }
    matchMedia('(max-width:760px)').addEventListener('change',()=>toggle(false))
    document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)})
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}})
    document.addEventListener('focusin',e=>{if(nav.classList.contains('opened')&&!one('.top').contains(e.target))toggle(false)})
  }

  const band=one('.band')
  if(band&&'IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      band.classList.toggle('is-away',!entry.isIntersecting)
    },{rootMargin:'96px 0px'}).observe(band)
  }
  const name=one('.name')
  if(name){
    const word=one('.last',name)
    const size=()=>{
      const width=name.clientWidth
      if(!width||!word.offsetWidth)return
      const px=parseFloat(getComputedStyle(name).fontSize)
      const limit=innerWidth>760?Math.max(innerHeight*.26,width*.29):width*.38
      const sizePx=Math.min(width*.99*px/word.offsetWidth,limit,width*.375)
      if(Math.abs(sizePx-px)>.4)name.style.setProperty('--type',sizePx+'px')
    }
    let scheduled=false,observedWidth=0
    const scheduleSize=()=>{
      if(scheduled)return
      scheduled=true
      requestAnimationFrame(()=>{scheduled=false;size()})
    }
    document.fonts.ready.then(scheduleSize)
    if('ResizeObserver' in window)new ResizeObserver(([entry])=>{
      const width=entry.contentRect.width
      if(Math.abs(width-observedWidth)<.5)return
      observedWidth=width
      scheduleSize()
    }).observe(name.parentElement)
    window.addEventListener('resize',scheduleSize,{passive:true})
  }

  const viewer=one('#viewer')
  if(viewer){
    const figure=one('figure',viewer),large=one('img',figure),caption=one('figcaption',figure)
    const close=one('button',viewer)
    const items=all('.shots img,.city-slide img,.sketches img,.brand-shift img,.fa-cuts .fa-cut')
      .filter(el=>!el.closest('.fa-cut')||el.matches('.fa-cut'))
    const groups=new Map()
    let trigger,sequence=[],current=0
    function arrow(step){
      const button=document.createElement('button')
      button.type='button'
      button.className='gallery-arrow'
      button.setAttribute('aria-label',step===1?'Próxima arte':'Arte anterior')
      button.innerHTML='<svg width="23" height="23" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(step===1?'M4 12h16m-7-7 7 7-7 7':'M20 12H4m7-7-7 7 7 7')+'"/></svg>'
      return button
    }
    const pager=document.createElement('div'),count=document.createElement('span')
    const back=arrow(-1),forward=arrow(1)
    pager.className='gallery-pager'
    pager.append(back,count,forward)
    count.setAttribute('aria-live','polite')
    caption.setAttribute('aria-live','polite')
    figure.append(pager)
    function render(i){
      current=(i+sequence.length)%sequence.length
      const item=sequence[current]
      one('.gallery-copy',figure)?.remove()
      large.hidden=!item.img
      if(item.img){
        large.alt=item.label
        large.src=item.img.dataset.full||item.img.src
      }else{
        const copy=item.art.cloneNode(true)
        copy.classList.add('gallery-copy','gallery-card-'+item.cardIndex)
        figure.prepend(copy)
      }
      caption.textContent=item.label
      pager.hidden=sequence.length<2
      count.textContent=(current+1)+' / '+sequence.length
    }
    function open(group,i,btn){
      trigger=btn;sequence=group
      render(i)
      viewer.showModal()
      document.body.classList.add('locked')
    }
    back.onclick=()=>render(current-1)
    forward.onclick=()=>render(current+1)
    close.onclick=()=>viewer.close()
    viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
    viewer.onclose=()=>{document.body.classList.remove('locked');trigger?.focus({preventScroll:true})}
    viewer.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();render(current+(e.key==='ArrowLeft'?-1:1))
      }
    })
    let start=null
    viewer.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
    viewer.addEventListener('touchcancel',()=>{start=null})
    viewer.addEventListener('touchend',e=>{
      if(!start||!e.changedTouches.length)return
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
      start=null
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)render(current+(dx<0?1:-1))
    },{passive:true})
    const entries=[]
    items.forEach(art=>{
      const img=art.tagName==='IMG'?art:null
      const label=img?img.alt:one('figcaption',art.closest('figure')).textContent
      const holder=art.closest('.city-carousel,.fa-cuts,.fa-lockups,.pj-gallery,.pj-compare,.pj-trio,.pj-set,.live-panel')||
        (art.closest('.pj-mock')?art.closest('.stage-content'):art.closest('.shots,.sketches,.brand-shift'))
      if(!groups.has(holder))groups.set(holder,[])
      const group=groups.get(holder)
      const obj={img,art,label,cardIndex:group.length+1}
      entries.push(obj);group.push(obj)
      const btn=document.createElement('button')
      btn.type='button';btn.className='zoom'
      btn.setAttribute('aria-label','Ampliar imagem — '+label)
      btn.setAttribute('aria-haspopup','dialog')
      art.replaceWith(btn);btn.append(art)
      btn.onclick=()=>{
        const gallery=group.length>1?group:[obj,...entries.filter(other=>other!==obj&&other.img?.src!==img?.src&&!other.art.closest('.cover'))]
        open(gallery,gallery.indexOf(obj),btn)
      }
    })
    for(const [holder,group] of groups){
      if(!holder||group.length<2||holder.matches('.city-carousel,.sketches')||!document.body.classList.contains('detail'))continue
      const bar=document.createElement('div')
      const first=arrow(-1),next=arrow(1),label=document.createElement('button')
      bar.className='gallery-open'
      first.setAttribute('aria-label','Abrir a última arte')
      next.setAttribute('aria-label','Abrir a primeira arte')
      label.type='button';label.textContent='Ver '+group.length+' artes'
      for(const btn of [first,label,next]){
        btn.setAttribute('aria-haspopup','dialog')
        btn.onclick=()=>open(group,btn===first?group.length-1:0,btn)
      }
      bar.append(first,label,next)
      if(holder.matches('.live-panel,.pj-set,.stage-content'))holder.append(bar)
      else holder.after(bar)
    }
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
    const swipe=one('.theo-carousel .city-carousel-viewport')
    if(swipe){
      let start=null,ignoreClick=false
      swipe.addEventListener('touchstart',e=>{
        start=e.touches.length===1?e.touches[0]:null
        ignoreClick=false
      },{passive:true})
      swipe.addEventListener('touchcancel',()=>{start=null})
      swipe.addEventListener('touchend',e=>{
        if(!start||!e.changedTouches.length)return
        const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
        start=null
        if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5){
          ignoreClick=true;go(dx<0?1:-1)
          setTimeout(()=>{ignoreClick=false},350)
        }
      },{passive:true})
      swipe.addEventListener('click',e=>{if(ignoreClick){e.stopPropagation();e.preventDefault()}},true)
    }
    go(0)
  }
  const resume=one('.resume')
  if(resume){
    const wide=matchMedia('(width > 760px)')
    const rows=all('details',resume)
    const strip=one('.resume-tabs',resume)
    let active=Math.max(0,rows.findIndex(r=>'#'+r.id===location.hash))
    const tabs=all('[role="tab"]',strip)
    tabs.forEach((b,i)=>{
      const row=rows[i]
      b.addEventListener('click',()=>choose(i))
      b.addEventListener('keydown',e=>{
        const target={ArrowRight:(i+1)%rows.length,ArrowLeft:(i+rows.length-1)%rows.length,Home:0,End:rows.length-1}[e.key]
        if(target===undefined)return
        e.preventDefault()
        choose(target)
        tabs[target].focus()
      })
      row.addEventListener('toggle',()=>{if(!wide.matches&&row.open)active=i})
    })
    function choose(i){
      active=i
      rows.forEach((row,j)=>{
        const current=i===j,tab=tabs[j],panel=one('.resume-panel',row)
        row.open=current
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
    strip.hidden=false
    resume.classList.add('interactive')
    goToPanel()
  }
  // Os resultados vêm do catálogo compartilhado.
  // Destaques editoriais e vídeos com métricas ficam juntos; os demais seguem por tema.
  const key=btn=>btn.dataset.file.split('/').pop()
  const mainList=one('#videos-com-resultados .playlist')
  const moreList=one('#mais-producoes .playlist')
  if(mainList&&moreList){
    const groupOrder=(row,list)=>list===mainList&&row.hasAttribute('data-featured')?-1:list===moreList&&row.dataset.group==='2'?3:({0:1,1:2})[row.dataset.group]||0
    const groups=new Map([[mainList,[]],[moreList,[]]])
    for(const row of [...mainList.children,...moreList.children]){
      const info=clipReports[key(one('[data-file]',row))]
      const list=(row.hasAttribute('data-featured')||info?.metrics?.length)?mainList:moreList
      if(list===mainList)row.classList.remove('spotlight')
      groups.get(list).push(row)
    }
    for(const [list,rows] of groups){
      rows.sort((a,b)=>groupOrder(a,list)-groupOrder(b,list))
      rows.forEach((row,i)=>{
        if(list.children[i]!==row)list.insertBefore(row,list.children[i]||null)
        if(!row.classList.contains('spotlight'))one('.mono',row).textContent=two(i+1)
      })
      list.closest('.film-group').hidden=!rows.length
    }
  }
  for(const studio of all('#audiovisual .studio')){
    const monitor=one('.monitor',studio),video=one('video',monitor)
    const playlist=one('.playlist',studio),clips=all('[data-file]',playlist)
    if(!clips.length)continue
    const filters=all('[data-filter]',studio),error=one('.video-error',monitor)
    for(const filter of filters){
      const group=filter.dataset.filter
      filter.hidden=group!=='-1'&&!clips.some(btn=>btn.parentElement.dataset.group===group)
    }
    const caption=one('figcaption',monitor),position=one('[data-position]',studio)
    const byFile=new Map(clips.map(btn=>[key(btn),btn]))
    const element=(name,cls,copy)=>{
      const el=document.createElement(name)
      el.className=cls
      if(copy)el.textContent=copy
      return el
    }
    const describe=(btn,title)=>{
      const info=clipReports[key(btn)]
      caption.classList.toggle('clip-report',!!info)
      if(!info){
        caption.textContent=title
        return
      }
      const meta=element('div','clip-meta')
      meta.append(element('strong','clip-title',title),element('span','clip-scope',info.scope))
      const context=element('div','clip-context')
      const brief=element('p','clip-brief',info.context)
      if(info.emphasis&&info.context.endsWith(info.emphasis)){
        brief.textContent=info.context.slice(0,-info.emphasis.length)
        brief.append(element('strong','clip-emphasis',info.emphasis))
      }
      context.append(brief)
      if(info.related){
        const other=byFile.get(info.related)
        const jump=element('button','clip-follow',info.action)
        jump.type='button'
        jump.onclick=()=>{
          select(other,true)
          if(!jump.isConnected)one('.clip-follow',caption)?.focus({preventScroll:true})
        }
        context.append(jump)
      }
      const results=element('div','clip-results')
      const list=element('dl','clip-metrics')
      results.append(element('p','clip-kicker',info.label||'Resultados'),list)
      for(const [value,label,note] of info.metrics){
        const pair=element('div','clip-metric')
        const term=element('dt','clip-label',label)
        const metric=element('dd','clip-value')
        metric.append(element('span','clip-number',value))
        if(note)metric.append(element('span','clip-note',note))
        pair.append(term,metric)
        list.append(pair)
      }
      caption.replaceChildren(meta,context,results)
    }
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
      describe(btn,title)
      one('a',error).href=btn.dataset.file
      position.textContent=two(set.indexOf(btn)+1)+' / '+two(set.length)
      if(scrollList){
        const rel=btn.getBoundingClientRect().top-playlist.getBoundingClientRect().top
        if(rel<0||rel+btn.offsetHeight>playlist.clientHeight)playlist.scrollTop+=rel
      }
      if(play){
        if(innerWidth<=760)monitor.scrollIntoView({block:clipReports[key(btn)]?'start':'nearest',behavior:motion.matches?'instant':'smooth'})
        video.play().catch(err=>{if(current===btn&&err.name!=='AbortError')error.hidden=false})
        if(!motion.matches&&!compact.matches)video.animate([{opacity:.25},{opacity:1}],{duration:250,easing:'ease-out'})
      }
    }
    clips.forEach(c=>{
      c.onclick=()=>select(c,true,false)
    })
    caption.setAttribute('aria-atomic','true')
    const requested=new URLSearchParams(location.search).get('video')
    const target=requested && byFile.get(requested+'.mp4')
    if(target)select(target,false)
    else if(video.getAttribute('src')!==current.dataset.file)select(current,false,false)
    else{
      position.textContent='01 / '+two(clips.length)
      describe(current,one('.clipname',current).textContent)
    }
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
    all('[data-step]',studio).forEach(b=>b.onclick=()=>select(set[(set.indexOf(current)+Number(b.dataset.step)+set.length)%set.length],true))
    video.onerror=()=>error.hidden=false
    video.onplaying=()=>error.hidden=true
    if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)video.pause()}).observe(studio)
  }
  document.addEventListener('play',e=>all('video').forEach(v=>{if(e.target!==v)v.pause()}),true)
  if(!motion.matches&&'IntersectionObserver' in window){
    // Nunca reiniciar a entrada de um elemento que o visitante já está vendo.
    const pending=new Set(all('.featured,.project-pick,.index-row,.section h2,.story .shots,.profile .portrait,.tools')
      .filter(el=>el.getBoundingClientRect().top>innerHeight))
    const show=(el,animate)=>{
      if(!pending.delete(el))return
      observer.unobserve(el)
      el.classList.remove('reveal-pending')
      if(!animate||motion.matches)return
      el.classList.add(el.matches('.tools')?'enter':'reveal-once')
    }
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting,boundingClientRect} of entries){
        if(!isIntersecting)continue
        const animate=boundingClientRect.top>0
        const img=target.matches('.portrait')&&one('img',target)
        if(animate&&img&&img.decode){
          observer.unobserve(target)
          img.decode().then(()=>show(target,true),()=>show(target,false))
        }else show(target,animate)
      }
    },{rootMargin:'0px 0px 16px 0px'})
    pending.forEach(el=>{
      el.classList.add('reveal-pending')
      observer.observe(el)
    })
    document.addEventListener('focusin',e=>{
      const el=e.target.closest('.reveal-pending')
      if(el)show(el,false)
    })
    motion.addEventListener('change',()=>{
      if(motion.matches)pending.forEach(el=>show(el,false))
    })
  }
})()
