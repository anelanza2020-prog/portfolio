(() => {
 const main = document.querySelector('.pj');
 if (!main) return;
 const find = s => main.querySelector(s), list = s => Array.from(main.querySelectorAll(s));
 const demo=find('.pj-demo');
 const rows=list('.pj-parts details[data-part]');
 const zones=list('.pj-zone');
 const rowFor=key=>rows.find(row=>row.dataset.part===key);
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const behavior=()=>motion.matches?'instant':'smooth';
 function syncDiagram(){
   const current=rows.find(row=>row.open);
   demo.dataset.step=current?current.dataset.part:'inteiro';
   zones.forEach(zone=>zone.setAttribute('aria-expanded',String(zone.dataset.zone===demo.dataset.step)));
 }
 function activate(row,open){
   rows.forEach(other=>{other.open=other===row && open});
   syncDiagram();
 }
 function keepInView(row){
   requestAnimationFrame(()=>{
     if(!row.open)return;
     const rect=row.getBoundingClientRect();
     const edge=window.innerHeight-20;
     if(rect.bottom>edge && rect.top>100){
       window.scrollBy({top:Math.min(rect.bottom-edge,rect.top-100),behavior:behavior()});
     }
   });
 }
 rows.forEach(row=>{
   row.addEventListener('toggle',()=>{
     if(row.open)rows.forEach(other=>{if(row!==other)other.open=false});
     syncDiagram();
   });
   row.querySelector('summary').addEventListener('click',event=>{
     event.preventDefault();
     activate(row,!row.open);
     keepInView(row);
   });
 });
 zones.forEach(zone=>{
   const select=()=>{
     const row=rowFor(zone.dataset.zone);
     activate(row,!row.open);
     keepInView(row);
   };
   zone.addEventListener('click',select);
   zone.addEventListener('keydown',event=>{
     if(event.key==='Enter'||event.key===' '){
       event.preventDefault();
       if(!event.repeat)select();
     }
   });
 });
 find('#pj-explore').addEventListener('keydown',event=>{
   if(event.key==='Escape')activate(null,false);
 });
 syncDiagram();
 list('[data-hex]').forEach(btn=>btn.addEventListener('click',async()=>{
   const hex=btn.dataset.hex;
   const feed=find('.pj-feedback');
   try {await navigator.clipboard.writeText(hex);feed.textContent=hex+' copiado.'}
   catch {
     const input=document.createElement('input');
     input.value=hex;input.readOnly=true;input.setAttribute('aria-label','Código da cor selecionada');
     input.size=9;feed.replaceChildren(input);input.focus();input.select();
     try{if(document.execCommand('copy')){btn.focus({preventScroll:true});feed.textContent=hex+' copiado.';return}}catch{}
     feed.append(' Selecione e copie o código.');
   }
 }));
 // Cada coleção controla apenas seus próprios painéis.
 function initCollection(bar){
   const tabs=Array.from(bar.querySelectorAll('[role="tab"]'));
   const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
   if(!tabs.length||panels.some(panel=>!panel))return;
   function select(index,focus=false){
     const target=tabs[index];
     const before=bar.getBoundingClientRect().top;
     tabs.forEach((tab,i)=>{
       tab.setAttribute('aria-selected',String(i===index));
       tab.tabIndex=i===index?0:-1;
       panels[i].hidden=i!==index;
     });
     if(focus)target.focus({preventScroll:true});
     if(focus&&before<document.querySelector('header.top').getBoundingClientRect().bottom){
       bar.scrollIntoView({block:'start',behavior:behavior()});
     }
   }
   tabs.forEach((tab,i)=>{
     const panel=panels[i];
     panel.setAttribute('role','tabpanel');
     panel.setAttribute('aria-labelledby',tab.id);
     panel.tabIndex=0;
     tab.addEventListener('click',()=>select(i));
     tab.addEventListener('keydown',event=>{
       const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
       if(next===undefined)return;
       event.preventDefault();
       select(next,true);
     });
   });
   const linked=()=>panels.findIndex((p,i)=>location.hash==='#'+p.id||location.hash==='#'+tabs[i].id);
   bar.hidden=false;
   select(Math.max(0,linked()));
   window.addEventListener('hashchange',()=>{
     const index=linked();
     if(index<0)return;
     select(index);
     bar.scrollIntoView({block:'start',behavior:behavior()});
   });
   for(const link of list('[data-pj-target]')){
     const index=panels.findIndex(panel=>panel.id===link.dataset.pjTarget);
     if(index<0)continue;
     link.disabled=false;
     link.addEventListener('click',()=>select(index,true));
   }
 }
 list('.pj-tabs').forEach(initCollection);
 const launchThumb=find('[data-preview-launch]');
 if(launchThumb){
   launchThumb.disabled=false;
   launchThumb.addEventListener('click',()=>{
     const launchPost=find('.pj-ig-post .zoom');
     if(!launchPost)return;
     launchPost.click();
     const viewer=document.querySelector('#viewer');
     if(viewer?.open)viewer.addEventListener('close',()=>launchThumb.focus({preventScroll:true}),{once:true});
   });
 }
})();
