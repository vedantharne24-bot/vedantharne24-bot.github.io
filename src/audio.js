// a small synthesised V6: four detuned oscillators through a filter, pitch follows the revs
export class Engine{
  constructor(){this.on=false}
  toggle(){
    this.on=!this.on;
    if(this.on&&!this.c){const c=this.c=new (window.AudioContext||window.webkitAudioContext)();this.g=c.createGain();this.g.gain.value=0;this.f=c.createBiquadFilter();this.f.type='lowpass';this.f.frequency.value=900;this.f.Q.value=1.2;
      const sh=c.createWaveShaper(),k=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;k[i]=Math.tanh(x*2.4)}sh.curve=k;this.o=[[1,'sawtooth',.34],[2.01,'sawtooth',.2],[.5,'square',.16],[3.02,'triangle',.18]].map(([m,t,v])=>{const o=c.createOscillator(),g=c.createGain();o.type=t;g.gain.value=v;o.connect(g).connect(sh);o.start();return[o,m]});sh.connect(this.f).connect(this.g).connect(c.destination)}
    if(this.c){this.c.resume();if(!this.on)this.g.gain.setTargetAtTime(0,this.c.currentTime,.08)}
    return this.on}
  set(rev,v){if(!this.on||!this.c)return;const t=this.c.currentTime,b=52+rev*185;this.o.forEach(([o,m])=>o.frequency.setTargetAtTime(b*m,t,.05));this.f.frequency.setTargetAtTime(420+rev*2600,t,.06);this.g.gain.setTargetAtTime(.025+v*.09,t,.08)}
}
