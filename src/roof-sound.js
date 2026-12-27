// Short shoe contact, followed by the resonance of the sheet metal.
let noise;
export function roofSound(ctx,kind,left=false){
 if(!ctx||ctx.state!=='running')return;
 if(!noise){
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 }
 const slide=kind==='slide',land=kind==='land',t=ctx.currentTime;
 const duration=slide?.78:land?.24:.115;
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 source.buffer=noise;filter.type='lowpass';filter.frequency.value=slide?3100:1650;
 gain.gain.setValueAtTime(slide?.064:land?.16:.083,t);
 gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 source.connect(filter).connect(gain).connect(ctx.destination);
 source.start(t,Math.random()*.15,duration);
 if(slide)return;
 for(const hz of [102,279,648]){
  const tone=ctx.createOscillator(),level=ctx.createGain();
  tone.frequency.value=hz*(left?1.04:1);
  level.gain.setValueAtTime((land?.06:.028)*102/hz,t);
  level.gain.exponentialRampToValueAtTime(.0001,t+duration*1.5);
  tone.connect(level).connect(ctx.destination);tone.start(t);tone.stop(t+duration*1.5);
 }
}

export function trainHorn(ctx,volume=.07){
 if(!ctx||ctx.state!=='running')return;
 const now=ctx.currentTime;
 for(const [hz,offset] of [[392,0],[523,.18]]){
  const tone=ctx.createOscillator(),gain=ctx.createGain();
  tone.type='sawtooth';tone.frequency.setValueAtTime(hz,now+offset);
  tone.frequency.exponentialRampToValueAtTime(hz*.86,now+offset+.42);
  gain.gain.setValueAtTime(.0001,now+offset);gain.gain.exponentialRampToValueAtTime(volume,now+offset+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,now+offset+.46);
  tone.connect(gain).connect(ctx.destination);tone.start(now+offset);tone.stop(now+offset+.5);
 }
}
