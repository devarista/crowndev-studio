import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export const C={bg:'#0A0F1C',panel:'#182741',border:'#2E4A6B',ink:'#E8F6FA',muted:'#9FC6D4',ice:'#67E8F9',amber:'#FBBF24',deep:'#F59E0B'};
let DY=0;
const P=(px,py,z=0)=>new THREE.Vector3((px-540)/100,(960-(py+DY))/100,z);
const CAM={x:-7,y:13,z:54.44,fov:20};

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(devicePixelRatio);renderer.setSize(1080,1920,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;
renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.05;
renderer.localClippingEnabled=true;renderer.setClearColor(0x000000,0);
const env=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),0.04).texture;

function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}

let scene,T; /* T = group the builders add to */
function mat(color,o={}){const m=new THREE.MeshPhysicalMaterial({color,roughness:o.rough??0.52,metalness:0,clearcoat:o.coat??0.25,clearcoatRoughness:0.4,
  emissive:o.emissive??'#000000',emissiveIntensity:o.ei??1,envMapIntensity:0.35,transparent:o.opacity!==undefined,opacity:o.opacity??1});
 if(o.rim){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
  `float fr=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);
   float side=smoothstep(-0.2,0.7,normal.x*0.8+normal.y*0.6);
   outgoingLight+=vec3(0.45,0.85,1.0)*fr*side*${o.rim.toFixed(2)};
   #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'rim'+o.rim;}
 return m;}
function add(mesh,pos,parent){mesh.position.copy(pos);mesh.castShadow=true;mesh.receiveShadow=true;(parent||T).add(mesh);return mesh;}
/* box in design px; front face at z=zf, body extends back */
function box(x0,y0,x1,y1,o={}){const w=(x1-x0)/100,h=(y1-y0)/100,d=o.depth??1.2,zf=o.zf??0;
 const r=Math.min((o.r??18)/100,w/2-.001,h/2-.001,d/2-.001);
 return add(new THREE.Mesh(new RoundedBoxGeometry(w,h,d,5,r),o.m??mat(o.color??C.panel,o)),P((x0+x1)/2,(y0+y1)/2,zf-d/2),o.parent);}
function sphere(px,py,z,r,color,o={},parent){return add(new THREE.Mesh(new THREE.SphereGeometry(r/100,32,24),mat(color,o)),P(px,py,z),parent);}
function tube(a,b,r,color,o={},parent){const d=b.clone().sub(a);const m=new THREE.Mesh(new THREE.CapsuleGeometry(r/100,d.length(),8,20),mat(color,o));
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());return add(m,a.clone().add(b).multiplyScalar(.5),parent);}
function ring(x0,y0,x1,y1,rad,width,color,z,o={}){const sh=(s,a,b,c,d,r)=>{s.moveTo(a+r,b);s.lineTo(c-r,b);s.quadraticCurveTo(c,b,c,b+r);s.lineTo(c,d-r);s.quadraticCurveTo(c,d,c-r,d);s.lineTo(a+r,d);s.quadraticCurveTo(a,d,a,d-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);return s;};
 const a=P(x0,y1),c=P(x1,y0),w=width/100;const s=sh(new THREE.Shape(),a.x,a.y,c.x,c.y,rad/100);s.holes.push(sh(new THREE.Path(),a.x+w,a.y+w,c.x-w,c.y-w,Math.max(.01,(rad-width)/100)));
 const g=new THREE.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelSize:.012,bevelThickness:.02,bevelSegments:2});
 const m=add(new THREE.Mesh(g,mat(color,o)),new THREE.Vector3(0,0,z));return m;}
function label(px,py,w,h,z,draw,parent){const t=canvasTex(w*4,h*4,(g,W,H)=>{g.scale(4,4);draw(g,w,h)});
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w/100,h/100),new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}));m.position.copy(P(px,py,z));(parent||T).add(m);return m;}
const word=(txt,color,size,weight=800)=>(g,w,h)=>{g.font=`${weight} ${size}px Inter`;g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+size*.04);};
function radial(px,py,z,w,h,color,op,blend){const t=canvasTex(256,256,(g)=>{const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,color);r.addColorStop(.45,color+'66');r.addColorStop(1,color+'00');g.fillStyle=r;g.fillRect(0,0,256,256)});
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w/100,h/100),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:op,depthWrite:false,blending:blend?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:false}));m.position.copy(P(px,py,z));T.add(m);return m;}
function contact(px,py,w,z=0.05){const m=radial(px,py,z,w,34,'#000000',.6);return m;}

const backdrop={};
function stage(){scene=new THREE.Scene();T=scene;scene.environment=env;
 scene.background=canvasTex(540,960,(g,w,h)=>{const r=g.createRadialGradient(w*.3,h*.22,0,w*.45,h*.42,h*.72);r.addColorStop(0,'#17284a');r.addColorStop(.5,'#0d1528');r.addColorStop(1,'#060a14');g.fillStyle=r;g.fillRect(0,0,w,h);});
 const grid=new THREE.Group();const gm=new THREE.MeshBasicMaterial({color:'#20355a',transparent:true,opacity:.3,toneMapped:false});
 for(let i=-14;i<=14;i++){const v=new THREE.Mesh(new THREE.PlaneGeometry(.025,60),gm);v.position.set(i*1.5,0,-6);grid.add(v);const hz=new THREE.Mesh(new THREE.PlaneGeometry(60,.025),gm);hz.position.set(0,i*1.5,-6);grid.add(hz);}scene.add(grid);backdrop.grid=grid;
 const catcher=new THREE.Mesh(new THREE.PlaneGeometry(60,80),new THREE.ShadowMaterial({opacity:.26}));catcher.position.z=-4;catcher.receiveShadow=true;scene.add(catcher);
 const hemi=new THREE.HemisphereLight('#b9d8ea','#0a0f1c',.75);scene.add(hemi);
 const key=new THREE.DirectionalLight('#ffffff',2.3);key.position.set(-9,13,17);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-12,right:12,top:14,bottom:-14,near:1,far:60});key.shadow.radius=9;key.shadow.blurSamples=16;key.shadow.bias=-.0004;scene.add(key);
 const fill=new THREE.DirectionalLight('#9fd8ea',.55);fill.position.set(12,1,9);scene.add(fill);
 const rim=new THREE.DirectionalLight('#67E8F9',1.8);rim.position.set(8,9,-5);scene.add(rim);backdrop.lights=[hemi,key,fill,rim].map(l=>[l,l.intensity]);}

/* ---------- props (topic-free: every word and icon is passed in) ---------- */
/* base slab: recessed face plus an optional floor ledge the couriers stand on */
function slab(y0,y1,floor){box(64,y0,1016,y1,{zf:-1.3,depth:2.4,r:26,m:mat('#14233f',{rough:.7,coat:.1})});
 box(92,y0+10,988,y0+16,{depth:.1,zf:-1.26,r:2,m:mat('#4f7aa6',{emissive:'#2E4A6B',ei:.8})});
 if(floor){box(84,floor,996,floor+26,{zf:.15,depth:1.6,r:9,m:mat('#2f4d77',{rough:.55})});}
 radial(540,y1+40,-.2,1100,90,'#000000',.55);}
/* divider between two things */
function wall(y0,y1){box(515,y0,565,y1,{depth:1.6,r:12,m:mat('#3b5c82')});box(519,y0+8,561,y0+16,{depth:.1,zf:.04,r:3,color:C.muted});}
/* framed 300x240 block; draw(cx,cy) adds the icon for this topic */
function tile(x0,y0,draw){box(x0,y0,x0+300,y0+240,{depth:1.8,r:30,m:mat('#2a426a',{rough:.45})});
 ring(x0+5,y0+5,x0+295,y0+235,27,6,'#7fb0cc',.01,{emissive:'#2E4A6B',ei:.9});if(draw)draw(x0+150,y0+120);}
/* carried block with an optional short mark on it */
function parcel(cx,cy,size,color,txt){const h=size/2;box(cx-h,cy-h,cx+h,cy+h,{zf:.35,depth:.8,r:12,m:mat(color,{rough:.35,coat:.7,emissive:color===C.ice?'#14505a':'#000000'})});
 box(cx-h+2,cy-5,cx+h-2,cy+5,{zf:.37,depth:.06,r:2,color:'#2b97ab'});
 if(txt){box(cx-size*.28,cy-size*.3,cx+size*.28,cy+size*.3,{zf:.42,depth:.1,r:8,color:'#0f1a30'});label(cx,cy,size*.56,size*.6,.45,word(txt,C.ink,size*.48));}}
function strike(a,b,z){tube(P(a[0],a[1],z),P(b[0],b[1],z),8,C.amber,{emissive:'#7a4d00',ei:.9});}
/* light name plate, e.g. a file, service or command name */
function plate(cx,cy,name,op){box(cx-112,cy-40,cx+112,cy+40,{zf:.55,depth:.2,r:10,m:mat('#d9edf4',{opacity:op})});label(cx,cy,220,76,.57,(c,w,h)=>{c.globalAlpha=op??1;word(name,'#0A0F1C',44,700)(c,w,h)});}
function route(x0,x1,y){box(x0,y-12,x1,y+14,{zf:.3,depth:.5,r:10,m:mat('#3b5c82')});for(let x=x0+24;x<x1-40;x+=62)box(x,y-3,x+32,y+4,{zf:.33,depth:.05,r:2,color:C.muted});}
/* warning sign on two posts */
function barrier(txt){for(const x of[398,774]){box(x-18,880,x+18,1135,{zf:.55,depth:.55,r:10,color:'#4f7aa6'});box(x-42,1118,x+42,1146,{zf:.75,depth:1,r:10,color:'#24395c'});sphere(x,874,.28,22,C.amber,{emissive:'#7a4d00'});}
 box(404,912,768,1096,{zf:.48,depth:.35,r:16,m:mat('#15233d')});ring(404,912,768,1096,16,10,C.amber,.49,{emissive:'#6b4300'});
 if(txt)label(586,1004,340,120,.66,word(txt,C.amber,64));}
function card(y0,y1){box(140,y0,940,y1,{zf:-.55,depth:.9,r:36,m:mat('#1a2b49',{rough:.6})});ring(146,y0+6,934,y1-6,32,5,'#4f7aa6',-.54);}
function pips(n,y){[0,1,2].forEach(i=>{const on=i===n-1;box(540-70+i*56-(on?6:0),y-9,540-70+i*56+28+(on?6:0),y+9,{zf:-.4,depth:.2,r:9,m:mat(on?C.ice:'#3b5c82')})});}
function toggle(cx,cy,on,s=1){box(cx-105*s,cy-55*s,cx+105*s,cy+55*s,{zf:0,depth:.6,r:55*s,m:mat(on?'#2b97ab':'#0b1223')});ring(cx-105*s,cy-55*s,cx+105*s,cy+55*s,54*s,7,on?C.ice:'#7fb0cc',.02);
 return sphere(cx+(on?50:-50)*s,cy,.12,45*s,on?C.ink:C.muted,{rough:.25,coat:1});}


export {THREE,RoundedBoxGeometry,renderer,env,backdrop,stage,mat,add,box,sphere,tube,ring,label,word,radial,contact,P,CAM,slab,wall,tile,parcel,strike,plate,route,barrier,card,pips,toggle,canvasTex};
export const world=()=>scene;
export function into(g,dy,fn){const t=T,d=DY;T=g;DY=dy;const r=fn();T=t;DY=d;return r;}
