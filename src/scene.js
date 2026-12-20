import { OrthographicCamera, WebGLRenderer } from 'three';
import { createStudio } from './models.js';
import { worldWidth as w, worldHeight as h, rasterize } from './software.js';

function mountScene() {
  const root=document.getElementById('dentistry'), stage=document.getElementById('stage');
  const button=document.getElementById('motion'), reset=document.getElementById('recenter');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let canvas=root.querySelector('canvas'), renderer,ctx,frame,depth;
  const {scene,pose}=createStudio();
  const camera=new OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,40);
  camera.position.z=12;camera.updateProjectionMatrix();
  let paused=reduced.matches, shown=true, isDragging=false, theta=0,phi=0;
  let goalX=0,goalY=0,pX=0,pY=0,t=0,last=0,raf=0,force=true,mouseX=0,mouseY=0;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function software(){
    if(renderer){renderer.dispose();renderer=null}
    if(!canvas.getContext('2d')){
      const el=canvas.cloneNode();canvas.replaceWith(el);canvas=el;
    }
    ctx=canvas.getContext('2d',{alpha:true});root.dataset.renderer='cpu';
  }
  try {
    const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl)software();
    else{
      renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setClearColor(0x000000,0);
      root.dataset.renderer='webgl';
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();software();resize()},{once:true});
    }
  } catch {software()}
  function resize(){
    const max=renderer?1680:1180;
    const width=Math.round(clamp(root.clientWidth*clamp(devicePixelRatio||1,1.65,2.25),340,max));
    const height=Math.round(width*h/w);
    if(renderer) renderer.setSize(width,height,false);
    else {canvas.width=width;canvas.height=height;frame=ctx.createImageData(width,height);depth=new Float32Array(width*height)}
    force=true;schedule();
  }
  function schedule(){if(raf===0&&shown&&!document.hidden)raf=requestAnimationFrame(tick)}
  function tick(now){
    raf=0;
    if(!shown||document.hidden)return;
    const delta=now-last;
    if(!force&&delta<(renderer?1000/55:1000/25)-1){schedule();return}
    const dt=last?Math.min(delta/1000,.08):0;
    last=now;
    if(!paused&&!isDragging)t+=dt;
    const targetX=goalX+(!paused?mouseX:0),targetY=goalY+(!paused?mouseY:0);
    const k=reduced.matches||isDragging?1:1-Math.exp(-dt*13);
    theta+=(targetX-theta)*k; phi+=(targetY-phi)*k;
    pose(t,theta,phi);
    if(renderer) renderer.render(scene,camera);
    else {rasterize(scene,canvas.width,canvas.height,frame.data,depth);ctx.putImageData(frame,0,0)}
    root.classList.add('ready');
    force=false;
    if(!paused||Math.abs(theta-targetX)+Math.abs(phi-targetY)>.002)schedule();
  }
  function drawMotion(){
    button.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    button.title=button.getAttribute('aria-label');
    button.dataset.paused=String(paused);
    stage.classList.toggle('still',paused);
    force=true;last=0;schedule();
  }
  button.addEventListener('click',()=>{paused=!paused;drawMotion()});
  reduced.addEventListener('change',e=>{paused=e.matches;drawMotion()});
  function update(){
    reset.hidden=Math.abs(goalX)+Math.abs(goalY)<.025;
    force=true;schedule()
  }
  function restore(){goalX=goalY=mouseX=mouseY=0;update()}
  reset.addEventListener('click',()=>{restore();root.focus({preventScroll:true})});
  root.addEventListener('dblclick',restore);
  root.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    isDragging=true;mouseX=mouseY=0;
    pX=e.clientX;pY=e.clientY;root.setPointerCapture(e.pointerId);
    root.classList.add('dragging');
  });
  root.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    if(!isDragging){
      if(e.pointerType==='mouse'&&!paused){
        const rect=root.getBoundingClientRect();
        mouseX=(e.clientX-rect.left-rect.width/2)/rect.width*.33;
        mouseY=(e.clientY-rect.top-rect.height/2)/rect.height*.17;
      }
      return;
    }
    goalX+=(e.clientX-pX)/root.clientWidth*5.8;
    goalY=clamp(goalY+(e.clientY-pY)/root.clientHeight*3,-.95,1.04);
    pX=e.clientX;pY=e.clientY;update();
  });
  function release(){isDragging=false;root.classList.remove('dragging');schedule()}
  root.addEventListener('pointerup',release);
  root.addEventListener('pointercancel',release);
  root.addEventListener('lostpointercapture',release);
  root.addEventListener('pointerleave',()=>{mouseX=mouseY=0});
  root.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')goalX-=.31;
    else if(e.key==='ArrowRight')goalX+=.31;
    else if(e.key==='ArrowUp')goalY=clamp(goalY-.2,-.95,1.04);
    else if(e.key==='ArrowDown')goalY=clamp(goalY+.2,-.95,1.04);
    else if(e.key==='Home'||e.key==='Escape')restore();
    else if(e.key===' '||e.key==='Enter')button.click();
    else return;
    e.preventDefault();update();
  });
  new ResizeObserver(resize).observe(root);
  new IntersectionObserver(entries=>{shown=entries[0].isIntersecting;last=0;if(shown){force=true;schedule()}}).observe(root);
  document.addEventListener('visibilitychange',()=>{last=0;force=true;schedule()});
  resize();drawMotion();document.getElementById('scene-controls').hidden=false;
}
try {mountScene()} catch(err){console.warn('3D preview unavailable. Displaying the illustrated poster.',err)}
