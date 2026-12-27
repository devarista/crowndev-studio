/* The shot list: one unbroken move, 450 frames, last frame flows into the first.
   city -> window -> room -> monitor -> board -> all the way out -> window -> server hall -> out */
import {track,ease,clamp} from '../look/camera.js';
import {WIN,LOT} from './city.js';
import {MON} from './rooms.js';
export const FRAMES=450,FULL={A:950,B:950,M:1700};
const mid=(w,y=0)=>w.o.map((v,i)=>v+w.U[i]/2+w.V[i]/2+(i===1?y:0));
export const A=mid(WIN.A,.22),B=[0,1,2].map(i=>mid(WIN.B,.22)[i]),M=mid(MON),FAR=[3.4,5,-1.6];
const CITY=[{f:0,at:FAR,z:29},{f:22,at:FAR,z:30.5,e:'sine'},{f:98,at:A,z:FULL.A,e:'dive'},{f:238,at:A,z:FULL.A},{f:304,at:[4.6,6,-2.4],z:58,e:'dive'},{f:352,at:B,z:FULL.B,e:'dive'},{f:384,at:B,z:FULL.B},{f:450,at:FAR,z:29,e:'dive'}];
const ROOM=[{f:0,at:[6,5.2,3],z:88},{f:78,at:[6,5.2,3],z:88},{f:142,at:[6,4.6,2.6],z:138,e:'sine'},{f:190,at:M,z:FULL.M,e:'dive'},{f:226,at:M,z:FULL.M},{f:268,at:[6,5.2,3],z:92,e:'dive'},{f:450,at:[6,5.2,3],z:88}];
const BOARD=[{f:0,at:[16,1.6,15.4],z:66},{f:172,at:[16,1.6,15.4],z:66},{f:224,at:[20.5,1.6,16.5],z:88,e:'sine'},{f:270,at:[16,1.6,15.4],z:66,e:'sine'},{f:450,at:[16,1.6,15.4],z:66}];
const HALL=[{f:0,at:[7.4,4.6,6.4],z:78},{f:330,at:[7.4,4.6,6.4],z:78},{f:392,at:[9.2,3.6,7.6],z:122,e:'sine'},{f:440,at:[7.4,4.6,6.4],z:84,e:'sine'},{f:450,at:[7.4,4.6,6.4],z:78}];
export const views=f=>({city:track(CITY,f),room:track(ROOM,f),board:track(BOARD,f),hall:track(HALL,f)});
export const yawAt=f=>7*Math.sin(f/FRAMES*Math.PI*4);
/* windows open when the camera comes close */
const near=z=>ease.soft(clamp((Math.log(z)-Math.log(75))/(Math.log(330)-Math.log(75))));
export const openAt=(f,z)=>f<290?{A:near(z),B:0}:{A:0,B:near(z)};
