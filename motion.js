(function(){const d=document.documentElement,mq=matchMedia('(prefers-reduced-motion: reduce)');let a=true;
function ap(){d.classList.toggle('reduce',a===false||mq.matches)}
mq.addEventListener&&mq.addEventListener('change',ap);ap();
if(window.H&&H.get){H.get().then(s=>{a=s.motion;ap()});H.onSet&&H.onSet(s=>{a=s.motion;ap()})}})();
