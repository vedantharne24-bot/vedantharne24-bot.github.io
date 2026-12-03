// A single-seater modelled entirely in code. Units are metres, +z is forward, +x is left.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), DS=THREE.DoubleSide;

function station(st,z){ // smooth interpolation of station rows [z, ...values], z descending
  const n=st.length; if(z>=st[0][0])return st[0].slice(1); if(z<=st[n-1][0])return st[n-1].slice(1);
  let i=0; while(z<st[i+1][0])i++;
  const a=st[Math.max(0,i-1)],b=st[i],c=st[i+1],d=st[Math.min(n-1,i+2)],h=c[0]-b[0],t=(z-b[0])/h;
  return b.slice(1).map((_,k)=>{k++;
    let m0=(c[k]-a[k])/((c[0]-a[0])||1),m1=(d[k]-b[k])/((d[0]-b[0])||1); const s=(c[k]-b[k])/h;
    if(Math.abs(s)<1e-6){m0=m1=0}else{const A=m0/s,B=m1/s; if(A<0)m0=0; if(B<0)m1=0; const q=A*A+B*B; if(q>9){const f=3/Math.sqrt(q);m0*=f;m1*=f}}
    const t2=t*t,t3=t2*t; return (2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*c[k]+(t3-t2)*h*m1;});
}
function grid(nu,nv,fn,{wrapV=false}={}){
  const pos=[],idx=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=fn(i/nu,j/nv);pos.push(p.x,p.y,p.z)}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  if(wrapV){const nr=g.attributes.normal;for(let i=0;i<=nu;i++){const a=i*(nv+1),b=a+nv;const n=V(nr.getX(a)+nr.getX(b),nr.getY(a)+nr.getY(b),nr.getZ(a)+nr.getZ(b)).normalize();nr.setXYZ(a,n.x,n.y,n.z);nr.setXYZ(b,n.x,n.y,n.z)}}
  return g;
}
// body loft: rows [z, centreX, halfWidth, yBottom, yTop, exponent]
function loft(st,{nu=70,nv=56,mod}={}){
  const z0=st[0][0],z1=st[st.length-1][0];
  return grid(nu,nv,(u,v)=>{const z=z0+(z1-z0)*u,[cx,w,yb,yt,n]=station(st,z),t=v*Math.PI*2-Math.PI/2,c=Math.cos(t),s=Math.sin(t);
    const p=V(cx+w*Math.sign(c)*Math.abs(c)**(2/n),(yb+yt)/2+(yt-yb)/2*Math.sign(s)*Math.abs(s)**(2/n),z);
    if(mod)mod(p,t,u);return p},{wrapV:true});
}
const FOIL=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,x=.5+.5*Math.cos(a),th=.6*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1015*x**4);FOIL.push([x,(a<Math.PI?1:-1)*th])}
// wing: f(s) -> {x,y,z,c(chord),a(angle),t(thickness)} ; leading edge at (y,z)
function wing(f,n=44){
  return grid(n,24,(u,v)=>{const s=u*2-1,k=f(s),i=Math.round(v*24)%25,[fx,ft]=FOIL[i],cam=-.16*Math.sin(Math.PI*fx);
    const X=fx*k.c,Y=(ft*(k.t??1)+cam)*k.c,ca=Math.cos(k.a),sa=Math.sin(k.a);
    return V(k.x,k.y+X*sa+Y*ca,k.z-(X*ca-Y*sa))},{wrapV:true});
}
function rod(a,b,r=.014,flat=.45){const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),10);g.scale(1,1,1);
  const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());g.scale(flat,1,1.7);g.applyQuaternion(q);g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return g}
function plate(pts,x,th=.012,holes){const s=new THREE.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:8});g.rotateY(-Math.PI/2);g.translate(x+th/2,0,0);return g}
const tube=(pts,r,seg=60)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),seg,r,12);
const box=(w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);return g};
const cyl=(r,r2,h,x,y,z,ax='y',seg=24)=>{const g=new THREE.CylinderGeometry(r,r2,h,seg);if(ax==='x')g.rotateZ(Math.PI/2);if(ax==='z')g.rotateX(Math.PI/2);g.translate(x,y,z);return g};

/* ---------- livery ---------- */
function decals(){
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const S=mk(4096,1024),a=S.getContext('2d'); // side: z from +3 (left) to -2.6, y 0..1.4 -> front at left
  const X=z=>(3-z)/5.6*4096,Y=y=>(1-y/1.4)*1024,F=(px,w=900,wd=125)=>`${w} ${px}px "Anybody Variable"`;
  const draw=(c,flip)=>{ // the right-hand side reads with the nose on the right
    c.save();if(flip){c.translate(4096,0)}
    const PX=z=>flip?-X(z):X(z);
    c.textBaseline='middle';c.textAlign='center';
    c.fillStyle='#14151a';try{c.fontStretch='extra-expanded'}catch{}
    c.font=F(118);c.fillText('HARNE',PX(-.28),Y(.345));
    c.fillStyle='#14151a';c.font=F(250);c.fillText('23',PX(-.98),Y(.655));
    c.font=F(62,700);c.fillText('VEDANT',PX(1.12),Y(.47));
    c.restore();
  };
  draw(a,false);const S2=mk(4096,1024);draw(S2.getContext('2d'),true);
  const T=mk(1024,2048),t=T.getContext('2d'); // top: x -0.5..0.5, z 3..1
  t.translate(512,0);t.textAlign='center';t.textBaseline='middle';t.fillStyle='#14151a';try{t.fontStretch='semi-expanded'}catch{}
  t.save();t.translate(0,(3-1.78)/2*2048);t.scale(1,-1);t.font=F(190);t.fillText('23',0,0);t.restore();
  const tex=c=>{const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x};
  return{L:tex(S),R:tex(S2),T:tex(T)};
}
export function makePaint(dec,uniforms){
  const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.32,metalness:.0,clearcoat:1,clearcoatRoughness:.06,side:DS,envMapIntensity:1});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,{dL:{value:dec.L},dR:{value:dec.R},dT:{value:dec.T}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;varying vec3 vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vON=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO;varying vec3 vON;uniform sampler2D dL,dR,dT;
vec3 livery(){
  vec3 bone=vec3(.87,.83,.75),red=vec3(.98,.075,.016),ink=vec3(.012,.0125,.016);
  float d=vO.z+vO.y*.95; float aa=fwidth(d);
  float cell=.135; float k=d/cell; float f=fract(k); float row=floor(k)*cell;
  float ramp=clamp((.95-row)/1.75,0.,1.);              // slashes thicken towards the rear
  float st=smoothstep(ramp+aa/cell,ramp-aa/cell,f); if(ramp<=.01)st=0.; if(ramp>=.99)st=1.;
  vec3 c=mix(bone,red,st);
  float low=smoothstep(.215,.205,vO.y-.02*vO.z*0.); c=mix(c,ink,low*step(vO.z,1.75));
  float tip=smoothstep(2.50,2.505,vO.z); c=mix(c,red,tip);
  return c;}`).replace('#include <color_fragment>',`#include <color_fragment>
{vec3 c=livery();vec3 n=normalize(vON);float u=(3.-vO.z)/5.6,v=vO.y/1.4;
 vec4 d=vec4(0.);
 if(n.x*sign(vO.x)>.35){ d=vO.x>0.?texture2D(dL,vec2(u,v)):texture2D(dR,vec2(1.-u,v)); }
 if(abs(n.y)>.6&&vO.z>1.2&&vO.y>.3){ d=texture2D(dT,vec2(vO.x+.5,1.-(3.-vO.z)/2.)); }
 if(abs(vO.x)<.40&&vO.z<.5&&vO.y<.5)d.a=0.; c=mix(c,d.rgb,d.a); diffuseColor.rgb=c;}`);};
  return m;
}

export function buildCar(){
  const dec=decals(),paint=makePaint(dec,{});
  const carbon=new THREE.MeshPhysicalMaterial({color:0x121317,roughness:.42,metalness:.2,clearcoat:.6,clearcoatRoughness:.25,side:DS});
  const dark=new THREE.MeshStandardMaterial({color:0x08090b,roughness:.85,side:DS});
  const red=new THREE.MeshPhysicalMaterial({color:0xf03a12,roughness:.34,clearcoat:1,clearcoatRoughness:.08,side:DS});
  const bone=new THREE.MeshPhysicalMaterial({color:0xe9e3d6,roughness:.36,clearcoat:1,clearcoatRoughness:.1,side:DS});
  const metal=new THREE.MeshStandardMaterial({color:0x9a9ca2,roughness:.28,metalness:1});
  const gun=new THREE.MeshStandardMaterial({color:0x3a3c42,roughness:.35,metalness:.9});
  const gold=new THREE.MeshStandardMaterial({color:0xd9a441,roughness:.32,metalness:1});
  const rubber=new THREE.MeshStandardMaterial({color:0x17171a,roughness:.88});
  const glow=new THREE.MeshBasicMaterial({color:0xff2a12}); glow.toneMapped=false;
  const car=new THREE.Group(),parts={};
  const P=(n)=>parts[n]||(parts[n]=new THREE.Group(),parts[n].name=n,car.add(parts[n]),parts[n]);
  const add=(n,g,m)=>{const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;P(n).add(x);return x};

  // --- nose and survival cell
  add('nose',loft([[2.80,0,.055,.205,.245,2.4],[2.74,0,.10,.185,.285,2.6],[2.55,0,.135,.18,.345,2.8],[2.2,0,.165,.195,.435,3],[1.8,0,.195,.21,.515,3.2],[1.42,0,.225,.2,.585,3.4],[1.28,0,.232,.2,.603,3.4]],{nu:60}),paint);
  const cock=(p)=>{const a=THREE.MathUtils.smoothstep(p.z,-.34,-.22)*(1-THREE.MathUtils.smoothstep(p.z,.42,.62)),b=1-THREE.MathUtils.smoothstep(Math.abs(p.x),.215,.262);if(p.y>.45&&a*b>0)p.y=THREE.MathUtils.lerp(p.y,.36,a*b)};
  add('chassis',loft([[1.28,0,.232,.2,.603,3.4],[1.0,0,.265,.175,.645,3.6],[.66,0,.31,.14,.672,4],[.3,0,.345,.11,.668,4.4],[-.1,0,.36,.09,.675,4.4],[-.4,0,.36,.08,.70,4],[-.62,0,.33,.08,.69,3.4]],{nu:150,nv:120,mod:cock}),paint);
  add('chassis',cyl(.225,.21,.02,0,.37,.1,'y',32),dark).scale.set(1,1,1.7);
  add('chassis',box(.36,.1,.2,0,.66,-.36),dark);                               // headrest
  const hr=add('chassis',tube([V(.2,.70,-.02),V(.205,.715,-.2),V(.13,.725,-.36),V(0,.73,-.4),V(-.13,.725,-.36),V(-.205,.715,-.2),V(-.2,.70,-.02)],.045),dark);
  // halo
  add('chassis',tube([V(.315,.66,-.42),V(.33,.80,-.3),V(.325,.865,-.02),V(.265,.885,.3),V(.13,.893,.5),V(0,.895,.555),V(-.13,.893,.5),V(-.265,.885,.3),V(-.325,.865,-.02),V(-.33,.80,-.3),V(-.315,.66,-.42)],.034,120),carbon);
  add('chassis',loft([[.60,0,.026,.60,.895,2.2],[.56,0,.034,.60,.905,2.2],[.50,0,.02,.62,.895,2.2]],{nu:12,nv:20}),carbon);
  add('chassis',rod(V(0,.64,.70),V(0,.885,.565),.026,.8),carbon);
  // driver
  const helm=new THREE.SphereGeometry(.135,40,32);helm.scale(.92,1.02,1.1);helm.translate(0,.705,-.07);
  const hm=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.2,clearcoat:1});
  hm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position-vec3(0.,.705,-.07);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <color_fragment>',`{float vis=smoothstep(.006,-.002,abs(vO.y-.016)-.036)*step(.02,vO.z);float st=step(.5,fract((vO.z-vO.y)*14.))*step(vO.z,.0);
    diffuseColor.rgb=mix(mix(vec3(.87,.83,.75),vec3(.95,.07,.015),max(st,step(.1,vO.y))),vec3(.01,.012,.02),vis);}`)};
  add('chassis',helm,hm);
  add('chassis',new THREE.TorusGeometry(.115,.03,10,30).rotateX(Math.PI/2).translate(0,.60,-.07),dark);
  // steering wheel
  add('chassis',box(.24,.13,.028,0,.60,.33),carbon);add('chassis',box(.1,.06,.03,0,.615,.327),new THREE.MeshBasicMaterial({color:0x8fe8c0}));
  [.14,-.14].forEach(x=>add('chassis',new THREE.CapsuleGeometry(.018,.11,4,10).translate(x,.595,.33),dark));
  // mirrors
  [1,-1].forEach(s=>{add('chassis',loft([[.64,s*.47,.05,.685,.735,2.6],[.61,s*.47,.095,.665,.755,3],[.555,s*.47,.095,.665,.755,3]],{nu:12,nv:24}),red);
    add('chassis',new THREE.PlaneGeometry(.17,.075).rotateY(Math.PI).translate(s*.47,.71,.55),metal);
    add('chassis',rod(V(s*.28,.64,.62),V(s*.42,.70,.60),.012),carbon);add('chassis',rod(V(s*.45,.60,.56),V(s*.45,.67,.59),.01),carbon)});
  add('chassis',rod(V(0,.62,1.06),V(0,.72,1.07),.007,1),carbon);

  // --- engine cover + airbox
  add('cover',loft([[-.40,0,.10,.79,.945,3],[-.46,0,.135,.70,.985,3],[-.6,0,.165,.60,.985,2.8],[-.8,0,.225,.40,.955,2.5],[-1.1,0,.25,.3,.875,2.2],[-1.45,0,.205,.26,.745,2],[-1.8,0,.135,.26,.60,2],[-2.1,0,.085,.28,.475,2],[-2.28,0,.06,.3,.42,2]],{nu:90}),paint);
  add('cover',loft([[-.388,0,.085,.80,.93,3],[-.395,0,.085,.80,.93,3],[-.6,0,.05,.82,.9,3]],{nu:8,nv:28}),dark);
  const fin=plate([[-.95,.86],[-1.1,.94],[-1.5,.93],[-2.02,.80],[-2.08,.46],[-1.5,.70]],0,.008);add('cover',fin,paint);
  add('cover',box(.2,.035,.07,0,1.015,-.52),new THREE.MeshStandardMaterial({color:0xffd21f,roughness:.5}));add('cover',box(.05,.05,.06,0,.985,-.52),carbon);
  add('cover',cyl(.05,.055,.16,0,.375,-2.32,'z'),gun);add('cover',cyl(.04,.04,.17,0,.375,-2.325,'z'),dark);

  // --- sidepods
  for(const s of[1,-1]){const n=s>0?'podL':'podR';
    add(n,loft([[.46,s*.535,.185,.36,.575,3.6],[.40,s*.545,.215,.325,.600,3.6],[.15,s*.56,.235,.255,.612,3.2],[-.25,s*.55,.25,.175,.59,2.9],[-.7,s*.49,.255,.115,.52,2.6],[-1.1,s*.38,.225,.10,.43,2.4],[-1.45,s*.27,.165,.10,.35,2.2],[-1.8,s*.19,.10,.12,.27,2.2]],{nu:80,mod:(p)=>{ // undercut beneath the inlet
        const k=THREE.MathUtils.smoothstep(p.z,-.9,-.2)*THREE.MathUtils.smoothstep(.34,.0,Math.max(0,p.y-.12));if(p.y<.46&&s*p.x>.5)p.x-=s*.16*THREE.MathUtils.smoothstep(.46-p.y,0,.3)*THREE.MathUtils.smoothstep(p.z,-.9,-.1)}}),paint);
    add(n,loft([[.464,s*.535,.16,.385,.55,3.6],[.462,s*.535,.16,.385,.55,3.6],[.30,s*.53,.13,.4,.53,3.6]],{nu:6,nv:30}),dark);
    for(let i=0;i<6;i++)add(n,box(.15,.006,.028,s*(.50-.012*i),.578-.02*i,-.30-.1*i),dark).rotation.x=0;
    add(n,plate([[.95,.10],[.98,.34],[.80,.40],[.55,.33],[.5,.10]],s*.40,.01),carbon);
    add(n,plate([[.86,.10],[.88,.27],[.72,.30],[.5,.10]],s*.52,.01),carbon);
  }

  // --- floor, plank, diffuser
  {const out=[[1.05,.30],[.92,.52],[.7,.70],[.4,.785],[-.6,.79],[-1.12,.77],[-1.32,.62],[-1.46,.52],[-1.85,.46],[-2.05,.44]];
   const sh=new THREE.Shape();out.forEach(([z,x],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));out.slice().reverse().forEach(([z,x])=>sh.lineTo(-x,-z));sh.closePath();
   const g=new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2});g.rotateX(-Math.PI/2);g.scale(1,1,-1);g.scale(1,1,-1);g.translate(0,.055,0);add('floor',g,carbon);
   add('floor',box(.3,.02,2.9,0,.045,-.5),new THREE.MeshStandardMaterial({color:0x6b4a2a,roughness:.8}));
   for(const s of[1,-1]){ add('floor',grid(40,2,(u,v)=>{const z=.35-u*1.45;return V(s*(.79+.012*Math.sin(u*9)+v*.012),.06+v*(.05+.03*Math.sin(u*3.1)),z)}),carbon);
     for(let i=0;i<4;i++)add('floor',grid(16,1,(u,v)=>V(s*(.34+i*.085+u*(.03+i*.03)),.06+v*(.16-.015*i)*(1-u*.4),1.02-i*.05-u*.42)),carbon);
     add('floor',plate([[-1.5,.06],[-1.5,.14],[-2.0,.33],[-2.3,.36],[-2.3,.10],[-1.8,.06]],s*.50,.012),carbon);
     for(const k of[.17,.34])add('floor',plate([[-1.6,.07],[-2.28,.33],[-2.28,.16]],s*k,.008),carbon);}
   add('floor',grid(24,20,(u,v)=>{const x=(v*2-1)*.5;return V(x,.065+.27*u*u*(1-.12*(v*2-1)**4),-1.5-.8*u)}),carbon);
   add('floor',box(.12,.16,.05,0,.30,-2.36),carbon);
   for(let i=0;i<5;i++)add('floor',box(.075,.018,.02,0,.245+i*.028,-2.39),glow);
  }

  // --- front wing
  for(let k=0;k<4;k++){
    const g=wing(s=>{const a=Math.abs(s),mid=THREE.MathUtils.smoothstep(a,.08,.32),out=THREE.MathUtils.smoothstep(a,.72,1);
      return{x:s*.955,y:.085+k*.038+(1-mid)*(k<1?.075:.06)+out*.045*(1+k*.1)-Math.sin(a*Math.PI)*.012,z:2.98-k*.125-out*.16-(1-mid)*.02*k-a*.06,c:(.2-.012*k)*(k===0?1.1:1)*(1-.25*out),a:.05+k*.17*(.45+.55*mid)-out*.1,t:.9}});
    add('fwing',g,k===0?carbon:k===3?red:k===2?paintless(bone):carbon);
  }
  function paintless(m){return m}
  for(const s of[1,-1]){add('fwing',grid(30,10,(u,v)=>{const z=2.93-u*.72;const top=.16+.17*THREE.MathUtils.smoothstep(u,.0,.55)-.02*u;return V(s*(.955+.028*Math.sin(v*1.6)+.03*u),.05+(top-.05)*v,z)}),red);
    add('fwing',grid(24,6,(u,v)=>V(s*(.95+v*.07),.055+.01*Math.sin(u*3),2.9-u*.66)),carbon);
    add('fwing',rod(V(s*.075,.2,2.62),V(s*.085,.15,2.8),.016,.5),carbon);}

  // --- rear wing
  add('rwing',wing(s=>{const o=THREE.MathUtils.smoothstep(Math.abs(s),.7,1);return{x:s*.5,y:.79-.035*(1-o*.4)*Math.cos(s*1.3),z:-2.02,c:.27,a:.22,t:1}}),carbon);
  const flap=new THREE.Group();flap.position.set(0,.925,-2.43);P('rwing').add(flap);
  {const g=wing(s=>({x:s*.492,y:0,z:0,c:.2,a:0,t:.8}));g.translate(0,0,.19);const m=new THREE.Mesh(g,red);m.castShadow=true;flap.add(m)}
  for(const s of[1,-1]){const g=grid(30,20,(u,v)=>{const y=.40+.56*v,wz=.30+.18*THREE.MathUtils.smoothstep(v,.3,.7);const zc=-2.2-.04*v;return V(s*(.505-.035*(1-THREE.MathUtils.smoothstep(v,.0,.45))-(v>.93?(v-.93)*.5:0)),y,zc+wz/2-u*wz)});add('rwing',g,paint);}
  add('rwing',wing(s=>({x:s*.47,y:.40,z:-2.08,c:.2,a:.35,t:.9})),carbon);
  for(const s of[1,-1])add('rwing',tube([V(s*.06,.40,-2.15),V(s*.06,.62,-2.05),V(s*.06,.83,-2.03),V(s*.06,.855,-2.12)],.015,30),carbon);
  add('rwing',box(.05,.05,.12,0,.9,-2.22),carbon);

  // --- power unit (hidden under the cover until it opens)
  {const n='engine';add(n,box(.34,.2,.62,0,.28,-1.0),gun);
   for(const s of[1,-1]){const h=box(.15,.14,.56,0,0,0);h.rotateZ(s*-.75);h.translate(s*.17,.43,-1.0);add(n,h,metal);
     for(let i=0;i<3;i++){add(n,cyl(.045,.045,.06,s*.24,.49,-.82-.18*i,'y'),red);
       add(n,tube([V(s*.23,.37,-.82-.18*i),V(s*.34,.33,-.86-.18*i),V(s*.33,.24,-1.1-.1*i),V(s*.2,.28,-1.42),V(s*.08,.38,-1.5)],.026,24),gold)}}
   add(n,cyl(.05,.05,.5,0,.5,-1.0,'z'),gun);
   add(n,new THREE.TorusGeometry(.1,.045,14,36).translate(0,.42,-1.46),metal);add(n,cyl(.06,.045,.14,0,.42,-1.46,'z'),gun);
   add(n,new THREE.TorusGeometry(.085,.04,14,36).translate(0,.46,-.62),metal);add(n,cyl(.055,.035,.12,0,.46,-.58,'z'),gun);
   add(n,box(.5,.12,.34,0,.17,-.45),new THREE.MeshStandardMaterial({color:0xff7a1a,roughness:.45,metalness:.3}));
   for(let i=0;i<5;i++)add(n,box(.44,.016,.03,0,.235,-.57+i*.06),gun);
   add(n,loft([[-1.4,0,.15,.14,.36,3],[-1.7,0,.12,.14,.34,3],[-2.1,0,.085,.18,.34,3]],{nu:20,nv:30}),gun);
   for(const s of[1,-1]){const r=box(.04,.3,.5,0,0,0);r.rotateY(s*.45);r.rotateZ(s*.3);r.translate(s*.47,.38,-.1);add(n,r,metal)}}

  // --- suspension
  const FZ=1.80,RZ=-1.80;
  for(const s of[1,-1]){const hub=(y,z,x=.64)=>V(s*x,y,z),c=(x,y,z)=>V(s*x,y,z);
    [[c(.2,.5,2.0),hub(.50,FZ+.02)],[c(.22,.52,1.5),hub(.50,FZ-.02)],[c(.17,.26,2.02),hub(.24,FZ+.02)],[c(.2,.24,1.46),hub(.24,FZ-.02)],[c(.2,.24,1.78),hub(.46,FZ)],[c(.19,.42,2.06),hub(.42,FZ+.12)]].forEach(([a,b])=>add('susp',rod(a,b,.016),carbon));
    [[c(.14,.42,-1.5),hub(.48,RZ+.02,.58)],[c(.1,.42,-2.0),hub(.48,RZ-.02,.58)],[c(.16,.2,-1.4),hub(.24,RZ+.02,.58)],[c(.1,.2,-2.05),hub(.24,RZ-.02,.58)],[c(.15,.44,-1.7),hub(.26,RZ,.58)]].forEach(([a,b])=>add('susp',rod(a,b,.016),carbon));
    add('susp',cyl(.03,.03,.5,s*.36,.35,RZ,'x'),gun)}

  // --- wheels
  const wheels=[],bandM=new THREE.MeshStandardMaterial({color:0xffd21f,roughness:.6,side:DS});
  function wheel(name,s,z,w,cx,comp){
    const g=P(name);g.position.set(s*cx,.36,z);g.userData.home=g.position.clone();const sp=new THREE.Group();g.add(sp);
    const R=.36,h=w/2,pr=[[.225,-h*.86],[.25,-h*.97],[.30,-h*1.0],[.335,-h*.95],[.352,-h*.84],[.36,-h*.6],[.36,h*.6],[.352,h*.84],[.335,h*.95],[.30,h],[.25,h*.97],[.225,h*.86]];
    const ty=new THREE.LatheGeometry(pr.map(([r,y])=>new THREE.Vector2(r,y)),72);ty.rotateZ(Math.PI/2);
    const M=(geo,m)=>{const q=new THREE.Mesh(geo,m);q.castShadow=true;q.receiveShadow=true;sp.add(q);return q};M(ty,rubber);
    const band=bandM;
    for(const o of[1,-1])for(const k of[0,1]){const r=new THREE.RingGeometry(.283,.302,48,1,k*Math.PI+.35,Math.PI-.9);r.rotateY(Math.PI/2);r.translate(o*(h*1.0+.002),0,0);M(r,band).userData.band=true}
    M(cyl(.222,.222,w*.9,0,0,0,'x',56),gun);
    for(const o of[1,-1]){const d=new THREE.LatheGeometry([[0,.0],[.05,.004],[.07,-.02],[.16,-.028],[.205,-.006],[.226,.012],[.226,-.02]].map(([r,y])=>new THREE.Vector2(r,y)),56);d.rotateZ(-o*Math.PI/2);d.translate(o*h*.9,0,0);M(d,carbon);
      for(let i=0;i<10;i++){const b=new THREE.BoxGeometry(.012,.12,.02);b.translate(o*(h*.9-.016),.145,0);b.rotateX(i/10*Math.PI*2);M(b,i%5===0?red:gun)}
      M(cyl(.035,.04,.05,o*(h*.9+.012),0,0,'x',6),s>0?red:bone)}
    const brake=new THREE.Mesh(new THREE.TorusGeometry(.215,.012,10,48).rotateY(Math.PI/2).translate(s*h*.86,0,0),new THREE.MeshBasicMaterial({color:0xff5a1a,transparent:true,opacity:0}));sp.add(brake);
    wheels.push({g,sp,s,front:z>0,brake:brake.material});
  }
  const Y=0xffd21f;wheel('wFL',1,FZ,.32,.80,Y);wheel('wFR',-1,FZ,.32,.80,Y);wheel('wRL',1,RZ,.41,.765,Y);wheel('wRR',-1,RZ,.41,.765,Y);
  // winglets over the front tyres
  for(const s of[1,-1])add('susp',grid(20,4,(u,v)=>V(s*(.62+v*.05),.50+.22*Math.sin(u*1.9+.2)*1.0,FZ+.24-u*.5)),carbon);

  // soft contact shadow
  const sc=document.createElement('canvas');sc.width=256;sc.height=512;const x=sc.getContext('2d');x.filter='blur(22px)';x.fillStyle='#000';x.fillRect(58,60,140,392);x.fillRect(38,96,180,80);x.fillRect(38,336,180,80);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.2,7.2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,opacity:.85,depthWrite:false}));sh.position.y=.012;car.add(sh);

  // --- exploded view: direction each assembly travels
  const EX={nose:V(0,.15,.95),fwing:V(0,-.05,1.75),chassis:V(0,.28,0),cover:V(0,1.25,-.35),engine:V(0,.22,-.55),podL:V(1.0,.12,-.1),podR:V(-1.0,.12,-.1),floor:V(0,-.02,0),rwing:V(0,.55,-1.15),susp:V(0,.05,0),wFL:V(1.05,0,.55),wFR:V(-1.05,0,.55),wRL:V(1.05,0,-.75),wRR:V(-1.05,0,-.75)};
  let spin=0;
  return{group:car,parts,wheels,bandM,shadow:sh,mats:{paint,carbon,red,bone},
    update({dist=0,steer=0,explode=0,focus=null,drs=0,brake=0,lift=0,t=0,jack=0}){
      spin=dist/.36;
      for(const w of wheels){w.sp.rotation.x=spin;w.g.rotation.y=w.front?steer*.28:0;w.brake.opacity=brake*(w.front?.95:.6)}
      flap.rotation.x=THREE.MathUtils.lerp(.72,.08,drs);
      for(const k in EX){const p=parts[k],h=p.userData.home,e=explode,f=focus&&focus[k]||0;
        p.position.set((h?h.x:0)+EX[k].x*e*(1+.18*f),(h?h.y:0)+EX[k].y*e*(1+.18*f)+(e>0?lift*e:0)+(h?0:jack),(h?h.z:0)+EX[k].z*e*(1+.18*f))}
      sh.material.opacity=.85*(1-.35*explode);
      glow.color.setScalar(1).set(Math.sin(t*9)>-.2?0xff2a12:0x3a0804);
    }};
}
