// Replays the visitor's lap from television-style cameras, with their own speed trace.
import * as THREE from 'three';
const {clamp,lerp}=THREE.MathUtils;
export class Replay{
  constructor({frame,at,sCar,L,marks}){Object.assign(this,{frame,at,sCar,L,marks});this.samples=[];this.on=false;this.f={p:new THREE.Vector3(),t:new THREE.Vector3(),l:new THREE.Vector3(),k:0};
    const c=this.cams=[{s:266,lat:5,y:1.1,type:'fix'},{s:352,lat:-17,y:3.4,type:'fix'},{s:430,type:'rel',o:[0,1.3,-.8],k:[0,.95,14],fov:74},{s:500,lat:15,y:7,type:'fix'}];
    const seq=[['fix',17,2.2],['rel',[8,20,-16],[0,0,10],44],['fix',-16,5.5],['fix',9.2,.7],['rel',[1.4,.55,5.8],[0,.5,0],46],['fix',19,9],['rel',[-18,9,5],[0,0,4],42],['fix',-10,1.4],['rel',[0,1.3,-.8],[0,.95,14],74]];
    c.push({s:908,lat:4.6,y:1.0,type:'fix',from:780},{s:1700,from:1668,type:'rel',o:[6.6,3.6,5.6],k:[0,.4,0],fov:44});
    let i=0;for(let s=1000;s<L+110;s+=96,i++){const q=seq[i%seq.length];let lat=q[1];if(q[0]==='fix'){if(s>1660&&s<1800)continue;c.push({s,lat,y:q[2],type:'fix'})}else c.push({s,type:'rel',o:q[1],k:q[2],fov:q[3]})}
    c.push({s:L+214,lat:3.4,y:.8,type:'fix',from:L+118});c.push({s:1790,lat:13,y:2.2,type:'fix',from:1730});c.forEach(k=>k.from??=k.s-62);c.sort((a,b)=>a.from-b.from)}
  reset(){this.samples=[]}
  push(t,p,s,kmh){if(this.samples.length<6000)this.samples.push([t,p,s,kmh])}
  build(){
    const skip=p=>p>2.05&&p<2.985,pts=[];let lp=-1;
    for(const q of this.samples){if(skip(q[1])||q[1]<=lp)continue;lp=q[1];pts.push(q)}
    if(pts.length<40){pts.length=0;for(let k=0;k<=400;k++){const p=.3+11.45*k/400;if(!skip(p))pts.push([k*100,p,this.sCar(p),0])}}
    let T=0;const out=[[0,pts[0][1],pts[0][2],pts[0][3]]];
    for(let i=1;i<pts.length;i++){const ds=Math.max(0,pts[i][2]-pts[i-1][2]),cut=pts[i-1][1]<=2.05&&pts[i][1]>=2.985,dr=Math.max(.001,(pts[i][0]-pts[i-1][0])/1000),pit=pts[i][1]>6.18&&pts[i][1]<6.78;T+=cut?0:pit?Math.max(ds/90,(pts[i][1]-pts[i-1][1])*4.2):ds/clamp(ds/dr,70,190);out.push([T,pts[i][1],pts[i][2],pts[i][3]])}
    const k=clamp(T,18,24)/Math.max(T,.01);out.forEach(q=>q[0]*=k);this.path=out;this.T=T*k}
  start(){this.build();this.t=0;this.i=0;this.on=true}
  step(dt){this.t+=dt;const P=this.path;while(this.i<P.length-2&&P[this.i+1][0]<this.t)this.i++;const a=P[this.i],b=P[Math.min(P.length-1,this.i+1)],u=clamp((this.t-a[0])/Math.max(.0001,b[0]-a[0]),0,1);
    if(this.t>this.T+1.6)this.on=false;const cut=a[1]<=2.05&&b[1]>=2.985;return cut?(u<.5?a[1]:b[1]):lerp(a[1],b[1],u)}
  camera(cam,s,carPos,f,vs){ // picks the camera that covers this point of the lap
    let c=this.cams[0];for(const k of this.cams)if(s>=k.from)c=k;
    if(c.type==='fix'){const p=this.at(c.s,c.lat,c.y);cam.position.copy(p);const tgt=carPos.clone();tgt.y+=.45;const d=p.distanceTo(tgt);cam.up.set(0,1,0);cam.lookAt(tgt);cam.fov=clamp(2*Math.atan((cam.aspect<1?5.2:3.1)/Math.max(4,d))*180/Math.PI*1.25,9,cam.aspect<1?74:58)}
    else{cam.position.copy(f.p).addScaledVector(f.l,c.o[0]).addScaledVector(f.t,c.o[2]);cam.position.y+=c.o[1];const k=f.p.clone().addScaledVector(f.l,c.k[0]).addScaledVector(f.t,c.k[2]);k.y+=c.k[1];cam.up.set(0,1,0);cam.lookAt(k);cam.fov=c.fov}
    cam.clearViewOffset();cam.updateProjectionMatrix()}
  graph(svg,out){ // speed against distance round the lap
    const P=this.samples.length>40?this.samples.filter(q=>!(q[1]>2.05&&q[1]<2.985)):this.path;const s0=200,s1=this.L+205,W=svg.clientWidth||640,H=svg.clientHeight||110,l=34,b=20,X=s=>l+(s-s0)/(s1-s0)*(W-l-8),Y=v=>H-b-v/342*(H-b-8);
    const n=Math.floor((W-l)/3),bin=[...Array(n)].map(()=>null);for(const q of P){const k=Math.floor((q[2]-s0)/(s1-s0)*n);if(k>=0&&k<n)bin[k]=Math.max(bin[k]??0,q[3])}
    let last=0;const pts=bin.map((v,k)=>{if(v==null)v=last;last=v;return[X(s0+(k+.5)/n*(s1-s0)),Y(v),v]});
    const sm=pts.map((p,i)=>{let a=0,c=0;for(let j=-2;j<=2;j++){const q=pts[i+j];if(q){a+=q[2];c++}}return[p[0],Y(a/c),a/c]});this.gp=sm;
    svg.innerHTML=[0,150,300].map(v=>`<path class="grid" d="M${l} ${Y(v)}H${W-8}"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`).join('')+this.marks.map(([s,t])=>`<path class="tick" d="M${X(s)} ${H-b}v5"/><text x="${X(s)}" y="${H-3}" text-anchor="middle">${t}</text>`).join('')+`<path class="ln" d="M${sm.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')}"/><path class="ph" d="M0 8V${H-b}"/><circle class="dot" r="5"/>`;
    const ph=svg.querySelector('.ph'),dot=svg.querySelector('.dot');this.mark=s=>{const x=clamp(X(s),l,W-8);let k=0;while(k<sm.length-1&&sm[k][0]<x)k++;ph.setAttribute('transform',`translate(${x} 0)`);dot.setAttribute('cx',x);dot.setAttribute('cy',sm[k][1]);out.textContent=Math.round(sm[k][2])+' km/h'}}
}
