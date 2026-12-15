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
 list('[data-explore]').forEach(link=>link.addEventListener('click',event=>{
   if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
   event.preventDefault();
   const row=rowFor(link.dataset.explore);
   activate(row,true);
   row.querySelector('summary').focus({preventScroll:true});
   const block=find('#pj-explore');
   if(block.offsetHeight+100<=window.innerHeight){
     block.scrollIntoView({block:'center',behavior:behavior()});
   }else{
     row.scrollIntoView({block:'center',behavior:behavior()});
   }
 }));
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
 const tabs=list('.pj-tabs button'),sets=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
 function switchTo(id){
   tabs.forEach((btn,i)=>{
     btn.setAttribute('aria-selected',String(i===id));
     btn.tabIndex=i===id?0:-1;
     sets[i].hidden=i!==id;
   });
 }
 tabs.forEach((btn,i)=>{
   sets[i].setAttribute('role','tabpanel');
   sets[i].setAttribute('aria-labelledby',btn.id);
   sets[i].tabIndex=0;
   btn.addEventListener('click',()=>switchTo(i));
   btn.addEventListener('keydown',e=>{
     const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
     if(next===undefined)return;
     e.preventDefault();switchTo(next);tabs[next].focus();
   });
 });
 switchTo(0);find('.pj-tabs').hidden=false;
})();
