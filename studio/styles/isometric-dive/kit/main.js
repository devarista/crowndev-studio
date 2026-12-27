/* Draws frame f from its number alone. Worlds are nested by stencil: a portal in one world opens into the next.
   Fast moves are drawn several times inside one frame and averaged, which gives real motion blur. */
import {THREE,newUniforms} from './look/ink.js';
import {BACK} from './look/theme.js';
import {aim,behind} from './look/camera.js';
import {city} from './topic/city.js';
import {room,board,hall} from './topic/rooms.js';
import {FRAMES,FULL,A,B,M,views,yawAt,openAt} from './topic/shots.js';
import {captions} from './look/captions.js';
let R,ctx,W,cam,voice=null,frames=FRAMES,now=0;const SS=2,SHUTTER=.4;
const layer=(U,world,view,opt)=>{const s=new THREE.Scene();s.add(world.group);return{U,world,s};};
function draw(L,view,opt){const v=aim(cam,view,opt);L.U.uView.value.copy(v.view);L.U.uPPU.value=v.z;L.U.uInk.value=L.ink*Math.pow(v.z/L.ref,.4);R.render(L.s,cam);return v;}
function paint(f){
 const v=views(f),yaw=yawAt(f),open=openAt(f,v.city.z);R.clear();
 W.city.world.pose(f/FRAMES,open);const c=draw(W.city,v.city,{yaw});
 const useA=f<290,key=useA?'A':'B';
 if(open[key]>.001){R.clearDepth();const [px,py]=c.toScreen(useA?A:B),in1=useA?W.room:W.hall;in1.world.pose(f);
  const view=behind(useA?v.room:v.hall,v.city.z,FULL[key]),r=draw(in1,view,{yaw,px,py});
  if(useA){R.clearDepth();const [mx,my]=r.toScreen(M);W.board.world.pose(f);draw(W.board,behind(v.board,view.z,FULL.M,.62),{yaw,px:mx,py:my});}}
}
const speed=f=>{const a=views(f-.25),b=views(f+.25);let s=0;for(const k in a){const d=Math.abs(Math.log(b[k].z/a[k].z));if(k==='city'||(k==='room'&&f>78&&f<290)||(k==='hall'&&f>=320))s=Math.max(s,d);}return s;};
window.init=async()=>{
 voice=await fetch('/voice.json').then(r=>r.ok?r.json():null).catch(()=>null);if(voice&&!voice.words?.length)voice=null;
 await Promise.all(['700 40px Inter','800 40px Inter'].map(f=>document.fonts.load(f)));
 ctx=document.getElementById('v').getContext('2d');
 R=new THREE.WebGLRenderer({antialias:false,stencil:true,alpha:false,preserveDrawingBuffer:true});R.setPixelRatio(SS*devicePixelRatio);R.setSize(1080,1920,false);R.autoClear=false;R.setClearColor(new THREE.Color().setHex(parseInt(BACK.slice(1),16),THREE.LinearSRGBColorSpace),1);
 R.outputColorSpace=THREE.LinearSRGBColorSpace;cam=new THREE.OrthographicCamera();
 const make=(fn,ink,ref)=>{const U=newUniforms();return{...layer(U,fn(U)),ink,ref};};
 W={city:make(city,1.7,30),room:make(room,3.4,95),board:make(board,3.2,70),hall:make(hall,3.2,85)};
 const gl=R.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return{gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown',frames};
};
window.seek=f=>{/* px travelled at the frame edge while the shutter is open */const n=Math.min(16,Math.max(1,Math.ceil(speed(f)*2*960*SHUTTER/2.4))),ss=n>4?1:SS;
 if(ss!==now){now=ss;R.setPixelRatio(ss*devicePixelRatio);R.setSize(1080,1920,false);}ctx.imageSmoothingQuality='high';
 for(let i=0;i<n;i++){paint(f+(n===1?0:((i+.5)/n-.5)*SHUTTER));ctx.globalAlpha=1/(i+1);ctx.drawImage(R.domElement,0,0,1080,1920);}
 ctx.globalAlpha=1;document.getElementById('o').innerHTML=voice?captions(voice,f):'';return R.getContext().getError();};
window.memory=()=>({...R.info.memory,heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)});
window.ready=true;
