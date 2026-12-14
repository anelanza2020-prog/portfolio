(() => {
 const main = document.querySelector('.pj');
 if (!main) return;
 const find = s => main.querySelector(s), list = s => Array.from(main.querySelectorAll(s));
 const explain = {
   letra:'A haste e a curva da letra P mantêm o vínculo com o nome Projecta.',
   capacete:'A aba e os relevos do capacete remetem ao profissional que está no canteiro.',
   inteiro:'A inicial e o capacete formam um sinal compacto que identifica a Projecta mesmo sem o nome.'
 };
  const demo=find('.pj-demo'), pop=find('#pj-pop'), closeBtn=pop.querySelector('button');
 const parts=list('[data-part]'), zones=list('.pj-demo [data-zone]');
 const notes={
   letra:['Letra P','A haste reta e a curva larga ajudam a reconhecer a inicial até em um avatar pequeno.'],
   capacete:['Capacete','A aba acompanha a curva do P. O espaço entre as formas mantém a letra legível.']
 };
 let openZone=null;
 function choose(part) {
   demo.dataset.step=part;
   parts.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.part===part)));
   find('.pj-insight').textContent=explain[part];
 }
 function closeNote(restore=false) {
   const old=openZone;
   openZone=null;
   pop.hidden=true;
   zones.forEach(z=>z.setAttribute('aria-expanded','false'));
   if(restore && old)old.focus({preventScroll:true});
 }
 function showNote(zone) {
   const same=openZone===zone;
   closeNote();
   if(same){choose('inteiro');return}
   openZone=zone;
   const key=zone.dataset.zone;
   choose(key);
   pop.querySelector('strong').textContent=notes[key][0];
   pop.querySelector('p').textContent=notes[key][1];
   zone.setAttribute('aria-expanded','true');
   pop.hidden=false;
 }
 parts.forEach(btn=>btn.addEventListener('click',()=>{closeNote();choose(btn.dataset.part)}));
 zones.forEach(zone=>{
   zone.addEventListener('click',()=>showNote(zone));
   zone.addEventListener('keydown',e=>{
     if(e.key==='Enter'||e.key===' '){e.preventDefault();showNote(zone)}
   });
 });
 closeBtn.addEventListener('click',()=>{closeNote(true);choose('inteiro')});
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape' && openZone){closeNote(true);choose('inteiro')}
 });
 document.addEventListener('click',e=>{
   if(openZone && !pop.contains(e.target) && !zones.includes(e.target)){closeNote();choose('inteiro')}
 });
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
