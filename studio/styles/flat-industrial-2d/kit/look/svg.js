/* LOOK flat-industrial-2d: SVG string helpers, line weight, hatch, grain. */
import {P,NAVY,CREAM,ROSE,THEME} from './theme.js';
/* Line weight factor for close-ups: 1 up to zoom 1.2, so a 6 line never passes 7.2 px on screen. */
export const lineK=z=>z<=1.2?1:Math.pow(1.2/z,1.1738);
/* k = line weight, p = scale of hatch and dashes (held during a slow push), d = 0..1 strength of the small details that only a close-up shows. */
export const line={k:1,p:1,d:0};                       // set by the scene before it draws; S(), hatch() and detail() read it
export const setZoom=(z=1,p=lineK(z),d=Math.min(1,Math.max(0,(z-1.3)/.5)))=>{line.k=lineK(z);line.p=p;line.d=d;};
export const A=o=>Object.entries(o).filter(([,v])=>v!==undefined&&v!==null).map(([k,v])=>` ${k}="${v}"`).join('');
export const R=(x,y,w,h,o={})=>`<rect${A({x,y,width:w,height:h,...o})}/>`;
export const C=(cx,cy,r,o={})=>`<circle${A({cx,cy,r,...o})}/>`;
export const D=(d,o={})=>`<path${A({d,fill:'none',...o})}/>`;
export const G=(s,t,o={})=>`<g${A({transform:t,...o})}>${s}</g>`;
/* S = a drawn line (gets the close-up factor). SS = a shape made with a stroke: track, cable, truss, vent. */
/* Close-up detail: nothing at zoom 1.3 and wider, full from 1.8. So a picture at rest in the wide never changes. */
export const detail=s=>line.d>0?G(s(),undefined,line.d<1?{opacity:+line.d.toFixed(3)}:{}):'';
export const S=(c,w,o={})=>({stroke:c,'stroke-width':w*line.k,'stroke-linejoin':'round','stroke-linecap':'round',...o});
export const SS=(c,w,o={})=>({stroke:c,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round',...o});
let clipN=0;export const resetClips=()=>{clipN=0;};
/* Clip s to a rectangle in the current units. Ids restart every frame, so a frame is the same text every time. */
export const clip=(s,x,y,w,h)=>{const id='c'+clipN++;return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}"/></clipPath><g clip-path="url(#${id})">${s}</g>`;};
let cv;
export const W=(t,size,wt=800,f='Inter')=>{cv??=document.createElement('canvas').getContext('2d');cv.font=`${wt} ${size}px ${f}`;return cv.measureText(t).width;};
export const T=(x,y,t,size,o={})=>{const{w=800,f='Inter',c=P.ink,a='start',ls}=o;
 return `<text x="${x}" y="${y}" font-family="${f}" font-weight="${w}" font-size="${size}" fill="${c}" text-anchor="${a}"${ls?` letter-spacing="${ls}"`:''}>${t}</text>`;};
export const rivet=(x,y,r=5)=>C(x,y,r,{fill:P.metal,...S(P.line,2.5)})+D(`M${x-r*.5} ${y+r*.5}L${x+r*.5} ${y-r*.5}`,S(P.line,1.8));
export const hatch=(x,y,w,h,o={})=>R(x,y,w,h,{fill:`url(#${o.id||'hs'}${P.on?'L':'D'}${line.p<1?'k':''})`,opacity:o.op??1,rx:o.rx});
export const shadow=(x,y,w,h,r=0,d=12)=>R(x+d,y+d,w,h,{rx:r,fill:P.shadow});
/* A pressed part: a strip of shadow along its inside top and left edge while it is down. */
export const pressMark=(x,y,w,h,p)=>p?D(`M${x} ${y}H${x+w}V${y+4}H${x+4}V${y+h}H${x}Z`,{fill:P.shadow}):'';
export function defs(){const k=(id,c1,s=1)=>`
 <pattern id="hs${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)${s===1?'':` scale(${s})`}"><rect width="3" height="9" fill="${c1}" opacity=".5"/></pattern>
 <pattern id="hw${id}" width="17" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(45)${s===1?'':` scale(${s})`}"><rect width="2.6" height="17" fill="${c1}" opacity=".62"/></pattern>`;
 return `<defs>${k('L',NAVY)}${k('D',CREAM)}${line.p<1?k('Lk',NAVY,line.p)+k('Dk',CREAM,line.p):''}</defs>`;}
/* Paper grain, baked once per theme into a canvas. Never run the filter on every frame. */
export async function bakeGrain(canvas,theme){const[r,g,b,a]=THEME[theme].grain;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><filter id="g" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${a*4} 0 0 0 ${-a*1.75}"/></filter><rect width="1080" height="1920" filter="url(#g)"/></svg>`;
 const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(new Error('grain'));im.src='data:image/svg+xml,'+encodeURIComponent(svg);});
 canvas.getContext('2d').drawImage(im,0,0);}
