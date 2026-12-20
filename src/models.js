import * as T from 'three';
import { material } from './studio.js';
import * as enamel from './molar.js';

function attach(parent,geometry,finish){
  const count=geometry.attributes.position.count;
  if(!geometry.attributes.tone)geometry.setAttribute('tone',new T.BufferAttribute(new Float32Array(count).fill(1),1));
  if(!geometry.attributes.uv)geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2),2));
  const mesh=new T.Mesh(geometry,material(finish));
  parent.add(mesh);return mesh;
}
function unpack(s,type){return new type(Uint8Array.from(atob(s),v=>v.charCodeAt(0)).buffer)}
function tooth(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(unpack(enamel.positions,Int16Array),v=>v/12000),3));
  geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(unpack(enamel.normals,Int8Array),v=>v/127),3));
  geo.setAttribute('tone',new T.BufferAttribute(Float32Array.from(unpack(enamel.occlusion,Uint8Array),v=>v/255),1));
  geo.setIndex(new T.BufferAttribute(unpack(enamel.triangles,Uint16Array),1));
  const group=new T.Group();attach(group,geo,'enamel');return group;
}
function spindle(parent,profile,finish='metal',sides=32){
  const geom=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),sides);
  return attach(parent,geom,finish);
}
function band(parent,low,high,r,finish='metal',bevel=.009){
  const b=Math.min(bevel,r*.45,(high-low)*.28);
  return spindle(parent,[[low,0],[low,r-b],[low+.28*b,r-.25*b],[low+b,r],[high-b,r],[high-.28*b,r-.25*b],[high,r-b],[high,0]],finish);
}
function grip(parent,low,high,r,finish='metal'){
  const n=52, rows=Math.ceil((high-low)*42), profile=[];
  for(let i=0;i<=rows;i++) profile.push([low+(high-low)*i/rows,r]);
  const m=spindle(parent,profile,finish,n);
  const geom=m.geometry,pos=geom.attributes.position,tone=geom.attributes.tone;
  for(let j=0;j<=n;j++)for(let i=0;i<=rows;i++){
    const index=j*(rows+1)+i;
    const knurl=(Math.cos(Math.PI*.5*j+Math.PI*.62*i)+Math.cos(Math.PI*.5*j-Math.PI*.62*i))*.5;
    const k=1+knurl*.015;
    pos.setXYZ(index,pos.getX(index)*k,pos.getY(index),pos.getZ(index)*k);
    tone.setX(index,.9+.1*knurl);
  }
  geom.computeVertexNormals();
}
function toolHandle(group,trim,reach,r) {
  const handle=new T.Group();
  group.add(handle);
  spindle(handle,[[-1.42,0],[-1.418,.045],[-1.404,.08],[-1.377,.097],[-1.324,.101],[-1.26,.101],[-1.24,.094],[.96,.092],[1.045,.087],[1.074,.075],[1.10,.07],[1.16,.07],[1.21,.05],[1.24,.032]],'metal');
  band(handle,-1.306,-1.238,.105,trim);
  grip(handle,-1.22,-.63,.102);
  band(handle,-.625,-.574,.106);
  band(handle,-.571,-.521,.106,trim);
  band(handle,-.51,-.465,.104);
  spindle(handle,[[-.464,.095],[-.44,.101],[-.4,.108],[.3,.108],[.35,.102],[.39,.096]],trim);
  band(handle,.388,.427,.106);
  band(handle,.43,.48,.105,trim);
  band(handle,.483,.525,.105);
  grip(handle,.53,.92,.101);
  band(handle,.917,.975,.104);
  band(handle,.99,1.031,.097,trim);
  for(let i=0;i<4;i++)band(handle,1.071+i*.028,1.084+i*.028,.078,'metal',.004);
  handle.scale.set(r,reach,r);
}
function mirrorTool(){
  const group=new T.Group();
  toolHandle(group,'blue',.978,1);
  const mirror=new T.Group();
  mirror.position.set(-.065,1.83,.035);mirror.rotation.set(-.31,.51,-.067);
  group.add(mirror);
  const rim=spindle(mirror,[[-.114,0],[-.109,.432],[-.097,.54],[-.084,.584],[-.059,.61],[-.028,.621],[.05,.621],[.081,.616],[.095,.603],[.097,.579],[.09,.559],[.067,.553],[.05,.55],[.05,0]],'metal',80);
  rim.rotation.x=Math.PI/2;
  const bezel=attach(mirror,new T.TorusGeometry(.555,.012,8,72),'blue');bezel.position.z=.077;
  const edge=attach(mirror,new T.TorusGeometry(.61,.008,8,72),'ice');edge.position.z=.081;
  const glass=attach(mirror,new T.CircleGeometry(.557,84),'mirror');glass.position.z=.082;
  const axis=new T.Mesh(new T.CylinderGeometry(.052,.034,.25,18),material('metal'));
  axis.geometry.setAttribute('tone',new T.BufferAttribute(new Float32Array(axis.geometry.attributes.position.count).fill(1),1));
  axis.position.y=1.219;group.add(axis);
  return group;
}
function scalerTool(){
  const group=new T.Group();
  toolHandle(group,'cobalt',1.075,1.13);
  spindle(group,[[1.198,.071],[1.29,.044],[1.36,.036],[1.403,.034]]);
  // A curved, smoothly tapered stainless steel working end.
  const pts=[[0,1.36,0],[.005,1.56,0],[.066,1.74,.03],[.077,1.852,.05],[.016,1.948,.07],[-.097,1.997,.1],[-.28,2.014,.125],[-.433,2.056,.14],[-.547,2.116,.14],[-.652,2.23,.14]];
  const spline=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),rings=94,cols=14;
  const path=new T.TubeGeometry(spline,rings,.042,cols,false);
  const attr=path.attributes.position;
  for(let i=0;i<=rings;i++){
    const t=i/rings,p=spline.getPointAt(t);
    const k=(.9-.28*t)*(1-.97*Math.pow(t,6));
    for(let j=0;j<=cols;j++){
      const idx=i*(cols+1)+j;
      attr.setXYZ(idx,p.x+(attr.getX(idx)-p.x)*k,p.y+(attr.getY(idx)-p.y)*k,p.z+(attr.getZ(idx)-p.z)*k);
    }
  }
  path.computeVertexNormals();attach(group,path,'metal');
  return group;
}
function cross(){
  const g=new T.Group(),shape=new T.Shape(),a=.094,b=.272;
  const coords=[[a,b],[-a,b],[-a,a],[-b,a],[-b,-a],[-a,-a],[-a,-b],[a,-b],[a,-a],[b,-a],[b,a],[a,a]];
  const point=(p,k)=>{const x=coords[(p+12)%12],y=coords[(p+k+12)%12];return [x[0]+Math.sign(y[0]-x[0])*.037,x[1]+Math.sign(y[1]-x[1])*.037]};
  shape.moveTo(...point(0,-1));
  for(let i=0;i<12;i++){
    shape.lineTo(...point(i,-1));
    shape.quadraticCurveTo(...coords[i],...point(i,1));
  }
  shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.084,bevelSegments:5,steps:1,curveSegments:4,bevelSize:.031,bevelThickness:.04});
  geo.center();attach(g,geo,'blue');return g;
}
function sphere(r,mat='glass'){
  const g=new T.Group();attach(g,new T.SphereGeometry(r,30,21),mat);return g;
}
export function createStudio(){
  const scene=new T.Scene();
  const items=[tooth(),mirrorTool(),scalerTool(),cross(),cross(),sphere(.123),sphere(.061),sphere(.095),sphere(.157)];
  scene.add(...items);
  const [molar,mirror,scaler,crossA,crossB]=items;
  function pose(t,yaw=0,pitch=0){
    const sin=Math.sin,cos=Math.cos;
    molar.position.set(-.025+.035*sin(.6*t),.10+.105*sin(1.23*t),.23);
    molar.rotation.set(.38+.057*sin(.84*t)+pitch,-.285+.195*sin(.72*t)+yaw,-.195+.055*sin(.96*t),'ZXY');
    mirror.position.set(-2.265,.115+.133*sin(t*.99+1),-.46);
    mirror.rotation.set(.0+.08*cos(t),.18+.16*sin(.73*t)+.41*yaw,-.318+.052*sin(.8*t),'ZXY');
    scaler.position.set(1.95,-.351+.14*sin(1.15*t+3.4),.24);
    scaler.rotation.set(.1+.08*sin(.61*t),-.35+.19*sin(.9*t)+.46*yaw,-.33+.062*sin(.79*t),'ZXY');
    crossA.scale.setScalar(.93);
    crossA.position.set(1.03+.095*cos(.69*t),2.32+.07*sin(1.31*t),-.43);
    crossA.rotation.set(.345,-.46+.44*sin(.97*t),-.31+.24*sin(t*.8));
    crossB.position.set(-1.805+.055*cos(.73*t),-1.64+.102*sin(t*.83),.66);
    crossB.scale.setScalar(.61);
    crossB.rotation.set(.31,.34*cos(t),.42+.16*sin(t*.91));
    items[5].position.set(-2.902+.08*sin(.79*t),.838+.16*sin(.79*t),.25);
    items[6].position.set(-.81+.112*cos(.88*t),2.275+.125*sin(1.13*t),.55);
    items[7].position.set(2.76+.13*cos(1.17*t),-.536+.148*sin(.86*t),.12);
    items[8].position.set(.974+.07*cos(.79*t),-1.78+.12*sin(1.18*t),-.45);
    scene.updateMatrixWorld(true);
  }
  pose(0);return {scene,pose,items};
}
