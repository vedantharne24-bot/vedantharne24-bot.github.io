// One light sculpture per project, each built from that project's own numbers.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const RED=[1,.26,.06],BONE=[.95,.88,.74],PUR=[.62,.26,1],GRN=[.14,.9,.5],YEL=[1,.78,.1],BLU=[.35,.6,1];
const PV=(body,extra='')=>`attribute vec3 aC;attribute vec4 aR;uniform float uT,uPix,uVis;varying vec3 vC;varying float vA;${extra}
void main(){vec3 p=position;vec3 c=aC;float a=1.;float sz=1.;${body}
 float k=smoothstep(aR.x*.55,aR.x*.55+.45,uVis);p=mix(p+(aR.yzw-.5)*vec3(26.,14.,26.),p,k*k*(3.-2.*k));a*=k;
 vC=c;vA=a;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(uPix*sz*46./-m.z,1.,24.*uPix);gl_Position=projectionMatrix*m;}`;
const PF=`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,.08,d);gl_FragColor=vec4(vC*s*vA,1.);}`;
const mats=[];
function pts(n,fn,body='',extra='',more={}){const p=[],c=[],r=[],ex={};for(const k in more)ex[k]=[];for(let i=0;i<n;i++){const o=fn(i);p.push(...o.p);c.push(...o.c);r.push(rnd(),rnd(),rnd(),rnd());for(const k in more)ex[k].push(o[k]??0)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(c,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(r,4));for(const k in more)g.setAttribute(k,new THREE.Float32BufferAttribute(ex[k],1));
 const m=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uPix:{value:1},uVis:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:PV(body,extra),fragmentShader:PF});mats.push(m);const x=new THREE.Points(g,m);x.frustumCulled=false;return x}
const glowMats=[];
function line(points,color,{loop=false,op=1}={}){const g=new THREE.BufferGeometry().setFromPoints(points);const m=new THREE.LineBasicMaterial({color:new THREE.Color(...color),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});m.userData.op=op;glowMats.push(m);return loop?new THREE.LineLoop(g,m):new THREE.Line(g,m)}
function segs(arr,color,op=1){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));const m=new THREE.LineBasicMaterial({color:new THREE.Color(...color),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});m.userData.op=op;glowMats.push(m);return new THREE.LineSegments(g,m)}
function solid(g,color,op=1,o={}){const m=new THREE.MeshBasicMaterial({color:new THREE.Color(...color),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,...o});m.userData.op=op;glowMats.push(m);return new THREE.Mesh(g,m)}
const circle=(r,n=120,y=0)=>[...Array(n)].map((_,i)=>V(Math.cos(i/n*6.2832)*r,y,Math.sin(i/n*6.2832)*r));
function pad(g,R=7){for(const[r,o]of[[R,.8],[R*.97,.25],[R*.6,.12]])g.add(line(circle(r,160,.06),BONE,{loop:true,op:o}));const a=[];for(let i=0;i<72;i++){const t=i/72*6.2832,q=i%6?.965:.9;a.push(Math.cos(t)*R*q,.06,Math.sin(t)*R*q,Math.cos(t)*R,.06,Math.sin(t)*R)}g.add(segs(a,BONE,.5));g.add(solid(new THREE.CircleGeometry(R,64).rotateX(-Math.PI/2).translate(0,.04,0),[.12,.11,.14],.35))}

/* 1. jobradar: 9,700 postings in 47 clusters, swept by a radar */
function radar(){const g=new THREE.Group();pad(g);const C=[...Array(47)].map((_,i)=>{const a=i*2.39996,r=1.2+Math.sqrt((i+.5)/47)*5.2;return[Math.cos(a)*r,1.2+rnd()*5.2,Math.sin(a)*r,.18+rnd()*.5]});
 const p=pts(9700,i=>{const c=C[i%47],a=rnd()*6.283,z=rnd()*2-1,r=c[3]*rnd()**.4*1.5,q=Math.sqrt(1-z*z);return{p:[c[0]+Math.cos(a)*q*r,c[1]+z*r,c[2]+Math.sin(a)*q*r],c:BONE.map(v=>v*.5)}},`float an=atan(p.z,p.x);float sw=mod(uT*.9-an,6.28318);float hit=exp(-sw*2.2);c=mix(c*.95,vec3(1.,.28,.06)*2.6,hit);sz=.75+hit*.9;`);g.add(p);
 for(const r of[2.2,4.2,6.2])g.add(line(circle(r,120,.1),RED,{loop:true,op:.35}));
 const sg=new THREE.CircleGeometry(6.8,48,0,.9).rotateX(-Math.PI/2);const sw=new THREE.Group();const f=solid(new THREE.PlaneGeometry(6.8,7).translate(3.4,3.6,0),RED,.10);sw.add(f,line([V(0,.1,0),V(6.8,.1,0),V(6.8,7.1,0)],RED,{op:.9}));g.add(sw);
 return{g,up:t=>{sw.rotation.y=-t*.9}}}

/* 2. TrustLayer: 1,000 attacks fly at a shield, 19 get through (1.9%) */
function shield(){const g=new THREE.Group();pad(g);const R=3.1,c=V(0,4.2,0);const ico=new THREE.IcosahedronGeometry(R,3),e=new THREE.EdgesGeometry(ico,1);e.translate(c.x,c.y,c.z);g.add(segs(Array.from(e.attributes.position.array),BLU.map(v=>v*.8),.42));
 g.add(solid(new THREE.IcosahedronGeometry(.75,1).translate(c.x,c.y,c.z),BONE,.75,{wireframe:true}));const core=solid(new THREE.SphereGeometry(.45,24,16).translate(c.x,c.y,c.z),GRN,.9);g.add(core);
 const p=pts(1000,i=>{const a=rnd()*6.283,z=rnd()*1.7-.75,q=Math.sqrt(Math.max(0,1-z*z));return{p:[Math.cos(a)*q,z,Math.sin(a)*q],c:i<19?YEL:RED,aP:i<19?1:0,aS:rnd()}},
  `float f=fract(uT*.16+aS);float far=9.;float hit=.62;vec3 d=normalize(position);float r;vec3 side=normalize(cross(d,vec3(.3,1.,.2)));vec3 o=vec3(0.);
   if(aP>.5){r=mix(far,.2,f);sz=1.7;a=smoothstep(1.,.9,f);c*=1.6;}
   else if(f<hit){r=mix(far,${R.toFixed(1)},f/hit);}else{float k=(f-hit)/(1.-hit);r=${R.toFixed(1)}+k*2.4;o=side*k*3.+vec3(0.,-k*k*2.4,0.);a=1.-k;c=mix(vec3(1.,.9,.7)*2.2,c,smoothstep(0.,.25,k));sz=1.+(1.-k);}
   a*=smoothstep(0.,.08,f);p=d*r+o+vec3(0.,4.2,0.);p.y=max(p.y,.05);`,'attribute float aP,aS;',{aP:1,aS:1});g.add(p);return{g,up:t=>{core.scale.setScalar(1);}}}

/* 3. ThreadLens: threads and locks in a wait-for ring; the cycle closes, glows and is cut */
function graph(){const g=new THREE.Group();pad(g);const n=10,R=4,cy=4.3;const pos=[...Array(n)].map((_,i)=>{const a=i/n*6.2832;return V(Math.cos(a)*R,cy+Math.sin(a)*R*.82,Math.sin(a*2)*.7)});
 const nodes=pos.map((p,i)=>{const geo=i%2?new THREE.BoxGeometry(.8,.8,.8):new THREE.SphereGeometry(.5,24,16);const m=solid(geo,i%2?BONE:BLU,.5,{wireframe:false});m.position.copy(p);g.add(m);const w=solid(i%2?new THREE.BoxGeometry(1.15,1.15,1.15):new THREE.IcosahedronGeometry(.74,1),i%2?BONE:BLU,.35,{wireframe:true});w.position.copy(p);g.add(w);return[m,w]});
 const cur=pos.map((p,i)=>{const q=pos[(i+1)%n],m=p.clone().add(q).multiplyScalar(.5).sub(V(0,cy,0)).multiplyScalar(1.14).add(V(0,cy,0));return new THREE.QuadraticBezierCurve3(p,m,q)});
 const arcs=cur.map(c=>{const l=line(c.getPoints(24),RED,{op:.9});g.add(l);return l});
 for(let k=0;k<14;k++){const a=pos[Math.floor(rnd()*n)],b=pos[Math.floor(rnd()*n)];if(a!==b)g.add(line(new THREE.QuadraticBezierCurve3(a,V((rnd()-.5)*3,cy+(rnd()-.5)*3,(rnd()-.5)*4),b).getPoints(20),BLU,{op:.18}))}
 const fl=pts(600,i=>({p:[0,0,0],c:BONE,aS:i/600,aK:rnd()}),`float u=fract(aS+uT*.09);float a0=u*6.28318;float w=sin(u*62.83)*.0;p=vec3(cos(a0)*4.18,4.3+sin(a0)*3.45,sin(a0*2.)*.7)+(vec3(aK,fract(aK*7.),fract(aK*13.))-.5)*.28;float ph=fract(uT*.16);float lock=smoothstep(.35,.5,ph)*smoothstep(.9,.78,ph);c=mix(vec3(.35,.6,1.),vec3(1.,.2,.04)*1.8,lock);sz=.6+lock*.5;`,'attribute float aS,aK;',{aS:1,aK:1});g.add(fl);
 return{g,up:(t,v)=>{const ph=(t*.16)%1,lock=THREE.MathUtils.smoothstep(ph,.35,.5)*(1-THREE.MathUtils.smoothstep(ph,.78,.9));arcs.forEach((l,i)=>{l.material.opacity=v*(.2+.8*lock);l.material.color.setRGB(...(lock>.5?RED:BLU))});nodes.forEach(([m,w],i)=>{w.rotation.x=w.rotation.y=t*.5+i;const s=1+lock*.18*Math.sin(t*9+i);m.scale.setScalar(s)});g.children.forEach(()=>{})}}}

/* 4. StegoLab: an image split into its eight bit planes; the last one carries a message */
function planes(){const g=new THREE.Group();pad(g);const N=52,c=document.createElement('canvas');c.width=N;c.height=N;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,N,N);x.fillStyle='#fff';x.font='900 22px "Anybody Variable",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('HIRE',26,17);x.fillText('ME',26,38);const msg=x.getImageData(0,0,N,N).data;
 const val=(i,j)=>{const u=i/N-.5,v=j/N-.5;const d=Math.hypot(u+.1,v-.08);return Math.floor(255*Math.min(1,Math.max(0,.18+.9*Math.exp(-d*d*9)+.16*Math.sin(u*9+v*5)-.25*v)))};
 const list=[];for(let b=0;b<8;b++)for(let i=0;i<N;i++)for(let j=0;j<N;j++){const bit=b===7?(msg[((N-1-j)*N+i)*4]>110):(val(i,j)>>(7-b)&1);if(!bit)continue;if(b<7&&rnd()<.35)continue;list.push([i,j,b])}
 const p=pts(list.length,i=>{const[a,b,k]=list[i];return{p:[(a/N-.5)*6.4,(b/N-.5)*6.4,0],c:k===7?RED.map(v=>v*1.5):BONE.map(v=>v*(.62-k*.05)),aB:k}},`float sp=.5+.5*sin(uT*.5);sp=smoothstep(.1,.9,sp);float z=(aB-3.5)*mix(.12,1.15,sp);p=vec3(position.x,position.y+4.3,z);if(aB>6.5){sz=1.15;c*=1.+.35*sin(uT*4.+position.x*2.);}else{a=mix(.75,.42,sp);sz=.72;}`,'attribute float aB;',{aB:1});g.add(p);
 return{g,up:t=>{g.userData.yaw=Math.sin(t*.3)*.35}}}

/* 5. PhysiStruct: eight X-ray views around a cylinder, and the crack they recover */
function ct(){const g=new THREE.Group();pad(g);const H=6;
 g.add(pts(5200,()=>{const a=rnd()*6.283,r=2.3*Math.sqrt(rnd()*.25+.75),y=.9+rnd()*H;return{p:[Math.cos(a)*r,y,Math.sin(a)*r],c:BLU.map(v=>v*.28)}},`float sl=abs(p.y-.9-mod(uT*1.1,6.));c+=vec3(.5,.75,1.)*exp(-sl*9.)*.9;sz=.6;`));
 g.add(pts(3600,()=>{const u=rnd()*2-1,v=rnd()*2-1;const w=.16*Math.sin(u*5+v*2)+.1*Math.sin(v*9);const x=u*1.55*(1-.25*v*v),y=3.9+v*1.9+.25*Math.sin(u*4),z=w+.45*u*v;return{p:[x,y,z],c:RED.map(q=>q*(.7+rnd()*.7))}},`float sl=abs(p.y-.9-mod(uT*1.1,6.));c*=.75+1.5*exp(-sl*5.);sz=.75;`));
 for(const y of[.9,.9+H])g.add(line(circle(2.3,90,y),BLU,{loop:true,op:.7}));
 const beams=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2,o=V(Math.cos(a)*6.4,3.9,Math.sin(a)*6.4);const b=new THREE.Group();const geo=new THREE.ConeGeometry(2.5,4.6,4,1,true);geo.rotateY(Math.PI/4);geo.rotateZ(-Math.PI/2);geo.translate(4.1,0,0);const m=solid(geo,YEL,.05);const s=solid(new THREE.BoxGeometry(.35,.7,.7).translate(6.5,0,0),YEL,.9);b.add(m,s);b.position.y=3.9;b.rotation.y=a;g.add(b);beams.push([m,s])}
 return{g,up:(t,v)=>{beams.forEach(([m,s],i)=>{const on=Math.pow(Math.max(0,Math.cos((t*1.6-i*Math.PI/4)/2)),10);m.material.opacity=v*(.015+.13*on);s.material.opacity=v*(.3+.7*on)})}}}

/* 6. Manufacturing: a twelve-tooth gear (12 processes) being cut along its toolpath */
function gear(){const g=new THREE.Group();pad(g);const sh=new THREE.Shape(),Z=12,pr=[];for(let i=0;i<Z;i++){for(const[f,r]of[[-.5,2.7],[-.28,2.75],[-.17,3.55],[.17,3.55],[.28,2.75]]){const a=(i+f)/Z*6.2832;pr.push([Math.cos(a)*r,Math.sin(a)*r])}}pr.forEach(([a,b],i)=>i?sh.lineTo(a,b):sh.moveTo(a,b));sh.closePath();const h=new THREE.Path();h.absarc(0,0,1.05,0,6.2832);sh.holes.push(h);
 const geo=new THREE.ExtrudeGeometry(sh,{depth:1.5,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:1,curveSegments:40});geo.translate(0,0,-.75);const gr=new THREE.Group();gr.position.y=4.4;
 const body=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x2b2d34,metalness:.7,roughness:.55,transparent:true,opacity:0}));gr.add(body);const ed=new THREE.EdgesGeometry(geo,25);gr.add(segs(Array.from(ed.attributes.position.array),RED,.9));
 const tp=[];for(let k=0;k<7;k++)pr.concat([pr[0]]).forEach(([a,b])=>tp.push(V(a*1.06,b*1.06,-1+k*.33)));gr.add(line(tp,YEL,{op:.4}));g.add(gr);
 const tool=new THREE.Group();tool.add(solid(new THREE.CylinderGeometry(.16,.16,1.6,16).rotateX(Math.PI/2).translate(0,0,1),BONE,.9),solid(new THREE.SphereGeometry(.26,16,12),YEL,1));gr.add(tool);
 g.add(pts(1400,i=>({p:[0,0,0],c:YEL,aS:rnd(),aK:i}),`float f=fract(uT*1.3+aS);float a0=-uT*.5;vec3 o=vec3(cos(a0)*3.5,4.4+sin(a0)*3.5,0.);vec3 d=normalize(vec3(sin(aK*12.9),cos(aK*7.3)+.5,sin(aK*3.7)));p=o+d*f*2.6*fract(aK*.618)+vec3(0.,-f*f*3.,0.);a=(1.-f);sz=.5+.5*(1.-f);c=mix(vec3(1.,.9,.6)*1.6,vec3(1.,.2,.03),f);`,'attribute float aS,aK;',{aS:1,aK:1}));
 return{g,up:(t,v)=>{gr.rotation.y=Math.sin(t*.25)*.35;body.material.opacity=v;tool.position.set(Math.cos(-t*.5)*3.5,Math.sin(-t*.5)*3.5,0)}}}

export function buildHolos(){const list=[radar(),shield(),graph(),planes(),ct(),gear()];
 return{list,mats,setPix:p=>mats.forEach(m=>m.uniforms.uPix.value=p),
  update(i,t,vis){const h=list[i];h.g.visible=vis>.002;if(!h.g.visible)return;h.g.traverse(o=>{const m=o.material;if(!m)return;if(m.uniforms?.uVis){m.uniforms.uVis.value=vis;m.uniforms.uT.value=t}else if(m.userData.op!=null)m.opacity=m.userData.op*vis});h.up(t,vis)}}}
