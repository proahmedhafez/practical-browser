(()=>{const h=document.querySelector('h1');if(!h||!window.H)return;
const b=document.createElement('button');b.className='bk';b.type='button';
b.innerHTML='<svg width=20 height=20 viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=2.2 stroke-linecap=round stroke-linejoin=round><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
b.onclick=()=>H.send('leave-page');
const sync=()=>{b.title=document.documentElement.lang==='ar'||getComputedStyle(h).direction==='rtl'?'رجوع':'Back'};sync();setTimeout(sync,200);
h.insertBefore(b,h.firstChild)})();
