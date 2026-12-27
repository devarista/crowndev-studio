/* Topic-free props: building kit, windows, signs, people, cars, trees. All sizes in world units; one storey is about 3. */
import {C,INK,NEON,GLOW,LAMP,LIGHT_INK} from './theme.js';
const shine=(F,x,y,w,h,z)=>{const k=Math.min(w,h);for(const [a,l] of[[.3,.36],[.46,.5]])F.line(x+w*a,y+h*.3,x+w*a+k*l*.6,y+h*.3+k*l,{ink:.6},z);};
/* flat window drawn on a wall */
export function pane(F,x,y,w,h,{col=C.PAPER,frame=C.METAL,bars=0,sill=true}={}){
 F.plate(x-.12,y-.12,w+.24,h+.24,.1,frame);F.plate(x,y,w,h,.14,col,{ink:.8});shine(F,x,y,w,h,.17);
 for(let i=1;i<=bars;i++)F.line(x+w*i/(bars+1),y,x+w*i/(bars+1),y+h,{ink:.8},.16);
 if(sill)F.plate(x-.25,y-.32,w+.5,.2,.32,frame);}
export function door(F,x,w,h,col=C.ROSE){F.plate(x-.12,0,w+.24,h+.12,.1,C.METAL);F.plate(x,0,w/2,h,.14,col);F.plate(x+w/2,0,w/2,h,.14,col);
 for(const i of[0,1])F.plate(x+w*(.08+i*.5),h*.4,w*.34,h*.5,.17,C.PAPER,{ink:.6});F.plate(x-.2,0,w+.4,.14,.6,C.LILAC);}
/* wall sign with neon letters and a soft halo */
export function sign(F,str,x,y,size,{col=C.NAVY,pad=.35,d=.22,down=false,color=NEON}={}){
 const n=str.length,w=(down?size*.67:n*size*.95-size*.28)+pad*2,h=(down?n*size*1.35-size*.35:size)+pad*2;
 F.plate(x,y,w,h,d,col);F.glow(x,y,w,h,GLOW,1.7,.6,d);
 F.text(str,x+pad,y+(down?h-pad-size:pad),size,{color,z:d+.03,down});return {w,h};}
export function vent(F,x,y,s,col=C.LILAC){F.plate(x,y,s,s,.5,col);F.disc(x+s/2,y+s/2,s*.34,.54,C.SLATE,{ink:.7});for(const k of[-.18,0,.18])F.line(x+s*(.5-.26),y+s*(.5+k),x+s*(.5+.26),y+s*(.5+k),{ink:.5,color:LIGHT_INK},.57);}
/* striped quarter-round awning */
export function awning(F,x,y,w,cols=[C.PAPER,C.ROSE],r=1.2){const n=Math.max(3,Math.round(w/.7)),q=[[0,0],...[...Array(7).keys()].map(i=>{const a=i/6*Math.PI/2;return[r*Math.cos(a),r*.8*Math.sin(a)];})];
 for(let i=0;i<n;i++)F.solid(q,x+w*i/n,y,w/n,cols[i%cols.length]);}
export function ac(b,x,y,z,col=C.LILAC){b.box(x,y,z,1.5,.8,1.1,col);b.cyl(x+.75,y+.8,z+.55,.4,.07,C.SLATE,{ink:.7});b.line([x+.45,y+.89,z+.55],[x+1.05,y+.89,z+.55],{ink:.5,color:LIGHT_INK});b.line([x+.75,y+.89,z+.25],[x+.75,y+.89,z+.85],{ink:.5,color:LIGHT_INK});
 const F=b.right(x+1.5,y,z+1.1);for(const k of[.2,.4,.6])F.line(.15,k,.95,k,{ink:.5});}
export function pipe(b,x,y,z,h,col=C.STEEL,r=.17){b.cyl(x,y,z,r,h,col,{n:10});b.cyl(x,y+h,z,r*1.5,.16,col,{n:10});}
export function tank(b,x,y,z,col=C.ROSE){for(const [i,j] of[[-.7,-.7],[.7,-.7],[.7,.7],[-.7,.7]])b.cbox(x+i,y,z+j,.14,1.2,.14,C.SLATE,{ink:.7});b.cyl(x,y+1.2,z,1.05,1.7,col);b.cyl(x,y+2.9,z,1.2,.7,C.STEEL,{r2:.08});
 for(const k of[.5,1.15])b.path([...Array(13).keys()].map(i=>{const a=-.75+i/12*3.1;return[x+1.07*Math.cos(a),y+1.2+k,z+1.07*Math.sin(a)];}),{ink:.6,n:[.6,.5,.6]});}
export function dish(b,x,y,z){b.cyl(x,y,z,.1,.9,C.STEEL,{n:8});b.cyl(x,y+.9,z,.15,.35,C.PAPER,{r2:.85,n:18});b.cyl(x,y+1.2,z,.05,.6,C.SLATE,{n:6});}
export function mast(b,x,y,z,h=3){b.cyl(x,y,z,.07,h,C.SLATE,{n:6});for(const k of[.6,.75,.9])b.box(x-.5+k*.2,y+h*k,z-.04,1-k*.4,.07,.08,C.SLATE,{ink:.6});b.ball(x,y+h,z,.14,C.ROSE,{n:8,m:6});}

/* One building on a lot. x,z is the back corner of the footprint, w and d its size, h its height. */
export function building(b,o){
 const {x,z,w=7.4,d=7.4,h=9,col=C.ROSE,base=C.LILAC,trim=C.METAL,roof='flat',word,blade,blank=''}=o,R=b.rnd,H0=2.9;
 b.at([x,0,z],()=>{
  b.box(0,0,0,w,H0,d,base);b.box(-.18,H0,-.18,w+.36,.34,d+.36,trim);
  const y0=H0+.34;
  for(const side of['right','left']){const F=side==='right'?b.right(w,0,d):b.left(0,0,d),W=side==='right'?d:w,no=blank.includes(side[0]);
   if(W>4){const dx=R()<.5?.6:W-2.2;door(F,dx,1.6,2.1,R()<.5?C.ROSE:C.STEEL);const sx=dx<2?2.8:.6;pane(F,sx,.7,W-3.4,1.5,{bars:2,col:C.PAPER});
    if(R()<.7)awning(F,sx-.2,1.9,W-3,o.stripes);else vent(F,sx+W-4.6,2.0,.8);}
   if(!no){const rows=Math.max(1,Math.floor((h-1.4)/2.6)),cols=R()<.45?1:2,cw=(W-1.4)/cols;
    for(let r=word&&(o.on==='left')===(side==='left')?1:0;r<rows;r++)for(let c=0;c<cols;c++){const k=R(),u=.9+c*cw,v=y0+.8+r*2.6;
     if(k<.16){vent(F,u+.3,v+.2,1.1);continue;}
     pane(F,u,v,cw-.5,1.45,{bars:cols===1?2:1,col:k<.62?C.PAPER:k<.8?C.BLUSH:C.SLATE,frame:trim});
     if(k>.72)rail(F,u-.2,v-.35,cw-.1);}}}
  if(roof==='round'){const r=2.4,q=[[0,0],[w,0],[w,d-r],...[1,2,3,4,5,6,7].map(i=>{const a=i/8*Math.PI/2;return[w-r+r*Math.cos(a),d-r+r*Math.sin(a)];}),[w-r,d],[0,d]];
   b.extrude(q,p=>[p[0],y0,p[1]],[0,h,0],col);}
  else b.box(0,y0,0,w,h,d,col);
  const y=y0+h;
  if(roof==='tile'){const oh=.5,rise=3.1,q=[[-oh,0],[w+oh,0],[w*.42,rise],[w*.3,rise]];b.extrude(q,p=>[p[0],y+p[1],-oh],[0,0,d+oh*2],o.tiles||C.STEEL);
   const sx=w*.58+oh,n=8,m=9,nn=[rise,sx,0].map(v=>v/Math.hypot(rise,sx));
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const zz=-oh+(j+(i%2)*.5)*(d+2*oh)/m,ww=(d+2*oh)/m,pts=[];
    for(let k=0;k<=4;k++){const a=k/4,f=(i+.55+.42*Math.sin(a*Math.PI))/n,zk=zz+a*ww;if(zk>d+oh)break;pts.push([w*.42+sx*f+nn[0]*.02,y+rise*(1-f)+nn[1]*.02,zk]);}
    b.path(pts,{ink:.62,n:nn});}
   const F=b.left(0,y,d+oh);F.disc(w*.42,1.25,.62,.12,C.PAPER);F.line(w*.42-.5,1.25,w*.42+.5,1.25,{ink:.7},.15);F.line(w*.42,.75,w*.42,1.75,{ink:.7},.15);pipe(b,w*.36,y+rise-.3,1.4,1.5);
  }else{const t=.38,hh=.75,p=roof==='round'?0:1;
   if(p){b.box(t,y,t,w-2*t,.08,d-2*t,o.deck||C.SLATE,{ink:.6});b.box(0,y,0,w,hh,t,trim);b.box(0,y,t,t,hh,d-t,trim);b.box(w-t,y,t,t,hh,d-t,trim);b.box(t,y,d-t,w-2*t,hh,t,trim);}
   else b.cyl(w/2,y,d/2,2.6,.35,o.deck||C.SLATE,{n:24});
   const yy=y+(p?.08:.35);ac(b,1,yy,1.1);if(R()<.6)ac(b,w-3,yy,d-2.6,C.METAL);if(R()<.7)pipe(b,w-1.5,yy,1.3,1.6+R());
   const k=o.top||['tank','dish','mast','box'][Math.floor(R()*4)];
   if(k==='tank')tank(b,w*.42,yy,d*.62);if(k==='dish')dish(b,w*.35,yy,d*.65);if(k==='mast')mast(b,w*.4,yy,d*.6,3.4);if(k==='box'){b.box(1,yy,d-3,2.2,1.9,1.9,trim);door(b.right(3.2,yy,d-1.4),.35,.9,1.4,C.STEEL);}}
  if(word){const s=o.size||1.15,F=o.on==='left'?b.left(0,0,d):b.right(w,0,d),W=o.on==='left'?w:d,len=word.length*s*.95-s*.28+.7;sign(F,word,(W-len)/2,o.wy||H0+.5,s,{col:o.signCol});}
  if(blade){const s=.95,n=blade.length,hh=n*s*1.35-s*.35+.7,yb=o.by||y-hh-.6;   /* sign that sticks out of the left wall, read on its right face */
   b.box(w-1.1,yb+hh*.2,d,.12,.12,.5,C.SLATE);b.box(w-1.1,yb+hh*.8,d,.12,.12,.5,C.SLATE);
   b.box(w-1.2,yb,d+.3,.3,hh,1.34,o.bladeCol||C.NAVY);const F=b.right(w-.9,yb,d+1.64);F.glow(0,0,1.34,hh,GLOW,1.8,.62);F.text(blade,.35,hh-.35-s,s,{down:true,z:.03});}
 });}
function rail(F,x,y,w){F.plate(x,y,w,.12,.7,C.SLATE,{ink:.6});for(let i=0;i<=5;i++){F.bar3(x+i*(w-.08)/5,y+.12,.62,.08,.65,.08,C.SLATE);}F.bar3(x,y+.75,.6,w,.1,.12,C.SLATE);}

export function tree(b,x,z,s=1,col=C.ROSE){b.cyl(x,0,z,.2*s,1.7*s,C.STEEL,{n:8});b.ball(x,2.5*s,z,1.15*s,col);b.ball(x+.65*s,2*s,z+.35*s,.75*s,col);b.ball(x-.4*s,3.3*s,z+.2*s,.7*s,C.BLUSH);}
export function lamp(b,x,z){b.cyl(x,0,z,.09,3.4,C.SLATE,{n:8});b.box(x-.1,3.4,z-.1,1,.12,.2,C.SLATE);b.box(x+.55,3.2,z-.18,.4,.2,.36,C.PAPER);b.glow([x+.75,3.2,z],[.2,0,-.2],[0,.2,0],LAMP,1.3,.6);}
/* centred on 0,0; drives along x (turn=0) or z */
export function car(b,col,turn=0){const B=(x,y,z,w,h,d,c,o)=>turn?b.box(z,y,x,d,h,w,c,o):b.box(x,y,z,w,h,d,c,o);
 B(-1.4,.3,-.62,2.8,.62,1.24,col);B(-.85,.92,-.54,1.6,.55,1.08,C.PAPER);B(-.9,1.47,-.58,1.7,.1,1.16,col);
 for(const i of[-.85,.85])turn?b.cyl(.5,.34,i,.34,.2,C.NAVY,{axis:'x',n:14}):b.cyl(i,.34,.5,.34,.2,C.NAVY,{axis:'z',n:14});
 turn?b.glow([0,.6,1.8],[.3,0,-.3],[0,.1,0],LAMP,.9,.5):b.glow([1.8,.6,0],[.3,0,-.3],[0,.1,0],LAMP,.9,.5);}
/* small person, about 2.6 tall, facing the camera side given by dir: 'x' or 'z' */
export function person(b,x,y,z,{top=C.ROSE,legs=C.SLATE,hair=C.NAVY,skin=C.BLUSH,dir='x',hold}={}){b.at([x,y,z],()=>{
 const f=dir==='x'?[1,0]:[0,1],s=dir==='x'?[0,1]:[1,0],P=(a,q)=>[f[0]*a+s[0]*q,f[1]*a+s[1]*q];
 for(const q of[-.2,.2]){const [i,j]=P(0,q),[k,l]=P(.08,q);b.cyl(i,0,j,.15,.95,legs,{n:10,ink:.8});b.ball(k,.1,l,.19,C.PAPER,{n:10,m:6,sy:.6,ink:.7});}
 b.cyl(0,.85,0,.42,.95,top,{n:16,r2:.3});b.cyl(0,1.75,0,.13,.2,skin,{n:8,ink:.6});b.ball(0,2.2,0,.42,skin);
 {const [i,j]=P(-.1,0);b.ball(i,2.33,j,.45,hair);}
 for(const q of[-.16,.16]){const [i,j]=P(.42,q);b.line([i,2.2,j],[i,2.12,j],{ink:1.5,n:[f[0],0,f[1]]});}
 for(const q of[-.42,.42]){const [i,j]=P(.05,q),[k,l]=P(.5,q*.6);b.bar([i-.08,1.45,j-.08],[k-i,-.2,l-j],[0,.17,0],dir==='x'?[0,0,.17]:[.17,0,0],top,{ink:.8});}
 if(hold){const [i,j]=P(.58,0);b.cbox(i,1.2,j,dir==='x'?.4:.7,.08,dir==='x'?.7:.4,C.METAL,{ink:.8});}});}
