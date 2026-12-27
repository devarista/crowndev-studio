/* The cameraman. The isometric angle stays; the camera travels by zoom, glide and a small swing.
   A key is {f, at:[x,y,z], z:pixels per unit, e:easing}. Zoom runs on a log scale, so a dive feels even from far to near,
   and the target glides to the middle of the frame instead of racing past it. */
import {THREE} from './ink.js';
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const ease={io:u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,soft:u=>u*u*(3-2*u),sine:u=>.5-.5*Math.cos(Math.PI*u),lin:u=>u,
 dive:u=>{const a=2.6,b=2.6,x=Math.pow(u,a);return x/(x+Math.pow(1-u,b));}};
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export function track(keys,f){
 let i=0;while(i<keys.length-2&&f>=keys[i+1].f)i++;
 const a=keys[i],b=keys[i+1],e=ease[b.e||'io'](clamp((f-a.f)/(b.f-a.f))),z=Math.exp(Math.log(a.z)+(Math.log(b.z)-Math.log(a.z))*e);
 const at=b.z>=a.z?mix(b.at,a.at,(a.z/z)*(1-e)):mix(a.at,b.at,(b.z/z)*e);
 return {at,z};
}
/* place the camera. px,py move the picture on screen; yaw in degrees swings around the subject */
export function aim(cam,{at,z},{yaw=0,px=0,py=0}={}){
 const q=(45+yaw)*Math.PI/180,el=Math.atan(Math.SQRT1_2),view=new THREE.Vector3(Math.sin(q)*Math.cos(el),Math.sin(el),Math.cos(q)*Math.cos(el));
 const right=new THREE.Vector3(Math.cos(q),0,-Math.sin(q)),up=view.clone().cross(right);
 const c=new THREE.Vector3(...at).addScaledVector(right,-px/z).addScaledVector(up,-py/z);
 Object.assign(cam,{left:-540/z,right:540/z,top:960/z,bottom:-960/z,near:1,far:600});
 cam.position.copy(c).addScaledVector(view,300);cam.up.set(0,1,0);cam.lookAt(c);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 return {view,z,toScreen:p=>{const d=new THREE.Vector3(...p).sub(c);return [d.dot(right)*z,d.dot(up)*z];}};
}
/* A world behind a portal: it sits on the portal while far away, and grows more slowly than the portal (depth), so
   passing through feels like entering. full = the portal zoom at which the frame is covered. */
export const behind=(inner,portalZoom,full,depth=.3)=>({at:inner.at,z:inner.z*Math.pow(Math.min(portalZoom,full)/full,depth)});
