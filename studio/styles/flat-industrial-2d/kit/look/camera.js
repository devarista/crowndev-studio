/* LOOK flat-industrial-2d: flat pan and scale. screen = world x zoom + offset.
   A view is {z,x,y}. Zoom and offsets are blended with the same eased value, so a point that is whole on screen
   in both views is whole on every frame between them (without dip). */
import {inOut,slow,run,lerp} from './motion.js';
import {lineK} from './svg.js';
const MX=510,MY=760;                                    // middle of the picture area, the centre of a dip
/* moves: [first frame, last frame, view name, easing = inOut, dip = 0], in order. First frame = old view, last = new view, both exact.
   easing `slow` marks a slow push inside a hold. dip = how far a long trip pulls back on its way.
   Returns the camera and: name (null while moving), still (resting or in a slow push), from and e (while moving),
   p = pattern factor: held during a slow push so hatch and dashes do not crawl, blended in a real move. */
export function viewAt(f,views,first,moves){let cur=views[first],name=first,p=lineK(cur.z);
 for(const[a,b,to,ease=inOut,dip=0]of moves){if(f<a)break;const next=views[to],push=ease===slow,pn=push?p:lineK(next.z);
  if(f>=b){cur=next;name=to;p=pn;continue;}
  const e=run(f,a,b,ease),q=1-dip*4*e*(1-e),z=lerp(cur.z,next.z,e)*q,x=MX-(MX-lerp(cur.x,next.x,e))*q,y=MY-(MY-lerp(cur.y,next.y,e))*q;
  return{z,x,y,name:null,from:name,e,still:push,p:lerp(p,pn,e)};}
 return{z:cur.z,x:cur.x,y:cur.y,name,still:true,p};}
/* Where a slower background layer stands for camera v. home = the view in which it is drawn 1:1. part = how much it follows: wall .4, pendants .6 */
export function follow(v,home,part,ax=510,ay=468){const r=v.z/home.z,s=r**part,o=(c,h,a)=>part*(c-r*h-a*(1-r))+a*(1-s);
 return{s,x:o(v.x,home.x,ax),y:o(v.y,home.y,ay)};}
export const at=v=>`translate(${v.x} ${v.y}) scale(${v.z??v.s})`;
export const toScreen=(v,x,y)=>[x*v.z+v.x,y*v.z+v.y];
