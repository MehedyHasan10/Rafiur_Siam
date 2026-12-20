// WebGL-free backup for older or GPU-disabled browsers. The same Three.js
// transforms, normals, indexed triangles and lighting feed a small z-buffer.
import { Matrix3 } from 'three';
import { SIZE } from './studio.js';
export const worldWidth = 6.72;
export const worldHeight = 5.98;
export function rasterize(scene,w,h,pixels,depth,ww=worldWidth,hh=worldHeight,ox=0,oy=0){
  pixels.fill(0);depth.fill(-100);
  const nm=new Matrix3();
  scene.traverseVisible(obj=>{
    if(!obj.isMesh)return;
    const geo=obj.geometry,a=geo.attributes;
    const pts=a.position.array,norm=a.normal.array,tone=a.tone.array;
    const count=a.position.count,idx=geo.index?.array,steps=idx?idx.length:count;
    const e=obj.matrixWorld.elements,n=nm.getNormalMatrix(obj.matrixWorld).elements;
    const {kind,data}=obj.material.userData;
    const mirror=kind==='mirror';
    const p=geo.userData.cache??(geo.userData.cache=new Float32Array(count*6));
    const dx=w/ww,dy=h/hh,baseX=w*.5-.5-ox*dx,baseY=h*.5-.5+oy*dy;
    for(let i=0;i<count;i++){
      const j=3*i,k=6*i, x=pts[j],y=pts[j+1],z=pts[j+2],u=norm[j],v=norm[j+1],s=norm[j+2];
      p[k]=baseX+dx*(e[0]*x+e[4]*y+e[8]*z+e[12]);
      p[k+1]=baseY-dy*(e[1]*x+e[5]*y+e[9]*z+e[13]);
      p[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
      p[k+3]=mirror?a.uv.array[2*i]*(SIZE-1):(.5+.5*(n[0]*u+n[3]*v+n[6]*s)/Math.hypot(n[0]*u+n[3]*v+n[6]*s,n[1]*u+n[4]*v+n[7]*s,n[2]*u+n[5]*v+n[8]*s))*(SIZE-1);
      p[k+4]=mirror?a.uv.array[2*i+1]*(SIZE-1):(.5+.5*(n[1]*u+n[4]*v+n[7]*s)/Math.hypot(n[0]*u+n[3]*v+n[6]*s,n[1]*u+n[4]*v+n[7]*s,n[2]*u+n[5]*v+n[8]*s))*(SIZE-1);
      p[k+5]=tone[i];
    }
    for(let k=0;k<steps;k+=3){
      const A=6*(idx?idx[k]:k),B=6*(idx?idx[k+1]:k+1),C=6*(idx?idx[k+2]:k+2);
      const xa=p[A],ya=p[A+1],xb=p[B],yb=p[B+1],xc=p[C],yc=p[C+1];
      const xab=xb-xa,yab=yb-ya,xac=xc-xa,yac=yc-ya;
      const D=xab*yac-xac*yab;
      if(D>=-.00001)continue;
      const minX=Math.max(Math.ceil(Math.min(xa,xb,xc)),0),maxX=Math.min(Math.floor(Math.max(xa,xb,xc)),w-1);
      const minY=Math.max(Math.ceil(Math.min(ya,yb,yc)),0),maxY=Math.min(Math.floor(Math.max(ya,yb,yc)),h-1);
      if(minX>maxX||minY>maxY)continue;
      const db=yac/D,dc=-yab/D;
      for(let y=minY;y<=maxY;y++){
        let b=(minX-xa)*db-(y-ya)*xac/D,c=(minX-xa)*dc+(y-ya)*xab/D;
        for(let x=minX;x<=maxX;x++,b+=db,c+=dc){
          const a=1-b-c;
          if(a<-.00001||b<-.00001||c<-.00001)continue;
          const i=y*w+x,z=a*p[A+2]+b*p[B+2]+c*p[C+2];
          if(depth[i]>z)continue;
          depth[i]=z;
          const tx=(.5+a*p[A+3]+b*p[B+3]+c*p[C+3])|0;
          const ty=(.5+a*p[A+4]+b*p[B+4]+c*p[C+4])|0;
          const s=a*p[A+5]+b*p[B+5]+c*p[C+5],f=(tx+ty*SIZE)*4,j=4*i;
          pixels[j]=data[f]*s;pixels[j+1]=data[f+1]*(s*.86+.14);pixels[j+2]=data[f+2]*(s*.54+.46);pixels[j+3]=255;
        }
      }
    }
  });
}
