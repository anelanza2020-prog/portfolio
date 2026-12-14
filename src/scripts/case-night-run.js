
(() => {
 const course = document.querySelector('.run-course');
 if (!course) return;
 const track = course.querySelector('.run-track');
 const stops = Array.from(course.querySelectorAll('[role="tab"]'));
 const sections = stops.map(stop => document.getElementById(stop.getAttribute('aria-controls')));
 if (!track || !stops.length || sections.some(section => !section)) return;
 function select(index) {
   stops.forEach((stop, i) => {
     const active = i === index;
     stop.setAttribute('aria-selected', String(active));
     stop.tabIndex = active ? 0 : -1;
     sections[i].hidden = !active;
   });
   track.style.setProperty('--progress', index === stops.length - 1 ? 1 : (index + .5) / stops.length);
   course.dataset.active = String(index);
 }
 stops.forEach((stop, i) => {
   const panel = sections[i];
   panel.setAttribute('role','tabpanel');
   panel.setAttribute('aria-labelledby',stop.id);
   panel.tabIndex = 0;
   stop.addEventListener('click', () => select(i));
   stop.addEventListener('keydown', e => {
     const next = {ArrowLeft:(i+stops.length-1)%stops.length,ArrowRight:(i+1)%stops.length,Home:0,End:stops.length-1}[e.key];
     if (next === undefined) return;
     e.preventDefault();
     select(next);
     stops[next].focus({preventScroll:true});
   });
 });
 select(0);
 track.hidden = false;
})();
