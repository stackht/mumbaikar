import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {platformShift} from './spacing.js';
import {entranceLead,gait,jumpTime,openingDuration,pathAt,smooth,lerp,phase} from './path.js';
export {openingDuration} from './path.js';
export function openingStage(mats,layout){
 const {offset,left}=layout;
 const stage=new T.Group(),cube=new T.BoxGeometry();
 const batches=new Map();
 function block(mat,x,y,z,w,h,d,rz=0,rx=0){
  const g=cube.clone().scale(w,h,d).rotateZ(rz).rotateX(rx).translate(x,y,z);
  // Keep material scale even over long spans, stair treads and thin rails.
  const {uv,normal,position}=g.attributes;
  for(let i=0;i<position.count;i++){
   const side=Math.abs(normal.getX(i))>.6,top=Math.abs(normal.getY(i))>.6;
   uv.setXY(i,(side?position.getZ(i):position.getX(i))/3,
    (top?position.getZ(i):position.getY(i))/3);
  }
  if(!batches.has(mat))batches.set(mat,[]);
  batches.get(mat).push(g);
 }
 const navy=mats.blue;
 const light=new T.MeshBasicMaterial({color:0xffefcc});

 const deck=mats.concrete;
 // The foreground is attached to the departure tile. Everything ahead
 // is the playable railway, including its active fleet and map geometry.
 stage.position.set(offset,0,5.3);
 block(mats.ground,0,-.35,82,260,.6,104);
 for(const side of [1]){
  const shift=side<0?left:0;
  block(deck,shift+side*(8.32+platformShift),.55,6.7,5.7,1.12,48);
  block(mats.yellow,shift+side*(5.74+platformShift),1.115,6.7,.19,.008,48);
  for(let z=-17;z<31;z+=2)block(mats.rail,shift+side*(8.32+platformShift),1.112,z,6,.004,.018);
  for(let z=-14.3;z<31;z+=6){
   if(side===1&&z>=-1&&z<18)continue;
   block(navy,shift+side*11.18,3.06,z,.15,4,.15);
   block(mats.blue,shift+side*8.6,5.1,z,6,.15,6);
   block(light,shift+side*7.5,4.99,z,.14,.07,2.3);
  }
 }
 // Covered station entrance, metal railings and a lit wayfinding panel.
 for(const x of [7.68,10.68]){
  block(navy,x,2.81,24,.17,3.42,.24);
  block(mats.steel,x,1.63,24,.32,1.05,.46);
  for(const y of [1.53,2.01])block(mats.steel,x,y,26.38,.08,.07,4.8);
  for(const z of [25.6,27.1,28.7])block(mats.steel,x,1.58,z,.065,.94,.065);
 }
 block(navy,9.18,4.06,24,3.78,1.04,.18);
 block(light,9.18,3.52,24,3.02,.035,.12);
 const panel=document.createElement('canvas');panel.width=768;panel.height=192;
 const ctx=panel.getContext('2d');ctx.fillStyle='#063580';ctx.fillRect(0,0,768,192);
 ctx.fillStyle='white';ctx.font='bold 76px "Nirmala UI", Arial';ctx.textAlign='center';
 ctx.fillText('प्रवेश',380,83);ctx.fillText('ENTRANCE',382,166);
 ctx.font='bold 104px Arial';ctx.fillText('↑',86,132);ctx.fillText('↑',682,132);
 const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
 const entrance=new T.Mesh(new T.PlaneGeometry(3.7,.96),new T.MeshBasicMaterial({map}));
 entrance.position.set(9.18,4.06,24.14);stage.add(entrance);
 // Stair flight, stringers, cross-span and trussed parapets.
 for(let i=0;i<32;i++){
  const y=1.12+5.68*(i+1)/32,z=11.4-8.1*(i+.5)/32;
  block(deck,8.12,y-.077,z,2.48,.174,.26);
  block(mats.yellow,8.12,y,z+.105,2.48,.012,.04);
  if(i%3===0)for(const x of [6.92,9.32])block(navy,x,y+.49,z,.055,1.04,.055);
 }
 for(const x of [6.92,9.32]){
  block(navy,x,3.8,7.35,.16,.28,10,0,.612);
  block(mats.steel,x,4.48,7.35,.055,.055,10,0,.612);
  block(mats.steel,x,5.06,7.35,.076,.07,10,0,.612);
 }
 block(deck,left/2,6.66,2.85,19.1-left,.28,2.62);
 for(const x of [left-8.9,8.9])for(const z of [1.68,3.95])block(navy,x,3.83,z,.22,5.54,.26);
 for(const z of [1.6,4.08]){
  block(navy,left/2,6.46,z,19.2-left,.32,.17);
  for(let x=Math.ceil(left-8);x<=8;x++){
   if(z<2&&Math.abs(x+offset)<2||z>4&&x>=6)continue;
   block(navy,x,7.34,z,.06,1.08,.06);
   block(mats.steel,x,7.87,z,1.02,.065,.065);
   block(navy,x,7.31,z,1.02,.045,.045);
  }
 }
 for(const [m,parts] of batches){
  const mesh=new T.Mesh(mergeGeometries(parts),m);mesh.castShadow=mesh.receiveShadow=true;stage.add(mesh);
 }
 const board=new T.Mesh(cube,mats.cream);board.scale.set(3.86,1,.09);board.position.set(8.95,4.04,15);stage.add(board);
 for(const x of [7.45,10.45]){
  const hanger=new T.Mesh(cube,mats.dark);hanger.scale.set(.048,.55,.048);hanger.position.set(x,4.8,15);stage.add(hanger);
 }
 const station=new T.Mesh(cube,mats.cream);station.scale.set(4.4,1.05,.09);station.position.set(7.65,3.55,-3);stage.add(station);
 const fill=new T.PointLight(0xffefce,2.4,5);fill.position.set(7,4.6,16.8);stage.add(fill);
 
 return {stage,board,station};
}

export function openingFrame(t,dt,camera,player,checker,playerModel,checkerModel,layout){
 const {offset}=layout;
 player.g.scale.setScalar(1.025+.115*smooth(phase(t,4,7.8)));
 for(const [actor,model,tc] of [[player,playerModel,false],[checker,checkerModel,true]]){
  const [x,y,z,heading,clip]=pathAt(t,tc);
  const {stairs,launch,bank}=gait(t,tc);
  const sprinting=clip==='sprint';
  const across=phase(t-(tc?.56:0),7.86,9.48);
  actor.g.position.set(x-offset*(across+.11*across*(1-across)),y,z);
  actor.g.rotation.set(sprinting?-.09-.09*stairs-.085*launch:0,heading,sprinting?.115*bank:0,'YXZ');
  if(!model)continue;
  model.play(clip,clip==='running jump'?jumpTime:undefined);
  const cadence=sprinting?1.04+.065*stairs+.09*launch:1;
  model.mixer.timeScale=T.MathUtils.damp(model.mixer.timeScale,cadence,12,dt);
  model.mixer.update(dt);
  if(stairs>0&&model.clips.sprint){
   const action=model.clips.sprint,angle=2*Math.PI*action.time/action.getClip().duration;
   for(const [side,sign] of [['Left',1],['Right',-1]]){
    const upper=model.root.getObjectByName(side+'UpLeg')||model.root.getObjectByName('UpperLeg_'+side[0]);
    const shin=model.root.getObjectByName(side+'Leg')||model.root.getObjectByName('LowerLeg_'+side[0]);
    const drive=stairs*smooth(.5+.5*sign*Math.sin(angle));
    if(upper)upper.rotateX((upper.name.endsWith('UpLeg')?1:-1)*drive*.36);
    if(shin)shin.rotateX((shin.name===side+'Leg'?-1:1)*drive*.22);
   }
  }
  if(tc&&t>=2.1&&t<=3.8){
   // Lead with the shoulder, then open the palm and retract the wrist.
   const gesture=(delay)=>smooth(phase(t,2.1+delay,2.6+delay))*(1-smooth(phase(t,3.08+delay,3.64+delay)));
   const bone=(a,b)=>model.root.getObjectByName(a)||model.root.getObjectByName(b);
   const shoulder=bone('RightArm','UpperArm_R'),forearm=bone('RightForeArm','LowerArm_R');
   const wrist=bone('RightHand','Hand_R');
   shoulder?.rotateX(-.36*gesture(0));
   forearm?.rotateX(-.86*gesture(.07));
   wrist?.rotateY(.48*gesture(.14));
   wrist?.rotateZ(-.18*gesture(.13));
   actor.g.rotation.x-=.072*gesture(.04);
  }
 }
 const p=player.g.position;
 let from,aim,lens=48;
 if(t<-.5){
  const follow=smooth(phase(t,-entranceLead,-.5));
  from=[lerp(9.24,9.61,follow),lerp(2.81,2.54,follow),p.z+4.28];
  aim=[p.x,lerp(2.76,2.15,follow),p.z-1.54];lens=55;
 }else if(t<2.06){
  // Reverse angle along the empty approach, then move to the ticket check.
  const follow=smooth(phase(t,.98,2.06));
  from=[lerp(9.82,11.85,follow),lerp(2.68,2.52,follow),lerp(12.65,16.39,follow)];
  aim=[lerp(6.75,8.01,follow),lerp(2.17,2.12,follow),lerp(18.46,16.22,follow)];lens=lerp(53,42,follow);
 }else if(t<3.72){
  from=[11.85,2.52,16.39];aim=[8.01,2.12,16.22];lens=42;
 }else if(t<7.85){
  from=[11.42,p.y+2.48,p.z+4.6];aim=[8.02,p.y+1.24,p.z-.6];lens=55;
 }else if(t<9.45){
  from=[p.x+2.8,9.26,7.9];aim=[p.x-.45,7.65,2.75];lens=53;
 }else{
  const mix=smooth(phase(t,9.48,openingDuration));
  from=[lerp(-7.25,0,mix)-offset,lerp(8.24,7,mix),lerp(-3.1,.7,mix)];
  aim=[p.x,lerp(p.y+.96,3.1044,mix*mix),lerp(p.z,-17.3,mix**4)];lens=62-12*mix;
 }
 from[0]+=offset;aim[0]+=offset;
 from[2]+=5.3;aim[2]+=5.3;camera.position.set(...from);camera.lookAt(...aim);
 camera.fov=lens+Math.max(0,1-camera.aspect)*(t<9.45?36:22);camera.updateProjectionMatrix();
}
