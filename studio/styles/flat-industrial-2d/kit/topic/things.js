/* TOPIC (placeholder): two plain machines and a numbered block. Replace them with the things of the new video.
   They show the house way of drawing: 6 px outline, hard shadow, shade strip, inner line, fittings, a cream key line round what matters. */
import {P,M,I,NAVY,ROSE} from '../look/theme.js';
import {R,D,S,SS,T,hatch,shadow,rivet,detail,pressMark} from '../look/svg.js';
import {lamp,missing,track} from '../look/parts.js';
export const SHELF=780,PLACES=[95,205,315],W=390;            // top of the shelf ; block places from a machine's left edge
/* block, 90 x 96, standing on the shelf. cx = its centre */
export function block(cx,n,o={}){const x=cx-45,y=SHELF-96;
 return (o.moving?R(x+14,y+14,90,96,{rx:4,fill:P.shadow}):'')+R(x,y,90,96,{rx:4,fill:'none',...S('#FBF9F6',15)})+R(x,y,90,96,{rx:4,fill:'#FBF9F6',...S(NAVY,5)})+R(x+3,y+3,84,14,{fill:ROSE})
 +D(`M${x} ${y+18}H${x+90}`,S(NAVY,3))+T(cx,y+80,n,60,{a:'middle',c:NAVY})+detail(()=>rivet(x+10,y+30,3)+rivet(x+80,y+30,3));}
/* o: press = nameplate down 0..3 ; empty = place 0..2 that shows the missing pattern */
export function machineBack(x,name,o={}){const p=o.press||0;let s=shadow(x,430,W,570,8,16);
 s+=R(x,456,W,520,{fill:P.body,...S(P.line,6)})+R(x-10,430,W+20,30,{rx:4,fill:P.dark,...S(P.line,5)})+D(`M${x+4} 440H${x+W-4}`,S(I('#5B5D8C',P.inset),3))+R(x+14,972,W-28,28,{fill:P.dark,...S(P.line,5)});
 s+=R(x+24,476+p,196,58,{rx:3,fill:M('#FBF9F6',P.bodyLo),...S(I(NAVY,P.inset),4)})+T(x+122,519+p,name,42,{a:'middle'})+[[34,486],[210,486],[34,524],[210,524]].map(([a,b])=>rivet(x+a,b+p,3.5)).join('')+pressMark(x+26,478+p,192,54,p)
 +lamp(x+W-50,505,15);
 s+=R(x+24,556,W-48,260,{rx:4,fill:P.surface,...S(P.line,5)})+hatch(x+27,559,W-54,14);
 s+=R(x+24,836,W-48,110,{rx:5,fill:P.bodyHi,...S(I(NAVY,P.inset),4.5)})+R(x+33,845,W-66,92,{rx:2,fill:'none',...S(P.inset,2.5,{opacity:I(.75,.55)})})
 +[0,1,2,3,4].map(i=>D(`M${x+62+i*26} 872V910`,SS(I(NAVY,P.inset),7))).join('')+R(x+W-150,880,86,24,{rx:4,fill:P.shadow})+R(x+W-154,874,86,22,{rx:4,fill:M(ROSE,P.body),...S(I(NAVY,P.inset),3.5)});
 return s+(o.empty===undefined?'':missing(x+PLACES[o.empty]-49,SHELF-102,98,96));}
/* One shelf runs through both machines, so a block can travel on it. */
export const shelf=()=>track([`M94 ${SHELF+14}H926`]);
/* The side walls, drawn over whatever travels: it passes behind them. */
export const machineFront=x=>[x,x+W-24].map(a=>R(a,556,24,260,{fill:P.body})+D(`M${a} 556V816M${a+24} 556V816`,S(P.line,5))).join('')+hatch(x+W-22,558,20,256,{op:.5});
