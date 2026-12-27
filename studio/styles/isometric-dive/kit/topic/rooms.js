/* Sample worlds 2 to 4: the room, the board inside the computer, and the server hall. */
import {C,INK,NEON,GLOW,LAMP,LIGHT_INK} from '../look/theme.js';
import {Ink,portal} from '../look/ink.js';
import {pane,person,sign} from '../look/parts.js';
const TILE=(b,n,s,y=0)=>{for(let i=0;i<=n;i++){b.line([i*s,y+.01,0],[i*s,y+.01,n*s],{ink:.45});b.line([0,y+.01,i*s],[n*s,y+.01,i*s],{ink:.45});}};
function shell(b,n,h,floor,wx,wz){b.box(0,-1.2,0,n,1.2,n,floor);b.box(-.6,-1.2,-.6,.6,h+1.2,n+.6,wx);b.box(0,-1.2,-.6,n,h+1.2,.6,wz);
 b.right(0,0,n).plate(0,0,n,.35,.12,C.PAPER,{ink:.7});b.left(0,0,0).plate(0,0,n,.35,.12,C.PAPER,{ink:.7});}

export const MON={o:[4.1,3.35,2.1],U:[3.4,0,0],V:[0,2.3,0]};
export function room(U){const L=1,b=new Ink(21);shell(b,30,30,C.CREAM,C.BLUSH,C.PAPER);
 for(let i=1;i<30;i++)b.line([0,.01,i],[30,.01,i],{ink:.45});for(let i=0;i<30;i++)for(const k of[3+(i*5)%4,8+(i*3)%4,14+(i*5)%4,20+(i*3)%4,26])b.line([k,.01,i],[k,.01,i+1],{ink:.45});
 b.box(2,.02,3.6,7.6,.08,6.4,C.ROSE);b.box(2.5,.1,4.1,6.6,.03,5.4,C.BLUSH,{ink:.6});
 /* desk */
 b.box(2.4,2.1,1,7.4,.28,3,C.LILAC);for(const [x,z] of[[2.6,1.2],[9.3,1.2],[2.6,3.5],[9.3,3.5]])b.box(x,0,z,.26,2.1,.26,C.SLATE);b.box(7.4,.7,1.2,1.8,1.4,2.5,C.METAL);
 for(const y of[.85,1.5]){const F=b.left(7.4,y,3.7);F.plate(.1,0,1.6,.52,.08,C.PAPER);F.plate(.65,.22,.5,.1,.16,C.SLATE);}
 /* monitor, with a hole where the picture is */
 b.box(5.1,2.38,1.3,1.4,.12,1,C.SLATE);b.box(5.6,2.5,1.5,.4,.9,.25,C.SLATE);
 b.box(3.9,3.15,1.75,3.8,2.7,.3,C.NAVY);{const F=b.left(3.9,3.15,2.05),t=.2;F.plate(0,0,3.8,t,.14,C.SLATE);F.plate(0,2.5,3.8,t,.14,C.SLATE);F.plate(0,t,t,2.3,.14,C.SLATE);F.plate(3.6,t,t,2.3,.14,C.SLATE);F.glow(0,0,3.8,2.7,GLOW,1.3,.4,.14);}
 b.box(4.3,2.38,2.75,2.5,.12,.85,C.PAPER);{const F=b.top(4.3,2.5,3.6);for(let i=0;i<9;i++)for(let j=0;j<3;j++)F.plate(.12+i*.255,.1+j*.24,.2,.18,.06,(i*3+j)%7?C.METAL:C.ROSE,{ink:.4});}
 b.box(7.1,2.38,2.95,.36,.1,.5,C.PAPER,{ink:.7});
 b.cyl(3.3,2.38,3.2,.26,.5,C.ROSE,{n:16});b.cyl(3.3,2.88,3.2,.21,.01,C.SLATE,{n:16,ink:.5});
 b.box(8.4,2.38,1.5,.9,2.2,1.6,C.SLATE);{const F=b.left(8.4,2.38,3.1);F.disc(.45,1.5,.27,.06,C.ROSE);F.disc(.45,.75,.27,.06,C.ROSE);}
 for(const [i,c] of[C.ROSE,C.PAPER,C.STEEL].entries())b.box(2.6+i*.03,2.38+i*.17,1.4,1.05,.17,.8,c,{ink:.7});
 /* chair and coder standing by with a laptop */
 b.cyl(5.6,.12,6,.8,.1,C.SLATE,{n:14});b.cyl(5.6,.2,6,.1,.9,C.SLATE,{n:8});b.cbox(5.6,1.1,6,1.6,.28,1.5,C.ROSE);b.cbox(5.6,1.5,6.75,1.5,1.5,.22,C.ROSE);
 person(b,10.6,0,4.6,{top:C.STEEL,dir:'z',hold:true});
 /* shelf wall */
 {const y0=3.9;for(let s=0;s<4;s++){const y=y0+s*2.15;b.box(0,y,1.4,1.3,.16,8,C.SLATE);let z=9.1;while(z>1.9){const r=b.rnd(),t=.2+b.rnd()*.22,h=1+b.rnd()*.65;if(r<.1){b.cyl(.6,y+.16,z-.4,.3,.42,C.ROSE,{r2:.38,n:12});b.ball(.6,y+.95,z-.4,.48,C.LILAC,{n:12,m:8});z-=1.1;continue;}
   if(r<.16){z-=.5;continue;}b.box(.1,y+.16,z-t,.95,h,t,[C.ROSE,C.PAPER,C.STEEL,C.LILAC,C.SLATE,C.BLUSH][Math.floor(b.rnd()*6)],{ink:.6});z-=t+.01;}}}
 {const F=b.right(0,.3,9.6);F.plate(0,0,8,3,1.1,C.METAL);for(let i=0;i<4;i++){F.plate(.15+i*1.95,.2,1.8,2.6,1.2,C.PAPER,{ink:.8});F.plate(1+i*1.95,1.9,.12,.5,1.28,C.SLATE,{ink:.6});}}
 /* back wall: night window, lamp, poster, wall sign */
 {const F=b.left(0,0,0);F.plate(3.4,7.4,5.4,4.4,.12,C.METAL);F.plate(3.65,7.65,4.9,3.9,.16,C.NAVY,{ink:.8});
  const hs=[1.2,2.1,1.5,2.6,1.1,1.9,1.4];hs.forEach((h,i)=>{F.plate(3.65+i*.7,7.65,.7,h,.2,i%2?C.STEEL:C.SLATE,{ink:.6});for(let k=.3;k<h-.3;k+=.45)F.plate(3.8+i*.7,7.65+k,.16,.2,.23,C.PAPER,{ink:0});});F.disc(7.7,10.7,.42,.2,C.PAPER);
  F.line(6.1,7.65,6.1,11.55,{ink:1},.24);F.plate(3.1,7.1,6,.3,.55,C.SLATE);
  F.plate(9.7,5.2,2.3,3.2,.1,C.ROSE);F.disc(10.85,7,.7,.14,C.PAPER);F.line(10.1,5.7,11.6,5.7,{ink:.8},.14);sign(F,'BYTE',9.35,9.5,.8,{col:C.SLATE});}
 b.box(15,0,.2,5,3,2.2,C.LILAC);b.box(15.6,3,.5,1.6,1.1,1.4,C.ROSE);b.cyl(18.6,3,1.2,.5,.9,C.PAPER);b.box(1,0,13,3,1.3,5,C.ROSE);b.box(.4,0,13,.8,2.8,5,C.ROSE);b.cyl(7,0,15,1.6,1,C.LILAC);b.cyl(7,1,15,.3,.5,C.PAPER);
 for(const [x,z] of[[2.2,5.5],[15.5,8]]){b.line([x,30,z],[x,10.2,z],{ink:1});b.cyl(x,9.6,z,.9,.7,C.ROSE,{r2:.2});b.glow([x,9.4,z],[.4,0,-.4],[0,.1,0],LAMP,1.6,.6);}
 b.cyl(11.8,0,1.3,.6,1,C.ROSE,{r2:.75});for(const [i,j,k] of[[0,2,0],[.5,1.7,.3],[-.45,2.6,.1],[.2,3,-.2]])b.ball(11.8+i,j,1.3+k,.6,C.LILAC,{n:12,m:8});
 b.box(9.4,0,8.6,1.6,1.2,1.6,C.BLUSH);b.top(9.4,1.2,10.2).line(.8,0,.8,1.6,{ink:.8});b.box(9.7,1.2,8.8,1.2,.8,1.1,C.CREAM);
 const g=b.mesh(U,L),p=portal([MON.o[0],MON.o[1],2.07],MON.U,MON.V,L);g.add(p);
 /* cat on the desk */
 const c=new Ink(4);c.ball(0,.42,0,.5,C.PAPER,{sy:.8});c.ball(.42,.75,.15,.32,C.PAPER,{n:14,m:8});for(const k of[-.14,.16])c.cyl(.42+k*.7,1,.15-k*.7,.1,.2,C.ROSE,{r2:.01,n:6,ink:.7});c.line([.68,.8,.3],[.72,.74,.32],{ink:1.2,n:[1,0,1]});c.line([.55,.8,.42],[.58,.74,.44],{ink:1.2,n:[1,0,1]});
 const cat=c.mesh(U,L);cat.position.set(9.1,4.58,2.2);g.add(cat);
 const t=new Ink(6);t.path([[-.1,.12,-.6],[-.05,.06,-.1],[0,0,.05],[-.05,-.35,.1],[.05,-.7,.1],[.2,-.95,.1]],{ink:0,world:.16,color:'#F4F0EB',n:[1,1,1]});const tail=t.mesh(U,L);tail.position.set(9,4.75,3.15);g.add(tail);
 return {group:g,portal:p,pose:f=>{tail.rotation.x=.25*Math.sin(f/9);cat.scale.y=1+.03*Math.sin(f/14);}};}

/* tracks on the board as corner points; packets run along them */
const ROUTES=[[[13,.1,40],[13,.1,24],[16,.1,21],[16,.1,17]],[[16,.1,13],[16,.1,6],[20,.1,2],[36,.1,2]],[[-4,.1,19],[6,.1,19],[8,.1,16],[12,.1,16]],[[20,.1,16],[25,.1,16],[28,.1,19],[40,.1,19]],[[18,.1,17],[18,.1,24],[23,.1,29],[23,.1,42]],[[14,.1,13],[14,.1,-6]],[[-4,.1,12],[12,.1,12]]];
const along=(r,u)=>{const L=r.slice(1).map((p,i)=>Math.hypot(p[0]-r[i][0],p[2]-r[i][2])),T=L.reduce((a,b)=>a+b);let d=u*T;for(let i=0;i<L.length;i++){if(d<=L[i])return r[i].map((v,k)=>v+(r[i+1][k]-v)*d/L[i]);d-=L[i];}return r.at(-1);};
export function board(U){const L=2,b=new Ink(33);b.box(-30,-1,-30,96,1,96,C.SLATE,{ink:0});
 const T=(pts,w=.16,c='#827F9C',y=.02)=>b.path(pts.map(p=>[p[0],y,p[2]]),{ink:0,world:w,color:c});
 for(let i=0;i<26;i++){const x=-14+i*2.3;T([[x,0,-14],[x,0,6-(i%5)],[x+2,0,8-(i%5)],[x+2,0,12]],.07,'#6E6C92');T([[x,0,46],[x,0,30+(i%6)],[x+3,0,27+(i%6)],[x+3,0,22]],.07,'#6E6C92');T([[-14,0,x],[4+(i%4),0,x],[6+(i%4),0,x-2],[9,0,x-2]],.07,'#6E6C92');b.cyl(x+2,0,12,.16,.06,C.ROSE,{n:10,ink:.5});}
 ROUTES.forEach(r=>{T(r,.62,'#1A1D46',.03);T(r,.34,'#D5B0B0',.04);});
 /* processor: a small fortress */
 b.box(11.4,0,10.9,9.2,.5,9.2,C.NAVY);for(let i=0;i<14;i++){b.box(11.7+i*.63,0,20.1,.3,.22,.7,C.ROSE,{ink:.6});b.box(20.6,0,11.2+i*.63,.7,.22,.3,C.ROSE,{ink:.6});}
 b.box(12.2,.5,11.7,7.6,.9,7.6,C.METAL);b.box(13,1.4,12.5,6,.7,6,C.PAPER);b.box(13.6,2.1,13.1,4.8,.12,4.8,C.ROSE);
 {const F=b.top(13.6,2.22,17.9);F.text('CPU',.95,1.7,1.35,{color:INK,world:.12});F.glow(0,0,4.8,4.8,GLOW,2.2,.35);const R=b.right(19.8,.5,19.3);for(let i=0;i<9;i++)R.plate(.4+i*.78,.25,.45,.35,.05,i%3?C.PAPER:C.ROSE,{ink:.5});const M=b.left(12.2,.5,19.3);for(let i=0;i<9;i++)M.plate(.4+i*.78,.25,.45,.35,.05,i%2?C.PAPER:C.ROSE,{ink:.5});}
 /* memory towers */
 for(let i=0;i<4;i++){const x=24+i*1.9;b.box(x-.25,0,4.5,1,.5,9.4,C.NAVY);b.box(x,.5,4.8,.42,4.4,8.8,i%2?C.ROSE:C.LILAC);const F=b.right(x+.42,.5,13.6);for(let k=0;k<4;k++)F.plate(.4+k*2.1,1.1,1.7,2.4,.16,C.SLATE,{ink:.8});if(i===3)F.text('RAM',.4,3.7,.55,{color:INK,world:.14});
  const M=b.left(x,.5,13.6);M.plate(.06,.4,.3,3.4,.04,C.PAPER,{ink:.5});}
 /* cooling fins, disk, coils and cans */
 for(let i=0;i<9;i++)b.box(3+i*.62,.4,3,.3,3.4,5.5,C.METAL,{ink:.8});b.box(2.7,0,2.8,5.9,.4,5.9,C.SLATE);
 b.box(24,0,23,9,1.1,5.4,C.PAPER);{const F=b.top(24,1.1,28.4);F.plate(.5,.5,5,4.4,.06,C.ROSE);F.text('DISK',.95,2,1.2,{color:INK,world:.13,z:.1});for(let i=0;i<5;i++)F.plate(6.2,.6+i*.9,2,.45,.08,C.SLATE,{ink:.6});}
 b.box(2,0,23,7.4,.5,7.4,C.NAVY);b.cyl(5.7,.5,26.7,3.3,1.2,C.STEEL,{n:32});b.cyl(5.7,1.7,26.7,.9,.35,C.ROSE,{n:18});
 [[9.5,20.5],[9.5,22],[22.5,10],[22.5,8.4],[10,8.5],[11.6,8.5],[21.8,21.6],[20,23.6],[10.4,30],[12,31.2]].forEach(([x,z],i)=>{b.cyl(x,0,z,.6,1.5+(i%3)*.4,i%2?C.ROSE:C.PAPER,{n:18});b.cyl(x,1.5+(i%3)*.4,z,.42,.04,C.SLATE,{n:14,ink:.6});});
 [[16,27],[17.4,28.6],[15.5,31],[26,33],[29,31.4],[31,16.4],[1,16]].forEach(([x,z],i)=>{b.box(x,0,z,1.4,.45,.9,C.NAVY);for(let k=0;k<3;k++)b.box(x+.15+k*.42,0,z+.9,.18,.12,.25,C.ROSE,{ink:.5});});
 b.box(14.6,0,33,6,.7,5,C.STEEL);{const F=b.top(14.6,.7,38);F.text('BUS',1,1.4,1.5,{world:.12});}
 const g=b.mesh(U,L),packs=[];ROUTES.forEach((r,i)=>{for(let k=0;k<3;k++){const d=new Ink(7);d.cbox(0,0,0,.8,.7,.8,k%2?C.PAPER:C.ROSE);d.glow([0,.4,0],[.3,0,-.3],[0,.3,0],GLOW,1,.55);const m=d.mesh(U,L);g.add(m);packs.push({m,r,ph:k/3+i*.13});}});
 return {group:g,pose:f=>{for(const p of packs)p.m.position.set(...along(p.r,((f/75+p.ph)%1+1)%1));}};}

export function hall(U){const L=1,b=new Ink(44);shell(b,34,32,C.METAL,C.LILAC,C.PAPER);TILE(b,17,2);
 const led=[new Ink(1),new Ink(2),new Ink(3)];
 const rack=(x,z,h=5.4)=>{b.box(x,0,z,2,h,1.9,C.SLATE);const F=b.right(x+2,0,z+1.9);F.plate(.12,.2,1.66,h-.4,.05,C.NAVY);const n=Math.floor((h-.6)/.62);
  for(let i=0;i<n;i++){const y=.35+i*.62;F.plate(.22,y,1.46,.48,.12,(i+z)%5<1?C.ROSE:C.STEEL,{ink:.6});for(const k of[.12,.24,.36])F.line(.75,y+k,1.55,y+k,{ink:.4},.14);
   for(let k=0;k<2;k++)led[Math.floor(b.rnd()*3)].right(x+2,0,z+1.9).plate(.32+k*.18,y+.18,.12,.12,.15,C.PAPER,{ink:.3});}
  const M=b.left(x,0,z+1.9);for(let i=0;i<5;i++)M.line(.4,h-.7-i*.25,1.6,h-.7-i*.25,{ink:.5,color:LIGHT_INK});b.box(x+.3,h,z+.3,1.4,.2,1.3,C.STEEL,{ink:.7});};
 for(let i=0;i<6;i++)rack(.8,1+i*2,6.4);for(let i=0;i<5;i++)rack(6,1+i*2,5.2);for(let i=0;i<3;i++)rack(11.2,1+i*2,4);
 /* cable bridges and cooling pipes */
 for(const z of[3,8]){b.box(0,8.2,z,34,.2,1.4,C.STEEL);for(const k of[.2,.55,.9])b.box(0,8.4,z+k,34,.22,.22,[C.ROSE,C.PAPER,C.BLUSH][Math.round(k*3)%3],{ink:.7});for(const x of[1.8,7,12.2])b.box(x,z===3?5.2:5.2,z+.5,.22,3.1,.22,C.ROSE,{ink:.7});}
 b.cyl(0,12,2,.55,34,C.ROSE,{axis:'x',n:16});b.cyl(0,13.8,2,.55,34,C.PAPER,{axis:'x',n:16});for(const x of[3,8,13,18,23]){b.cyl(x,12,2,.75,.4,C.SLATE,{axis:'x',n:16});b.cyl(x,13.8,2,.75,.4,C.SLATE,{axis:'x',n:16});}
 {const F=b.left(0,0,0);sign(F,'CLOUD',9.2,8.8,1.15,{col:C.SLATE});F.plate(9.6,5,4.6,2.8,.14,C.METAL);F.plate(9.8,5.2,4.2,2.4,.18,C.NAVY,{ink:.7});[.6,1.3,.9,1.7,1.2,2].forEach((h,i)=>F.plate(10.05+i*.64,5.35,.42,h,.24,i===5?C.ROSE:C.PAPER,{ink:.5}));}
 {const F=b.right(0,0,16);for(const u of[1,6,11])pane(F,u,9.6,3.4,3.6,{col:C.SLATE,bars:1});}
 for(let i=0;i<4;i++){rack(17,1+i*2,5.2);rack(.8,15+i*2,6.4);}b.box(15,0,16,3,1.4,2.2,C.LILAC);b.box(15.5,1.4,16.3,1.4,.9,1.2,C.PAPER);
 person(b,9.6,0,8.2,{top:C.ROSE,dir:'x',hold:true});person(b,14.2,0,10,{top:C.PAPER,legs:C.STEEL,dir:'z'});
 b.box(12.4,0,12,1.9,.9,1.3,C.PAPER);b.box(12.7,.9,12.2,1.2,.6,.9,C.ROSE);
 const g=b.mesh(U,L),ls=led.map(l=>{const m=l.mesh(U,L);g.add(m);return m;});
 const pk=[...Array(12).keys()].map(i=>{const d=new Ink(8);d.cbox(0,0,0,.6,.5,.6,i%2?C.PAPER:C.ROSE);d.glow([0,.3,0],[.25,0,-.25],[0,.2,0],GLOW,.9,.55);const m=d.mesh(U,L);g.add(m);return m;});
 return {group:g,pose:f=>{ls.forEach((m,i)=>m.visible=((Math.floor(f/5)+i*2)%4)!==0);pk.forEach((m,i)=>m.position.set(34*(((f/170+i/12)%1+1)%1),8.65,(i%2?3:8)+.65));}};}
