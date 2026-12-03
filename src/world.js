// The circuit and everything around it, plus the sky and the wind-tunnel studio.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import glyphs from './glyphs.json';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), DS=THREE.DoubleSide, sm=THREE.MathUtils.smoothstep;
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

/* ---------- racing line ---------- */
const PTS=[[0,-200],[0,0],[0,200],[0,420],[60,560],[200,620],[330,545],[345,400],[262,290],[238,165],[335,60],[478,18],[560,-100],[500,-240],[360,-262],[250,-182],[150,-300],[62,-382],[0,-310]];
const curve=new THREE.CatmullRomCurve3(PTS.map(([x,z])=>V(x,0,z)),true,'centripetal');curve.arcLengthDivisions=4000;
export const L=curve.getLength();const N=1800,P=[],T=[],K=[];
for(let i=0;i<N;i++){P.push(curve.getPointAt(i/N));T.push(curve.getTangentAt(i/N))}
for(let i=0;i<N;i++){const a=T[(i-6+N)%N],b=T[(i+6)%N];let d=Math.atan2(b.x,b.z)-Math.atan2(a.x,a.z);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;K.push(d/(12*L/N))}
export function frame(s,out={p:V(),t:V(),l:V(),k:0}){ // position, tangent, left vector, curvature at distance s
  s=((s%L)+L)%L;const f=s/L*N,i=Math.floor(f)%N,j=(i+1)%N,u=f-Math.floor(f);
  out.p.lerpVectors(P[i],P[j],u);out.t.lerpVectors(T[i],T[j],u).normalize();out.l.set(out.t.z,0,-out.t.x);out.k=K[i]*(1-u)+K[j]*u;return out}
export const mapPoints=()=>P.filter((_,i)=>i%6===0).map(p=>[p.x,p.z]);
export const at=(s,lat=0,y=0)=>{const f=frame(s);return V().copy(f.p).addScaledVector(f.l,lat).setY(y)};

function ribbon(l0,l1,y0,y1,{from=0,to=L,step=2.2,nl=1,uvS=1,test}={}){
  const pos=[],uv=[],idx=[];const n=Math.ceil((to-from)/step);const f={p:V(),t:V(),l:V(),k:0};let row=0,prev=false;
  for(let i=0;i<=n;i++){const s=from+(to-from)*i/n;frame(s,f);const on=!test||test(s,f.k);
    if(on){for(let j=0;j<=nl;j++){const q=j/nl,lat=l0+(l1-l0)*q,y=y0+(y1-y0)*q;pos.push(f.p.x+f.l.x*lat,y,f.p.z+f.l.z*lat);uv.push(uvS===1?lat:q,s)}
      if(prev)for(let j=0;j<nl;j++){const a=(row-1)*(nl+1)+j,b=a+1,c=a+nl+1,d=c+1;idx.push(a,b,c,b,d,c)}row++}
    prev=on}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const WET=`
if(uWet>.005){vec3 vd=normalize(cameraPosition-vW);float fr=pow(1.-clamp(vd.y,0.,1.),2.4);float pud=smoothstep(.40,.60,vn(vW.xz*.16)*.65+vn(vW.xz*.55)*.35)*uWet;
 vec2 rip=vec2(0.);for(int k=0;k<2;k++){vec2 q=vW.xz*(1.6+float(k)*.9)+float(k)*7.3;vec2 id=floor(q);vec2 f=fract(q)-.5;float h=h21(id);float T=fract(uTime*(.9+h*.5)+h*9.);f-=(vec2(h21(id+3.1),h21(id+8.7))-.5)*.4;float d=length(f);float ring=sin((d-T*.5)*46.)*smoothstep(.10,0.,abs(d-T*.5))*(1.-T);rip+=normalize(f+1e-4)*ring;}
 vec4 rp=uReflM*vec4(vW,1.);vec2 ru=rp.xy/rp.w+rip*.010*pud+(vec2(vn(vW.xz*7.),vn(vW.xz*7.+9.))-.5)*mix(.03,.004,pud);float bl=mix(.075,.010,pud);vec3 rf=vec3(0.);for(int k=0;k<7;k++){float o=(float(k)-3.)/3.;rf+=min(texture2D(tRefl,ru+vec2(0.,o*bl)).rgb,vec3(1.15));}rf/=7.;
 diffuseColor.rgb*=mix(1.,mix(.55,.28,pud),uWet);totalEmissiveRadiance+=rf*(.05+.95*fr)*mix(.50,.95,pud)*uWet*uReflOn;}
`;
function patch(m,uniforms,color,rough='',wet=true){m.defines={...(m.defines||{}),USE_UV:''};m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vR;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=uv;vW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vR;varying vec3 vW;uniform float uNight,uTime,uL,uWet,uReflOn;uniform sampler2D tRefl;uniform mat4 uReflM;\n'+NOISE).replace('#include <color_fragment>','#include <color_fragment>\n'+color).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough+(wet?'roughnessFactor=mix(roughnessFactor,.36,uWet);':'')).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(wet?WET:''))};m.customProgramCacheKey=()=>color+rough+wet;return m}

export function buildWorld(U){ // U: shared uniforms {uNight,uTime,uL}
  const g=new THREE.Group(); U.uL={value:L};U.uWet={value:0};U.uReflOn={value:0};U.tRefl={value:new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1)};U.tRefl.value.needsUpdate=true;U.uReflM={value:new THREE.Matrix4()};const surf=[];
  // asphalt
  const road=new THREE.Mesh(ribbon(-7.6,7.6,.0,.0,{nl:8}),patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:0,side:DS}),U,`
   float a=abs(vR.x);float n=vn(vR*vec2(3.,3.))*.5+vn(vR*vec2(14.,9.))*.5;
   vec3 c=vec3(.052,.054,.062)*(.8+.45*n);
   float line=smoothstep(3.2,.4,abs(vR.x-sin(vR.y*.011)*2.6));c*=1.-.42*line*(.7+.3*vn(vR*vec2(6.,.12)));
   c*=.9+.2*vn(vec2(vR.x*.5,vR.y*.03)*2.);
   float e=smoothstep(6.72,6.78,a)*smoothstep(6.98,6.92,a);c=mix(c,vec3(.72,.70,.66),e*.9);
   float ds=vR.y-200.;                                                     // grid slots and start line
   if(ds>-70.&&ds<14.){float lane=step(0.,vR.x);float q=mod(ds+lane*8.,16.)-3.;float x=abs(abs(vR.x)-3.);
     float box=step(x,1.35)*step(abs(q-.12),.12)+step(abs(x-1.35),.09)*step(q,.1)*step(-2.6,q);c=mix(c,vec3(.75,.73,.68),clamp(box,0.,1.)*step(ds,6.));}
   if(ds>7.&&ds<9.4&&a<6.7){vec2 k=floor(vec2(vR.x,ds-7.)/.6);c=mix(c,vec3(mod(k.x+k.y,2.)>.5?.8:.03),1.);}
   float pool=.72+.55*pow(.5+.5*cos(vR.y*6.2832/48.),2.);c*=mix(1.,pool,uNight);
   diffuseColor.rgb=c;`,`roughnessFactor=mix(.78,.46,uNight*(.35+.65*smoothstep(3.2,.4,abs(vR.x-sin(vR.y*.011)*2.6))));`));
  road.position.y=.0;road.receiveShadow=true;g.add(road);surf.push(road);
  // kerbs
  const kerbM=patch(new THREE.MeshStandardMaterial({roughness:.55,side:DS}),U,`float k=step(.5,fract(vR.y/3.2));diffuseColor.rgb=mix(vec3(.80,.77,.70),vec3(.82,.06,.015),k)*(.92+.12*vn(vR*9.));`);
  for(const s of[1,-1])g.add(Object.assign(new THREE.Mesh(ribbon(s*6.95,s*8.5,.02,.11,{test:(q,k)=>Math.abs(k)>.0052}),kerbM),{receiveShadow:true}));for(const s of g.children.slice(-2))surf.push(s);
  // striped run-off: bands that follow the racing line, like a test-track
  const runM=patch(new THREE.MeshStandardMaterial({roughness:.8,side:DS}),U,`float a=abs(vR.x)-8.;float b=a/2.35;float id=floor(b);float f=fract(b);
    vec3 ink=vec3(.035,.037,.046),red=vec3(.78,.07,.02),bone=vec3(.70,.67,.60);
    vec3 c=mod(id,2.)<.5?red:ink; if(mod(id,4.)>2.5)c=bone*.82; c=mix(c,ink,smoothstep(.04,0.,f)+smoothstep(.96,1.,f));c*=.85+.25*vn(vR*vec2(4.,1.5));
    c*=mix(1.,.62,uNight);diffuseColor.rgb=c;`);
  const runTest=q=>{for(let d=-40;d<=40;d+=20)if(Math.abs(frame(q+d).k)>.0058)return true;return false};
  for(const s of[1,-1])g.add(Object.assign(new THREE.Mesh(ribbon(s*8,s*24.2,.005,.005,{test:runTest}),runM),{receiveShadow:true}));for(const s of g.children.slice(-2))surf.push(s);
  // ground
  const ground=new THREE.Mesh(new THREE.CircleGeometry(2600,64).rotateX(-Math.PI/2),patch(new THREE.MeshStandardMaterial({roughness:1}),U,`
    vec2 w=vW.xz;float mow=step(.5,fract((w.x+w.y*.35)/22.));float n=vn(w*.05)*.6+vn(w*.6)*.4;
    vec3 day=mix(vec3(.055,.062,.040),vec3(.072,.080,.050),mow)*(.75+.5*n);
    float hgt=vn(w*.006)*6.+vn(w*.017)*2.2;float cl=abs(fract(hgt)-.5);float ct=smoothstep(.035*2.,.0,cl-.0)*1.;float fw=fwidth(hgt);ct=smoothstep(fw*1.6,fw*.4,cl)*smoothstep(.5,.1,fw);
    vec3 nite=vec3(.012,.014,.022)+vec3(.05,.052,.075)*ct;
    diffuseColor.rgb=mix(day,nite,uNight);`,'',false));
  ground.position.set(260,-.03,60);ground.receiveShadow=true;g.add(ground);surf.push(ground);

  // barriers with advertising boards
  const ad=document.createElement('canvas');ad.width=4096;ad.height=64;{const c=ad.getContext('2d');const W=[['VEDANT HARNE','#101115','#ece5d6'],['23','#f5401a','#101115'],['PYTHON','#ece5d6','#101115'],['BUILD TEST MEASURE','#101115','#ff5a30'],['PYTORCH','#ece5d6','#101115'],['FASTAPI','#f5401a','#101115'],['REACT','#101115','#ece5d6'],['POSTGRES','#ece5d6','#101115']];
    try{c.fontStretch='extra-expanded'}catch{}let x=0;const w=[700,260,440,900,480,470,346,500];W.forEach(([t,b,f],i)=>{c.fillStyle=b;c.fillRect(x,0,w[i],64);c.fillStyle=f;c.font='900 44px "Anybody Variable"';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x+w[i]/2,34);x+=w[i]})}
  const adT=new THREE.CanvasTexture(ad);adT.wrapS=adT.wrapT=THREE.RepeatWrapping;adT.colorSpace=THREE.SRGBColorSpace;adT.anisotropy=8;
  const inTunnel=(q)=>q>572&&q<868;
  for(const s of[1,-1]){const geo=ribbon(s*25,s*25,.0,1.15,{uvS:0,test:q=>!inTunnel(q)});const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++){const q=uv.getX(i),d=uv.getY(i);uv.setXY(i,(s>0?1:-1)*d/64,q)}
    const m=new THREE.MeshStandardMaterial({map:adT,roughness:.6,side:DS,emissive:0xffffff,emissiveMap:adT,emissiveIntensity:.12});g.add(new THREE.Mesh(geo,m));}
  // catch fence
  const fc=document.createElement('canvas');fc.width=fc.height=128;{const c=fc.getContext('2d');c.strokeStyle='rgba(200,205,220,.55)';c.lineWidth=2;for(let i=0;i<=128;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.moveTo(0,i);c.lineTo(128,i);c.stroke()}c.fillStyle='rgba(200,205,220,.9)';c.fillRect(0,0,6,128)}
  const ft=new THREE.CanvasTexture(fc);ft.wrapS=ft.wrapT=THREE.RepeatWrapping;
  for(const s of[1,-1]){const geo=ribbon(s*25.2,s*24.4,1.15,4.2,{uvS:0,test:q=>!inTunnel(q)});const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)/3,uv.getX(i));
    g.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:ft,transparent:true,opacity:.32,depthWrite:false,side:DS,fog:true})))}

  // grandstands with a crowd
  const stands=[],crowdP=[],crowdC=[],roof=[];const cc=[[.93,.9,.83],[1,.28,.1],[.25,.27,.33],[.9,.75,.2],[.4,.5,.8],[.6,.12,.06]];
  const STAND=[[150,1],[150,-1],[262,1],[262,-1],[345,1],[345,-1],[425,-1],[960,-1],[1130,1],[1350,-1],[1560,1],[1770,1],[1980,-1],[2200,1],[2420,-1],[2560,1]];
  for(const[s0,side]of STAND){for(let k=0;k<3;k++){const s=s0+k*24;const f=frame(s),o=V().copy(f.p).addScaledVector(f.l,side*30);const m=new THREE.Matrix4().makeBasis(f.l.clone().multiplyScalar(side),V(0,1,0),f.t.clone().multiplyScalar(side)).setPosition(o);
      for(let r=0;r<9;r++){const b=new THREE.BoxGeometry(1.3,.5+r*.85,22.5);b.translate(r*1.3,(.5+r*.85)/2+1,0);b.applyMatrix4(m);stands.push(b);
        for(let q=0;q<40;q++){if(rnd()<.14)continue;const v=V(r*1.3+(rnd()-.5)*.5,1.95+r*.85+rnd()*.25,(q/39-.5)*21.6+(rnd()-.5)*.3).applyMatrix4(m);crowdP.push(v.x,v.y,v.z);const c=cc[Math.floor(rnd()**1.6*cc.length)],w=.55+rnd()*.45;crowdC.push(c[0]*w,c[1]*w,c[2]*w)}}
      const rf=new THREE.BoxGeometry(14,.3,23.5);rf.rotateZ(.09);rf.translate(6,14.2,0);rf.applyMatrix4(m);roof.push(rf);
      for(const z of[-11,11]){const c=new THREE.CylinderGeometry(.22,.22,14,8);c.translate(11.5,7,z);c.applyMatrix4(m);roof.push(c)}}}
  g.add(new THREE.Mesh(mergeGeometries(stands),new THREE.MeshStandardMaterial({color:0x2a2c34,roughness:.9})));
  const roofM=new THREE.MeshStandardMaterial({color:0xd9d2c3,roughness:.6});g.add(new THREE.Mesh(mergeGeometries(roof.map(x=>x.toNonIndexed())),roofM));
  const crg=new THREE.BufferGeometry();crg.setAttribute('position',new THREE.Float32BufferAttribute(crowdP,3));crg.setAttribute('color',new THREE.Float32BufferAttribute(crowdC,3));
  const crowd=new THREE.ShaderMaterial({uniforms:{...U,uPix:{value:1},fogC:{value:new THREE.Color()},fogD:{value:.002}},vertexColors:true,vertexShader:`varying vec3 vC;varying float vF,vR;uniform float uPix,uTime;float h(float n){return fract(sin(n)*43758.5);}
    void main(){vC=color;vec3 p=position;float id=p.x*12.9+p.z*78.2;p.y+=.12*abs(sin(uTime*2.+id));vec4 m=modelViewMatrix*vec4(p,1.);vF=-m.z;vR=step(.9965,h(id+floor(uTime*5.+h(id)*9.)));gl_PointSize=clamp(uPix*430./-m.z,1.,26.)*(1.+vR*.9);gl_Position=projectionMatrix*m;}`,
    fragmentShader:`varying vec3 vC;varying float vF,vR;uniform float uNight,fogD;uniform vec3 fogC;void main(){vec2 q=gl_PointCoord-.5;q.y*=.72;float d=length(q);if(d>.36)discard;float f=1.-exp(-fogD*fogD*vF*vF);vec3 c=vC*mix(.62,.42,uNight)*(1.15-q.y*.8);c+=vR*2.6;gl_FragColor=vec4(mix(c,fogC,f),1.);}`});
  const crowdPts=new THREE.Points(crg,crowd);crowdPts.frustumCulled=false;g.add(crowdPts);

  // floodlight masts
  const mast=[],heads=[],n=Math.floor(L/48);const glowP=[];
  for(let i=0;i<n;i++){const s=i*L/n;if(inTunnel(s))continue;for(const side of(i%2?[1]:[-1])){const f=frame(s),p=V().copy(f.p).addScaledVector(f.l,side*28.5);const c=new THREE.CylinderGeometry(.16,.34,24,8);c.translate(p.x,12,p.z);mast.push(c);
     const h=new THREE.BoxGeometry(.5,1.7,4.6);h.rotateZ(-.5);const m=new THREE.Matrix4().makeBasis(f.l.clone().multiplyScalar(side),V(0,1,0),f.t.clone().multiplyScalar(side)).setPosition(p.x,24.4,p.z);h.applyMatrix4(m);heads.push(h);glowP.push(p.x-f.l.x*side*.5,24.3,p.z-f.l.z*side*.5)}}
  g.add(new THREE.Mesh(mergeGeometries(mast),new THREE.MeshStandardMaterial({color:0x3a3d46,roughness:.6,metalness:.4})));
  const headM=new THREE.MeshBasicMaterial({color:0x555761});g.add(new THREE.Mesh(mergeGeometries(heads),headM));
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(glowP,3));
  const glowM=new THREE.ShaderMaterial({uniforms:{...U,uPix:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform float uPix;varying float vF;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vF=-m.z;gl_PointSize=clamp(uPix*9000./-m.z,6.,300.*uPix);gl_Position=projectionMatrix*m;}`,
    fragmentShader:`uniform float uNight;varying float vF;void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=length(q);float a=pow(max(0.,1.-d),3.2)*.55+.35*pow(max(0.,1.-abs(q.y)*7.),2.)*pow(max(0.,1.-abs(q.x)),2.);gl_FragColor=vec4(vec3(.86,.92,1.)*a*uNight*exp(-vF*.0012)*smoothstep(4.,20.,vF),1.);}`});
  const glow=new THREE.Points(gg,glowM);glow.frustumCulled=false;g.add(glow);

  // skyline
  const sky=[];for(let i=0;i<150;i++){const a=rnd()*Math.PI*2,r=900+rnd()*500,h=20+rnd()**3*190,w=22+rnd()*34;const b=new THREE.BoxGeometry(w,h,w);b.translate(270+Math.cos(a)*r,h/2-2,100+Math.sin(a)*r);sky.push(b)}
  const skyM=new THREE.ShaderMaterial({uniforms:{...U,fogC:{value:new THREE.Color()}},vertexShader:`varying vec3 vP,vN2;void main(){vP=position;vN2=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vP,vN2;uniform float uNight;uniform vec3 fogC;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
     void main(){float u=abs(vN2.x)>.5?vP.z:vP.x;vec2 c=floor(vec2(u/3.2,vP.y/4.));vec2 f=fract(vec2(u/3.2,vP.y/4.));float w=step(.72,h(c))*step(.2,f.x)*step(f.x,.75)*step(.25,f.y)*step(f.y,.75)*step(abs(vN2.y),.5);
     vec3 b=fogC*mix(.62,.5,uNight);vec3 lit=mix(vec3(1.,.72,.4),vec3(.7,.85,1.),step(.7,h(c+3.)));gl_FragColor=vec4(b+lit*w*mix(.10,.55,uNight)*h(c+7.),1.);}`});
  const skyline=new THREE.Mesh(mergeGeometries(sky),skyM);g.add(skyline);

  // tunnel: concrete tube with light bars
  {const pos=[],uv=[],idx=[],n=90,m=20;const f={p:V(),t:V(),l:V(),k:0};for(let i=0;i<=n;i++){const s=575+i*290/n;frame(s,f);for(let j=0;j<=m;j++){const a=j/m*Math.PI;const x=Math.cos(a)*10.2,y=Math.sin(a)**.7*7.6;pos.push(f.p.x+f.l.x*x,y,f.p.z+f.l.z*x);uv.push(j/m,s)}}
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;idx.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}
   const t=new THREE.BufferGeometry();t.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));t.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));t.setIndex(idx);t.computeVertexNormals();
   const tm=new THREE.ShaderMaterial({side:DS,uniforms:U,vertexShader:`varying vec2 vR;varying vec3 vP;void main(){vR=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vR;varying vec3 vP;uniform float uNight;void main(){float q=fract(vR.y/7.);float bar=step(q,.10)*step(.12,vR.x)*step(vR.x,.88);float top=smoothstep(.03,.0,abs(vR.x-.5)-.015);
     vec3 c=vec3(.03,.031,.037)+.018*step(.5,fract(vR.y/3.5));c+=vec3(1.,.93,.82)*bar*1.5;c+=vec3(1.,.25,.07)*smoothstep(.012,.0,abs(abs(vR.x-.5)-.43))*1.3;
     float ent=smoothstep(700.,868.,vR.y);gl_FragColor=vec4(gl_FrontFacing?c:c,1.);}`});
   const tun=new THREE.Mesh(t,tm);g.add(tun);
   // portals
   for(const s of[575,865]){const f2=frame(s);const sh=new THREE.Shape();sh.moveTo(-34,0);sh.lineTo(-34,11);sh.lineTo(34,11);sh.lineTo(34,0);sh.lineTo(10,0);for(let j=0;j<=24;j++){const a=j/24*Math.PI;sh.lineTo(Math.cos(a)*10,Math.sin(a)**.7*7.5)}sh.lineTo(-34,0);
     const pg=new THREE.ExtrudeGeometry(sh,{depth:1.2,bevelEnabled:false});const pm=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({color:0xcfc8b8,roughness:.8}));pm.position.copy(f2.p);pm.rotation.y=Math.atan2(f2.t.x,f2.t.z)+(s<700?Math.PI:0);g.add(pm);
     const rim=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(25)].map((_,j)=>{const a=j/24*Math.PI;return V(Math.cos(a)*10,Math.sin(a)**.7*7.5,1.25)})),80,.14,8),new THREE.MeshBasicMaterial({color:0xff4a1c}));pm.add(rim);const c=document.createElement('canvas');c.width=2048;c.height=160;const x=c.getContext('2d');x.fillStyle='#17181d';x.font='900 130px "Anybody Variable"';try{x.fontStretch='ultra-expanded'}catch{}x.textAlign='center';x.textBaseline='middle';x.fillText(s<700?'WIND TUNNEL':'NIGHT SESSION',1024,84,2000);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const sign=new THREE.Mesh(new THREE.PlaneGeometry(30,2.34),new THREE.MeshBasicMaterial({map:tx,transparent:true}));sign.position.set(0,9.35,1.23);pm.add(sign)}}

  // the name, standing across the track
  const letters=new THREE.Group(),items=[];{const CAP=6.2,k=CAP/glyphs.cap;const faceM=new THREE.MeshPhysicalMaterial({color:0xefe8da,roughness:.5,clearcoat:.5,emissive:0xffc9a0,emissiveIntensity:.46}),sideM=new THREE.MeshStandardMaterial({color:0xf23c10,roughness:.45,emissive:0xf23c10,emissiveIntensity:.25});
   const row=(txt,y)=>{let w=0;for(const c of txt)w+=glyphs.g[c].w*k;let x=w/2;for(const c of txt){const gl=glyphs.g[c],sp=new THREE.ShapePath();for(const[cmd,...a]of gl.c){if(cmd==='moveTo')sp.moveTo(a[0]*k,a[1]*k);if(cmd==='lineTo')sp.lineTo(a[0]*k,a[1]*k);if(cmd==='quadraticCurveTo')sp.quadraticCurveTo(a[0]*k,a[1]*k,a[2]*k,a[3]*k);if(cmd==='bezierCurveTo')sp.bezierCurveTo(...a.map(v=>v*k))}
     const geo=new THREE.ExtrudeGeometry(sp.toShapes(true),{depth:1.5,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:10});const gw=gl.w*k;geo.translate(-gw/2,-CAP/2,-.75);
     const m=new THREE.Mesh(geo,[faceM,sideM]);m.castShadow=true;const it=new THREE.Group();it.add(m);m.rotation.y=Math.PI;it.position.set(x-gw/2,y+CAP/2,0);x-=gw;letters.add(it);
     const side=Math.sign(it.position.x)||1,near=1-Math.min(1,Math.abs(it.position.x)/26);items.push({it,home:it.position.clone(),v:V(side*(5+rnd()*13),(6+rnd()*9)*(y<2?1:.75),14+30*near+rnd()*12),w:V((rnd()-.3)*4,(rnd()-.5)*4,(rnd()-.5)*3.5),d:(y<2?0:.10)+(1-near)*.16})}};
   row('VEDANT',7.25);row('HARNE',.35);const f=frame(247);letters.position.copy(f.p);letters.rotation.y=Math.atan2(f.t.x,f.t.z);g.add(letters)}
  const scatter=t=>{letters.visible=t<1.6;for(const{it,home,v,w,d}of items){const q=Math.max(0,t-d)*1.9;it.position.set(home.x+v.x*q,Math.max(1.2,home.y+v.y*q-8*q*q),home.z+v.z*q);it.rotation.set(w.x*q,w.y*q,w.z*q)}};

  // finish gantry, chequered flag and fireworks
  const fin=new THREE.Group();{const f=frame(208);fin.position.copy(f.p);fin.rotation.y=Math.atan2(f.t.x,f.t.z);
   const M=new THREE.MeshStandardMaterial({color:0x15161b,roughness:.5,metalness:.5});for(const x of[-11,11]){const c=new THREE.Mesh(new THREE.BoxGeometry(.9,10,.9),M);c.position.set(x,5,0);fin.add(c)}
   const bm=new THREE.Mesh(new THREE.BoxGeometry(23,2.6,1),M);bm.position.y=9.6;fin.add(bm);
   const ck=document.createElement('canvas');ck.width=1024;ck.height=112;const c=ck.getContext('2d');c.fillStyle='#101115';c.fillRect(0,0,1024,112);for(let x=0;x<32;x++)for(let y=0;y<4;y++){if(x>9&&x<22)continue;c.fillStyle=(x+y)%2?'#efe8da':'#101115';c.fillRect(x*32,y*28,32,28)}c.fillStyle='#ff4a1c';c.textAlign='center';c.textBaseline='middle';try{c.fontStretch='extra-expanded'}catch{}c.font='900 64px "Anybody Variable"';c.fillText('FINISH',512,60);
   const ct=new THREE.CanvasTexture(ck);ct.colorSpace=THREE.SRGBColorSpace;for(const z of[-.52,.52]){const p=new THREE.Mesh(new THREE.PlaneGeometry(22.6,2.46),new THREE.MeshBasicMaterial({map:ct}));p.position.set(0,9.6,z);if(z<0)p.rotation.y=Math.PI;fin.add(p)}
   g.add(fin)}
  const flagM=new THREE.ShaderMaterial({side:DS,uniforms:U,vertexShader:`uniform float uTime;varying vec2 vU;varying float vS;void main(){vU=uv;vec3 p=position;float a=uv.x;float w=sin(a*7.-uTime*4.2+uv.y*1.4)*.55*a+sin(a*13.-uTime*6.1-uv.y*2.)*.18*a;p.z+=w;p.y-=a*a*.5;vS=cos(a*7.-uTime*4.2+uv.y*1.4)*a+.35*cos(a*13.-uTime*6.1);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec2 vU;varying float vS;void main(){vec2 k=floor(vU*vec2(12.,8.));float c=mod(k.x+k.y,2.);vec3 col=mix(vec3(.022,.023,.028),vec3(.86,.82,.74),c);gl_FragColor=vec4(col*(.78+.32*vS),1.);}`});
  const flag=new THREE.Group();{const cl=new THREE.Mesh(new THREE.PlaneGeometry(9,6,70,40).translate(4.5,0,0),flagM);cl.position.y=9.2;flag.add(cl);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,13,10).translate(0,6.2,0),new THREE.MeshStandardMaterial({color:0xd8d2c6,metalness:.8,roughness:.3}));flag.add(pole);const p=at(L+199,9.5),f=frame(199);flag.position.copy(p);flag.rotation.y=Math.atan2(f.t.x,f.t.z)+Math.PI+.25;g.add(flag)}
  const fwP=[],fwD=[],fwI=[];for(let b=0;b<9;b++)for(let i=0;i<150;i++){const a=rnd()*6.283,z=rnd()*2-1,r=Math.sqrt(1-z*z)*(.75+rnd()*.25);fwP.push((b-4)*24+(rnd()-.5)*2,0,0);fwD.push(Math.cos(a)*r,z,Math.sin(a)*r);fwI.push(b)}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fwP,3));fg.setAttribute('aD',new THREE.Float32BufferAttribute(fwD,3));fg.setAttribute('aI',new THREE.Float32BufferAttribute(fwI,1));
  const fwM=new THREE.ShaderMaterial({uniforms:{...U,uPix:{value:1},uA:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 aD;attribute float aI;uniform float uTime,uPix;varying float vA;varying vec3 vC;float h(float n){return fract(sin(n*91.7)*4373.5);}void main(){float T=uTime*.42+h(aI)*3.;float cyc=floor(T),t=fract(T);vec3 o=position+vec3((h(aI+cyc*7.)-.5)*40.,34.+h(aI*3.+cyc)*26.,(h(aI+cyc*3.)-.5)*30.);float e=1.-pow(1.-t,3.);vec3 p=o+aD*e*(13.+9.*h(aI+cyc));p.y-=t*t*9.;vA=pow(1.-t,1.6);float c=h(aI+cyc*2.);vC=c<.4?vec3(1.,.3,.08):c<.7?vec3(1.,.85,.55):vec3(.7,.35,1.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=uPix*(260./-m.z)*(1.+vA);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float vA;varying vec3 vC;uniform float uA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,0.,d)*vA*uA*2.2,1.);}`});
  const fw=new THREE.Points(fg,fwM);fw.frustumCulled=false;{const f=frame(120);fw.position.copy(f.p);fw.rotation.y=Math.atan2(f.t.x,f.t.z)}g.add(fw);

  const traceM=new THREE.MeshBasicMaterial({color:0xff4a1c,transparent:true,opacity:0,depthWrite:false,side:DS,fog:false});traceM.toneMapped=false;
  const trace=new THREE.Mesh(ribbon(-6.2,6.2,.7,.7,{step:4}),traceM);g.add(trace);const haloM=traceM.clone();haloM.blending=THREE.AdditiveBlending;const halo=new THREE.Mesh(ribbon(-17,17,.5,.5,{step:4}),haloM);g.add(halo);
  return{group:g,surf,trace,halo,letters,scatter,fin,flag,fw,fwM,crowd,glowM,headM,skyM,roofM,fogMats:[crowd,skyM],pixMats:[crowd,glowM,fwM]};
}

/* ---------- sky dome ---------- */
export function buildSky(){
  const u={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},hor:{value:new THREE.Color()},sun:{value:V(0,.06,1).normalize()},sunC:{value:new THREE.Color()},stars:{value:0},uTime:{value:0}};
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:u,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
   fragmentShader:`varying vec3 vD;uniform vec3 top,mid,hor,sun,sunC;uniform float stars,uTime;${NOISE}
   void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(.0,.16,y));c=mix(c,top,smoothstep(.10,.62,y));
    vec2 q=d.xz/(d.y+.16);float cl=vn(q*vec2(1.1,3.4)+uTime*.006)*.6+vn(q*vec2(2.7,8.)+uTime*.01)*.4;float band=smoothstep(.02,.1,y)*smoothstep(.52,.15,y);c=mix(c,mix(sunC*.9+hor*.2,hor,.45),smoothstep(.56,.86,cl)*band*.55*(1.-stars*.75));
    float s=max(dot(d,sun),0.);c+=sunC*(pow(s,9.)*.34+pow(s,60.)*.42+smoothstep(.9972,.9978,s)*1.25);
    vec3 sq=d*150.;vec3 g=floor(sq);vec3 sf=fract(sq)-.5;float st=step(.988,h21(g.xy+g.z*17.))*smoothstep(.17,.02,length(sf))*(.6+.4*sin(uTime*2.+g.x));c+=st*stars*smoothstep(.1,.4,y)*.8;
    c+=(h21(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);mesh.frustumCulled=false;mesh.renderOrder=-10;return{mesh,u};
}

/* ---------- wind tunnel studio ---------- */
export function buildStudio(U){
  const g=new THREE.Group();
  const floor=new THREE.Mesh(new THREE.CircleGeometry(60,64).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.2,color:0x2a2116}));floor.receiveShadow=true;g.add(floor);
  // turntable ring and measuring ticks
  const ink=new THREE.MeshBasicMaterial({color:0x1b1c22,transparent:true,opacity:.5}),red=new THREE.MeshBasicMaterial({color:0xf5401a});
  const ring=(a,b,m)=>{const r=new THREE.Mesh(new THREE.RingGeometry(a,b,160).rotateX(-Math.PI/2),m);r.position.y=.004;g.add(r)};ring(4.0,4.012,ink);ring(4.32,4.327,ink);
  const tk=[];for(let i=0;i<180;i++){const q=new THREE.PlaneGeometry(.012,i%15?(.08):.22).rotateX(-Math.PI/2);q.translate(0,.004,4.16);q.rotateY(i/180*Math.PI*2);tk.push(q)}g.add(new THREE.Mesh(mergeGeometries(tk),ink));
  // rotor behind the car
  const fan=new THREE.Group();fan.position.set(0,3.4,-15);const bl=[];for(let i=0;i<16;i++){const s=new THREE.Shape();s.moveTo(-.35,1.4);s.quadraticCurveTo(-1.0,4,-.5,6.4);s.lineTo(.75,6.3);s.quadraticCurveTo(.5,3.5,.42,1.4);const b=new THREE.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false,curveSegments:10});b.rotateY(.5);b.rotateZ(i/16*Math.PI*2);bl.push(b)}
  const fm=new THREE.MeshStandardMaterial({color:0xc9c0ae,roughness:.7,side:DS});const blades=new THREE.Mesh(mergeGeometries(bl),fm);fan.add(blades);
  const hub=new THREE.Mesh(new THREE.SphereGeometry(1.5,40,24,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2).scale(1,1,1.5),new THREE.MeshStandardMaterial({color:0xf0401a,roughness:.45}));fan.add(hub);
  const shroud=new THREE.Mesh(new THREE.TorusGeometry(6.9,.35,20,120),new THREE.MeshStandardMaterial({color:0xdcd4c4,roughness:.6}));fan.add(shroud);g.add(fan);
  for(let i=1;i<2;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(6.9+i*.9,.02,8,120),ink);t.position.set(0,3.4,-15+i*5.4);g.add(t)}
  // streamlines
  const wheels=[[.8,1.8],[-.8,1.8],[.77,-1.8],[-.77,-1.8]];
  const H=(x,z)=>{const gx=Math.exp(-((x/.42)**2));const prof=sm(z,-2.6,-1.6)*(1-sm(z,2.2,3.0));const b=(.28+.75*Math.exp(-(((z+.55)/.85)**2))+.22*Math.exp(-(((z-1)/1)**2)))*prof;let h=b*gx;
    const pod=.6*Math.exp(-(((Math.abs(x)-.5)/.3)**2))*Math.exp(-(((z+.2)/.9)**2));h=Math.max(h,pod);for(const[wx,wz]of wheels)h=Math.max(h,.72*Math.exp(-(((x-wx)/.26)**4))*Math.exp(-(((z-wz)/.42)**2)));
    h=Math.max(h,.95*Math.exp(-((x/.5)**6))*Math.exp(-(((z+2.25)/.28)**2)));return h};
  const tubes=[];const xs=[-1.15,-.8,-.5,-.22,0,.22,.5,.8,1.15],ys=[.12,.34,.6,.9,1.25];
  for(const x0 of xs)for(const y0 of ys){const pts=[],vel=[];const n=110;for(let i=0;i<=n;i++){const z=8-i/n*17;const h=H(x0,z);const up=sm(-z,2.2,5.5)*.75*Math.exp(-((x0/.55)**2))*Math.exp(-y0*.4);const y=Math.sqrt(y0*y0+h*h*1.08)+up;const x=x0*(1+.10*Math.exp(-(((z-.3)/2.6)**2))*Math.exp(-y0));pts.push(V(x,y,z));vel.push(Math.min(1,h*1.15/(y0+.35)+up*.3))}
    const t=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),150,.0075,5);const c=t.attributes.uv.count,av=new Float32Array(c),ai=new Float32Array(c),id=rnd();for(let k=0;k<c;k++){const u=t.attributes.uv.getX(k);av[k]=vel[Math.min(n,Math.round(u*n))];ai[k]=id}
    t.setAttribute('aV',new THREE.BufferAttribute(av,1));t.setAttribute('aI',new THREE.BufferAttribute(ai,1));tubes.push(t)}
  const sMat=new THREE.ShaderMaterial({uniforms:{...U,uA:{value:0},uX:{value:0}},transparent:true,depthWrite:false,vertexShader:`attribute float aV,aI;varying float vV,vI,vX;void main(){vV=aV;vI=aI;vX=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float vV,vI,vX;uniform float uTime,uA,uX;void main(){float f=fract(vX*1.5-uTime*.42+vI*7.);float a=smoothstep(0.,.06,f)*smoothstep(.95,.2,f);vec3 c=mix(vec3(.08,.085,.11),vec3(.96,.2,.05),smoothstep(.15,.8,vV));float ends=smoothstep(0.,.12,vX)*smoothstep(1.,.8,vX);gl_FragColor=vec4(c,a*ends*uA*.85*smoothstep(uX,uX*1.18+1.,gl_FragCoord.x));}`});
  const stream=new THREE.Mesh(mergeGeometries(tubes),sMat);stream.frustumCulled=false;g.add(stream);
  return{group:g,blades,sMat};
}

/* ---------- reflections for each setting ---------- */
export function buildEnvs(renderer){
  const pm=new THREE.PMREMGenerator(renderer);const mk=(bg,panels)=>{const s=new THREE.Scene();s.background=null;const dome=new THREE.Mesh(new THREE.SphereGeometry(40,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color(...bg[0])},b:{value:new THREE.Color(...bg[1])},c:{value:new THREE.Color(...bg[2])}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 a,b,c;void main(){vec3 k=d.y<0.?c:mix(b,a,smoothstep(0.,.5,d.y));k=mix(c,k,smoothstep(-.04,.03,d.y));gl_FragColor=vec4(k,1.);}'}));s.add(dome);
   for(const[x,y,z,w,h,r,gg,b]of panels){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(r,gg,b),side:DS}));p.position.set(x,y,z);p.lookAt(0,0,0);s.add(p)}return pm.fromScene(s,.015).texture};
  return{
   dusk:mk([[.10,.11,.26],[1.15,.5,.26],[.035,.033,.04]],[[0,4,30,30,10,6,2.6,1.1],[0,24,0,8,30,.55,.5,.75],[-22,12,-8,4,26,.9,.55,.5]]),
   studio:mk([[.92,.90,.86],[.86,.83,.78],[.62,.59,.53]],[[0,26,0,14,34,4,3.9,3.7],[26,12,6,5,30,3.2,3.1,2.9],[-26,12,-4,5,30,2.6,2.5,2.4],[0,8,32,26,3,.1,.1,.1]]),
   night:mk([[.008,.010,.022],[.07,.06,.085],[.02,.02,.025]],[[-16,20,0,3,60,7,7.4,8],[16,20,0,3,60,7,7.4,8],[0,5,36,40,4,.9,.25,.08],[0,30,-10,3,40,3,3.2,3.6],[30,4,-10,2,24,1.6,.5,.2]])};
}
