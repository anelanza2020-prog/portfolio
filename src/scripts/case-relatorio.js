(() => {
 const strip=document.querySelector('.report-tabs')
 const tabs=Array.from(strip.querySelectorAll('button'))
 const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')))
 function select(index){
   tabs.forEach((tab,i)=>{
     tab.setAttribute('aria-selected',String(i===index))
     tab.tabIndex=i===index?0:-1
     panels[i].hidden=i!==index
   })
 }
 const match=()=>panels.findIndex(panel=>'#'+panel.id===location.hash)
 tabs.forEach((tab,i)=>{
   const panel=panels[i]
   panel.setAttribute('role','tabpanel')
   panel.setAttribute('aria-labelledby',tab.id)
   panel.tabIndex=0
   tab.onclick=()=>select(i)
   tab.onkeydown=e=>{
     const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key]
     if(next===undefined)return
     e.preventDefault()
     select(next)
     tabs[next].focus()
   }
 })
 select(Math.max(0,match()))
 strip.hidden=false
 strip.style.removeProperty('display')
 window.addEventListener('hashchange',()=>{
   if(match()<0)return
   select(match())
   document.getElementById('redes-relatorio').scrollIntoView({block:'start'})
 })
})()
