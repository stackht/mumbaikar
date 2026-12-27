import {platformCenters,trackView} from './platforms.js';
import {nearestStation} from './route.js';
import {pitch,platformShift} from './spacing.js';
import * as T from 'three';
import {curve,roads} from './network.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Bend world-space vertices after instancing. Keep physics and lane changes in
// track coordinates, with the camera tangent at the runner's feet.
const bend={value:0};
export function bendWorld(position,dt){
 const goal=position==null?0:curve(position);
 bend.value=dt?T.MathUtils.damp(bend.value,goal,5,dt):goal;
}
for(const Material of [T.MeshStandardMaterial,T.MeshBasicMaterial,T.MeshLambertMaterial,T.MeshPhongMaterial,T.MeshDepthMaterial]){
 const compile=Material.prototype.onBeforeCompile;
 Material.prototype.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer);
  shader.uniforms.trackBend=bend;
  shader.vertexShader='uniform float trackBend;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   float ahead=clamp(-dot(viewMatrix[2].xyz,mvPosition.xyz-viewMatrix[3].xyz)-4.,0.,205.);
   mvPosition.xyz+=viewMatrix[0].xyz*(trackBend*.00145*ahead*ahead);
   gl_Position=projectionMatrix*mvPosition;`);
 };
}
const sleepers=mergeGeometries(Array.from({length:30},(_,j)=>new T.BoxGeometry(2.46,.115,.22).translate(0,.06,-11.6+.8*j)));
const steel=mergeGeometries([-1,1].map(s=>new T.BoxGeometry(.102,.14,24).translate(s*.72,.16,0)));
const bed=new T.BoxGeometry(3.42,.12,24).translate(0,-.033,0);

import {railPiece,operatingBounds,includesLane,laneX} from './dispatch.js';
import {contactY,wireOffset} from './railway-props.js';
const cable=mergeGeometries([0,.61].map(h=>new T.BoxGeometry(.028,.028,24).translate(wireOffset,contactY+h,0)));
const bridge=mergeGeometries([.98,1.47].map(h=>new T.BoxGeometry(pitch+.02,.1,.15).translate(0,contactY+h,-10)));
export function addTracks(parent,ballast,wood,rail){
 const tracks=[];
 for(const lane of roads){
  if(lane>=0&&lane<=2)continue;
  const g=new T.Group();
  for(const [geometry,material] of [[steel,rail],[sleepers,wood],[bed,ballast],[cable,rail],[bridge,rail]]){
   const part=new T.Mesh(geometry,material);part.receiveShadow=true;g.add(part);
  }
  g.visible=false;parent.add(g);tracks.push({g,lane});
 }
 return tracks;
}
const three={lo:0,hi:2};
function align(group,left,right){
 if(!group)return;
 for(const obj of group.children){
  const x=obj.userData.originalX??=obj.position.x;
  obj.position.x=x+(x<0?-left:x>0?right:0);
 }
}
export function showTracks(tile,position,d){
 const center=position==null?0:d.base+Math.round((position-d.base)/24)*24;
 const bounds=position==null?three:operatingBounds(d,center);
 function place(g,lane){
  g.visible=includesLane(bounds,lane);
  if(!g.visible)return;
  const piece=position==null?null:railPiece(d,center,lane);
  const from=piece?trackView(piece.x0,piece.start):laneX(lane);
  const to=piece?trackView(piece.x1,piece.end):laneX(lane);
  g.position.x=(from+to)/2;g.rotation.y=Math.atan2(from-to,24);g.scale.z=Math.hypot(from-to,24)/24;
 }
 for(const [lane,part] of tile.core.entries()){
  place(part,lane);
  const wire=part.userData.wire;
  wire.visible=part.visible;wire.position.copy(part.position);wire.rotation.copy(part.rotation);wire.scale.copy(part.scale);
 }
 for(const {g,lane} of tile.extra)place(g,lane);
 const at=position==null?null:nearestStation(center);
 const centers=at==null?[-8.15,8.15]:platformCenters(at);
 // Reuse one deck per mapped platform, including islands between running lines.
 const decks=tile.decks??=tile.roofs.map(roof=>roof.parent);
 while(decks.length<centers.length){
  const deck=decks[0].clone();
  deck.traverse(m=>{if(m.isMesh&&m.geometry===tile.sign.geometry&&m.position.y===tile.sign.position.y)m.userData.board=true});
  decks.push(deck);tile.stationParts.add(deck);
 }
 for(let i=0;i<decks.length;i++){
  const deck=decks[i];deck.visible=i<centers.length;
  if(!deck.visible)continue;
  deck.position.x=centers[i];
  if(i>=2){
   deck.children.at(-1).visible=true;
   deck.traverse(m=>{if(m.userData.board)m.material=tile.sign.material});
  }
 }
 const l=-centers[0]-7.35,r=centers.at(-1)-7.35;
 align(tile.street?.platformProps,l,r);
 const outside=(lane)=>position==null?laneX(lane):trackView(laneX(lane),center);
 const edgeL=platformShift-outside(bounds.lo)-pitch,edgeR=platformShift+outside(bounds.hi)-pitch;
 const a=outside(bounds.lo)-2.5,b=outside(bounds.hi)+2.5;
 tile.span.scale.x=(b-a)/12.2;tile.span.position.x=(a+b)/2;
 for(const part of [tile.street?.urban,tile.street?.country,tile.feature,tile.poles])align(part,edgeL,edgeR);
 for(const m of tile.street?.platformProps.children??[]){
  if(m.userData.originalX<=-10)m.position.x=m.userData.originalX-edgeL;
 }
 if(tile.crowd)for(const [i,p] of tile.crowd.crowd.entries()){
  const x=p.baseX??=p.x;
  p.x=centers[i%centers.length]+Math.max(-1.6,Math.min(1.6,x-Math.sign(x)*7.35));
  if(!p.walking)p.holder.position.x=p.x;
 }
}
