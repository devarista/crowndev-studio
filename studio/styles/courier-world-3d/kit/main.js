/* Starter scene with placeholders. Rewrite content() and words() for each topic; keep init and the camera.
   Build once, seek(f) poses everything from f alone. No clocks, no randomness, nothing created in seek. */
import * as S from './scene.js';
import {courier,POSE} from './rig.js';
import {buildCaptions,framesFor,io,lerp} from './timeline.js';
import {item,head,captions,wordmark} from './overlay.js';
const {THREE,C}=S;
const BRAND='THE TECH PROFESSOR';
let cam,ctx,svg,chunks,FRAMES,actor,load;

function content(){
 const scene=S.world();
 S.tile(150,540,(cx,cy)=>S.sphere(cx,cy,.3,50,C.ink));
 S.tile(630,540,(cx,cy)=>S.box(cx-45,cy-45,cx+45,cy+45,{zf:.3,depth:.3,color:C.ink}));
 S.wall(470,815);S.slab(850,1250,1150);
 actor=courier(scene,'GO',1);
 load=new THREE.Group();scene.add(load);S.into(load,0,()=>S.parcel(540,960,80,C.ice));
}
function words(f){return item(f,0,FRAMES,head('Headline goes here'))+(f>FRAMES-36?wordmark(BRAND,1530):'');}

function seek(f){
 const x=lerp(300,780,io(f,20,Math.max(60,FRAMES-60)));
 actor.set({cx:x,cy:1030,f,pose:POSE.carry,floor:1150});
 load.position.set((x-540)/100,(960-885)/100,0);
 S.renderer.render(S.world(),cam);
 ctx.clearRect(0,0,1080,1920);ctx.drawImage(S.renderer.domElement,0,0,1080,1920);
 svg.innerHTML=words(f)+captions(chunks,f);
 return S.renderer.getContext().getError();
}
window.init=async()=>{
 await Promise.all(['700 40px Inter','800 40px Inter'].map(f=>document.fonts.load(f)));await document.fonts.ready;
 const voice=await (await fetch('/voice.json')).json();
 chunks=buildCaptions(voice);FRAMES=framesFor(voice);
 ctx=document.getElementById('v').getContext('2d');svg=document.getElementById('o');
 S.stage();content();
 const c=S.CAM;cam=new THREE.PerspectiveCamera(c.fov,1080/1920,1,200);cam.position.set(c.x,c.y,c.z);cam.updateProjectionMatrix();
 const e=cam.projectionMatrix.elements;e[8]=-e[0]*c.x/c.z;e[9]=-e[5]*c.y/c.z;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 const gl=S.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',frames:FRAMES};
};
window.seek=seek;
window.memory=()=>({...S.renderer.info.memory,heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)});
window.ready=true;
