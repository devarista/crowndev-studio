/* The look: flat fills with three fixed tones, and ink lines drawn as real strokes in screen space.
   Build once with the Ink class, then mesh(). Nothing here is lit; the tone comes from the direction of the face. */
import * as THREE from 'three';
import {INK} from './theme.js';
import {LETTERS} from './letters.js';
export {THREE};
export const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mul=(a,k)=>a.map(v=>v*k);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

/* shared by every material: set once per layer and frame */
export const newUniforms=()=>({uRes:{value:new THREE.Vector2(1080,1920)},uInk:{value:1},uPPU:{value:1},uView:{value:new THREE.Vector3(1,1,1)}});

const FILL={vertexShader:`attribute vec3 col;varying vec3 vC;void main(){vC=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`};
const LINE={vertexShader:`
 attribute vec3 a,b,n1,n2,col;attribute vec4 prm;
 uniform vec2 uRes;uniform float uInk,uPPU;uniform vec3 uView;
 varying vec3 vC;varying vec4 vS;varying float vGap;
 void main(){
  mat3 R=mat3(modelMatrix);float f1=dot(R*n1,uView),f2=dot(R*n2,uView);
  bool show=prm.z>.5?(f1>.001||f2>.001):((f1>0.)!=(f2>0.));
  float w=prm.x*uInk+prm.y*uPPU;vec3 bias=uView*(w/uPPU*.8+.004);
  vec4 A=projectionMatrix*viewMatrix*vec4((modelMatrix*vec4(a,1.)).xyz+bias,1.),B=projectionMatrix*viewMatrix*vec4((modelMatrix*vec4(b,1.)).xyz+bias,1.);
  vec2 sa=A.xy*uRes*.5,sb=B.xy*uRes*.5,d=sb-sa;float L=length(d);d=L>.001?d/L:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);
  float len=length(b-a),hand=prm.x>0.?1.:0.;
  float al=mix(-w*.5,L+w*.5,position.x),k=position.x*len;
  float thick=1.+hand*.22*sin(k*2.3+prm.w*40.);
  float off=hand*min(1.,L/60.)*.32*uInk*sin(k*1.7+prm.w*70.)*sin(position.x*3.1416);
  vec2 p=sa+d*al+n*(position.y*w*.5*thick+off);
  vC=col;vS=vec4(al,position.y*w*.5,L,w*.5);
  vGap=(hand>0.&&len>1.4&&fract(prm.w*17.)<.16)?(.25+.5*fract(prm.w*91.))*L:-1e6;
  gl_Position=show?vec4(p/(uRes*.5),mix(A.z,B.z,position.x),1.):vec4(2.,2.,2.,1.);
 }`,fragmentShader:`uniform float uInk;varying vec3 vC;varying vec4 vS;varying float vGap;
 void main(){float dx=max(max(-vS.x,vS.x-vS.z),0.);if(dx*dx+vS.y*vS.y>vS.w*vS.w)discard;
  if(abs(vS.x-vGap)<uInk*2.2)discard;gl_FragColor=vec4(vC,1.);}`};
const GLOWS={vertexShader:`attribute vec3 col;attribute vec4 q;attribute vec2 r;uniform vec3 uView;varying vec3 vC;varying vec4 vQ;varying vec2 vR;
 void main(){vC=col;vQ=q;vR=r;gl_Position=projectionMatrix*viewMatrix*vec4((modelMatrix*vec4(position,1.)).xyz+uView*1.3,1.);}`,
 fragmentShader:`varying vec3 vC;varying vec4 vQ;varying vec2 vR;uniform float uOn;
 void main(){float d=length(max(abs(vQ.xy)-vQ.zw,0.))/vR.x;float g=clamp(1.-d,0.,1.);g=g*g*(.55+.45*g);if(vQ.w>.32&&abs(vQ.x)<vQ.z&&abs(vQ.y)<vQ.w)g=.3;gl_FragColor=vec4(vC*g*vR.y*uOn,1.);}`};

const quad=new THREE.PlaneGeometry(1,2,4,1);quad.translate(.5,0,0);
const f32=(arr,n)=>new THREE.InstancedBufferAttribute(new Float32Array(arr),n);

export class Ink{
 constructor(seed=1){this.rnd=rng(seed);this.p=[];this.c=[];this.seg=[];this.gl=[];this.o=[0,0,0];}
 at(o,fn){const old=this.o;this.o=add(old,o);fn(this);this.o=old;return this;}
 tone(col,n){if(typeof col==='string')return hex(col);const [x,y,z]=n.map(v=>v*v),t=hex(col.t),r=hex(col.r),l=hex(col.l);return t.map((_,i)=>n[1]<-.3?l[i]:t[i]*y+r[i]*x+l[i]*z);}
 /* convex solid: verts + faces as index loops, any winding */
 solid(vs,faces,col,{ink=1,color=col.ink||INK,round}={}){
  const V=vs.map(v=>add(v,this.o)),mid=mul(V.reduce((a,b)=>add(a,b),[0,0,0]),1/V.length),edges=new Map();
  faces.forEach((f,fi)=>{let n=[0,0,0];f.forEach((k,i)=>{const p=V[k],q=V[f[(i+1)%f.length]];n=add(n,cross(p,q));});n=norm(n);
   const c0=mul(f.reduce((a,k)=>add(a,V[k]),[0,0,0]),1/f.length);
   if(dot(n,sub(c0,mid))<0){f=[...f].reverse();n=mul(n,-1);}
   const c=this.tone(col,n),sm=round&&round(fi);
   for(let i=1;i<f.length-1;i++)for(const k of[f[0],f[i],f[i+1]]){this.p.push(...V[k]);this.c.push(...(sm?this.tone(col,norm(sm(vs[k]))):c));}
   f.forEach((k,i)=>{const j=f[(i+1)%f.length],id=k<j?k+'_'+j:j+'_'+k,e=edges.get(id);e?e.n2=n:edges.set(id,{a:V[k],b:V[j],n1:n});});});
  if(ink)for(const e of edges.values()){const n2=e.n2||mul(e.n1,-1);this.push(e.a,e.b,e.n1,n2,ink,0,dot(e.n1,n2)<.78?1:0,color);}
  return this;}
 push(a,b,n1,n2,wi,ww,crease,color){this.seg.push([a,b,n1,n2,hex(color),[wi,ww,crease,this.rnd()]]);}
 /* free line on a surface with normal n. ink = hand line, world = painted stroke that grows with the zoom */
 line(a,b,{ink=.7,world=0,color=INK,n=[0,1,0]}={}){this.push(add(a,this.o),add(b,this.o),n,n,ink,world,1,color);return this;}
 path(pts,opt){for(let i=1;i<pts.length;i++)this.line(pts[i-1],pts[i],opt);return this;}
 /* box from a corner and three edge vectors */
 bar(o,U,V,N,col,opt){const v=[];for(let i=0;i<8;i++)v.push(add(add(add(o,U,i&1),V,i>>1&1),N,i>>2&1));
  return this.solid(v,[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]],col,opt);}
 box(x,y,z,w,h,d,col,opt){return this.bar([x,y,z],[w,0,0],[0,h,0],[0,0,d],col,opt);}
 cbox(x,y,z,w,h,d,col,opt){return this.box(x-w/2,y,z-d/2,w,h,d,col,opt);}
 /* convex 2D outline pushed along a vector; map turns an outline point into a 3D point */
 extrude(poly,map,vec,col,opt){const n=poly.length,a=poly.map(map),v=[...a,...a.map(p=>add(p,vec))],id=[...Array(n).keys()];
  return this.solid(v,[id,id.map(i=>i+n),...id.map(i=>[i,(i+1)%n,(i+1)%n+n,i+n])],col,opt);}
 cyl(x,y,z,r,h,col,{n=28,axis='y',r2,...opt}={}){const pt=(q,k,s)=>{const c=Math.cos(q)*k,d=Math.sin(q)*k;return axis==='y'?[x+c,y+s,z+d]:axis==='x'?[x+s,y+c,z+d]:[x+c,y+d,z+s];};
  const q=[...Array(n).keys()],v=[...q.map(i=>pt(i/n*6.28319,r,0)),...q.map(i=>pt(i/n*6.28319,r2??r,h))];
  return this.solid(v,[q,q.map(i=>i+n),...q.map(i=>[i,(i+1)%n,(i+1)%n+n,i+n])],col,{...opt,round:fi=>fi>1&&(p=>axis==='y'?[p[0]-x,(r-(r2??r))/h*r,p[2]-z]:axis==='x'?[0,p[1]-y,p[2]-z]:[p[0]-x,p[1]-y,0])});}
 ball(x,y,z,r,col,{n=24,m=14,sy=1,...opt}={}){const v=[[x,y+r*sy,z],[x,y-r*sy,z]],f=[],at=(i,j)=>2+(j-1)*n+i%n;
  for(let j=1;j<m;j++)for(let i=0;i<n;i++){const p=j/m*Math.PI,q=i/n*2*Math.PI;v.push([x+r*Math.sin(p)*Math.cos(q),y+r*sy*Math.cos(p),z+r*Math.sin(p)*Math.sin(q)]);}
  for(let i=0;i<n;i++){f.push([0,at(i,1),at(i+1,1)],[1,at(i,m-1),at(i+1,m-1)]);for(let j=1;j<m-1;j++)f.push([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]);}
  return this.solid(v,f,col,{...opt,round:()=>p=>[p[0]-x,(p[1]-y)/sy,p[2]-z]});}
 /* soft neon halo behind or around a flat sign: centre, half vectors, spread */
 glow(c,U,V,color,spread=1.4,power=.75){this.gl.push([add(c,this.o),U,V,hex(color),spread,power]);return this;}
 /* a drawing surface: u to the right, v up, n outward */
 face(o,u,v,n){const b=this,P=(x,y,z=0)=>add(add(add(o,u,x),v,y),n,z);return{P,n,
  plate:(x,y,w,h,d,col,opt)=>(b.bar(P(x,y),mul(u,w),mul(v,h),mul(n,d),col,opt)),
  bar3:(x,y,z,w,h,d,col)=>b.bar(P(x,y,z),mul(u,w),mul(v,h),mul(n,d),col,{ink:.6}),
  /* side outline [out,up] pushed along u, for awnings and hoods */
  solid:(poly,x,y,w,col)=>b.extrude(poly,p=>P(x,y+p[1],p[0]+.01),mul(u,w),col),
  line:(x0,y0,x1,y1,opt={},z=.02)=>b.line(P(x0,y0,z),P(x1,y1,z),{n,...opt}),
  disc:(x,y,r,d,col,opt)=>{const q=[...Array(18).keys()].map(i=>[x+r*Math.cos(i/18*6.28319),y+r*Math.sin(i/18*6.28319)]);b.extrude(q,p=>P(p[0],p[1]),mul(n,d),col,opt);},
  glow:(x,y,w,h,color,spread,power,z=0)=>b.glow(P(x+w/2,y+h/2,z),mul(u,w/2),mul(v,h/2),color,spread,power),
  text:(str,x,y,size,{color='#F4F0EB',world=.13,z=.03,down=false}={})=>{const k=size/6;[...str].forEach((ch,i)=>{const ox=down?0:i*size*.95,oy=down?-i*size*1.35:0;
   for(const s of LETTERS[ch]||[])for(let j=1;j<s.length;j++)b.line(P(x+ox+s[j-1][0]*k,y+oy+s[j-1][1]*k,z),P(x+ox+s[j][0]*k,y+oy+s[j][1]*k,z),{ink:0,world:world*size,color,n});});}};}
 right(x,y,z){return this.face([x,y,z],[0,0,-1],[0,1,0],[1,0,0]);}  /* looks to +x; start at the far-left corner (largest z) */
 left(x,y,z){return this.face([x,y,z],[1,0,0],[0,1,0],[0,0,1]);}    /* looks to +z */
 top(x,y,z){return this.face([x,y,z],[1,0,0],[0,0,-1],[0,1,0]);}
 mesh(U,level=0){const g=new THREE.Group(),st={stencilWrite:true,stencilFunc:THREE.EqualStencilFunc,stencilRef:level};
  const put=(geo,mat,order)=>{const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=order;g.add(m);return m;};
  if(this.p.length){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));geo.setAttribute('col',new THREE.Float32BufferAttribute(this.c,3));put(geo,new THREE.ShaderMaterial({...FILL,...st}),0);}
  if(this.seg.length){const geo=new THREE.InstancedBufferGeometry();geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);geo.instanceCount=this.seg.length;
   ['a','b','n1','n2','col','prm'].forEach((k,i)=>geo.setAttribute(k,f32(this.seg.flatMap(s=>s[i]),i===5?4:3)));put(geo,new THREE.ShaderMaterial({...LINE,...st,uniforms:U,side:THREE.DoubleSide}),1);}
  if(this.gl.length){const pos=[],col=[],q=[],r=[];for(const [c,U1,V1,k,sp,pw] of this.gl){const w=Math.hypot(...U1),h=Math.hypot(...V1),u=norm(U1),v=norm(V1);
    for(const [i,j] of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const x=i*(w+sp),y=j*(h+sp);pos.push(...add(add(c,u,x),v,y));col.push(...k);q.push(x,y,w,h);r.push(sp,pw);}}
   const geo=new THREE.BufferGeometry(),A=(n,a,s)=>geo.setAttribute(n,new THREE.Float32BufferAttribute(a,s));A('position',pos,3);A('col',col,3);A('q',q,4);A('r',r,2);
   const on={value:1};put(geo,new THREE.ShaderMaterial({...GLOWS,...st,uniforms:{...U,uOn:on},side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneMinusDstColorFactor,blendDst:THREE.OneFactor}),3);g.userData.glow=on;}
  return g;}
}
/* A hole into the next world: marks the pixels where the next layer may draw. */
export function portal(o,U,V,level){const q=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].flatMap(([i,j])=>add(add(o,U,i),V,j));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q,3));
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.1,.11,.27,1.);}',
  side:THREE.DoubleSide,stencilWrite:true,stencilFunc:THREE.EqualStencilFunc,stencilRef:level,stencilZPass:THREE.IncrementStencilOp}));
 m.frustumCulled=false;m.renderOrder=2;m.userData.centre=add(add(o,U,.5),V,.5);return m;}
