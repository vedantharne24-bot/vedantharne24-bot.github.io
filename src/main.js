import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/instrument-sans/standard.css';
import '@fontsource-variable/martian-mono/standard.css';
import './style.css';
import * as THREE from 'three';
import Lenis from 'lenis';
import {buildCar} from './car.js';
import {buildWorld,buildSky,buildStudio,buildEnvs,frame,at,L,mapPoints} from './world.js';
import {buildHolos} from './holo.js';
import {buildPost} from './post.js';
import {Engine} from './audio.js';
import {buildPit,BOX} from './pit.js';
import {buildRain,buildMirror} from './rain.js';
import {Replay} from './replay.js';
import {initQuick} from './quick.js';
import {initStart} from './start.js';

const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const {clamp,lerp,smoothstep:sm}=THREE.MathUtils,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const next=()=>new Promise(r=>setTimeout(r,16));
if(__SINGLE__)$$('[data-cv]').forEach(e=>e.remove());
const quick=initQuick();
boot().catch(e=>{console.error(e);document.body.classList.add('flat','go');$$('[data-viz]').forEach(b=>b.classList.add('in'))});

async function boot(){
  const lights=$$('#lights .gantry div'),lit=n=>lights.forEach((l,i)=>l.classList.toggle('on',i<n));
  const canvas=$('#gl');
  const r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
  document.body.classList.add('gl');
  const mobile=()=>innerWidth<=820;
  r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.outputColorSpace=THREE.LinearSRGBColorSpace;
  await Promise.race([Promise.all(['900 100px','700 60px'].map(f=>document.fonts.load(f+' "Anybody Variable"','VEDANT HARNE 23'))),new Promise(q=>setTimeout(q,3500))]);
  lit(1);await next();

  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.08,4000);
  const U={uNight:{value:0},uTime:{value:0}};
  const car=buildCar();scene.add(car.group);lit(2);await next();
  const world=buildWorld(U);scene.add(world.group);lit(3);await next();
  const sky=buildSky();scene.add(sky.mesh);
  const studio=buildStudio(U);scene.add(studio.group);studio.group.visible=false;
  const envs=buildEnvs(r);
  const holos=buildHolos();const HS=[];
  holos.list.forEach(h=>{scene.add(h.g);h.g.visible=false});
  lit(4);await next();
  const key=new THREE.DirectionalLight(0xffffff,2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.02;Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:60});scene.add(key,key.target);
  const hemi=new THREE.HemisphereLight(0xffffff,0x222222,.5);scene.add(hemi);
  const holoL=new THREE.PointLight(0xff5a2a,0,60,1.6);scene.add(holoL);
  const fog=new THREE.FogExp2(0x000000,.002);scene.fog=fog;
  const post=buildPost(r,scene,cam,{samples:4});
  const pit=buildPit(car);{const f=frame(1712);pit.group.position.copy(f.p);pit.group.rotation.y=Math.atan2(f.t.x,f.t.z);world.group.add(pit.group)}
  const rain=buildRain(car.group,mobile()?{n:1500,spray:360}:{});scene.add(rain.group);
  const mirror=buildMirror(r,scene);U.tRefl.value=mirror.rt.texture;U.uReflM.value=mirror.mat;

  /* ---- where the car is for a given page position ---- */
  const S3=832,SP0=1668,SP1=1756,SB=1712,D=(SP0-S3)/3,S9=SP1+3*D,CP=[3,4,5,7,8,9],cs=i=>i<3?S3+D*i:SP1+D*(i-3),mid=t=>t+.86*Math.sin(2*Math.PI*t)/(2*Math.PI);
  function sCar(p){
    if(p<.34)return 200;
    if(p<1){const t=(p-.34)/.66;return 200+150*t*t}
    if(p<2)return 350+195*(p-1);
    if(p<2.1)return 545+650*(p-2);
    if(p<2.955)return 610;
    if(p<3)return 800+(p-2.955)/.045*32;
    if(p<6||(p>=7&&p<10)){const i=Math.floor(p),c=CP.indexOf(i);return cs(c)+D*mid(p-i)}
    if(p<7){const t=p-6;if(t<.29)return SP0+(SB-SP0)*(1-Math.pow(1-t/.29,3.1));if(t<.68)return SB;return SB+(SP1-SB)*Math.pow((t-.68)/.32,3.3)}
    if(p<11)return lerp(S9,L+70,p-10);
    const t=p-11;return L+70+135*(1-(1-t)**2)*1.0;
  }
  const latOf=p=>p>6&&p<7?BOX*sm(p,6.03,6.25)*(1-sm(p,6.74,6.97)):0;
  const wetOf=p=>sm(p,6.5,7.05)*(1-sm(p,8.9,9.22));
  const inStudio=p=>p>=2.10&&p<2.955;
  holos.list.forEach((h,i)=>{const s=cs(i)+D*.5+19;/* board left -> sculpture right */const side=i%2?1:-1;const f=frame(s);h.g.position.copy(f.p).addScaledVector(f.l,side*14.5);h.g.rotation.y=Math.atan2(f.t.x,f.t.z)+Math.PI;h.side=side;h.baseYaw=h.g.rotation.y;HS.push(s)});

  /* ---- camera script: [page position, offset, look-at, fov, sideways shift, roll] in the car's frame (left, up, forward) ---- */
  const C=[
   [0,[1.9,1.0,-8.6],[-.5,4.1,20],41,0,0],
   [.30,[1.6,.85,-6.8],[-.2,4.6,20],42,0,0],
   [.52,[1.0,.8,-5.4],[0,2.6,18],58,0,-.01],
   [.80,[.3,1.5,-6.6],[0,1.3,12],70,0,0],
   [1.08,[5.6,1.3,-2.4],[0,.5,1.4],46,.10,.02],
   [1.5,[6.6,.8,3.6],[0,.5,0],36,.25,0],
   [1.82,[3.2,.6,5.4],[0,.5,0],46,.1,-.02],
   [1.97,[-1.6,2.6,-8.2],[0,1.6,16],58,0,0],
   [2.10,[0,1.7,-6.2],[0,1.1,14],82,0,0],
   [2.1001,[7.6,1.7,7.0],[0,.45,0],30,.17,0],
   [2.26,[11.4,1.3,.5],[0,.62,0],29,.2,0],
   [2.38,[7.2,3.6,6.8],[0,.75,0],34,.17,0],
   [2.45,[4.9,2.4,-4.0],[0,.75,-1.4],33,.17,0],
   [2.50,[4.9,2.4,-4.0],[0,.75,-1.4],33,.17,0],
   [2.545,[4.2,2.4,3.4],[0,.85,.1],32,.17,0],
   [2.585,[4.2,2.4,3.4],[0,.85,.1],32,.17,0],
   [2.63,[4.8,2.0,8.4],[0,.45,2.6],36,.17,0],
   [2.67,[4.8,2.0,8.4],[0,.45,2.6],36,.17,0],
   [2.715,[6.4,1.2,4.6],[1.2,.36,1.4],34,.17,0],
   [2.755,[6.4,1.2,4.6],[1.2,.36,1.4],34,.17,0],
   [2.80,[5.6,3.4,-1.0],[0,.1,-.4],36,.17,0],
   [2.845,[5.6,3.4,-1.0],[0,.1,-.4],36,.17,0],
   [2.92,[5.4,1.1,5.8],[0,.45,0],30,.1,0],
   [2.9549,[2.2,1.0,-6.4],[0,.5,2],44,0,0],
   [2.955,[0,1.5,-6.0],[0,1.1,14],84,0,0],
   [3.06,[0,1.9,-7.4],[0,1.4,16],64,0,0],
   ...[0,1,2,3,4,5].flatMap(i=>{const q=-(i%2?-1:1); // +1 when the sculpture is on the left
     const m=[[q*-4.4,1.9,-8.8],[q*6.2,3.3,10],44,q*-.17,0];
     const via=[[[0,1.32,-.75],[0,.98,14],74,0,0],[[9,30,-20],[0,0,14],46,0,0],[[1.5,.55,6.6],[0,.5,0],46,0,.03],[[2.3,.55,-4.6],[-.5,.6,6],62,0,-.03],[[-22,13,8],[0,0,5],40,0,0],[[0,2.4,-8.4],[0,1,14],62,0,0]][i];
     const z=CP[i];return [[z+.33,...m],[z+.67,[m[0][0]*1.15,m[0][1]*.72,m[0][2]*.8],[q*6.6,3.6,10],42,m[3],0],[z+1,...via],
       ...(i===2?[[6.17,[6.4,1.5,7.6],[0,.6,1],44,-.12,0],[6.31,[6.6,3.5,5.4],[-.2,.4,0],40,-.17,0],[6.44,[5.2,3.3,-5.4],[0,.4,-.4],40,-.17,0],[6.58,[.6,9.6,-1.4],[0,0,.1],46,-.15,0],[6.72,[4.6,1.0,6.6],[0,.5,0],42,-.12,0],[7,[0,1.9,-7.6],[0,1.2,14],62,0,0]]:[])]}),
   [10.36,'sky',null,42,.25,0],[10.66,'sky2',null,42,.25,0],
   [11.0,[2.6,.7,8.2],[0,.6,0],46,0,0],
   [11.42,[-3.6,1.0,8.4],[.4,1.9,-2],46,.17,0],
   [12,[-3.9,1.35,8.8],[.4,2.2,-2],46,.17,0],
  ];
  const A={f:{p:V(),t:V(),l:V(),k:0},cp:V(),cl:V(),o:[V(),V()],k:[V(),V()]};
  const ctr=(()=>{const b=new THREE.Box3();mapPoints().forEach(([x,z])=>b.expandByPoint(V(x,0,z)));return{c:b.getCenter(V()),s:b.getSize(V())}})();
  function place(row,o,k){
    if(row[1]==='sky'||row[1]==='sky2'){const h=Math.max(ctr.s.z,ctr.s.x/cam.aspect/.5)*(mobile()?.62:1.62);const a=row[1]==='sky'?0:.35;o.set(ctr.c.x-Math.sin(a)*h*.5,h*.92,ctr.c.z-Math.cos(a)*h*.5);k.set(ctr.c.x,0,ctr.c.z);return}
    if(mobile()&&row[0]<.4)row=[0,[.5,1.3,-9.6],[0,3.4,20]];
    else if(mobile()&&row[0]>3&&row[0]<10&&!(row[0]>6&&row[0]<7)&&row[0]%1>.2&&row[0]%1<.8){const q=Math.sign(row[2][0]);row=[0,[q*-2.5,2.6,-7],[q*10.5,4.2,14]]}
    const{p,t,l}=A.f;o.copy(p).addScaledVector(l,row[1][0]).addScaledVector(t,row[1][2]);o.y+=row[1][1];k.copy(p).addScaledVector(l,row[2][0]).addScaledVector(t,row[2][2]);k.y+=row[2][1]}
  let shiftX=0,shiftY=0;
  function camera(p,t,intro,mx,my,spd){
    let i=0;while(i<C.length-2&&p>=C[i+1][0])i++;const a=C[i],b=C[i+1];let u=clamp((p-a[0])/(b[0]-a[0]),0,1);u=u*u*(3-2*u);
    place(a,A.o[0],A.k[0]);place(b,A.o[1],A.k[1]);A.cp.lerpVectors(A.o[0],A.o[1],u);A.cl.lerpVectors(A.k[0],A.k[1],u);
    let fov=lerp(a[3],b[3],u),roll=lerp(a[5],b[5],u),sh=lerp(a[4],b[4],u);
    if(intro<1){const e=1-Math.pow(1-intro,4);const{p:P,t:T,l:Lf}=A.f;const ang=lerp(2.5,0,e);const io=V().copy(P).addScaledVector(Lf,Math.sin(ang)*5.6).addScaledVector(T,Math.cos(Math.PI-ang)*lerp(5.2,7.6,e));io.y=lerp(.45,.95,e);const ik=V().copy(P).addScaledVector(T,lerp(.4,20,e*e));ik.y=lerp(.5,4.1,e*e);A.cp.lerp(io,1-e);A.cl.lerp(ik,1-e);fov=lerp(34,fov,e)}
    const d=A.cp.distanceTo(A.cl);const dir=V().subVectors(A.cl,A.cp).normalize(),rt=V().crossVectors(dir,V(0,1,0)).normalize();
    const amp=RM?0:Math.min(d*.035,.55);A.cp.addScaledVector(rt,mx*amp);A.cp.y=Math.max(.22,A.cp.y-my*amp*.5);
    if(!RM){const j=spd*spd*.012;A.cp.x+=Math.sin(t*61)*j;A.cp.y+=Math.sin(t*73)*j*.7}
    cam.position.copy(A.cp);cam.up.set(0,1,0);cam.lookAt(A.cl);cam.rotateZ(RM?0:roll+clamp(-A.f.k*spd*3.2,-.06,.06));
    const asp=cam.aspect;let vf=fov;if(asp<1.2){const hf=2*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(asp,.95*Math.min(1.2,1)));vf=Math.min(96,2*Math.atan(Math.tan(hf/2)/Math.min(asp*1.28,1.2)*.86)*180/Math.PI);vf=Math.max(vf,fov)}
    cam.fov=vf;
    const W=innerWidth,H=canvas.clientHeight;
    if(mobile()){shiftX=0;shiftY=p<.5?.10:(p>6&&p<7?.26:p>3?.30:p>2?.25:.22)*sm(Math.abs(sh),.02,.12)}else{shiftX=sh;shiftY=0}
    if(shiftX||shiftY)cam.setViewOffset(W,H,-shiftX*W,shiftY*H,W,H);else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }

  /* ---- settings: dusk, studio, night, dawn ---- */
  const col=h=>new THREE.Color(h);
  const SKY={dusk:['#171c4d','#b0426a','#ff8a4c','#ff7a3a'],late:['#10143c','#64305f','#e2683f','#ff5a26'],night:['#02030b','#0a0d24','#2a2038','#2a1410'],dawn:['#0b1038','#5b2d6e','#ff7c52','#ff6a3a']};
  for(const k in SKY)SKY[k]=SKY[k].map(col);
  const tmp=[0,1,2,3].map(()=>col('#000'));
  let envNow='';
  function setting(p){
    const st=inStudio(p),night=p>=2.955?1-sm(p,10.75,11.7)*.82:sm(p,1,2)*.25;
    let a,b,u;if(p<2.5){a=SKY.dusk;b=SKY.late;u=sm(p,.6,2)}else{a=SKY.night;b=SKY.dawn;u=sm(p,10.5,11.8)}
    for(let i=0;i<4;i++)tmp[i].copy(a[i]).lerp(b[i],u);
    sky.u.top.value.copy(tmp[0]);sky.u.mid.value.copy(tmp[1]);sky.u.hor.value.copy(tmp[2]);sky.u.sunC.value.copy(tmp[3]);const wet=p>6.3?wetOf(p):0;let fl0=0;if(wet>.01){const T=U.uTime.value;fl0=RM?0:Math.pow(Math.max(0,Math.sin(T*.43)*Math.sin(T*1.17+1)),30)*(.6+.4*Math.sin(T*53))*wet;tmp[0].lerp(col('#0a0d16'),wet);tmp[1].lerp(col('#141a2a'),wet*.8);tmp[2].lerp(col('#2a2f42'),wet*.7);for(let i=0;i<3;i++)tmp[i].addScalar(fl0*.16)}
    U.uWet.value=wet;sky.u.stars.value=p>2.5?(1-u)*(1-wet):0;
    if(p>2.5){const f=frame(215);sky.u.sun.value.set(-f.t.x,.03,-f.t.z).normalize()}else sky.u.sun.value.set(.02,.075,1).normalize();
    U.uNight.value=night;
    world.group.visible=!st;sky.mesh.visible=!st;studio.group.visible=st;
    const e=st?'studio':p>2.5?'night':'dusk';if(e!==envNow){scene.environment=envs[e];envNow=e}
    if(st){scene.background=col('#e9e3d6');fog.density=.010;fog.color.set('#e9e3d6');key.color.set('#fff6e8');key.intensity=1.9;hemi.intensity=.55;hemi.color.set('#ffffff');hemi.groundColor.set('#cdbfa6');scene.environmentIntensity=.62}
    else{scene.background=null;const dawn=p>2.5?u:0;fog.color.copy(tmp[2]).lerp(tmp[1],.35).multiplyScalar(p>2.5?.55+.3*u:.8);const hi=sm(p,10.05,10.3)*(1-sm(p,10.72,10.95));fog.density=lerp(p>2.5?.0024:.0017,.0001,hi);
      key.color.set(p>2.5?'#dfe6ff':'#ffb27a');key.intensity=p>2.5?1.7:2.5;hemi.color.copy(tmp[1]).lerp(col('#8a93c8'),.5);hemi.groundColor.set('#17151a');hemi.intensity=(p>2.5?.45+dawn*.8:1.5)+fl0*3;fog.density*=1+wet*.9;key.intensity*=1-.72*wet;scene.environmentIntensity=p>2.5?.8:1}
    for(const m of world.fogMats){m.uniforms.fogC.value.copy(fog.color);if(m.uniforms.fogD)m.uniforms.fogD.value=fog.density}
    world.headM.color.setScalar(lerp(.3,3.2,night));
    post.bloom.strength=st?.0:p>2.5?.55:.42;post.bloom.threshold=p>2.5?.82:.95;post.bloom.radius=.6;
    post.u.uStudio.value=st?1:0;post.u.uExp.value=st?1.12:p>2.5?1.25:1.12;post.u.uVig.value=st?.08:.5;post.u.uExp.value*=1;
    const fl=Math.max(sm(p,2.055,2.098)*(p<2.10?1:1-sm(p,2.102,2.15)),p>2.8?sm(p,2.925,2.953)*(p<2.955?1:1-sm(p,2.957,3.0)):0);post.u.uFlash.value=fl;
    const lightUI=(st&&fl<.99)||fl>.6;document.documentElement.style.setProperty('--hudc',lightUI?'#101115':'#ece5d6');document.documentElement.style.setProperty('--scrim',lightUI?'#eae4d8e6':p<.05?'#0d0e1280':'#0d0e12b0');
    world.fin.visible=world.flag.visible=p>9;world.fwM.uniforms.uA.value=sm(p,11.1,11.5);world.fw.visible=p>10.9;
    if(mobile()&&!lightUI&&p>.05)document.documentElement.style.setProperty('--scrim','#0d0e12c0');
    const tr=replay.on?0:sm(p,10.08,10.3)*(1-sm(p,10.74,10.92));world.trace.visible=world.halo.visible=tr>.01;world.trace.material.opacity=tr;world.halo.material.opacity=tr*.16;
  }

  /* ---- page position ---- */
  const secs=$$('[data-sec]');let M=[];
  function measure(){const vh=innerHeight;M=secs.map(s=>({t:s.offsetTop,h:s.offsetHeight}));M.vh=vh;M.max=document.documentElement.scrollHeight-vh}
  function pOf(y){const vh=M.vh,n=M.length;const first=M[0].h-vh/2;if(y<first)return clamp(y/first,0,.99999);
    for(let i=1;i<n;i++){const m=M[i],len=i===n-1?m.h-vh/2:m.h;if(y+vh/2<m.t+len||i===n-1)return i+clamp((y+vh/2-m.t)/len,0,1)}return n}
  function yOf(p){const vh=M.vh,i=Math.min(M.length-1,Math.floor(p)),u=p-i;if(i===0)return u*(M[0].h-vh/2);const m=M[i],len=i===M.length-1?m.h-vh/2:m.h;return m.t+u*len-vh/2}
  const lenis=RM?null:new Lenis({lerp:.085,wheelMultiplier:.9,syncTouch:false});
  history.scrollRestoration='manual';

  /* ---- size and quality ---- */
  let dpr=Math.min(devicePixelRatio||1,mobile()?1.5:1.6);
  function size(){const w=innerWidth,h=canvas.clientHeight||innerHeight;r.setPixelRatio(dpr);r.setSize(w,h,false);post.size(w,h,dpr);cam.aspect=w/h;post.u.uAsp.value=w/h;mirror.size(w*dpr*.5,h*dpr*.5);const px=h*dpr/900;studio.sMat.uniforms.uX.value=mobile()?0:w*dpr*.315;world.pixMats.forEach(m=>m.uniforms.uPix.value=px);holos.setPix(px*1.7);rain.u.uPix.value=px;pit.sM.uniforms.uPix.value=px*2;
    const k=clamp(cam.aspect/1.62,.47,1);world.letters.scale.setScalar(k);measure()}
  addEventListener('resize',size);size();
  if(document.fonts.ready)document.fonts.ready.then(measure);

  /* ---- dash ---- */
  const mapEl=$('.map svg'),mp=mapPoints();const bx=mp.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[1e9,1e9,-1e9,-1e9]);
  const mx0=q=>[(bx[2]-q[0]),(bx[3]-q[1])];// seen from above, north up
  mapEl.setAttribute('viewBox',`-20 -20 ${bx[2]-bx[0]+40} ${bx[3]-bx[1]+40}`);
  const dstr='M'+mp.map(q=>mx0(q).map(v=>v.toFixed(0)).join(' ')).join('L')+'Z';
  mapEl.innerHTML=`<path d="${dstr}" vector-effect="non-scaling-stroke"/><path class="done" d="${dstr}" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="0 1"/>${HS.map(s=>{const[a,b]=mx0([frame(s-19).p.x,frame(s-19).p.z]);return`<circle cx="${a}" cy="${b}" r="13"/>`}).join('')}<circle class="me" r="24" vector-effect="non-scaling-stroke"/>`;
  const doneP=$('.done',mapEl),me=$('.me',mapEl),spdE=$('#spd'),gearE=$('#gear'),revs=$$('.revs i'),lapE=$('#lap'),secE=$$('.secs span'),readE=$('.read');
  const fmt=ms=>{const m=Math.floor(ms/60000),s=(ms%60000)/1000;return m+':'+s.toFixed(3).padStart(6,'0')};
  let best=null;try{best=JSON.parse(localStorage.getItem('vh-lap')||'null')}catch{}
  const lap={on:false,t0:0,splits:[],done:false};
  function timing(p,now){
    if(!lap.on&&!lap.done&&p>.06){lap.on=true;lap.t0=now;lap.splits=[]}
    if(lap.on){const T=now-lap.t0;lapE.textContent=fmt(T);[3,7,11.35].forEach((g,i)=>{if(lap.splits.length===i&&p>=g){const prev=i?lap.splits[i-1]:0;lap.splits.push(T);const sp=T-prev;const bp=best&&best[i];secE[i].lastElementChild.textContent=(sp/1000).toFixed(1);secE[i].className=!bp||sp<bp?'pb':'ok'}});
      if(lap.splits.length===3){lap.on=false;lap.done=true;const[a,b,c]=lap.splits,sp=[a,b-a,c-b];lapE.textContent=fmt(c);const R=$('#result');R.hidden=false;$('b',R).textContent=fmt(c);$('#rx').textContent=reaction?`Reaction time ${reaction} ms`:'';const was=best?best[3]:null;$('small',R).textContent=was?(c<was?`Personal best. Previous: ${fmt(was)}`:`Your best on this device: ${fmt(was)}`):'First lap on this device. Scroll faster to beat it.';
        const nb=best?best.slice():[1e12,1e12,1e12,1e12];sp.forEach((v,i)=>nb[i]=Math.min(nb[i],v));nb[3]=Math.min(nb[3],c);best=nb;try{localStorage.setItem('vh-lap',JSON.stringify(nb))}catch{}}}
  }
  const resetLap=()=>{lap.on=lap.done=false;replay.reset();lap.splits=[];lapE.textContent='0:00.000';secE.forEach(s=>{s.className='';s.lastElementChild.textContent='--'});$('#result').hidden=true};
  const go=(y,o={})=>lenis?lenis.scrollTo(y,{duration:2.2,easing:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,...o}):scrollTo(0,y);
  $('#again').onclick=()=>{resetLap();go(0,{duration:3})};
  const rest={grid:0,driver:1.5,machine:2.3,pit:6.5,standings:10.5,finish:12};
  $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href').slice(1),i=secs.findIndex(s=>s.id===id);if(i<0)return;e.preventDefault();go(yOf(rest[id]??i+.5))}));
  const mail=$('#mail');mail.onclick=async()=>{const t='harnevedant019@gmail.com';try{await navigator.clipboard.writeText(t);mail.textContent='Copied to clipboard'}catch{const g=getSelection();g.selectAllChildren(mail)}setTimeout(()=>mail.textContent=t,1800)};
  const eng=new Engine(),snd=$('#snd');snd.onclick=()=>{const on=eng.toggle();snd.setAttribute('aria-pressed',on);$('span',snd).textContent='Engine sound '+(on?'on':'off')};
  let mx=0,my=0,tx=0,ty=0;addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true});
  const lic=$('#lic'),sticks=secs.map(s=>$('.stick',s)),boards=$$('[data-viz]'),parts=$$('.parts li'),leadE=$('#lead'),leadP=$('path',leadE),leadC=$('circle',leadE),navs=$$('#top nav a');
  const FOC=[['engine',2.415,2.52,['engine','cover']],['chassis',2.52,2.605,['chassis']],['aero',2.605,2.69,['fwing','rwing','nose']],['tyres',2.69,2.775,['wFL','wFR','wRL','wRR']],['floor',2.775,2.87,['floor']]];
  const anchor={engine:()=>V(0,.75,-1.5),chassis:()=>V(.25,.95,.2),aero:()=>V(.6,.2,4.5),tyres:()=>V(2.05,.55,2.35),floor:()=>V(.5,.1,.8)};

  /* ---- replay and reaction start ---- */
  const marks=[...CP.map((_,i)=>[cs(i)+D*.5,'T'+(i+1)]),[SB,'Pit']];
  const replay=new Replay({frame,at,sCar,L,marks}),rpE=$('#replay'),rpG=$('#rpgraph'),rpV=$('#rpv');
  const endReplay=()=>{replay.on=false;document.body.classList.remove('replaying');lenis?.start();sPrev=sCar(pOf(lenis?lenis.scroll:scrollY))};
  $('#watch').onclick=()=>{replay.start();document.body.classList.add('replaying');lenis?.stop();replay.graph(rpG,rpV);$('#rpx').focus()};
  $('#rpx').onclick=endReplay;addEventListener('keydown',e=>{if(e.key==='Escape'&&replay.on)endReplay()});
  let reaction=null;
  initStart({audio:()=>eng,onGo:ms=>{reaction=ms;lap.on||resetLap();go(yOf(1.5),{duration:4.2,easing:t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2})},atGrid:()=>pPrev<.3});
  $('#share').onclick=async e=>{const b=e.currentTarget,t=`My lap of Vedant Harne's portfolio: ${$('#result b').textContent}${reaction?`, reaction time ${reaction} ms`:''}.`;try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{b.textContent='Copy blocked'}setTimeout(()=>b.textContent='Copy result',1800)};
  let pitT0=0,pitT=null;

  /* ---- frame loop ---- */
  let last=performance.now(),spd=0,pPrev=0,intro=0,started=false,ema=16,slow=0,fr=0,sPrev=200,dist=0,studioSpin=0;
  function tick(now){
    requestAnimationFrame(tick);if(quick.open()){last=now;return}const dt=Math.min(.05,(now-last)/1000)||.016;last=now;const t=now/1000;fr++;
    if(lenis)lenis.raf(now);
    const y=lenis?lenis.scroll:scrollY,pScroll=pOf(clamp(y,0,M.max)),p=replay.on?replay.step(dt):pScroll;if(!replay.on&&document.body.classList.contains('replaying'))endReplay();
    const s=sCar(p),jump=inStudio(p)!==inStudio(pPrev);const ds0=jump?0:s-sPrev,ds=Math.abs(ds0)>70?0:ds0;sPrev=s;
    const raw=started?Math.abs(ds)/dt:0;spd+=(raw-spd)*(1-Math.exp(-dt*(raw>spd?9:3.2)));const st=inStudio(p);
    const vn=1-Math.exp(-spd/95),sv=st?.0:vn;
    if(started&&intro<1)intro=Math.min(1,intro+dt/(RM?.01:3.4));if(p>.03&&intro<1)intro=Math.min(1,intro+dt*2);
    mx+=(tx-mx)*.06;my+=(ty-my)*.06;
    U.uTime.value=t;sky.u.uTime.value=t;

    // car
    if(st){A.f.p.set(0,0,0);A.f.t.set(0,0,1);A.f.l.set(1,0,0);A.f.k=0;studioSpin+=dt*38}else{frame(s,A.f);const lt=latOf(p);if(lt)A.f.p.addScaledVector(A.f.l,lt)}
    car.group.position.copy(A.f.p);car.group.rotation.set(0,Math.atan2(A.f.t.x,A.f.t.z),0);
    if(!st&&p>6&&p<7){const e=.002,dl=latOf(p+e)-latOf(p-e),dd=sCar(p+e)-sCar(p-e);if(dd>.02)car.group.rotation.y+=clamp(Math.atan2(dl,dd),-.5,.5)}
    const steer=st?0:clamp((frame(s+9).k)*26,-1,1);
    const ex=st?sm(p,2.285,2.40)*(1-sm(p,2.85,2.92)):0;const fo={};if(st)for(const[,a,b,list]of FOC){const w=sm(p,a,a+.03)*(1-sm(p,b-.03,b));list.forEach(k=>fo[k]=w)}
    const pt=pit.update(p-6,t);const here=!st&&p>6&&p<7;for(const k of['wFL','wFR','wRL','wRR'])car.parts[k].visible=!here||pt.wheels;car.bandM.color.set(!st&&p>6.44&&p<11.5?0x2f7bff:0xffd21f);
    const brake=!st&&p>3&&p<10&&!here?sm(.5-Math.abs((p%1)-.42),.36,.46):0;
    car.update({dist:st?studioSpin*(1-ex):s,steer,explode:ex,focus:fo,drs:st?.5+.5*Math.sin(t*.7):sm(vn,.55,.85),brake,lift:.12+.02*Math.sin(t*1.1),t,jack:here?pt.lift:0});
    if(!st){const L1=vn*.006;car.group.position.y+=Math.sin(t*47)*L1;car.group.rotation.x=brake*.006-vn*.003}
    world.scatter(p<1.6?clamp((s-238)/60,0,2)*1.0+Math.max(0,p-.9)*.6:2);
    setting(p);
    key.position.copy(car.group.position).add(st?V(4,11,5):p>2.5?V(-7,14,4):V(-8,6,9));key.target.position.copy(car.group.position);const sc=st?6.5:5.5;if(key.shadow.camera.right!==sc){Object.assign(key.shadow.camera,{left:-sc,right:sc,top:sc,bottom:-sc});key.shadow.camera.updateProjectionMatrix()}

    // sculptures
    let hl=0;holos.list.forEach((h,i)=>{const u=p-CP[i];const vis=st||p<2.9?0:sm(u,-.12,.36)*(1-sm(u,.78,1.02));h.g.rotation.y=h.baseYaw+(h.g.userData.yaw||0)+t*(i===0?.06:0);holos.update(i,t,vis);if(vis>hl){hl=vis;holoL.position.copy(h.g.position).setY(5);holoL.color.set(['#ff6a3a','#6f9bff','#5f8cff','#ffb08a','#ffcf5a','#ff7a3a'][i])}});holoL.intensity=hl*55;
    studio.blades.rotation.z=t*(st?3.2:0);studio.sMat.uniforms.uA.value=sm(p,2.12,2.2)*(1-sm(p,2.30,2.36)*.82)*(1-sm(p,2.90,2.94));

    if(replay.on){shiftX=shiftY=0;replay.camera(cam,s,car.group.position,A.f)}else camera(p,t,intro,mx,my,sv);
    const wet=U.uWet.value;rain.group.visible=rain.spray.visible=wet>.01&&!st;
    if(rain.group.visible){rain.u.uTime.value=rain.pu.uTime.value=t;rain.u.uWet.value=rain.pu.uWet.value=wet;rain.u.uCam.value.copy(cam.position);rain.u.uVel.value.copy(A.f.t).multiplyScalar(replay.on&&cam.position.distanceTo(car.group.position)>12?0:Math.min(60,spd*.5));rain.pu.uSp.value=lerp(rain.pu.uSp.value,Math.max(.03,vn),.15)}
    post.u.uRain.value=RM?0:lerp(post.u.uRain.value,wet,.1);
    U.uReflOn.value=!mobile()&&dpr>.85&&wet>.02?1:0;if(U.uReflOn.value)mirror.render(cam,[...world.surf,rain.group,rain.spray]);
    sky.mesh.position.copy(cam.position);
    post.u.uBlur.value=RM?0:lerp(post.u.uBlur.value,sv*sv*1.15*(replay.on?.35:p>10.15&&p<10.85?.1:1),.2);post.u.uT.value=t%10;post.u.uC.value.set(.5+shiftX,.5-shiftY*.5+(.02));
    post.c.render(dt);

    // dash
    const kmh=Math.round(st?0:342*vn),g=kmh<4?'N':Math.min(8,1+Math.floor(kmh/44)),rv=kmh<4?0:.35+.65*((kmh%44)/44);
    if(fr%2===0){spdE.textContent=kmh;gearE.textContent=g;readE.style.setProperty('--sp',vn.toFixed(2));const n=Math.round(rv*15);revs.forEach((e,i)=>e.classList.toggle('on',i<n));
      const q=((s-200)/(L)+1)%1;doneP.setAttribute('stroke-dasharray',`${clamp((s-200)/L,0,1).toFixed(4)} 1`);const off=200/L;doneP.setAttribute('stroke-dashoffset',(-off).toFixed(4));const[a,b]=mx0([frame(s).p.x,frame(s).p.z]);me.setAttribute('cx',a);me.setAttribute('cy',b)}
    if(started&&!replay.on){timing(p,now);if(lap.on&&fr%3===0)replay.push(now-lap.t0,p,s,kmh)}eng.set(rv,vn);
    if(replay.on&&replay.mark)replay.mark(s);
    if(here&&!replay.on){const in_=p>6.29&&p<6.68;if(in_&&!pitT0)pitT0=now;if(in_)pitT=(now-pitT0)/1000;else if(p<6.29)pitT0=0;if(pitT!=null&&fr%4===0)$('#pitclock').textContent=pitT.toFixed(1)+' s'}

    // panels
    if(fr%2===0||p!==pPrev){
      sticks.forEach((e,i)=>{const u=p-i;let o=sm(u,.10,.26)*(1-sm(u,.78,.90));if(i===0)o=1-sm(u,.34,.56);if(i===2)o=sm(u,.13,.17)*(1-sm(u,.90,.93));if(i===secs.length-1)o=sm(u,.16,.36);if(Math.abs(u-.5)>1.2)o=0;
        e.style.setProperty('--o',o.toFixed(3));e.style.visibility=o<.01?'hidden':'visible';e.style.setProperty('--y',RM?'0px':((1-o)*(u<.5?46:-46)).toFixed(1)+'px')});
      boards.forEach((b,i)=>b.classList.toggle('in',p-CP[i]>.17&&p-CP[i]<.9));
      let act=null;FOC.forEach(([k,a,b],i)=>{const on=st&&p>=a&&p<b;parts[i].classList.toggle('on',on);if(on)act=k});
      if(act&&ex>.6){const v=anchor[act]().project(cam),li=parts.find(x=>x.dataset.part===act).getBoundingClientRect(),X=(v.x*.5+.5)*innerWidth,Y=(-v.y*.5+.5)*canvas.clientHeight,x0=li.right+10,y0=li.top+24;leadE.style.opacity=mobile()?0:1;leadP.setAttribute('d',`M${x0} ${y0}H${x0+46}L${X} ${Y}`);leadC.setAttribute('cx',X);leadC.setAttribute('cy',Y)}else leadE.style.opacity=0;
      const ni=p<1?-1:p<2?0:p<3?1:p<10?2:p<11?3:4;navs.forEach((n,i)=>n.classList.toggle('on',i===ni));
      if(p>.9&&p<2.1){lic.style.setProperty('--rx',(-my*7).toFixed(2)+'deg');lic.style.setProperty('--ry',(mx*9+(1.5-p)*16).toFixed(2)+'deg');lic.style.setProperty('--fx',(50+mx*40+(p-1.5)*120).toFixed(1)+'%')}
    }
    pPrev=p;

    // keep it smooth: lower resolution if frames run long
    if(started&&dt<.2&&!document.hidden){ema+=(dt*1000-ema)*.05;if(ema>26)slow++;else slow=Math.max(0,slow-1);if(slow>50&&dpr>.75){dpr=Math.max(.75,dpr*.82);slow=0;ema=16;size()}}
  }
  // warm every material once so the first scroll does not stutter
  for(const p of[0,2.3,3.5,6.5,7.5,11.8]){setting(p);holos.list.forEach((h,i)=>holos.update(i,0,p===3.5?1:0));frame(sCar(p),A.f);camera(p,0,1,0,0,0);post.c.render(.016);await next()}
  lit(5);await new Promise(q=>setTimeout(q,RM?50:650));lit(0);
  if(location.hash&&location.hash.length>1){const id=location.hash.slice(1),i=secs.findIndex(s=>s.id===id);if(i>0){scrollTo(0,yOf(rest[id]??i+.5));intro=1}}else scrollTo(0,0);
  document.body.classList.add('go');started=true;last=performance.now();requestAnimationFrame(tick);
  window.__vh={go:p=>{const y=yOf(p);lenis?lenis.scrollTo(y,{immediate:true,force:true}):scrollTo(0,y);intro=1},p:()=>pPrev,info:()=>({tris:r.info.render.triangles,calls:r.info.render.calls,dpr,ema})};
}
