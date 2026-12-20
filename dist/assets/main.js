(()=>{
  const header=document.getElementById('topbar');
  const menu=document.getElementById('menu-toggle');
  const nav=document.getElementById('main-nav');
  const links=[...nav.querySelectorAll('a')];
  const sections=links.map(a=>document.querySelector(a.hash));
  const mobile=matchMedia('(max-width:930px)');
  function menuState(open){
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  }
  menu.addEventListener('click',()=>menuState(!header.classList.contains('open')));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))menuState(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){menuState(false);menu.focus()}});
  document.addEventListener('focusin',e=>{if(!header.contains(e.target))menuState(false)});
  mobile.addEventListener('change',()=>menuState(false));
  let frame;
  function track(){
    frame=null;
    header.classList.toggle('scrolled',window.scrollY>24);
    let active=0;
    sections.forEach((el,i)=>{if(el.getBoundingClientRect().top<=window.innerHeight*.35)active=i});
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)active=sections.length-1;
    links.forEach((link,i)=>{if(i===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')});
  }
  function queue(){if(frame==null)frame=requestAnimationFrame(track)}
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  window.addEventListener('pageshow',queue);
  track();
  const feedback=document.getElementById('feedback');
  let timer;
  document.querySelectorAll('.copy').forEach(button=>{
    const icon=button.querySelector('use');
    button.addEventListener('click',async()=>{
      const value=button.dataset.copy;
      let ok=false;
      try {await navigator.clipboard.writeText(value);ok=true}
      catch {
        const f=document.createElement('textarea');
        f.value=value;f.style.cssText='position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(f);f.select();
        try {ok=document.execCommand('copy')} catch {}
        f.remove();button.focus({preventScroll:true});
      }
      clearTimeout(timer);
      document.querySelectorAll('.copy use').forEach(el=>el.setAttribute('href','#copy'));
      if(ok){icon.setAttribute('href','#tick');feedback.textContent=value.includes('@')?'Email address copied':'Phone number copied'}
      else {const r=document.createRange();r.selectNodeContents(button.parentElement.querySelector('.contact-link span').lastChild);const s=getSelection();s.removeAllRanges();s.addRange(r);feedback.textContent='Text selected. Use Copy to save it.'}
      timer=setTimeout(()=>{icon.setAttribute('href','#copy');feedback.textContent=''},2200);
    });
  });
  const skills=document.querySelectorAll('details[name="care"]');
  skills.forEach(item=>item.addEventListener('toggle',()=>{
    if(item.open){for(const other of skills)if(other!==item)other.open=false}
  }));
  document.getElementById('year').textContent=Math.max(2026,new Date().getFullYear());
})();
