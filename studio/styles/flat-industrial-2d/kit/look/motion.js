/* LOOK flat-industrial-2d: easing and the house moves. Everything is a function of the frame number. */
import {G,clip} from './svg.js';
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
function bezier(x1,y1,x2,y2){const at=(a,b,t)=>3*a*(1-t)*(1-t)*t+3*b*(1-t)*t*t+t*t*t;
 return x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1;for(let i=0;i<40;i++){const m=(lo+hi)/2;at(x1,x2,m)<x?lo=m:hi=m;}return at(y1,y2,(lo+hi)/2);};}
export const inOut=bezier(.65,0,.35,1);                // camera, slides on track
export const slow=bezier(.4,0,.6,1);                    // slow camera push inside a hold
export const out=bezier(.2,.8,.2,1);                   // sliding parts, plates
export const run=(f,a,b,e=inOut)=>e(clamp((f-a)/(b-a))); // 0 at frame a, 1 at frame b
/* Sliding part with a latch: slides to `gap` units short of the end, then clicks home in the last 2 frames. dist = the whole travel. */
export function latch(f,a,b,dist,gap=3){if(f>=b)return 1;if(f<=a)return 0;const g=gap/dist;return f>=b-1?1-g/2:f>=b-2?1-g:run(f,a,b-2,out)*(1-g);}
/* 3 units down and back up */
export const press=(f,at,len=8,d=3)=>{const k=f-at;return k<0||k>=len?0:k===0||k===len-1?d/2:d;};
/* A plate stamps in over 5 frames (scale 1.06 to 1) and leaves in 4 by sinking behind its own lower edge. `outAt` = first frame it is gone.
   box = {x,y,w,h}; the drawing may reach 14 px past it (shadow, edge). */
export const stampScale=(f,at)=>1+.06*(1-run(f,at,at+5,out));
export const stamp=(s,f,at,cx,cy)=>{const k=stampScale(f,at);return f<at?'':k===1?s:G(s,`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`);};
export function show(s,f,at,outAt,box){if(f<at||f>=outAt)return'';
 const{x,y,w,h}=box,p=(f-(outAt-4)+1)/5;if(p<=0)return stamp(s,f,at,x+w/2,y+h/2);
 return clip(G(s,`translate(0 ${(h+16)*p*p})`),x-14,y-14,w+40,h+18);}
/* A leader is up only while its plate stands still. */
export const leaderOn=(f,at,outAt)=>f>=at&&f<outAt-4;
