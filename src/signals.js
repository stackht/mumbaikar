import {pitch,laneX} from './spacing.js';
import * as T from 'three';

import {markers,nearestStation} from './route.js';

export function signalState(run){
 const position=markers[run.startIndex]+run.distance;
 const station=nearestStation(position);
 if(station<=run.startIndex||station===markers.length-1)return null;
 const z=position-markers[station]-42;
 if(z < -155||z>7)return null;
 return {station,z,red:markers[station]-markers[run.startIndex]===run.haltAt&&run.dwell>0};
}

export function stationSignal(scene,template){
 const signal=template.clone();
 scene.add(signal);signal.visible=false;
 const red=new T.MeshBasicMaterial({color:0xff2512,toneMapped:false});
 const green=new T.MeshBasicMaterial({color:0x2cff82,toneMapped:false});
 const off=new T.MeshStandardMaterial({color:0x121918});
 const low=signal.getObjectByName('stop'),high=signal.getObjectByName('clear');
 const glow=new T.Mesh(new T.RingGeometry(.165,.20,28),red);
 signal.add(glow);
 return state=>{
  signal.visible=!!state;
  if(!state)return;
  signal.position.set((state.x??laneX(state.lane))+pitch/2,0,state.z);
  low.material=state.red?red:off;
  high.material=state.red?off:green;
  glow.material=state.red?red:green;
  glow.position.set(0,state.red?5.02:5.86,.292);
 };
}
