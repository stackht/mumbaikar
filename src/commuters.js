import * as T from 'three';
import {attachRunner} from './models.js';
import {contact} from './details.js';

// Keep the entry and the ticket-check sightline clear.
export function commuters(stage,bank){
 const people=[];
 const styles=['worker','cricket','student','checker'];
 const spots=[[10.92,21,.46],[7.49,22.14,1.7],[10.76,11.78,.4],[10.9,7.5,1.8],
  [10.98,19.33,1.35],[10.3,2.4,2.6],[8,-2.7,2.9],[7.37,25.7,1.4]];
 for(const [i,[x,z,yaw]] of spots.entries()){
  const src=bank[styles[i%styles.length]];if(!src)continue;
  const group=new T.Group();stage.add(group);
  const model=attachRunner(src,group,bank,{height:1.59+(i*7%6)*.045,crowd:true});
  group.rotation.y=yaw;group.position.set(x,1.12,z);
  model.play(['phone idle','look around','weight shift'][i%3]);
  model.mixer.update(i*.31);contact(group,.98,.66,.016);people.push(model);
 }
 return (t,dt)=>{for(const model of people)model.mixer.update(dt)};
}
