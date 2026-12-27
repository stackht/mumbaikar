import * as T from 'three';

// Circular, hemisphere-correct smoothing. The sampler straddles the loop
// boundary so the last contact rolls into the next one without a hitch.
function sampleLoop(track,duration){
 const curve=track.createInterpolant(),n=track.getValueSize();
 const weights=[1,4,6,4,1],out=new Float32Array(n);
 const centre=new T.Quaternion(),q=new T.Quaternion();
 const wrapped=t=>curve.evaluate((t+duration)%duration);
 return t=>{
  out.fill(0);
  if(n===4)centre.fromArray(wrapped(t));
  for(let k=-2;k<=2;k++){
   const v=wrapped(t+k*duration/40);
   const sign=n===4&&q.fromArray(v).dot(centre)<0?-1:1;
   for(let j=0;j<n;j++)out[j]+=v[j]*weights[k+2]*sign/16;
  }
  return out;
 };
}
// Animate in the source rig's local axes before transferring to either avatar.
// Resample even the static hand/shoulder tracks so the wrists follow the arms.
export function runningClip(source,strain,name,inspector=false){
 const clip=source.clone();
 clip.name=name;
 const q=new T.Quaternion(),rotation=new T.Quaternion(),angles=new T.Euler();
 const samples=64,times=Array.from({length:samples+1},(_,i)=>i*clip.duration/samples);
 clip.tracks=clip.tracks.map(track=>{
  const bone=track.name.split('.')[0];
  const side=bone.startsWith('Left')?1:-1;
  const sample=sampleLoop(track,clip.duration),values=[];
  if(track.name==='Hips.position'){
   for(const t of times)values.push(...sample(t));
   return new T.VectorKeyframeTrack(track.name,times,values,T.InterpolateSmooth);
  }
  if(!track.name.endsWith('quaternion'))return track;
  for(let i=0;i<=samples;i++){
   const phase=2*Math.PI*i/samples;
   const swing=side*Math.sin(phase),lag=side*Math.sin(phase-.5);
   const breath=Math.sin(phase+.25),impact=Math.cos(2*phase);
   const arm=/Arm$|Hand$/.test(bone);
   const delay=bone.endsWith('Hand')?.037:bone.endsWith('ForeArm')?.022:0;
   q.fromArray(sample(times[i]-delay)).normalize();
   if(inspector&&arm)q.slerp(rotation.fromArray(sample(times[i]+.045)).normalize(),.18);
   let x=0,y=0,z=0;
   if(bone==='Hips'){
    y=.042*swing;z=-.025*lag;
   }else if(bone==='Spine'){
    x=strain*(.215+.034*breath);y=.034*Math.sin(phase);z=.026*strain*Math.cos(phase);
   }else if(bone==='Spine2'){
    x=strain*(.102-.029*breath);y=.045*Math.sin(phase-.16);
   }else if(bone==='Head'){
    x=strain*(.092+.035*impact);y=-.035*Math.sin(phase-.2);
   }else if(bone.endsWith('Shoulder')){
    z=-side*strain*(.09+.04*breath);y=-side*(.048*swing+.085*strain);
   }else if(bone.endsWith('ForeArm')){
    // Flex the elbow on the forward swing, open it on the backswing.
    y=side*((inspector?.14:.06)+.44*strain+(inspector?.29:.23)*lag);
    x=.055*swing;
   }else if(bone.endsWith('Arm')){
    x=.058*swing-.19*strain;z=side*((inspector?.095:.04)+.055*strain);
   }else if(bone.endsWith('Hand')){
    x=lag*.11;y=side*(.09+.12*lag);z=-side*(.075+.15*strain+.04*swing);
   }else if(/Hand(Index|Middle|Ring|Pinky)[123]$/.test(bone)){
    const relax=.48+.24*strain+.055*lag;
    q.slerp(rotation.identity(),relax);
   }
   q.multiply(rotation.setFromEuler(angles.set(x,y,z))).normalize().toArray(values,4*i);
  }
  return new T.QuaternionKeyframeTrack(track.name,times,values);
 });
 return clip;
}
export const groundGait=name=>['sprint','winded','exhausted'].includes(name);
export function gaitFor(energy){
 if(energy.tired)return 'exhausted';
 return energy.stamina<30?'winded':'sprint';
}
