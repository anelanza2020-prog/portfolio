(() => {
  'use strict'
  const one = selector => document.querySelector(selector)
  const byId = id => document.getElementById('cm-' + id)
  const phone = byId('phone'), name = byId('name'), frame = byId('open')
  const poster = byId('screen'), count = byId('count'), layer = byId('layer')
  const pages = [...document.querySelectorAll('.cm-grid img')]
  const viewer = one('#viewer')
  if (!pages.length || !frame) return
  ;[frame, phone, name, ...document.querySelectorAll('[data-turn]')].forEach(control => { control.disabled = false })
  let current = 0
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let gesture = null, preventTap = false, phoneZoom = false
  let personalized = false
  const large = viewer?.querySelector('figure img')
  const enlarged = document.createElement('div')
  if (large) {
    enlarged.className = 'cm-lightbox'
    large.replaceWith(enlarged)
    enlarged.append(large, layer.firstElementChild.cloneNode(true))
    const overlay = enlarged.querySelector('.cm-field')
    const syncViewer = () => {
      overlay.hidden = large.src !== pages[6].src || !(personalized || phoneZoom)
    }
    syncViewer()
    new MutationObserver(syncViewer).observe(large,{attributes:true,attributeFilter:['src']})
    viewer.addEventListener('close', () => {
      if (phoneZoom) frame.focus({preventScroll:true})
      phoneZoom = false
    })
  }
  const turn = index => {
    current = (index + pages.length) % pages.length
    poster.src = pages[current].src
    layer.hidden = current !== 6
    count.textContent = String(current + 1).padStart(2,'0') + ' / ' + String(pages.length).padStart(2,'0')
    if (!reduce.matches) poster.animate?.([{opacity:.6},{opacity:1}],{duration:200,easing:'ease-out'})
  }
  document.querySelectorAll('[data-turn]').forEach(button => {
    button.addEventListener('click',() => turn(current + Number(button.dataset.turn)))
  })
  one('.cm-phone').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return
    event.preventDefault()
    turn(current + (event.key === 'ArrowRight' ? 1 : -1))
  })
  frame.addEventListener('pointerdown', event => {
    preventTap = false
    gesture = event.isPrimary ? [event.clientX,event.clientY] : null
  })
  frame.addEventListener('pointercancel',() => { gesture = null })
  frame.addEventListener('pointerup',event => {
    if (!gesture) return
    const dx=event.clientX-gesture[0], dy=event.clientY-gesture[1]
    gesture=null
    if (Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.4) {
      preventTap = true
      turn(current + (dx<0 ? 1 : -1))
    }
  })
  frame.addEventListener('click',event => {
    if (preventTap && event.detail) {preventTap=false;return}
    const zoom = pages[current].closest('.zoom')
    if (zoom) {phoneZoom=true;zoom.click()}
  })
  const updateText = (selector,value) => {
    for (const node of document.querySelectorAll(selector)) {
      node.textContent = value
      node.style.fontSize = '4cqi'
      if (node.clientWidth && node.scrollWidth > node.clientWidth) {
        node.style.fontSize = (3.95 * node.clientWidth / node.scrollWidth) + 'cqi'
      }
    }
  }
  const update = () => {
    const displayName = name.value.trim().replace(/\s+/g,' ')
    const displayPhone = phone.value.trim()
    personalized = Boolean(displayName || displayPhone)
    updateText('[data-cm-original-name]',displayName || 'Seu nome')
    updateText('[data-cm-original-phone]',displayPhone || 'Seu telefone')
    updateText('[data-cm-name]',displayName || 'Marina Silva')
    updateText('[data-cm-phone]',displayPhone || '(47) 90000-0000')
    const detail = byId('detail')
    if (detail.dataset.filled !== String(personalized)){
      detail.dataset.filled = String(personalized)
      detail.textContent = personalized ? 'Contato personalizado' : 'Contato de exemplo'
    }
    // A mesma proporção tipográfica se aplica às áreas de contato ocultas.
    for (const attr of ['name','phone']) {
      const visible=one('.cm-final-page [data-cm-'+attr+']')
      document.querySelectorAll('[data-cm-'+attr+']').forEach(node=>{node.style.fontSize=visible.style.fontSize})
    }
  }
  phone.addEventListener('input', () => {
    const old = phone.value
    const caret = phone.selectionStart ?? old.length
    const digits = old.replace(/\D/g,'').slice(0,11)
    const split = digits.length > 10 ? 7 : 6
    const formatted = (digits ? '(' + digits.slice(0,2) : '') +
      (digits.length>2 ? ') '+digits.slice(2,split) : '') +
      (digits.length>split ? '-' +digits.slice(split) : '')
    phone.value = formatted
    if(caret < old.length){
      const n = old.slice(0,caret).replace(/\D/g,'').length
      let pos=0
      while(pos<formatted.length && formatted.slice(0,pos).replace(/\D/g,'').length<n) pos++
      phone.setSelectionRange(pos,pos)
    }
    update()
  })
  name.addEventListener('input',update)
  one('.cm-link').addEventListener('click',event => {
    if(event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    turn(6)
    frame.focus({preventScroll:true})
    frame.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'})
  })
  update()
  document.fonts?.ready.then(update)
  window.addEventListener('pageshow',update)
})()
