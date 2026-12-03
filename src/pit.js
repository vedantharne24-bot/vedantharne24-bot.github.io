// Pit stop: garage, overhead rig, a crew of sixteen and two sets of tyres.
// Local axes match the car: +x left, +z forward. The box sits on the right of the track.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),sm=THREE.MathUtils.smoothstep,lerp=THREE.MathUtils.lerp;
export const BOX=-9.8;
const C={ink:[.018,.019,.024],red:[.9,.07,.015],bone:[.84,.80,.72],dark:[.006,.007,.01]};
function tint(g,c){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function limb(a,b,r,c){const d=b.clone().sub(a),g=new THREE.CapsuleGeometry(r,d.length(),4,10);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const m=a.clone().add(b).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return tint(g,c)}
const ball=(p,r,c,s=[1,1,1])=>{const g=new THREE.SphereGeometry(r,20,14);g.scale(...s);g.translate(p.x,p.y,p.z);return tint(g,c)};
function figure(crouch){
  const g=[];
  if(!crouch){for(const s of[1,-1]){g.push(limb(V(s*.11,.12,0),V(s*.11,.78,0),.085,C.ink),ball(V(s*.11,.06,.05),.09,C.dark,[1,.6,1.5]),limb(V(s*.22,1.34,0),V(s*.30,.98,.12),.065,C.red),limb(V(s*.30,.98,.12),V(s*.22,.92,.36),.055,C.ink),ball(V(s*.21,.92,.4),.065,C.bone))}
    g.push(ball(V(0,.83,0),.2,C.ink,[1,.8,.75]),ball(V(0,1.14,0),.23,C.ink,[1,1.45,.72]),ball(V(0,1.30,.0),.235,C.red,[1.02,.5,.76]),ball(V(0,1.62,.02),.165,C.bone,[.95,1.05,1.08]),ball(V(0,1.62,.085),.125,C.dark,[1.05,.5,1]))}
  else{g.push(ball(V(0,.55,-.1),.2,C.ink,[1,.8,.8]),limb(V(.12,.56,-.12),V(.16,.5,.28),.10,C.ink),limb(V(.16,.5,.28),V(.16,.08,.22),.08,C.ink),limb(V(-.12,.5,-.12),V(-.14,.12,.16),.10,C.ink),limb(V(-.14,.1,.16),V(-.14,.1,-.3),.08,C.ink),ball(V(.16,.06,.3),.09,C.dark,[1,.6,1.5]),
      ball(V(0,.84,.02),.22,C.ink,[1,1.35,.8]),ball(V(0,1.0,.06),.23,C.red,[1.02,.5,.8]),ball(V(0,1.27,.2),.165,C.bone,[.95,1.05,1.08]),ball(V(0,1.25,.27),.125,C.dark,[1.05,.5,1]));
    for(const s of[1,-1])g.push(limb(V(s*.2,1.02,.1),V(s*.22,.7,.3),.065,C.red),limb(V(s*.22,.7,.3),V(s*.1,.5,.62),.055,C.ink),ball(V(s*.09,.49,.66),.065,C.bone))}
  return mergeGeometries(g);
}
export function buildPit(car){
  const g=new THREE.Group(),box=new THREE.Group();box.position.x=BOX;g.add(box);
  const M=(geo,m,p=g)=>{const x=new THREE.Mesh(geo,m);x.receiveShadow=true;p.add(x);return x};
  const std=(c,r=.7,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,...o});
  const bx=(w,h,d,x,y,z)=>{const b=new THREE.BoxGeometry(w,h,d);b.translate(x,y,z);return b};
  // lane surface with painted box
  const cv=document.createElement('canvas');cv.width=512;cv.height=2048;{const c=cv.getContext('2d');c.fillStyle='#17181c';c.fillRect(0,0,512,2048);for(let i=0;i<9000;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.035})`;c.fillRect(Math.random()*512,Math.random()*2048,2,2)}
    const X=x=>(x+4.75)/9.5*512,Z=z=>1024-z/44*2048;c.strokeStyle='#efe8da';c.lineWidth=5;c.strokeRect(X(-1.55),Z(4.1),X(1.55)-X(-1.55),Z(-3.9)-Z(4.1));c.fillStyle='#f5401a';c.fillRect(X(-1.55),Z(4.6),X(1.55)-X(-1.55),10);c.fillRect(X(-1.55),Z(-3.9)-2,X(1.55)-X(-1.55),8);
    c.fillStyle='#efe8da';c.fillRect(X(4.1),0,5,2048);c.save();c.translate(X(0),Z(-9.5));c.scale(1,-2.2*-1);c.font='900 100px "Anybody Variable"';c.textAlign='center';c.textBaseline='middle';c.fillText('23',0,0);c.restore();
    for(let z=-22;z<22;z+=11)for(const x of[-1.2,1.2]){c.fillRect(X(x)-18,Z(z),36,4)}}
  const ct=new THREE.CanvasTexture(cv);ct.colorSpace=THREE.SRGBColorSpace;ct.anisotropy=8;
  const lane=M(new THREE.PlaneGeometry(9.5,44).rotateX(-Math.PI/2).rotateY(Math.PI),std(0xffffff,.6,{map:ct}));lane.position.set(BOX,.016,0);
  // garage
  const shell=[];const X0=-14.6;shell.push(bx(8,.4,40,X0-4,6.2,0),bx(.4,6.2,40,X0-8.2,3.1,0));for(const z of[-20,-7,7,20])shell.push(bx(8,6.2,.8,X0-4,3.1,z));
  M(mergeGeometries(shell),std(0xd6cfbf,.8)).castShadow=true;
  M(bx(.5,2.1,40.8,X0-.1,5.2,0),std(0x111217,.5));
  const sc=document.createElement('canvas');sc.width=2048;sc.height=104;{const c=sc.getContext('2d');c.fillStyle='#111217';c.fillRect(0,0,2048,104);c.fillStyle='#f5401a';c.fillRect(0,92,2048,12);c.textBaseline='middle';try{c.fontStretch='ultra-expanded'}catch{}c.font='900 62px "Anybody Variable"';c.fillStyle='#efe8da';c.textAlign='left';c.fillText('VEDANT HARNE',90,48);c.textAlign='right';c.fillStyle='#ff5a30';c.fillText('BOX BOX',1960,48);c.textAlign='center';c.fillStyle='#ffd21f';c.fillText('23',1060,48)}
  const st=new THREE.CanvasTexture(sc);st.colorSpace=THREE.SRGBColorSpace;st.anisotropy=8;const sign=M(new THREE.PlaneGeometry(40.8,2.07).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({map:st}));sign.position.set(X0+.17,5.2,0);
  const inner=[],glow=[],kit=[];for(const z of[-13.5,0,13.5]){inner.push(bx(.1,4.2,12,X0-7.8,2.1,z));glow.push(bx(5,.08,.35,X0-3.6,4.05,z-2.6),bx(5,.08,.35,X0-3.6,4.05,z+2.6));
    for(const k of[-4.6,-3.3,3.3,4.6])kit.push(bx(.8,1.1,1.1,X0-7.2,.55,z+k));}
  M(mergeGeometries(inner),std(0xf0eadd,.9,{emissive:0xffead0,emissiveIntensity:.16}));M(mergeGeometries(glow),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,1.17,1.08)}));M(mergeGeometries(kit),std(0xf03a12,.5));
  const scr=[];for(const z of[-1.8,-.6,.6,1.8])scr.push(new THREE.PlaneGeometry(1.05,.62).rotateY(Math.PI/2).translate(X0-7.7,2.1,z));M(mergeGeometries(scr),new THREE.MeshBasicMaterial({color:new THREE.Color(.12,.6,.4)}));
  // overhead rig
  const rig=[],rl=[];for(const z of[-2.1,2.1]){rig.push(bx(3.4,.18,.18,-13.1,3.35,z),bx(.1,.9,.1,-11.5,2.95,z));rl.push(bx(2.6,.06,.16,-13.0,3.24,z))}rig.push(bx(.14,.14,4.4,-11.5,3.35,0));
  M(mergeGeometries(rig),std(0x1a1b20,.5,{metalness:.5}));M(mergeGeometries(rl),new THREE.MeshBasicMaterial({color:new THREE.Color(1.15,1.12,1.05)}));
  const lamp=new THREE.PointLight(0xfff0dc,0,16,1.4);lamp.position.set(BOX-1.8,3.0,.4);g.add(lamp);

  // crew
  const W=[['wFL',1,1.8],['wFR',-1,1.8],['wRL',1,-1.8],['wRR',-1,-1.8]];const crew=[];
  for(const[,s,z]of W){crew.push({w:V(s*1.62,0,z),r:-s*Math.PI/2,out:V(s*1.5,0,0)},{w:V(s*1.75,0,z+.8),r:-s*Math.PI/2+s*.5,out:V(s*1.5,0,.2)},{w:V(s*1.75,0,z-.8),r:-s*Math.PI/2-s*.5,out:V(s*1.5,0,-.2)})}
  crew.push({w:V(0,0,3.72),r:Math.PI,out:V(-2.7,0,.4)},{w:V(0,0,-3.3),r:0,out:V(-2.6,0,-.3)},{w:V(-1.55,0,3.1),r:Math.PI*.8,out:V(-.9,0,0),stand:1},{w:V(-1.35,0,-.1),r:Math.PI/2,out:V(-1.6,0,0),stand:1});
  const cm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75});
  const A=new THREE.InstancedMesh(figure(false),cm,crew.length),B=new THREE.InstancedMesh(figure(true),cm,crew.length);for(const m of[A,B]){m.castShadow=true;m.frustumCulled=false;box.add(m)}
  // jacks
  const jk=std(0xf5401a,.4,{metalness:.3});const fj=M(mergeGeometries([bx(.9,.05,.5,0,.1,0),bx(.06,.06,1.1,0,.35,.7)]),jk,box),rj=M(mergeGeometries([bx(.7,.05,.4,0,.1,0),bx(.06,.06,1.0,0,.35,-.6)]),jk,box);
  // tyres: the old yellow set and the new blue (wet) set
  const set=(col)=>W.map(([n])=>{const c=car.parts[n].clone(true);c.traverse(o=>{if(o.userData.band){o.material=o.material.clone();o.material.color.set(col)}if(o.material?.transparent)o.visible=false});c.rotation.set(0,0,0);box.add(c);return c});
  const old=set(0xffd21f),neu=set(0x2f7bff);
  // sparks from the wheel guns
  const N=280,sp=new Float32Array(N*3),sa=new Float32Array(N*4);for(let i=0;i<N;i++){const[,s,z]=W[i%4];sp.set([s*1.0,.36,z],i*3);sa.set([Math.random(),Math.random(),Math.random(),s],i*4)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('aR',new THREE.BufferAttribute(sa,4));
  const sM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uA:{value:0},uPix:{value:1}},vertexShader:`attribute vec4 aR;uniform float uT,uPix;varying float vA;void main(){float f=fract(uT*2.6+aR.x);vec3 d=vec3(aR.w*(.3+aR.y),aR.z-.3,(aR.x-.5)*2.);vec3 p=position+d*f*1.1-vec3(0.,f*f*.9,0.);vA=1.-f;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=uPix*26./-m.z;gl_Position=projectionMatrix*m;}`,fragmentShader:`varying float vA;uniform float uA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.72,.3)*smoothstep(.5,0.,d)*vA*uA*3.,1.);}`});
  const sparks=new THREE.Points(sg,sM);sparks.frustumCulled=false;box.add(sparks);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=V(0,0,0),one=V(1,1,1),zero=V(0,0,0);
  return{group:g,sM,
    // t: 0..1 through the pit section; returns what the car needs
    update(t,time){
      const a=sm(t,.19,.29)*(1-sm(t,.665,.74)),busy=t>.235&&t<.69;lamp.intensity=1.5*sm(t,-.4,.1)*(1-sm(t,1.1,1.5));
      crew.forEach((c,i)=>{const b=1-a;p.copy(c.w).addScaledVector(c.out,b);p.x+=Math.sin(time*3+i*1.7)*.012;p.y=(!busy?Math.abs(Math.sin(a*14+i))*.05*(a>0&&a<1?1:0):0);e.set(Math.sin(time*(i%3?7:13)+i)*.03*(busy?1:.2),c.r+Math.sin(time*1.3+i)*.06,0);q.setFromEuler(e);
        const cr=busy&&!c.stand;A.setMatrixAt(i,m4.compose(p,q,cr?zero:one));B.setMatrixAt(i,m4.compose(p,q,cr?one:zero))});A.instanceMatrix.needsUpdate=B.instanceMatrix.needsUpdate=true;
      fj.position.set(-2.7*(1-a),0,3.0+.4*(1-a));rj.position.set(-2.6*(1-a),0,-2.65);
      const w1=sm(t,.345,.425),w2=sm(t,.455,.535);
      W.forEach(([n,s,z],i)=>{const h=car.parts[n].userData.home;old[i].position.set(h.x+s*w1*1.05,h.y,h.z+w1*.62);old[i].visible=t>=.345&&t<3;old[i].rotation.y=s*w1*.25;neu[i].position.set(h.x+s*(1-w2)*1.05,h.y,h.z-(1-w2)*.62);neu[i].rotation.y=-s*(1-w2)*.25;neu[i].visible=t<=.535&&t>-1.5});
      sM.uniforms.uT.value=time;sM.uniforms.uA.value=Math.max(sm(t,.30,.315)*(1-sm(t,.345,.36)),sm(t,.53,.545)*(1-sm(t,.575,.59)));sparks.visible=sM.uniforms.uA.value>.01;
      return{lift:.10*sm(t,.265,.305)*(1-sm(t,.60,.64)),wheels:t<.345||t>.535,wet:t>.44};
    }};
}
