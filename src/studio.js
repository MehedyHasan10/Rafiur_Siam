// Studio lighting lookup tables. They are shared by the WebGL and Canvas renderers.
// Orthographic projection lets the same normal use the same studio reflection.
import * as T from 'three';
export const SIZE=320;
const clamp=x=>Math.max(0,Math.min(1,x));
const exp=Math.exp, abs=Math.abs, pow=Math.pow;
const glow=(x,y,w,h,p=2)=>exp(-pow(abs(x/w),p)-pow(abs(y/h),p));
const smooth=(a,b,v)=>{let n=clamp((v-a)/(b-a));return n*n*(3-2*n)};
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(colors,t)=>{
  let i=1;while(i<colors.length-1 && colors[i][0]<t)i++;
  const l=colors[i-1],r=colors[i],k=smooth(l[0],r[0],t);
  return [mix(l[1],r[1],k),mix(l[2],r[2],k),mix(l[3],r[3],k)];
};
const chrome=[
  [-1,139,164,197],[-.91,242,250,255],[-.78,114,148,180],[-.63,30,50,79],[-.58,211,229,252],
  [-.4,255,255,255],[-.14,113,144,183],[-.06,29,50,86],[.045,62,92,133],[.09,212,225,248],[.33,255,255,255],[.41,180,210,233],[.6,66,85,118],[.66,235,251,255],[.95,246,249,255],[1,152,188,220]
];
const ice=[[-1,117,164,229],[-.84,175,217,255],[-.5,111,175,250],[-.05,201,233,255],[.2,227,247,255],[.39,255,255,255],[.57,195,223,253],[1,127,185,249]];
function pixel(kind,x,y,z) {
  const rx=2*z*x,ry=2*z*y,rz=2*z*z-1;
  const edge=pow(1-z,3);
  const light=x*-.526+y*.72+z*.452;
  const window=glow(x+.414+.18*(y-.39),y-.39,.22,.124,5);
  const strip=glow(x-.62-(y-.21)*.06,y-.21,.073,.327,5);
  const halo=glow(x+.56,y-.32,.39,.306);
  if(kind==='enamel'){
    const brightness=smooth(-.87,1,light)*.92+.08;
    let a=pow(1-brightness,.908);
    const fill=glow(x-.52,y+.38,.5,.38);
    const mid=glow(x-.18,y+.37,.67,.44);
    let r=251-128*a+24*fill-9*mid, g=254-91*a+26*fill-4*mid,b=255-24*a+11*fill;
    let l=halo*.165+window*.76+strip*.53+glow(x-.75,y+.11,.23,.81)*.22+
      glow(x+.16+y*.36,y-.2,.038,.123,6)*.18 +.5*edge;
    const rim=glow(z-.27,0,.23,1)*.54*clamp(-x-.2*y);
    l=clamp(l+rim);
    return [mix(r,255,l),mix(g,255,l),mix(b,255,l)];
  }
  if(kind==='mirror'){
    const t=x*.63+y*.82;
    const a=glow(t-.35,0,.21,1,4),b=glow(t-.065,0,.044,1,3);
    const c=glow(x+.5,y-.5,.6,.75);
    const u=clamp(.55+t*.47);
    const e=clamp((Math.sqrt(x*x+y*y)-.927)/.074);
    const l=clamp(.41*a+.29*b+.47*c);
    return [mix(137+86*u,255,l)-38*e, mix(182+60*u,255,l)-21*e, mix(234+21*u,255,l)-7*e];
  }
  if(kind==='glass'){
    const sky=glow(x-.27,y+.35,.65,.56);
    const ring=glow(z-.44,0,.17,.8)*clamp(.51+.6*x-.6*y);
    const a=clamp(window*.8+strip*.48+ring*.75+glow(x+.42,y-.45,.18,.15)*.99+edge*.89);
    return [mix(86+83*sky+25*z,255,a),mix(154+59*sky+19*z,255,a),mix(244+8*z,255,a)];
  }
  const axis=(rx*.87+ry*.43+.105*rz);
  const c=ramp(kind==='ice'?ice:chrome,axis);
  if(kind==='blue'||kind==='cobalt'){
    const t=clamp(.4+.48*light+.09*z);
    const spec=clamp(.31*pow(c[0]/255,6)+window*.49+strip*.6+edge*.44);
    if(kind==='blue')return [mix(3+12*t,193,spec),mix(38+75*t,230,spec),mix(131+122*t,255,spec)];
    return [mix(21+19*t,230,spec),mix(73+62*t,240,spec),mix(193+58*t,255,spec)];
  }
  const m=.85+.17*light;
  const k=clamp(window*.38+strip*.24+edge*.69);
  return c.map((v,i)=>mix(v*m,[243,252,255][i],k));
}
let cache=new Map();
export function material(kind){
  if(cache.has(kind))return cache.get(kind);
  const data=new Uint8Array(SIZE*SIZE*4);
  for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){
    let x=2*i/(SIZE-1)-1,y=2*j/(SIZE-1)-1;
    const len=Math.hypot(x,y);
    if(len>1){x/=len;y/=len}
    const z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const rgb=pixel(kind,x,y,z),off=(i+j*SIZE)*4;
    for(let k=0;k<3;k++)data[off+k]=Math.round(clamp(rgb[k]/255)*255);
    data[off+3]=255;
  }
  const cap=new T.DataTexture(data,SIZE,SIZE,T.RGBAFormat);
  cap.magFilter=cap.minFilter=T.LinearFilter;cap.needsUpdate=true;
  const m=new T.ShaderMaterial({
    uniforms:{studio:{value:cap},isMirror:{value:kind==='mirror'}},
    vertexShader:'attribute float tone; varying vec3 vN; varying vec2 vU; varying float shade; void main(){ vN=normalMatrix*normal; vU=uv; shade=tone; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'uniform sampler2D studio; uniform bool isMirror; varying vec3 vN; varying vec2 vU; varying float shade; void main(){vec2 q=isMirror ? vU : normalize(vN).xy*.5+.5; vec3 color=texture2D(studio,q*.997+.0015).rgb; gl_FragColor=vec4(color*vec3(shade,shade*.86+.14,shade*.54+.46),1.);}'
  });
  m.userData={kind,data};
  cache.set(kind,m);return m;
}
