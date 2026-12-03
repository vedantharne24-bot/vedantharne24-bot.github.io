import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
export function buildPost(r,scene,cam,{samples=4}={}){
  const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples});
  const c=new EffectComposer(r,rt);c.addPass(new RenderPass(scene,cam));
  const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.55,.9);c.addPass(bloom);
  const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},uBlur:{value:0},uFlash:{value:0},uFlashC:{value:new THREE.Color(.93,.90,.84)},uT:{value:0},uC:{value:new THREE.Vector2(.5,.5)},uExp:{value:1},uVig:{value:.5},uStudio:{value:0},uRain:{value:0},uAsp:{value:1.6}},
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform float uBlur,uFlash,uT,uExp,uVig,uStudio,uRain,uAsp;uniform vec2 uC;uniform vec3 uFlashC;
   vec3 aces(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
   vec3 drop(vec2 uv,float s,float seed){vec2 q=uv*vec2(s*uAsp,s);vec2 id=floor(q),f=fract(q)-.5;float n=h(id+seed);float T=fract(uT*.09+n*7.);vec2 c=(vec2(h(id+1.7+seed),h(id+4.2+seed))-.5)*.5;float r=mix(.10,.30,h(id+9.1))*smoothstep(0.,.06,T)*smoothstep(1.,.55,T)*step(n,.34*uRain);vec2 v=f-c;v.y*=.82;float m=smoothstep(r,r*.35,length(v));return vec3(v*m,m);}
   vec3 slide(vec2 uv){vec2 q=uv*vec2(13.*uAsp,2.2);float col=floor(q.x);float n=h(vec2(col,3.));q.y+=uT*(.22+n*.35)+n*9.;vec2 id=floor(q),f=fract(q)-vec2(.5,.5);float k=step(h(id+5.),.22*uRain);vec2 v=vec2(f.x*.9,(f.y+.1)*3.2);float m=smoothstep(.36,.12,length(v))*k;float tr=smoothstep(.16,.0,abs(f.x))*smoothstep(-.1,.45,f.y)*smoothstep(.5,.35,f.y)*k*.35;return vec3(v*m+vec2(f.x*tr,0.),max(m,tr));}
   void main(){vec2 wuv=vUv;if(uRain>.01){vec3 w=drop(vUv,7.,0.)+drop(vUv+.37,13.,5.)*.8+slide(vUv);wuv=vUv-w.xy*vec2(1./uAsp,1.)*.22;}
   vec2 vUvq=wuv;vec2 d=vUvq-uC;float r=length(d);float amt=uBlur*smoothstep(.12,.75,r);vec3 c=vec3(0.);float j=h(gl_FragCoord.xy+uT)*.6;
    if(amt>.0005){for(int i=0;i<9;i++){float k=(float(i)+j)/9.;vec2 u=uC+d*(1.-amt*k*.22);c.r+=texture2D(tDiffuse,u+d*amt*.010).r;c.g+=texture2D(tDiffuse,u).g;c.b+=texture2D(tDiffuse,u-d*amt*.010).b;}c/=9.;}
    else c=texture2D(tDiffuse,vUvq).rgb;
    c*=uExp;vec3 t=aces(c);t=pow(t,vec3(1./2.2));vec3 lin=pow(clamp(c,0.,1.),vec3(1./2.2));t=mix(t,mix(t,lin,.75),uStudio);
    t*=1.-uVig*smoothstep(.35,1.05,r*1.25);t+=(h(gl_FragCoord.xy+fract(uT)*71.)-.5)*.022;
    t=mix(t,uFlashC,uFlash);gl_FragColor=vec4(t,1.);}`});
  c.addPass(fin);return{c,bloom,u:fin.uniforms,size(w,h,p){c.setPixelRatio(p);c.setSize(w,h);bloom.setSize(w*p*.5,h*p*.5)}};
}
