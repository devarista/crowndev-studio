/* Courier rig: one builder, two material sets. Built once per type and scale; posed every frame. */
import * as S from './scene.js';
const {THREE,C}=S;
const UP=new THREE.Vector3(0,1,0);
/* [elbowL x,y, handL x,y, elbowR x,y, handR x,y] unscaled px from body centre */
const IL=[-108,26,-106,70], IR=[108,26,106,70];
export const POSE={
 idle:[...IL,...IR],
 carry:[-128,-72,-56,-152,128,-72,56,-152],
 reach:[...IL,168,-26,292,-67],
 held:[...IL,132,30,168,12],
 back:[-100,-6,-92,40,108,0,112,-52],
 cta:[-138,-50,-64,-140,138,-50,64,-140],
 chest:[-124,40,-62,50,124,40,62,50], /* gather a prop below the visor before lifting it */
};
export const blend=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);

/* torso offset in screen px (negative = up): breathing plus the walk dip. Held props add this so they stay in the hands. */
export const bobY=(f,walk=-1)=>-4*Math.sin(2*Math.PI*f/60)+(walk>=0?Math.abs(Math.sin(2*Math.PI*walk/10))*4:0);
/* fixed blink schedule (frame-driven): 1 = open. No blink on the poster frame. */
const lid=(f,off)=>{const k=(f+off)%97;return f<10||k>3?1:[.55,.12,.12,.55][k];};

/* name = chest plate text; hero = bright (the one that matters) or dim (the old or other one) */
export function courier(parent,name,s,hero=true){

 const body=hero?C.ice:'#46668c',limb=hero?'#3fb9d0':'#35537a',hand=hero?'#b5f4fc':'#8aa6c4';
 const root=new THREE.Group(),bob=new THREE.Group();parent.add(root);root.add(bob);
 const X=dx=>540+dx*s,Y=dy=>960+dy*s;
 const B=(g,a,b,c,d,p)=>S.box(X(a),Y(b),X(c),Y(d),{...p,parent:g});
 const legs=[-52,18].map(dx=>{const g=new THREE.Group();root.add(g);S.into(g,0,()=>{
   B(g,dx,78,dx+34,116,{zf:-.15,depth:.6,r:12,color:limb});B(g,dx-8,104,dx+42,120,{zf:.05,depth:.8,r:8,color:'#24395c'});});return g;});
 const arms=[],eyes=[];
 const antenna=new THREE.Group(),ax=0,ay=(960-Y(-90))/100;antenna.position.set(ax,ay,0);const antIn=new THREE.Group();antIn.position.set(-ax,-ay,0);antenna.add(antIn);bob.add(antenna);
 S.into(bob,0,()=>{
  B(bob,-80,-90,80,90,{zf:0,depth:1.2,r:54,m:S.mat(body,{rough:.38,coat:.6,rim:hero?1.1:.8})});
  B(bob,-60,-63,60,-12,{zf:.14*s,depth:.3,r:24,m:S.mat('#070c17',{rough:.12,coat:1})});
  for(const dx of[-24,24]) eyes.push(S.sphere(X(dx),Y(-38),.2*s,8.5*s,hero?C.ink:C.muted,{emissive:hero?'#bfefff':'#5f8496',ei:.9},bob));
  B(bob,-58,5,58,69,{zf:.12*s,depth:.24,r:13,m:S.mat('#0f1a30',{rough:.5})});
  S.label(X(0),Y(37),110*s,56*s,.12*s+.02,S.word(name,hero?C.ink:C.muted,(hero?40:46)*s),bob);
  S.tube(S.P(X(0),Y(-90),-.5*s),S.P(X(0),Y(-122),-.5*s),4.5*s,'#4f7aa6',{},antIn);
  S.sphere(X(0),Y(-130),-.5*s,12*s,hero?C.ice:'#46668c',{emissive:hero?'#1d6b78':'#000000'},antIn);
  for(const sg of[-1,1]){
   S.sphere(X(sg*80),Y(-4),0,17*s,limb,{},bob);
   const cyl=()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.115*s,.115*s,1,20,1,true),S.mat(limb,{rough:.4}));m.castShadow=m.receiveShadow=true;bob.add(m);return m;};
   const upper=cyl(),fore=cyl();
   const elbow=S.sphere(540,960,0,14*s,hand,{},bob);
   const mitt=S.sphere(540,960,0,23*s,hand,{rim:.5},bob);mitt.scale.set(1,1.1,.85);
   const tl=Math.hypot(.16,.17,.08)*s;
   const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.075*s,tl,8,20),S.mat(hand));thumb.castShadow=thumb.receiveShadow=true;bob.add(thumb);
   arms.push({sg,upper,fore,elbow,mitt,thumb});
  }
 });
 const contact=new THREE.Group();parent.add(contact);
 S.into(contact,0,()=>S.contact(540,960,s>1?(s>1.25?300:290):230,.05));
 const materials=new Set();root.traverse(o=>{if(o.material)materials.add(o.material);});

 const L=(x,y,z)=>new THREE.Vector3(x*s/100,-y*s/100,z);
 const span=(m,a,b)=>{const d=b.clone().sub(a),n=d.length();m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(UP,d.divideScalar(n));m.scale.set(1,n,1);};
 function setArms(p){arms.forEach((a,i)=>{const o=i*4,sh=L(a.sg*80,-4,0),e=L(p[o],p[o+1],.3*s),h=L(p[o+2],p[o+3],.38*s);
  span(a.upper,sh,e);span(a.fore,e,h);a.elbow.position.copy(e);a.mitt.position.copy(h);
  const from=h.clone().addScaledVector(h.clone().sub(e).normalize(),.02*s),to=h.clone().add(new THREE.Vector3(-a.sg*.16*s,.17*s,.08*s));
  const d=to.clone().sub(from);a.thumb.position.copy(from).addScaledVector(d,.5);a.thumb.quaternion.setFromUnitVectors(UP,d.normalize());});}

 /* cx,cy = body centre in screen design px; floor = contact shadow y; walk = frames since walk start or -1 */
 function set({cx,cy,f,pose=POSE.idle,walk=-1,floor,lean=0,sway=0}){
  root.visible=true;contact.visible=true;
  root.position.set((cx-540)/100,(960-cy)/100,0);
  contact.position.set((cx-540)/100,(960-(floor??cy+120*s))/100,0);
  let l=0,r=0,stride=0;
  if(walk>=0){const q=Math.sin(2*Math.PI*walk/10);l=Math.max(0,q)*11;r=Math.max(0,-q)*11;stride=Math.cos(2*Math.PI*walk/10)*5;}
  legs[0].position.set(stride/100,l/100,0);legs[1].position.set(-stride/100,r/100,0);
  bob.position.y=-bobY(f,walk)/100;bob.rotation.z=lean;
  antenna.rotation.z=sway+.035*Math.sin(2*Math.PI*f/45);
  eyes.forEach(e=>e.scale.y=lid(f,hero?31:0));
  setArms(pose);
 }
 const hide=()=>{root.visible=false;contact.visible=false;};
 return {root,contact,set,hide,materials};
}
