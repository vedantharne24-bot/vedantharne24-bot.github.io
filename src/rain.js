// Rain: streaks locked to the world, splashes, tyre spray, and a mirrored render for the wet road.
import * as THREE from 'three';
export function buildRain(carGroup,{n=4200,spray=900}={}){
  const group=new THREE.Group();group.visible=false;
  const a=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const x=Math.random(),y=Math.random(),z=Math.random();a.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));g.setAttribute('aE',new THREE.BufferAttribute(e,1));
  const u={uTime:{value:0},uCam:{value:new THREE.Vector3()},uVel:{value:new THREE.Vector3()},uWet:{value:0},uPix:{value:1}};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute float aE;uniform float uTime,uWet;uniform vec3 uCam,uVel;varying float vA;
   void main(){vec3 B=vec3(34.,20.,34.);vec3 w=position*B;float sp=15.+position.x*5.;w.y-=uTime*sp;w.x-=uTime*1.6;vec3 p=mod(w-uCam,B)-B*.5+uCam;vec3 d=vec3(-1.6,-sp,0.)-uVel*.55;p+=d*aE*.026;
   float dist=length(p-uCam);vA=(1.-aE*.75)*smoothstep(17.,6.,dist)*smoothstep(.4,2.2,dist)*step(position.z,uWet*1.02)*step(0.,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying float vA;void main(){gl_FragColor=vec4(vec3(.62,.70,.86)*vA*.42,1.);}`});
  const streaks=new THREE.LineSegments(g,m);streaks.frustumCulled=false;group.add(streaks);
  const sn=Math.round(n*.22),sa=new Float32Array(sn*3);for(let i=0;i<sn*3;i++)sa[i]=Math.random();const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sa,3));
  const sm=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`uniform float uTime,uWet,uPix;uniform vec3 uCam;varying float vA;float h(float n){return fract(sin(n)*43758.5453);}
   void main(){float T=uTime*2.4+position.y*17.;float c=floor(T),f=fract(T);vec2 r=vec2(h(position.x*91.+c*7.3),h(position.z*57.+c*3.1));vec3 p=vec3(uCam.x+(r.x-.5)*30.,.03+f*.12,uCam.z+(r.y-.5)*30.);vA=(1.-f)*uWet;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(uPix*(14.+f*60.)/-m.z,1.,14.);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float r=smoothstep(1.,.8,d)*smoothstep(.35,.75,d);gl_FragColor=vec4(vec3(.55,.62,.75)*r*vA*.55,1.);}`});
  const splash=new THREE.Points(sg,sm);splash.frustumCulled=false;group.add(splash);
  // spray, in the car's own space
  const pa=new Float32Array(spray*3),pr=new Float32Array(spray*4);for(let i=0;i<spray;i++){const rear=Math.random()<.72,s=i%2?1:-1;pa.set([s*(rear?.78:.8),.12,rear?-2.0:1.5],i*3);pr.set([Math.random(),Math.random(),Math.random(),Math.random()],i*4)}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pa,3));pg.setAttribute('aR',new THREE.BufferAttribute(pr,4));
  const pu={uTime:{value:0},uSp:{value:0},uWet:{value:0},uPix:u.uPix};
  const pm=new THREE.ShaderMaterial({uniforms:pu,transparent:true,depthWrite:false,vertexShader:`attribute vec4 aR;uniform float uTime,uSp,uPix;varying float vA;void main(){float f=fract(uTime*(1.1+aR.w)+aR.x);vec3 p=position+vec3((aR.y-.5)*(.35+f*2.8*uSp),f*(.35+aR.z*2.0)*uSp*(1.-f*.35),-f*(1.+9.*uSp)*(.55+aR.w*.6));vA=(1.-f)*smoothstep(0.,.08,f);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(uPix*900.*(.16+f*.95)/-m.z,2.,260.*uPix);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float vA;uniform float uSp,uWet;void main(){float d=length(gl_PointCoord-.5)*2.;float s=pow(max(0.,1.-d),1.8);gl_FragColor=vec4(vec3(.50,.53,.60),s*vA*uSp*uWet*.15);}`});
  const sprayP=new THREE.Points(pg,pm);sprayP.frustumCulled=false;sprayP.visible=false;carGroup.add(sprayP);
  return{group,u,spray:sprayP,pu};
}
export function buildMirror(renderer,scene){
  const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType}),cam=new THREE.PerspectiveCamera(),mat=new THREE.Matrix4(),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  const d=new THREE.Vector3(),up=new THREE.Vector3(),t=new THREE.Vector3();
  return{rt,mat,size(w,h){rt.setSize(Math.max(4,w|0),Math.max(4,h|0))},
    render(main,hide){
      main.updateMatrixWorld();d.set(0,0,-1).transformDirection(main.matrixWorld);up.set(0,1,0).transformDirection(main.matrixWorld);
      cam.position.copy(main.position);cam.position.y*=-1;t.copy(main.position).add(d);t.y*=-1;cam.up.set(up.x,-up.y,up.z);cam.lookAt(t);cam.updateMatrixWorld();
      cam.near=main.near;cam.far=main.far;cam.projectionMatrix.copy(main.projectionMatrix);cam.projectionMatrix.elements[8]*=-1;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      mat.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const sa=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate=sa;hide.forEach((o,i)=>o.visible=vis[i]);
    }};
}
